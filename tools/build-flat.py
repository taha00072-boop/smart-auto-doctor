#!/usr/bin/env python3
"""Builds the FLAT version of the app: every file at one level, no subfolders, for uploading from a phone.
Usage: python3 tools/build-flat.py [output_dir]   (default: ../smart-auto-doctor-flat next to the project folder)
The nested folder stays the canonical source. Not included: admin.html, tools/, docs/, dist/, README.md."""
import os, re, shutil, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.join(os.path.dirname(root), 'smart-auto-doctor-flat')
PAGES = ['index.html', 'license.html', 'privacy.html', 'manifest.json', 'sw.js', 'vercel.json']
def flat_name(rel):
    if rel.startswith('css/'): return rel[4:]
    if rel.startswith('icons/'): return rel[6:]
    if rel.startswith('js/data/'): return 'data-' + rel[8:]
    if rel.startswith('js/transports/'): return 'transport-' + rel[14:]
    if rel.startswith('js/'): return rel[3:]
    return rel
files = list(PAGES)
for d in ('css', 'icons', 'js'):
    for r, _, fs in os.walk(os.path.join(root, d)):
        for f in fs: files.append(os.path.relpath(os.path.join(r, f), root).replace(os.sep, '/'))
names = {}
for rel in files:
    n = flat_name(rel)
    if n in names: raise SystemExit('name clash: ' + n)
    names[n] = rel
if os.path.isdir(out): shutil.rmtree(out)
os.makedirs(out)
refs = sorted([r for r in files if r not in PAGES], key=len, reverse=True)
for n, rel in names.items():
    src = os.path.join(root, rel); dst = os.path.join(out, n)
    if rel.endswith(('.png',)): shutil.copyfile(src, dst); continue
    t = open(src, encoding='utf-8').read()
    for r in refs:
        t = t.replace(r, flat_name(r))
    open(dst, 'w', encoding='utf-8').write(t)
print('flat build:', len(names), 'files ->', out)
