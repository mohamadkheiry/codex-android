"""Loopback-only test provider for the separate Android emulator fixture build."""

import json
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
        event(
            "response.output_item.added",
            output_index=0,
            item={**message, "status": "in_progress", "content": []},
        )
        event(
            "response.output_text.delta",
            item_id=message["id"],
            output_index=0,
            content_index=0,
            delta=answer,
        )
        event("response.output_item.done", output_index=0, item=message)
        event("response.completed", response=response)


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 48261), Fixture)
    print("Serving local Android test fixture on 127.0.0.1:48261", flush=True)
    server.serve_forever()
