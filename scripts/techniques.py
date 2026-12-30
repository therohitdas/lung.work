"""Render the five non-square timer pages. All timing math uses the game preset order."""
from html import escape
from pathlib import Path
from string import Template
import json

LABELS = ['Inhale', 'Hold', 'Exhale', 'Rest']


def clock(seconds):
    return f'{seconds//60}:{seconds%60:02}'


def counter(key, label, value, minimum=0):
    count = key == 'rounds'
    unit = 'one round' if count else 'half a second'
    def button(direction, action, sign):
        return f'<button data-change="{direction}" aria-label="{action} {label.lower()} by {unit}">{sign}</button>'
    return f"""<div><label for="{key}">{label}</label>
    <div class="box-step">{button(-1,'Decrease','−')}
    <input id="{key}" type="number" inputmode="{'numeric' if count else 'decimal'}" min="{minimum}" max="{100 if count else 30}" step="{1 if count else 0.5}" required value="{value}">
    {button(1,'Increase','+')}</div></div>"""


def rehearsal(times):
    # Horizontal distance represents elapsed time. A flat segment means a pause.
    seconds = sum(times)
    elapsed = 0
    points = ['16,104']
    for length,y in zip(times,[16,16,104,104]):
        elapsed += length
        if length:
            points.append(f'{16+212*elapsed/seconds:.2f},{y}')
    return f"""<div class="box-demo path-demo" hidden>
      <div class="box-track">
        <svg viewBox="0 0 244 120" aria-hidden="true">
          <polyline points="{' '.join(points)}" fill="none" stroke="#80ffdd" stroke-width="3" stroke-dasharray="5 4"/>
          <image id="box-fox" href="/play/assets/fox.svg" width="32" height="32" x="0" y="88"/>
        </svg>
        <div><span id="box-cue" aria-live="polite">One round</span><b id="box-count">{seconds}s</b></div>
      </div>
      <button id="box-follow">▶ Follow Kito</button>
    </div>"""


def technique_page(row, visual, patterns, stamp):
    key = row['preset']
    times = patterns[key]['times']
    seconds = sum(times)
    rounds = patterns[key]['rounds']
    buttons = []
    cards = []
    for count, label in row['sessions']:
        duration = clock(count * seconds)
        buttons.append(f'<button data-count="{count}">{duration}</button>')
        cards.append(f"""<a data-flight href="/play/?preset={key}&amp;rounds={count}"><strong>{escape(label)}</strong>
          <span>{count} {'round' if count==1 else 'rounds'}</span><b>{duration}</b></a>""")
    rhythm = ''.join(f'<li>{label} <b>{str(t)+"s" if t else "Off"}</b></li>' for label,t in zip(LABELS,times))
    fields = ''.join(counter(name.lower(),name,t,0 if i%2 else 0.5) for i,(name,t) in enumerate(zip(LABELS,times)))
    story = Template(Path(f'site/techniques/{key}.html').read_text()).substitute(
        lesson=rehearsal(times),timers='<div class="box-choices">'+''.join(cards)+'</div>')
    story,questions = story.split('<!-- questions -->')
    nav = ''.join(f'<a href="#{anchor}">{escape(label)}</a>' for anchor,label in row['sections'].items())
    return Template(Path('site/techniques/timer.html').read_text()).substitute(
        title=escape(row['heading']), accent=escape(row['accent']), lead=escape(row['lead']),
        visual=visual, caption=escape(row['video_description']), key=key,
        patterns=escape(json.dumps(patterns,separators=(',',':'))), fields=fields,
        rounds=counter('rounds','Rounds',rounds,1), buttons=''.join(buttons),
        rhythm=rhythm, label=escape(row['label']), duration=row['duration'],
        status=f'{rounds} rounds · {seconds} seconds each · {row["duration"]} total',
        nav=nav,story=story,questions=questions,stamp=stamp)
