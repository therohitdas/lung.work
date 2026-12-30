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
# Turn one preset definition into the same timing, deep link and art everywhere.
routines = json.loads(Path('scripts/routines.json').read_text())
compare = json.loads(Path('scripts/compare.json').read_text())
breaks = json.loads(Path('scripts/breaks.json').read_text())
by_key = {r['preset']:r for r in routines}
assert len(by_key)==len(presets)==len(routines)
phases = {'easy':(4,0,6,0,6), 'box':(4,4,4,4,4), '478':(4,7,8,0,4),
          'grc':(5,3,5,2,8), 'even':(5,0,5,0,30), '669':(6,6,9,0,15)}
for key, name, duration, rhythm in presets:
    timing = phases[key]
    seconds = sum(timing[:4])*timing[4]
    assert duration == f'{seconds//60}:{seconds%60:02}'
    by_key[key].update(image='flight-'+key+'.webp', action='/play/?preset='+key,
                       cta=f'Play {name} · {duration}', label=name, duration=duration,
                       caption=f'{timing[4]} rounds · {sum(timing[:4])} seconds per round · Adjust before you start')
compare.update(image='flight-easy.webp',caption='Easy has two cues. Follow Kito up as you breathe in and down as you breathe out.',
               action='/play/?preset=easy',cta='Play Easy · 1:00')
guides = [compare,*breaks,*[by_key[key] for key,*_ in presets],*guides]
assert len({r['slug'] for r in guides})==len(guides)
for guide in guides:
    img=Path(guide['image'])
    if 'lead' not in guide:
        first, guide['body']=guide['body'].split('</p>',1)
        guide['lead_html']=first[3:]
    else:
        guide['lead_html']=escape(guide['lead'])
    guide['shot']=img.name if img.suffix=='.webp' else img.stem+'-shot.webp'
    guide['thumb']=img.name if img.suffix=='.webp' else img.stem+'-thumb.webp'
    assert (root/'images'/guide['shot']).is_file()
    assert (root/'images'/guide['thumb']).is_file()

today = '2026-12-30'
new_stamp = '<time datetime="2026-12-30">30 December 2026</time>'

cover = 'guide-easy.png'
publisher = {'@type': 'Organization', 'name': 'lung.work', 'url': base + '/'}
game = {'@type': 'VideoGame', 'name': 'lung.work', 'url': base + '/play/',
        'image': base + '/media/' + cover, 'gamePlatform': ['Web browser', 'Android 12+'],
        'isAccessibleForFree': True, 'license': base + '/eula/',
        'description': 'A free gamified breathwork app with six breathing patterns, custom timers and daily flights with Kito.',
        'author': {'@type': 'Person', 'name': 'Rohit Das', 'url': 'https://x.com/therohitdas'}}
references = {
    'privacy': [('How Cloudflare Web Analytics works', 'https://developers.cloudflare.com/web-analytics/faq/'),
                ('Cloudflare privacy policy', 'https://www.cloudflare.com/privacypolicy/'),
                ('Android permission list', 'https://github.com/therohitdas/lung.work/blob/main/android/AndroidManifest.xml')],
    'eula': [('Jersey font licence', '/play/assets/Jersey-LICENSE.txt'),
             ('Source and build instructions', 'https://github.com/therohitdas/lung.work')],
    'safety': [('NHS guide to gentle breathing', 'https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/'),
               ('When to stop a breathing exercise', 'https://asph.nhs.uk/relaxation-breathing-and-mindful-movement')]
}


def image_url(image):
    return base+('/images/' if image.endswith('.webp') else '/media/')+image


def metadata(path, title, description, schema, image=cover):
    tags = {'og:title': title, 'og:description': description, 'og:url': base + path,
            'og:type': 'article' if schema['@type'] == 'Article' else 'website',
            'og:image': image_url(image), 'og:site_name': 'lung.work',
            'twitter:card': 'summary_large_image'}
    markup = ['<meta name="robots" content="max-image-preview:large">']
    for name, value in tags.items():
        attr = 'property' if name.startswith('og:') else 'name'
        markup.append(f'<meta {attr}="{name}" content="{escape(value)}">')
    data = json.dumps({'@context': 'https://schema.org', **schema}, ensure_ascii=False)
    markup.append('<script type="application/ld+json">' + data.replace('<', r'\u003c') + '</script>')
    if path.startswith('/guides/') or path in ['/', '/agents/', '/play/']:
        markup.append('<script defer src="/webmcp.js"></script>')
    return '\n  '.join(markup)


def cards(items):
    return ''.join(f"""<a href="/guides/{row['slug']}/">
      <img loading="lazy" width="368" height="170" src="/images/{row['thumb']}" alt="">
      <span><strong>{escape(row['title'])}</strong><small>{escape(row['description'])}</small></span>
    </a>""" for row in items)


def page(path, title, desc, body, schema, image=cover):
    paths.append(path)
    is_box = path == guide_link(by_key['box'])
    box_style = ('<link rel="stylesheet" href="/box.css">\n  '
                 '<link rel="preload" as="image" href="/images/flight-box.webp" fetchpriority="high">\n  ') if is_box else ''
    play_href = '#flight' if is_box else '/play/'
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
  <link rel="preload" href="/play/assets/title.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/site.css">
  {box_style}{metadata(path,title,desc,schema,image)}
</head><body class="page">
<header class="container">
  <a class="logo" href="/"><img src="/play/assets/fox.svg" width="42" height="42" alt=""><span>lung<i>.</i>work</span></a>
  <nav aria-label="Main"><a href="/guides/">Guides</a><a href="{play_href}">Play →</a></nav>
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

def guide_link(row):
    return f'/guides/{row["slug"]}/'


def compare_table():
    rows = []
    for key,name,duration,_ in presets:
        times=phases[key]
        rhythm=' / '.join(map(str,times[:4]))
        rows.append(f"""<tr><th scope="row"><a href="{guide_link(by_key[key])}">{name}</a></th>
          <td>{rhythm}</td><td>{times[4]}</td><td><a href="/play/?preset={key}" aria-label="Play {name} for {duration}">▶ {duration}</a></td></tr>""")
    return f"""<h2>How long does each breathing exercise take?</h2>
      <table class="timing-table"><caption>Seconds per phase follow the order in, hold, out, rest. Zero skips a pause. Select a name for the guide or a time to play. The countdown adds three seconds.</caption>
      <thead><tr><th scope="col">Guide</th><th scope="col">Phases</th><th scope="col">Rounds</th><th scope="col">Play</th></tr></thead>
      <tbody>{''.join(rows)}</tbody></table>
      <h2>Where should I start?</h2>
      <p>For <a href="/guides/breathing-for-stress/">a short break before a call</a>, Easy has just two cues. For a longer session without holds, Even lasts five minutes. At bedtime you can <a href="/guides/breathing-before-sleep/">try a muted flight in red night mode</a>.</p>"""


intro = 'Compare the six patterns or choose a flight by how much time you have. Every guide opens the matching game or timer directly in your browser.'
sections = [('Choose a breathing exercise',guides[:3]),('Six guided breathing timers',guides[3:9]),('Custom timers and Android',guides[9:])]
shelves = ''.join(f'<section><h2>{name}</h2><div class="guide-list">{cards(items)}</div></section>' for name,items in sections)
page('/guides/', 'Breathing exercises, timers and research', intro,
     f'<div class="guides container library"><h1>Breathing guides</h1><p>{intro}</p>{shelves}</div>',
     {'@type':'CollectionPage', 'name':'Breathing guides','url':base+'/guides/',
      'mainEntity':{'@type':'ItemList','itemListElement':[{'@type':'ListItem','position':i,'url':base+guide_link(g)}
                                                        for i,g in enumerate(guides,1)]}})

for row in guides:
    path=guide_link(row)
    title,desc,image=row['title'],row['description'],row['image']
    key=row.get('preset')
    timing=''
    if key:
        steps=''.join(f'<li>{phase}<strong>{seconds}s</strong></li>' for phase,seconds in
                      zip(['Inhale','Hold','Exhale','Rest'],phases[key]) if seconds)
        timing=f'<ol class="breath-steps" aria-label="One round">{steps}</ol>'
    table=compare_table() if row is compare else ''
    special=row in breaks or row is compare or key
    stamp_text=new_stamp if special else stamp
    published=date if row['slug'] in ('one-minute-breathing','box-breathing-timer','breathing-patterns') or not special else today
    if row is compare:
        related=['one-minute-breathing','box-breathing-timer','equal-breathing-timer']
    else:
        related=['breathing-patterns','breathing-for-stress','breathing-before-sleep']
    also=''.join(f'<a href="{guide_link(g)}">{escape(g["title"])}</a>' for g in guides if g['slug'] in related and g is not row)
    visual=f'<img src="/images/{row["shot"]}" width="1688" height="780" alt="{escape(title)} in lung.work" fetchpriority="high">'
    if image.startswith('flight-'):
        seconds=sum(phases[key or 'easy'][:4])
        clip='/media/'+Path(image).stem+'.mp4'
        assert (root/clip[1:]).stat().st_size > 1000
        clip_title='One round of '+('Easy in night mode' if image=='flight-night.webp' else row.get('label','Easy'))+' with Kito'
        if key=='box':
            clip_title='Box breathing exercise (4-4-4-4) with Kito'
        visual=f'''<div class="round-preview">
            <video controls muted playsinline preload="none" poster="/images/{image}" width="844" height="390" aria-label="{clip_title}" src="{clip}"></video>
            <button type="button" hidden><span><b aria-hidden="true">▶</b> Watch a round · {seconds}s</span></button>
          </div><script defer src="/guide-video.js"></script>'''
    if row.get('template'):
        body=Path(row['template']).read_text().replace('<!-- game clip -->',visual)
        title=row['search_title']
        desc=row['search_description']
    else:
        body=f"""<article class="flight-guide">
      <div class="guide-top">
        <p class="crumb"><a href="/">Home</a> / <a href="/guides/">Breathing guides</a></p>
        <div class="guide-hero">
          <div><h1>{escape(title)}</h1>
            <p>{row['lead_html']}</p>
            <a href="{escape(row['action'])}" class="btn gold"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 1v14l11-7z"/></svg>{escape(row['cta'])}</a>
          </div>
          <figure>{visual}
          <figcaption>{escape(row['caption'])}</figcaption></figure>
        </div>
        {timing}
      </div>
      <div class="prose reading">
        <p class="byline">lung.work · {stamp_text}</p>
        {table}{row['body']}
        <aside><h2>More breathing guides</h2>{also}<a href="/safety/">Breathing safety</a><a href="/guides/">All guides</a></aside>
      </div>
    </article>"""
    references_in_body=list(dict.fromkeys(re.findall(r'href="(https://[^"]+)"',body)))
    schema={'@type':'Article','headline':title,'description':desc,'author':publisher,'publisher':publisher,
            'image':image_url(image),'datePublished':published,'dateModified':today,
            'mainEntityOfPage':base+path,'inLanguage':'en','isAccessibleForFree':True,
            'about':{'@type':'VideoGame','name':'lung.work','url':base+'/play/'}}
    if image.startswith('flight-'):
        schema['video']={'@type':'VideoObject','name':clip_title,'description':row['caption'],
                         'thumbnailUrl':image_url(image),'contentUrl':base+clip,
                         'uploadDate':today,'duration':f'PT{seconds}S'}
    if key=='box':
        schema['about']=[{'@type':'Thing','name':'Box breathing','alternateName':['Square breathing','4-4-4-4 breathing']},schema['about']]
        schema['video']['description']='Follow Kito through 1 round of square breathing. Breathe in, hold, breathe out and rest for 4 seconds each.'
    if references_in_body:
        schema['citation']=references_in_body
    page(path,title,desc,body,schema,image)

previews = []
for key, label, duration, rhythm in presets:
    image = f'/images/flight-{key}.webp'
    url = f'{base}/play/?preset={key}'
    previews.append(f"""<div>
      <a class="preview-shot" href="{image}"><img loading="lazy" width="1080" height="499" src="{image}" alt="View Kito in flight during {label}"></a>
      <h3>{label} <small>{duration}</small></h3>
      <a class="preset-url" href="{url}">{url}</a>
      <div class="flight-extras"><a href="{guide_link(by_key[key])}">Watch a round</a><a href="/images/preview-{key}.webp">See setup</a></div>
    </div>""")

page('/agents/', 'Install the lung.work breathing game skill',
     'Install the lung.work skill so your assistant can offer a fun breathing game when you feel nervous, need a break or want a quiet flight before bed.',
     Path('site/agents.html').read_text().replace('<!-- preset previews -->', ''.join(previews)), {'@type':'WebPage','name':'lung.work agent skill','url':base+'/agents/'})

for slug,note in notes.items():
    title,desc = note['title'],note['description']
    effective=new_stamp if slug=='privacy' else stamp
    body = f'<article class="prose"><p class="crumb"><a href="/">Home</a> / Beta</p><h1>{title}</h1><p class="byline">Effective {effective} · Rohit Das</p>'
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
