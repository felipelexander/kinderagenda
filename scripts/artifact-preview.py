# Usage: npm run build && python3 -I scripts/artifact-preview.py dist <out-dir>
# Copies the Astro build to an artifact folder with relative links (.html), main page stripped of its skeleton.
import os, re, shutil, sys
src, dst = sys.argv[1], sys.argv[2]
shutil.rmtree(dst, ignore_errors=True)
pages = []
for root, _, files in os.walk(src):
    for f in files:
        rel = os.path.relpath(os.path.join(root, f), src)
        out = os.path.join(dst, rel); os.makedirs(os.path.dirname(out), exist_ok=True)
        if not f.endswith('.html'):
            if rel.startswith('_astro/'):
                out = os.path.join(dst, 'assets', f); os.makedirs(os.path.dirname(out), exist_ok=True)
            shutil.copy(os.path.join(root, f), out); continue
        html = open(os.path.join(root, f), encoding='utf-8').read()
        depth = rel.count('/')
        pre = '../' * depth
        def fix(m):
            path = m.group(2)
            target = 'index.html' if path == '/' else path.lstrip('/') + '.html'
            return f'{m.group(1)}="{pre}{target}"'
        html = re.sub(r'(<a[^>]*?\bhref)="(/[^"#]*)"', fix, html)
        html = html.replace('url(/_astro/', f'url({pre}assets/')  # Schriften relativ; '_' ist im Artifact reserviert
        if rel == 'index.html':
            html = re.sub(r'<!DOCTYPE html>|<!doctype html>', '', html, flags=re.I)
            html = re.sub(r'</?(html|head|body)\b[^>]*>', '', html)
            html = re.sub(r'<title>.*?</title>', '<title>Kinderagenda Vorschau</title>', html, count=1)
        open(out, 'w', encoding='utf-8').write(html)
        pages.append(rel)
print(len(pages), 'pages')
