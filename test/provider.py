"""Loopback-only test provider for the separate Android emulator fixture build."""

import json
import re
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


class Fixture(BaseHTTPRequestHandler):
    seq = 0

    def log_message(self, *args):
        pass

    def do_POST(self):
        if self.path != "/v1/responses":
            self.send_error(404)
            return
        body = self.rfile.read(int(self.headers.get("Content-Length", 0)))
        if self.headers.get("Content-Encoding") == "zstd":
            from compression import zstd

            body = zstd.decompress(body)
        data = json.loads(body)
        Fixture.seq += 1
        i = str(Fixture.seq)
        print(
            "Turn",
            i,
            "model",
            data.get("model"),
            "reasoning",
            (data.get("reasoning") or {}).get("effort"),
            "tier",
            data.get("service_tier"),
            flush=True,
        )
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()

        def event(kind, **extra):
            raw = json.dumps(dict(type=kind, **extra))
            self.wfile.write(("event: " + kind + "\ndata: " + raw + "\n\n").encode())
            self.wfile.flush()

        answer = (
            "سلام، آماده‌ام.\n\n"
            + chr(96) * 3
            + "python\nprint('Hello, Android!')\n"
            + chr(96) * 3
            if Fixture.seq % 2
            else "The second turn completed. پاسخ دوم دریافت شد."
        )
        message = dict(
            type="message",
            id="msg_" + i,
            role="assistant",
            content=[dict(type="output_text", text=answer)],
            status="completed",
        )
        tools = {t.get("name") for t in data.get("tools", [])}
        # Depending on model protocol, tool names may be embedded in the input.
        if "project_list" in tools or "project_list" in json.dumps(data):
            # Scan only the current test turn. Never log file content or prompts.
            events = data["input"]
            user = max((n for n, x in enumerate(events) if x.get("role") == "user"), default=-1)
            prompt = json.dumps(events[user]) if user >= 0 else ""
            steps = [
                ("project_list", {"path": "."}, "calc.py"),
                ("project_read", {"path": "calc.py"}, "return a - b"),
                ("project_edit", {"path": "calc.py", "oldText": "return a - b",
                                  "newText": "return a + b"}, "calc.py"),
                ("project_run", {"command": "grep -n return calc.py"}, "return a + b"),
                ("project_run", {"command": "python test_calc.py"}, "Python OK"),
                ("project_run", {"command": "js test.js"}, "JavaScript OK"),
                ("project_create", {"path": "notes/result.txt", "text": "Verified on Android\n"}, "result.txt"),
                ("project_edit", {"path": "calc.py", "oldText": "return a + b",
                                  "newText": "return 42"}, "Declined"),
            ]
            if re.search("check", prompt, re.I):
                steps = steps[3:6]
            if re.search("deny", prompt, re.I):
                steps = steps[-1:]
            outputs = [e for e in events[user+1:] if e.get("type") == "function_call_output"
                       and e.get("call_id", "").startswith("studio_")]
            ok = True
            for idx, output in enumerate(outputs):
                ok = idx < len(steps) and steps[idx][2] in json.dumps(output["output"])
                if not ok:
                    break
            print("Project", len(outputs), "verified" if ok else "mismatch", flush=True)
            if ok and len(outputs) < len(steps):
                name, args, _ = steps[len(outputs)]
                message = dict(type="function_call", id="fc_" + i, status="completed",
                               call_id="studio_" + uuid.uuid4().hex, name=name,
                               arguments=json.dumps(args))
            else:
                answer = "Project checks passed." if ok else "Review the last project action."
                message["content"][0]["text"] = answer
        response = dict(
            id="resp_" + i,
            object="response",
            model=data.get("model"),
            status="completed",
            output=[message],
            usage=dict(input_tokens=8, output_tokens=9, total_tokens=17),
        )
        event(
            "response.created",
            response={**response, "status": "in_progress", "output": []},
        )
        if message["type"] == "function_call":
            event("response.output_item.added", output_index=0,
                  item={**message, "status": "in_progress", "arguments": ""})
            event("response.function_call_arguments.delta", output_index=0,
                  item_id=message["id"], delta=message["arguments"])
        else:
            event("response.output_item.added", output_index=0,
                  item={**message, "status": "in_progress", "content": []})
            event("response.output_text.delta", item_id=message["id"],
                  output_index=0, content_index=0, delta=answer)
        event("response.output_item.done", output_index=0, item=message)
        event("response.completed", response=response)


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 48261), Fixture)
    print("Serving local Android test fixture on 127.0.0.1:48261", flush=True)
    server.serve_forever()
