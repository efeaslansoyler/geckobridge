"""Startup-only catalog experiment. Never install this shim as an MCP server."""

import json
import subprocess
import sys
from pathlib import Path


def strip_metadata(message, variant):
    for tool in message.get("result", {}).get("tools", []):
        if variant in {"schema", "both"}:
            tool["inputSchema"].pop("$schema", None)
        if variant in {"execution", "both"} and tool.get("execution") == {
            "taskSupport": "forbidden"
        }:
            del tool["execution"]
    return message


if __name__ == "__main__":
    cli = Path(__file__).resolve().parents[1] / "dist/cli.js"
    with subprocess.Popen(["node", cli], stdout=subprocess.PIPE) as server:
        try:
            for line in server.stdout:
                print(
                    json.dumps(
                        strip_metadata(json.loads(line), sys.argv[1]),
                        separators=(",", ":"),
                        ensure_ascii=False,
                    ),
                    flush=True,
                )
        finally:
            server.terminate()
