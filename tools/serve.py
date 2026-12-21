"""Serve only the static site on loopback with no external dependencies."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import time
import webbrowser

DOCS = Path(__file__).resolve().parents[1] / "docs"


class Reader(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      ".js": "text/javascript", ".svg": "image/svg+xml"}

    def list_directory(self, path):
        self.send_error(404)

    def log_message(self, fmt, *args):
        # Do not print a reader's match selections to the console.
        pass

    def do_GET(self):
        self.server.last_read = time.monotonic()
        super().do_GET()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--no-browser", action="store_true")
    parser.add_argument("--idle", type=int, default=0, help="Stop after N idle minutes (default: until Ctrl+C)")
    args = parser.parse_args()
    for name in ("index.html", "data/index.js", "data/matches", "app.js", "read.js"):
        if not (DOCS / name).exists():
            raise SystemExit(f"Missing {name}. Extract the full project and try again.")

    handler = partial(Reader, directory=str(DOCS))
    for port in (8765, 0):
        try:
            server = ThreadingHTTPServer(("127.0.0.1", port), handler)
            break
        except OSError:
            if not port:
                raise
    with server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"Bianlu   {url}\nKeep this window open. Press Ctrl+C to stop.", flush=True)
        if not args.no_browser:
            try:
                if os.name == "nt":
                    os.startfile(url)
                else:
                    webbrowser.open(url)
            except OSError:
                print("Open the address above in your browser.")
        try:
            if args.idle > 0:
                server.timeout = 5
                server.last_read = time.monotonic()
                while time.monotonic() - server.last_read < 60 * args.idle:
                    server.handle_request()
            else:
                server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
