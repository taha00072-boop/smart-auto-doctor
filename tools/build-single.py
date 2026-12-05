#!/usr/bin/env python3
"""Builds dist/single-file.html: one self-contained file (no service worker, no manifest, no external requests)."""
import re, os
import sys
root = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out_dir = os.path.abspath(sys.argv[2]) if len(sys.argv) > 2 else os.path.join(root, 'dist')
h = open(os.path.join(root, 'index.html'), encoding='utf-8').read()
rd = lambda p: open(os.path.join(root, p), encoding='utf-8').read()
h = re.sub(r'<link[^>]*rel="manifest"[^>]*>\s*', '', h)
h = re.sub(r'<link[^>]*rel="(?:apple-touch-icon|icon)"[^>]*>\s*', '', h)
h = re.sub(r'<link rel="stylesheet" href="([^"]+)">', lambda m: '<style>\n' + rd(m.group(1)) + '\n</style>', h)
h = re.sub(r'<script src="([^"]+)"></script>', lambda m: '<script>\n' + rd(m.group(1)).replace('</script', '<\\/script') + '\n</script>', h)
h = re.sub(r'<a class="btn" href="admin.html"[^>]*>.*?</a>', '', h)
h = re.sub(r'<p><a class="lic-page-link"[^>]*>.*?</a></p>', '', h)
h = h.replace("<title>", "<!-- Single-file preview build: no offline cache, no install. Use the full folder for the PWA. -->\n<title>", 1)
os.makedirs(out_dir, exist_ok=True)
open(os.path.join(out_dir, 'single-file.html'), 'w', encoding='utf-8').write(h)
print(len(h.encode('utf-8')))
