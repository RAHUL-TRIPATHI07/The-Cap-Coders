#!/usr/bin/env python3
"""
Frontend Server for Trading Platform
Serves the frontend files via HTTP to avoid CORS issues with file:// URLs
"""

import http.server
import socketserver
import os
import webbrowser
from threading import Timer

# Configuration
PORT = 8080
DIRECTORY = "frontend"

class MyHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)
    
    def end_headers(self):
        # Add cache control headers to prevent caching during development
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate')
        return super().end_headers()

def open_browser():
    """Open the browser after a short delay"""
    webbrowser.open(f'http://localhost:{PORT}')

def main():
    # Change to the script's directory
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    
    with socketserver.TCPServer(("", PORT), MyHTTPRequestHandler) as httpd:
        print("=" * 60)
        print("🌐 Frontend Server Starting...")
        print(f"📁 Serving directory: {DIRECTORY}")
        print(f"🔗 Frontend URL: http://localhost:{PORT}")
        print("=" * 60)
        print("\nMake sure your backend is running on http://localhost:5000")
        print("Press Ctrl+C to stop the server\n")
        
        # Open browser after 1 second
        timer = Timer(1, open_browser)
        timer.daemon = True
        timer.start()
        
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n\n✋ Server stopped by user")
            return 0

if __name__ == "__main__":
    main()
