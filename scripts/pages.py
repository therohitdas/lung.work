"""Generate crawlable guide and policy pages in the staged release, without a CMS."""
import hashlib
import json
import re
import sys
from html import escape, unescape
from pathlib import Path

root = Path(sys.argv[1])
base = 'https://lung.work'
date = '2026-12-29'
stamp = '<time datetime="2026-12-29">29 December 2026</time>'
guides = json.loads(Path('scripts/guides.json').read_text())
notes = json.loads(Path('app/notices.js').read_text().split('=', 1)[1])
paths = ['/', '/play/']
presets = [
    ('easy','Easy','1:00','4 in · 6 out'),
    ('box','Box','1:04','4 · 4 · 4 · 4'),
    ('478','4–7–8','1:16','4 in · 7 hold · 8 out'),
    ('grc','GRC','2:00','5 · 3 · 5 · 2'),
    ('even','Even','5:00','5 in · 5 out'),
    ('669','6–6–9','5:15','6 in · 6 hold · 9 out')
]
cover = 'guide-easy.png'
publisher = {'@type': 'Organization', 'name': 'lung.work', 'url': base + '/'}
game = {'@type': 'VideoGame', 'name': 'lung.work', 'url': base + '/play/',
        'image': base + '/media/' + cover, 'gamePlatform': ['Web browser', 'Android 12+'],
        'isAccessibleForFree': True, 'license': base + '/eula/',
        'description': 'A free gamified breathwork app with six breathing patterns, custom timers and daily flights with Kito.',
        'author': {'@type': 'Person', 'name': 'Rohit Das', 'url': 'https://x.com/therohitdas'}}
references = {
    'privacy': [('Cloudflare privacy policy', 'https://www.cloudflare.com/privacypolicy/'),
                ('Android permission list', 'https://github.com/therohitdas/lung.work/blob/main/android/AndroidManifest.xml')],
    'eula': [('Jersey font licence', '/play/assets/Jersey-LICENSE.txt'),
             ('Source and build instructions', 'https://github.com/therohitdas/lung.work')],
    'safety': [('NHS guide to gentle breathing', 'https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/'),
               ('When to stop a breathing exercise', 'https://asph.nhs.uk/relaxation-breathing-and-mindful-movement')]
}


def metadata(path, title, description, schema, image=cover):
    tags = {'og:title': title, 'og:description': description, 'og:url': base + path,
            'og:type': 'article' if schema['@type'] == 'Article' else 'website',
            'og:image': base + '/media/' + image, 'og:site_name': 'lung.work',
            'twitter:card': 'summary_large_image'}
    markup = ['<meta name="robots" content="max-image-preview:large">']
    for name, value in tags.items():
        attr = 'property' if name.startswith('og:') else 'name'
        markup.append(f'<meta {attr}="{name}" content="{escape(value)}">')
    data = json.dumps({'@context': 'https://schema.org', **schema}, ensure_ascii=False)
    markup.append('<script type="application/ld+json">' + data.replace('<', r'\u003c') + '</script>')
    return '\n  '.join(markup)


def cards(items):
    return ''.join(f"""<a href="/guides/{row['slug']}/">
      <img loading="lazy" width="368" height="170" src="/images/{Path(row['image']).stem}-thumb.webp" alt="">
      <span><strong>{escape(row['title'])}</strong><small>{escape(row['description'])}</small></span>
    </a>""" for row in items)


def page(path, title, desc, body, schema, image=cover):
    paths.append(path)
    directory = root / path.strip('/')
    directory.mkdir(parents=True, exist_ok=True)
    title += ' | lung.work'
    (directory / 'index.html').write_text(f"""<!doctype html>
<html lang="en"><head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{escape(title)}</title>
  <meta name="description" content="{escape(desc)}">
  <link rel="canonical" href="{base}{path}">
  <link rel="icon" href="/play/assets/fox.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/site.css">
  {metadata(path,title,desc,schema,image)}
</head><body class="page">
<header class="container">
  <a class="logo" href="/"><img src="/play/assets/fox.svg" width="42" height="42" alt=""><span>lung<i>.</i>work</span></a>
  <nav aria-label="Main"><a href="/guides/">Guides</a><a href="/play/">Play →</a></nav>
</header>
<main>{body}</main>
<footer><div class="container">
  <a class="logo" href="/">lung<i>.</i>work</a>
  <nav aria-label="More"><a href="/agents/">Agent skill</a><a href="/#source">Code</a><a href="/safety/">Safety</a><a href="/privacy/">Privacy</a><a href="/eula/">EULA</a><a href="https://x.com/therohitdas">@therohitdas</a></nav>
</div></footer>
</body></html>
""")


for path, schema in [('/', {'@type': 'WebSite', 'name': 'lung.work', 'url': base+'/', 'about': game}),
                     ('/play/', game)]:
    file = root / path.strip('/') / 'index.html'
    text = file.read_text()
    title = unescape(re.search('<title>(.+?)</title>', text)[1])
    desc = unescape(re.search('<meta name="description" content="([^"]+)"', text)[1])
    extra = metadata(path,title,desc,schema)
    if path == '/':
        patterns = ''.join(f'<a href="/play/?preset={key}"><strong>{label}</strong><small>{span}</small><span>{rhythm}</span></a>'
                           for key,label,span,rhythm in presets)
        text = text.replace('<!-- routine links -->',patterns).replace('<!-- guide links -->',cards(guides[:3])).replace('<!-- search metadata -->',extra)
    else:
        text = text.replace('</head>',extra+'\n</head>')
    file.write_text(text)

intro = 'Pick a breathing timer, follow a flight or set up the Android app. Each guide shows the controls you’ll see in the game.'
page('/guides/', 'Breathing timers and Android guides', intro,
     f'<div class="guides container"><h1>Breathing guides</h1><p>{intro}</p><div class="guide-list">{cards(guides)}</div></div>',
     {'@type': 'CollectionPage', 'name': 'Breathing guides', 'url': base + '/guides/'})

for row in guides:
    path = '/guides/' + row['slug'] + '/'
    title, desc, image = row['title'], row['description'], row['image']
    assert (root/'media'/image).is_file()
    lead, rest = row['body'].split('</p>',1)
    body = f"""<article class="prose">
    <p class="crumb"><a href="/">Home</a> / <a href="/guides/">Guides</a></p>
    <h1>{escape(title)}</h1><p class="byline">lung.work · {stamp} · Game guide</p>
    {lead}</p>
    <a href="{row['action']}" class="btn gold">{escape(row['cta'])}</a>
    <figure><img src="/images/{Path(image).stem}-shot.webp" width="1080" height="499" alt="{escape(row['caption'])}"><figcaption>{escape(row['caption'])}</figcaption></figure>
    {rest}
    <aside><h2>More from lung.work</h2><a href="/safety/">Breathing safety</a><a href="/guides/">See all guides</a></aside>
    </article>"""
    page(path,title,desc,body,{'@type':'Article','headline':title,'description':desc,'author':publisher,
         'image':base+'/media/'+image,'datePublished':date,'mainEntityOfPage':base+path},image)

previews = []
for key, label, duration, rhythm in presets:
    image = f'/images/preview-{key}.webp'
    url = f'{base}/play/?preset={key}'
    previews.append(f"""<div>
      <a class="preview-shot" href="{image}"><img loading="lazy" width="1688" height="780" src="{image}" alt="View the {label} flight preview screenshot"></a>
      <h3>{label} <small>{duration}</small></h3>
      <a class="preset-url" href="{url}">{url}</a>
    </div>""")

page('/agents/', 'Install the lung.work breathing game skill',
     'Install the lung.work skill so your assistant can offer a fun breathing game when you feel nervous, need a break or want a quiet flight before bed.',
     Path('site/agents.html').read_text().replace('<!-- preset previews -->', ''.join(previews)), {'@type':'WebPage','name':'lung.work agent skill','url':base+'/agents/'})

for slug,note in notes.items():
    title,desc = note['title'],note['description']
    body = f'<article class="prose"><p class="crumb"><a href="/">Home</a> / Beta</p><h1>{title}</h1><p class="byline">Effective {stamp} · Rohit Das</p>'
    for heading, text in note['sections']:
        body += f'<h2>{escape(heading)}</h2><p>{escape(text)}</p>\n'
    body += '<aside><h2>Related links</h2>'
    for label,link in references[slug]:
        body += f'<a href="{link}">{label}</a>'
    body += '<a href="https://x.com/therohitdas">Contact @therohitdas on X</a></aside></article>'
    page('/'+slug+'/',title,desc,body,{'@type':'WebPage','name':title,'url':base+'/'+slug+'/'})

assert len(paths)==len(set(paths))
urls = ''.join(f'  <url><loc>{base}{path}</loc></url>\n' for path in paths)
(root/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls+'</urlset>\n')
(root/'robots.txt').write_text('User-agent: *\nAllow: /\n\nSitemap: '+base+'/sitemap.xml\n')

# A browser may still have the previous release's scripts and styles in its
# cache. Keep the cache useful, but bind each HTML page to its own asset bytes.
def version_asset(match):
    url = match['url']
    target = root/url[1:] if url.startswith('/') else html.parent/url
    version = hashlib.sha256(target.read_bytes()).hexdigest()[:12]
    return f'{match["attr"]}="{url}?v={version}"'


for html in root.rglob('index.html'):
    html.write_text(re.sub(r'(?P<attr>href|src)="(?P<url>[./\w-]+\.(?:js|css))"',
                           version_asset, html.read_text()))
