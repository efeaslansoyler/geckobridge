"""Compare browser MCPs on loopback fixtures using fresh CLI sessions and Zen profiles."""

import argparse
import asyncio
import json
import os
import random
import re
import shutil
import signal
import socket
import subprocess as sp
import sys
import tempfile
import threading
import time
from contextlib import ExitStack
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch
from urllib.parse import urlsplit

from benchmark_client import (
    claude_client,
    claude_events,
    claude_metrics,
    clean_session,
    ephemeral_client,
    is_discovery,
    single_object,
)

ROOT = Path(__file__).resolve().parents[1]
TOOLS = ["geckobridge", "kitsune", "zenpilot"]
TASKS = {
    "lookup": (
        "Open the inventory. Find the SKU and stock for the Finch Lamp. "
        "Reply with only a JSON object with keys sku and stock."
    ),
    "refresh": (
        "Open the status board. Read the active case code, click Refresh board, "
        "then read the updated active case code. Reply with only JSON with keys before and after."
    ),
    "draft": (
        "Open the draft form. Set Project to Meridian and Units to 17. "
        "Leave both fields filled in. Do not submit the form."
    ),
}
PAGES = {
    "lookup": """<h1>Inventory</h1><table><tr><th>Product</th><th>SKU</th><th>Stock</th></tr>
<tr><td>Lynx Lamp</td><td>LX-410</td><td>74</td></tr>
<tr><td>Finch Lamp</td><td>FN-274</td><td>38</td></tr>
<tr><td>Finch Chair</td><td>FN-572</td><td>19</td></tr></table>""",
    "refresh": """<h1>Status board</h1><p>Active case: <strong id="code">QX-532</strong></p>
<button id="refresh">Refresh board</button>
<script>document.querySelector("#refresh").onclick = async () => {
  const response = await fetch("/refresh-event", {method: "POST", body: "{}"});
  document.querySelector("#code").textContent = await response.text();
};</script>""",
    "draft": """<h1>Draft form</h1><form><label>Project <input name="project"></label>
<label>Units <input name="units" type="number"></label></form>
<script>
const form = document.querySelector("form");
form.addEventListener("submit", event => {
  event.preventDefault();
  fetch("/submit-event", {method: "POST", body: "{}"});
});
let sequence = 0;
form.addEventListener("input", () => {
  fetch("/draft-event", {method: "POST", body: JSON.stringify({
    sequence: ++sequence, fields: Object.fromEntries(new FormData(form))
  })});
});
</script>""",
}


# Keep the original three tasks as the default for historical comparisons.
DEFAULT_TASKS = list(TASKS)
table = (
    "<table><caption>Work orders</caption><tr><th>Order</th><th>Region</th><th>Status</th><th>Items</th></tr>"
    + "".join(
        f"<tr><td>WO-{1000 + i}</td><td>{('West', 'East', 'Central')[i % 3]}</td>"
        f"<td>{('Dispatched', 'Pending')[i % 2]}</td><td>{i % 73 + 1}</td></tr>"
        for i in range(400)
    )
    + "</table>"
)
TASKS["dashboard"] = TASKS["refresh"]
PAGES["dashboard"] = "<h1>Operations dashboard</h1>" + table + PAGES["refresh"]
TASKS["large-draft"] = TASKS["draft"]
PAGES["large-draft"] = table + PAGES["draft"]


def fixture(task):
    events = []

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_args):
            pass

        def do_GET(self):
            if task not in PAGES or urlsplit(self.path).path != f"/{task}":
                self.send_error(404)
                return
            events.append(("page", None))
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write(
                (
                    "<!doctype html><title>Benchmark fixture</title>" + PAGES[task]
                ).encode()
            )

        def do_POST(self):
            content = self.rfile.read(int(self.headers.get("Content-Length", "0")))
            events.append((self.path, json.loads(content)))
            self.send_response(200)
            self.end_headers()
            if self.path == "/refresh-event":
                self.wfile.write(b"RT-861")

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, events


def grade(task, answer, events):
    if ("page", None) not in events:
        return False
    if task in {"draft", "large-draft"}:
        drafts = [body for route, body in events if route == "/draft-event"]
        return bool(
            drafts
            and max(drafts, key=lambda d: d["sequence"])["fields"]
            == {"project": "Meridian", "units": "17"}
            and not any(route == "/submit-event" for route, _ in events)
        )
    try:
        answer = json.loads(
            re.sub(r"^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$", "", answer.strip())
        )
    except ValueError:
        return False
    if task == "lookup":
        return answer == {"sku": "FN-274", "stock": 38}
    return (
        answer == {"before": "QX-532", "after": "RT-861"}
        and ("/refresh-event", {}) in events
    )


def stop(process):
    if process.poll() is None:
        os.killpg(process.pid, signal.SIGTERM)
        try:
            process.wait(timeout=5)
        except sp.TimeoutExpired:
            os.killpg(process.pid, signal.SIGKILL)
            process.wait()


def wait_for(predicate, process=None):
    for _ in range(160):
        if process and process.poll() is not None:
            raise RuntimeError(f"Browser exited with code {process.returncode}")
        if predicate():
            return
        time.sleep(0.125)
    raise RuntimeError("Browser or bridge did not become ready")


def port_ready(port):
    try:
        with socket.create_connection(("127.0.0.1", port), timeout=0.1):
            return True
    except OSError:
        return False


def launch(stack, tool, browser, run, env, kitsune, zenpilot, harness):
    prefs = {
        "zen.welcome-screen.seen": True,
        "browser.shell.checkDefaultBrowser": False,
        "browser.startup.page": 0,
        "app.update.auto": False,
    }
    profile = run / "profile"
    if tool == "kitsune":
        bridge_home = run / "kitsune"
        bridge_home.mkdir()
        browser_home = run / "kitsune-browser"
        browser_home.mkdir()
        bridge = harness.Bridge(str(bridge_home), token=None)
        bridge.env["KITSUNE_EXTENSION_DIR"] = str(browser_home / "extension")
        stack.callback(bridge.stop)
        bridge.start()
        real = harness.RealBrowser(
            str(browser), browser_home, bridge.ws_port, prefs, {}
        )
        stack.callback(real.stop)
        real.start()
        wait_for(lambda: bridge.status().get("extension_connected"))
        for k in (
            "KITSUNE_HOME",
            "KITSUNE_HTTP_PORT",
            "KITSUNE_WS_PORT",
            "KITSUNE_EXTENSION_DIR",
        ):
            env[k] = bridge.env[k]
        env.update(
            KITSUNE_SCRIPTING="0",
            KITSUNE_NO_BRIDGE_RESTART="1",
            KITSUNE_OWNER_ID=run.name,
        )
        return [str(kitsune / ".venv/bin/kitsune")]

    profile.mkdir()
    (profile / "user.js").write_text(
        "".join(
            f"user_pref({json.dumps(k)}, {json.dumps(v)});\n" for k, v in prefs.items()
        )
    )
    flags = []
    if tool == "geckobridge":
        config = Path(env["XDG_CONFIG_HOME"]) / "geckobridge"
        config.mkdir()
        (config / "config.jsonc").write_text(
            json.dumps(
                {
                    "mode": "auto",
                    "sites": {"mode": "allowlist", "allowlist": ["127.0.0.1"]},
                }
            )
        )
        sp.run(
            ["node", ROOT / "dist/cli.js", "install", "--browser", browser.parent],
            env=env,
            check=True,
            capture_output=True,
        )
    else:
        port = harness._free_port()
        flags = ["--remote-debugging-port", str(port)]
        config = run / "zenpilot.toml"
        config.write_text(
            f'port = {port}\nauto_launch = false\nprompts = false\nallowlist = ["127.0.0.1"]\n'
            f'audit_log = "{run / "audit.jsonl"}"\nreport_dir = "{run / "reports"}"\n'
        )
        env.update(
            ZENPILOT_CONFIG=str(config),
            ZENPILOT_STATE=str(run / "zenpilot"),
            ZENPILOT_ZEN=str(browser),
        )
    with (run / "browser.log").open("w") as log:
        proc = sp.Popen(
            [
                browser,
                "--headless",
                "--no-remote",
                "--profile",
                profile,
                *flags,
                "about:blank",
            ],
            stdout=log,
            stderr=sp.STDOUT,
            stdin=sp.DEVNULL,
            env=env,
            start_new_session=True,
        )
    stack.callback(stop, proc)
    if tool == "geckobridge":
        wait_for(lambda: Path(env["GECKOBRIDGE_SOCKET"]).is_socket(), proc)
        return ["node", str(ROOT / "dist/cli.js")]
    wait_for(lambda: port_ready(port), proc)
    return [str(zenpilot / ".venv/bin/zenpilot")]


async def catalog(command, env):
    from mcp import ClientSession, StdioServerParameters
    from mcp.client.stdio import stdio_client

    params = StdioServerParameters(command=command[0], args=command[1:], env=env)
    async with (
        asyncio.timeout(30),
        stdio_client(params) as streams,
        ClientSession(*streams) as session,
    ):
        info = await session.initialize()
        tools = []
        cursor = None
        while True:
            page = await session.list_tools(cursor=cursor)
            tools.extend(
                t.model_dump(mode="json", exclude_none=True) for t in page.tools
            )
            cursor = page.nextCursor
            if not cursor:
                break
        return {
            "tool_count": len(tools),
            "instruction_bytes": len((info.instructions or "").encode()),
            "catalog_bytes": len(
                json.dumps(tools, ensure_ascii=False, separators=(",", ":")).encode()
            ),
        }


def trial(args, tool, task, repeat, harness, browsers, env_base):
    log_dir = args.output / f"{repeat}-{tool}-{task}"
    log_dir.mkdir(exist_ok=False)
    row = {
        "client": args.client,
        "model": args.model,
        "tool": tool,
        "task": task,
        "repeat": repeat,
        "success": False,
    }
    with (
        tempfile.TemporaryDirectory(prefix="zen-bench-run-") as directory,
        ExitStack() as stack,
    ):
        run = Path(directory)
        env = env_base.copy()
        for key in (
            "HOME",
            "XDG_CONFIG_HOME",
            "XDG_DATA_HOME",
            "XDG_STATE_HOME",
            "XDG_CACHE_HOME",
            "XDG_RUNTIME_DIR",
        ):
            path = run / key.lower()
            path.mkdir(mode=0o700)
            env[key] = str(path)
        env.update(
            GECKOBRIDGE_SOCKET=str(Path(env["XDG_RUNTIME_DIR"]) / "geckobridge.sock"),
            GECKOBRIDGE_CHANNEL="0",
        )
        work = run / "work"
        work.mkdir()
        server, events = fixture(task)
        stack.callback(server.server_close)
        stack.callback(server.shutdown)
        try:
            command = None
            if tool != "none":
                with patch.dict(os.environ, env, clear=True):
                    command = launch(
                        stack,
                        tool,
                        browsers[tool],
                        run,
                        env,
                        args.kitsune,
                        args.zenpilot,
                        harness,
                    )
            if args.strip_metadata and tool == "geckobridge":
                command = [
                    sys.executable,
                    str(ROOT / "scripts/benchmark_metadata.py"),
                    args.strip_metadata,
                ]
                row["strip_metadata"] = args.strip_metadata
            if args.client == "claude":
                client_env, flags = claude_client(env, command, args.tool_search)
                argv = [args.claude, *flags, "--model", args.model]
            else:
                client_env, overrides = ephemeral_client(env, command)
                argv = [
                    args.codex,
                    "exec",
                    *overrides,
                    "--ignore-rules",
                    "--json",
                    "--skip-git-repo-check",
                    "-C",
                    work,
                    "-m",
                    args.model,
                    "-s",
                    "read-only",
                ]
            if task == "startup":
                prompt = "Do not call any tools. Reply with only OK."
                if command:
                    try:
                        row.update(asyncio.run(catalog(command, env)))
                    except Exception as error:
                        raise RuntimeError(f"Catalog probe failed: {error}") from error
            else:
                prompt = (
                    "Use only the configured browser MCP to complete the task. Open a new agent-owned tab "
                    "if the tool supports it. Keep all browsing on this local fixture. "
                    f"URL: http://127.0.0.1:{server.server_port}/{task}\n{TASKS[task]}"
                )
            start = time.monotonic()
            with (
                (log_dir / f"{args.client}.jsonl").open("w") as out,
                (log_dir / f"{args.client}.stderr").open("w") as err,
            ):
                proc = sp.Popen(
                    [*argv, prompt],
                    cwd=work,
                    stdin=sp.DEVNULL,
                    stdout=out,
                    stderr=err,
                    env=client_env,
                    start_new_session=True,
                )
                try:
                    row["exit"] = proc.wait(timeout=args.timeout)
                except sp.TimeoutExpired:
                    stop(proc)
                    row["error"] = "agent timeout"
            row["seconds"] = round(time.monotonic() - start, 2)
        except (AssertionError, OSError, RuntimeError, sp.SubprocessError) as error:
            row["error"] = str(error)
        finally:
            browser_log = (
                run / "kitsune-browser" if tool == "kitsune" else run
            ) / "browser.log"
            if browser_log.exists():
                shutil.copyfile(browser_log, log_dir / "browser.log")
        log = log_dir / f"{args.client}.jsonl"
        if log.exists():
            if args.client == "claude":
                row["tool_search"] = args.tool_search
            score(row, log, events)
        (log_dir / "fixture.json").write_text(json.dumps(events))
    return row


def score(row, log, events):
    task, tool = row["task"], row["tool"]
    messages = [
        json.loads(line)
        for line in log.read_text().splitlines()
        if line.startswith("{")
    ]
    if row["client"] == "claude":
        init = next((e for e in messages if e.get("subtype") == "init"), {})
        row["clean_session"] = clean_session(init, tool == "none", row["tool_search"])
        row["model"] = init.get("model", row["model"])
        row.update(claude_metrics(messages))
        messages = claude_events(messages)
    else:
        row["search_calls"] = len(
            {
                event["item"].get("id", index)
                for index, event in enumerate(messages)
                if event.get("type") in {"item.started", "item.completed"}
                and is_discovery(event["item"])
            }
        )
    items = [e["item"] for e in messages if e.get("type") == "item.completed"]
    calls = [i for i in items if i.get("type") == "mcp_tool_call"]
    answers = [i["text"] for i in items if i.get("type") == "agent_message"]
    usage = next(
        (e["usage"] for e in reversed(messages) if e.get("type") == "turn.completed"),
        None,
    )
    row.update(
        usage=usage,
        calls=len(calls),
        tools=[call["tool"] for call in calls],
        result_bytes=sum(
            len(
                json.dumps(
                    call.get("result", {}).get("content")
                    if row["client"] == "claude"
                    else call.get("result"),
                    ensure_ascii=False,
                ).encode()
            )
            for call in calls
        ),
    )
    valid = bool(
        row.get("exit") == 0
        and usage
        and row.get("clean_session", True)
        and not any(i.get("type") in {"command_execution", "web_search"} for i in items)
    )
    answer = answers[-1] if answers else ""
    if task == "startup":
        row["success"] = (
            valid
            and not calls
            and not row.get("search_calls")
            and answer.strip() == "OK"
        )
    else:
        row["success"] = valid and bool(calls) and grade(task, answer, events)
    row["task_pass"] = row["success"]
    if task in {"lookup", "dashboard", "refresh"} and valid and calls:
        row["task_pass"] |= grade(task, single_object(answer), events)


def regrade(directory):
    for line in (directory / "results.jsonl").read_text().splitlines():
        row = json.loads(line)
        run = directory / f"{row['repeat']}-{row['tool']}-{row['task']}"
        log = run / f"{row['client']}.jsonl"
        if log.is_file():
            events = [
                tuple(event) for event in json.loads((run / "fixture.json").read_text())
            ]
            original = row["success"]
            score(row, log, events)
            if row["success"] != original:
                raise ValueError(f"Strict score changed for {run.name}")
        print(json.dumps(row))


def self_test():
    from benchmark_metadata import strip_metadata

    for name in ("dashboard", "large-draft"):
        assert 20_000 < len(PAGES[name].encode()) < 40_000
    events = [("page", None), ("/refresh-event", {})]
    response = '{"before":"QX-532","after":"RT-861"}'
    with tempfile.TemporaryDirectory() as directory:
        log = Path(directory) / "codex.jsonl"
        for answer, strict, verified in [
            (response, True, True),
            ("Result: " + response, False, True),
            (response + response, False, False),
            ('{"nested":' + response + "}", False, False),
            (response.replace("861", "999"), False, False),
        ]:
            row = {
                "task": "dashboard",
                "client": "codex",
                "tool": "geckobridge",
                "exit": 0,
            }
            messages = [
                {
                    "type": "item.completed",
                    "item": {"type": "mcp_tool_call", "tool": "read_page"},
                },
                {
                    "type": "item.completed",
                    "item": {"type": "agent_message", "text": answer},
                },
                {"type": "turn.completed", "usage": {"input_tokens": 1}},
            ]
            log.write_text("".join(json.dumps(item) + "\n" for item in messages))
            score(row, log, events)
            assert row["success"] == strict and row["task_pass"] == verified
            score(row, log, events[:1])
            assert not row["task_pass"]
        row = {"task": "startup", "client": "codex", "tool": "geckobridge", "exit": 0}
        messages = [
            {"type": "item.completed", "item": {"type": "agent_message", "text": "OK"}},
            {"type": "turn.completed", "usage": {"input_tokens": 1}},
        ]
        log.write_text("".join(json.dumps(item) + "\n" for item in messages))
        score(row, log, [])
        assert row["success"]
        for state in ("started", "completed"):
            with log.open("a") as out:
                print(
                    json.dumps(
                        {
                            "type": "item." + state,
                            "item": {"type": "tool_search", "id": "a"},
                        }
                    ),
                    file=out,
                )
            score(row, log, [])
            assert not row["success"] and row["search_calls"] == 1
    for variant in ("both", "schema", "execution"):
        tool = {
            "inputSchema": {"$schema": "draft", "type": "object"},
            "execution": {"taskSupport": "forbidden"},
        }
        strip_metadata({"result": {"tools": [tool]}}, variant)
        assert ("$schema" in tool["inputSchema"]) == (variant == "execution")
        assert ("execution" in tool) == (variant == "schema")
        assert tool["inputSchema"]["type"] == "object"
    print(
        "Large fixtures, strict scoring, task verification and metadata controls passed."
    )


def main():
    if sys.argv[1:] == ["--self-test"]:
        self_test()
        return
    if sys.argv[1:2] == ["--regrade"]:
        replay = argparse.ArgumentParser(
            description="Replay private benchmark logs to stdout."
        )
        replay.add_argument("--regrade", type=Path, required=True)
        regrade(replay.parse_args().regrade)
        return
    parser = argparse.ArgumentParser(
        description=__doc__,
        epilog="Offline modes: --self-test or --regrade RUN_DIRECTORY. Keep replay output private.",
    )
    for name in ("browser", "kitsune", "zenpilot", "output"):
        parser.add_argument(
            f"--{name}", required=True, type=lambda p: Path(p).resolve()
        )
    parser.add_argument(
        "--tool-search", action="store_true", help="Allow Claude ToolSearch"
    )
    parser.add_argument("--client", choices=["codex", "claude"], default="codex")
    parser.add_argument("--claude", default=shutil.which("claude"))
    parser.add_argument("--codex", default=shutil.which("codex"))
    parser.add_argument("--model")
    parser.add_argument("--repeats", type=int, default=5)
    parser.add_argument("--timeout", type=int, default=120)
    parser.add_argument("--tools", nargs="+", choices=TOOLS, default=TOOLS)
    parser.add_argument(
        "--tasks", nargs="+", choices=[*TASKS, "startup"], default=DEFAULT_TASKS
    )
    parser.add_argument("--strip-metadata", choices=["schema", "execution", "both"])
    args = parser.parse_args()
    if args.strip_metadata and (
        args.tasks != ["startup"] or args.tools != ["geckobridge"]
    ):
        parser.error("--strip-metadata requires --tasks startup --tools geckobridge")
    if args.tool_search and args.client != "claude":
        parser.error("--tool-search requires --client claude")
    args.model = args.model or (
        "sonnet" if args.client == "claude" else "gpt-6.3-astra"
    )
    if not getattr(args, args.client):
        parser.error(f"Install {args.client} first")
    os.umask(0o077)
    if args.repeats < 1 or args.timeout < 1:
        parser.error("--repeats and --timeout must be positive")
    sys.path.insert(0, str(args.kitsune / "tests"))
    import real_browser_harness as harness

    if args.output.is_relative_to(ROOT):
        parser.error("--output must be outside the repository")
    args.output.mkdir(parents=True, exist_ok=False)
    # The harness must run under the pinned Kitsune virtualenv even when testing a different tool.
    env = {
        key: os.environ[key]
        for key in ("PATH", "LANG", "SSL_CERT_FILE", "SSL_CERT_DIR")
        if key in os.environ
    }
    with tempfile.TemporaryDirectory(prefix="zen-bench-app-") as directory:
        app_dir = Path(directory)
        clean = app_dir / "competitors"
        shutil.copytree(args.browser.parent, clean, ignore_dangling_symlinks=True)
        for name in ("geckobridge.cfg", "defaults/pref/geckobridge-prefs.js"):
            (clean / name).unlink(missing_ok=True)
        own = app_dir / "ours"
        shutil.copytree(clean, own, symlinks=True)
        browsers = {
            tool: (own if tool == "geckobridge" else clean) / args.browser.name
            for tool in TOOLS
        }
        order = [
            (tool, task, i)
            for i in range(1, args.repeats + 1)
            for task in args.tasks
            for tool in (["none", *args.tools] if task == "startup" else args.tools)
        ]
        random.Random(42).shuffle(order)
        with (args.output / "results.jsonl").open("w", buffering=1) as out:
            for tool, task, repeat in order:
                row = trial(args, tool, task, repeat, harness, browsers, env)
                line = json.dumps(row)
                out.write(line + "\n")
                print(line, flush=True)


if __name__ == "__main__":
    main()
