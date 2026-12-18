#!/usr/bin/env python3
"""Starts a small local web server (no internet needed) and opens the game in your browser.

    python run_game.py

Press Ctrl+C in this window to stop the server.
"""
import functools
import http.server
import os
import socketserver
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
    def log_message(self, *args):
        pass


def main():
    if not os.path.exists(os.path.join(ROOT, 'vendor', 'three', 'three.module.js')):
        print('WARNING: vendor/three/three.module.js is missing. Run  python setup_offline.py  once (with internet).')
        print('אזהרה: חסר קובץ Three.js. הריצו פעם אחת (עם אינטרנט):  python setup_offline.py\n')
    handler = functools.partial(QuietHandler, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    for port in range(START_PORT, START_PORT + 20):
        try:
            server = socketserver.TCPServer(('127.0.0.1', port), handler)
            break
        except OSError:
            continue
    else:
        raise SystemExit('No free port found (8000-8019).')
    url = 'http://localhost:%d' % port
    print('King of Pitia is running at', url, '  (Ctrl+C to stop)')
    threading.Timer(.8, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\nStopped.')
    finally:
        server.server_close()


if __name__ == '__main__':
    main()
