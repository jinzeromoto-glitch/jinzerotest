import json, hashlib, re
from pathlib import Path
from html import escape
import qrcode
from PIL import Image, ImageOps

base = 'https://jinzeromoto-glitch.github.io/jinzerotest/'
db = json.loads(Path('studio.json').read_text())
works = {w['id']: w for w in db['works']}
assert len(works) == len(db['works'])
for group in [db['selected'], *(p['ids'] for p in db['portfolios'])]:
    assert group and set(group) <= works.keys()

def page(key, title, description, work, content):
    prefix = '../' if key else './'
    script_version = 'portfolio22' if key else 'statement2026q4r2'
    url = base + key
    image = base + work['src']
    Path(key, 'index.html').write_text(f"""<!doctype html>
<html lang="ko"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<base href="{prefix}">
<title>{escape(title)}</title>
<link rel="canonical" href="{url}">
<meta name="description" content="{escape(description)}">
<meta property="og:type" content="website">
<meta property="og:title" content="{escape(title)}">
<meta property="og:description" content="{escape(description)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{image}">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="style.css">
<script defer src="studio.js?v={script_version}"></script></head>
<body data-id="{key.rstrip('/')}"><header></header><main>{content}</main><dialog></dialog></body></html>
""")

links = []
for i, w in works.items():
    assert re.fullmatch('HJ-[0-9]+', i) and w['en']
    path = Path(w['src'])
    assert path.parent == Path('originals')
    if w.get('sha256'):
        assert hashlib.sha256(path.read_bytes()).hexdigest() == w['sha256']
    Path(i).mkdir(exist_ok=True)
    with Image.open(path) as raw:
        im = ImageOps.exif_transpose(raw)
        im.thumbnail((560, 640))
        im.save(i+'/thumb.webp', lossless=True, icc_profile=im.info.get('icc_profile', b''))
    qrcode.make(base+i+'/').save(i+'/qr.png')
    name = escape((w.get('ko','')+' '+w['en']).strip())
    links.append(f'<p><a href="{i}/">{name}</a></p>')
    page(i+'/', (w.get('ko','')+' '+w['en']).strip()+' — HEO JINYOUNG', w['cap'], w,
         f'<h1>{name}</h1><img src="{escape(w["src"])}" alt="{name}"><p>{escape(w["cap"])}</p>')
page('', '허진영 HEO JINYOUNG — Paintings', '허진영 회화 작품 아카이브 · Selected Works & Artist Statement',
     works[db['selected'][0]], '<h1>HEO JINYOUNG</h1>'+''.join(links))
