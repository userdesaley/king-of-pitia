#!/usr/bin/env python3
"""Starts a small local web server (no internet needed) and opens the game in your browser.

    python run_game.py

Press Ctrl+C in this window to stop the server.
"""
import functools
import http.server
import os
import socketserver
import sys
import threading
import webbrowser

ROOT = os.path.dirname(os.path.abspath(__file__))
START_PORT = 8000

# Some Windows setups map .js to the wrong type, which makes the browser refuse ES modules. Set the types explicitly.
http.server.SimpleHTTPRequestHandler.extensions_map.update({
    '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html',
    '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.json': 'application/json',
})


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'  # lets the browser reuse a connection for several files

    def end_headers(self):
        # Without this the browser can mix old cached files with new ones after the game is updated.
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def log_message(self, *args):
        pass


class GameServer(socketserver.ThreadingTCPServer):
    # Browsers ask for many files at once. The default waiting line of 5 makes Windows refuse some of them, and then the
    # game never starts.
    request_queue_size = 128
    daemon_threads = True
    allow_reuse_address = os.name != 'nt'  # on Windows this would let two servers share one port


def main():
    handler = functools.partial(QuietHandler, directory=ROOT)
    for port in range(START_PORT, START_PORT + 20):
        try:
            server = GameServer(('127.0.0.1', port), handler)
            break
        except OSError:
            continue
    else:
        raise SystemExit('No free port found (8000-8019).')
    url = 'http://localhost:%d' % port
    print('King of Pitia is running at', url, '  (Ctrl+C to stop)')
    if '--no-browser' not in sys.argv:
        threading.Timer(.8, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\nStopped.')
    finally:
        server.server_close()


if __name__ == '__main__':
    main()
