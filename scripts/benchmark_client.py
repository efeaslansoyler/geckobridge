"""Run a fresh benchmark turn with explicit tools and CLI-managed authentication."""

import json
import os
from pathlib import Path


def ephemeral_client(env, command):
    client_env = dict(
        env, CODEX_HOME=os.environ.get("CODEX_HOME", str(Path.home() / ".codex"))
    )
    options = {
        "web_search": "disabled",
        "model_reasoning_effort": "low",
        "features.shell_tool": False,
        "features.unified_exec": False,
        "features.plugins": False,
        "features.hooks": False,
    }
    if command:
        options.update(
            {
                "mcp_servers.browser.startup_timeout_sec": 30,
                "mcp_servers.browser.default_tools_approval_mode": "approve",
                "mcp_servers.browser.command": command[0],
                "mcp_servers.browser.args": command[1:],
                **{
                    f"mcp_servers.browser.env.{k}": v
                    for k, v in env.items()
                    if k.startswith(("XDG_", "KITSUNE_", "ZENPILOT_", "GECKOBRIDGE_"))
                    or k == "HOME"
                },
            }
        )
    overrides = [
        arg for k, v in options.items() for arg in ("-c", f"{k}={json.dumps(v)}")
    ]
    return client_env, ["--ignore-user-config", "--ephemeral", *overrides]


def claude_client(env, command, tool_search):
    client_env = dict(env, HOME=str(Path.home()))
    if "CLAUDE_CONFIG_DIR" in os.environ:
        client_env["CLAUDE_CONFIG_DIR"] = os.environ["CLAUDE_CONFIG_DIR"]
    client_env["CLAUDE_CODE_DISABLE_AUTO_MEMORY"] = "1"
    if tool_search:
        client_env["ENABLE_TOOL_SEARCH"] = "true"
    flags = [
        "-p",
        "--verbose",
        "--output-format",
        "stream-json",
        "--strict-mcp-config",
        "--no-session-persistence",
        "--disable-slash-commands",
        "--setting-sources",
        "project",
        "--tools",
        "ToolSearch" if tool_search else "",
        "--effort",
        "low",
    ]
    if command:
        config = {
            "mcpServers": {
                "browser": {
                    "command": command[0],
                    "args": command[1:],
                    "env": env,
                }
            }
        }
        flags += [
            "--mcp-config",
            json.dumps(config),
            "--allowedTools",
            "mcp__browser__*",
        ]
    return client_env, flags


def claude_events(messages):
    """Map Claude tool calls, results and final usage onto the shared grader format."""
    events = []
    calls = {}
    for message in messages:
        if message.get("type") in ("assistant", "user"):
            for part in message["message"]["content"]:
                if not isinstance(part, dict):
                    continue
                if part.get("type") == "tool_use":
                    name = part["name"]
                    if name.startswith("mcp__browser__"):
                        item = {
                            "type": "mcp_tool_call",
                            "tool": name.removeprefix("mcp__browser__"),
                            "id": part["id"],
                            "arguments": part["input"],
                        }
                        calls[part["id"]] = item
                    elif name == "ToolSearch":
                        continue
                    else:
                        item = {"type": "command_execution", "id": part["id"]}
                    events.append({"type": "item.completed", "item": item})
                elif part.get("type") == "tool_result":
                    call = calls.get(part["tool_use_id"])
                    if call is not None:
                        content = part.get("content", [])
                        if isinstance(content, str):
                            content = [{"type": "text", "text": content}]
                        call["result"] = {
                            "content": content,
                            "isError": part.get("is_error", False),
                        }
        elif message.get("type") == "result" and not message.get("is_error"):
            usage = message["usage"]
            cached = usage.get("cache_read_input_tokens", 0)
            written = usage.get("cache_creation_input_tokens", 0)
            events.append(
                {
                    "type": "item.completed",
                    "item": {
                        "type": "agent_message",
                        "id": "final",
                        "text": message.get("result", ""),
                    },
                }
            )
            events.append(
                {
                    "type": "turn.completed",
                    "usage": {
                        "input_tokens": usage["input_tokens"] + cached + written,
                        "cached_input_tokens": cached,
                        "cache_write_input_tokens": written,
                        "output_tokens": usage["output_tokens"],
                    },
                }
            )
    return events


def clean_session(init, baseline, tool_search):
    required = {"plugins", "tools", "mcp_servers", "skills", "slash_commands"}
    if not required.issubset(init) or any(
        init.get(key)
        for key in (
            "memory_paths",
            "skills",
            "slash_commands",
            "additional_directories",
        )
    ):
        return False
    if any(plugin.get("path") != "builtin" for plugin in init["plugins"]):
        return False
    servers = [(s["name"], s["status"]) for s in init["mcp_servers"]]
    if servers != ([] if baseline else [("browser", "connected")]):
        return False
    tools = set(init["tools"])
    if ("ToolSearch" in tools) != tool_search:
        return False
    tools.discard("ToolSearch")
    if baseline:
        return not tools
    return bool(tools) and all(t.startswith("mcp__browser__") for t in tools)


def claude_metrics(messages):
    """Only retain catalog names and a fixed vocabulary from search queries."""
    vocabulary = {
        "browser",
        "open",
        "navigate",
        "tabs",
        "read",
        "page",
        "text",
        "find",
        "form",
        "input",
        "fill",
        "batch",
        "click",
        "screenshot",
        "computer",
        "wait",
        "refresh",
    }
    catalog = set(
        next(
            (
                m["tools"]
                for m in messages
                if m.get("subtype") == "init" and "tools" in m
            ),
            [],
        )
    )
    catalog = {name for name in catalog if name.startswith("mcp__browser__")}
    queries, references = {}, set()
    for event in messages:
        if event.get("type") not in {"assistant", "user"}:
            continue
        for part in event["message"]["content"]:
            if not isinstance(part, dict):
                continue
            if part.get("type") == "tool_use" and part.get("name") == "ToolSearch":
                query = part["input"].get("query", "")
                terms = query.removeprefix("select:").replace(",", " ").split()
                queries[part["id"]] = [
                    term for term in terms if term in vocabulary or term in catalog
                ]
            if part.get("type") == "tool_result" and part.get("tool_use_id") in queries:
                for block in part.get("content") or []:
                    if (
                        isinstance(block, dict)
                        and block.get("type") == "tool_reference"
                        and block.get("tool_name") in catalog
                    ):
                        references.add(block["tool_name"])
    metrics = {
        "search_calls": len(queries),
        "search_queries": list(queries.values()),
        "loaded_tools": sorted(references),
    }
    result = next((m for m in reversed(messages) if m.get("type") == "result"), {})
    if result.get("usage") and not result.get("is_error"):
        usage = result["usage"]
        weighted = (
            usage["input_tokens"]
            + 0.1 * usage.get("cache_read_input_tokens", 0)
            + 1.25 * usage.get("cache_creation_input_tokens", 0)
        )
        metrics.update(
            weighted_input=round(weighted, 2),
            weighted_total=round(weighted + 5 * usage["output_tokens"], 2),
        )
    return metrics


def single_object(text):
    """Extract a single flat fixture answer, rejecting competing or nested objects."""
    if text.count("{") == text.count("}") == 1 and text.index("{") < text.index("}"):
        return text[text.index("{") : text.index("}") + 1]
    return ""


def is_discovery(item):
    return (
        "tool_search" in item["type"]
        or "discovery" in item["type"]
        or "tool_search" in item.get("tool", "")
    )
