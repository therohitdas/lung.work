// This panel builds regular /play/ links. Only the game reads player settings.
;(() => {
  const get = id => document.getElementById(id)
  const pace = get('setup').querySelector('input#pace'), rounds = get('rounds'), holds = get('holds')
  const mute = get('muted'), night = get('night'), play = get('box-play')
  const copy = get('box-copy'), status = get('box-status')
  const minutes = document.querySelectorAll('[data-min]')
  const increments = document.querySelectorAll('[data-change]')
  const {preset='box',patterns} = get('setup').dataset
  const library = patterns ? JSON.parse(patterns) : {
    box:{times:[4,4,4,4],label:'Box'}, even:{times:[5,0,5,0],label:'Even'}
  }
  const phaseNames = ['inhale','hold','exhale','rest']
  const fields = pace ? [pace] : phaseNames.map(get)
  const options = [...fields, rounds, holds, mute, night].filter(Boolean)
  const times = () => {
    if (!pace) return fields.map(el=>el.valueAsNumber)
    const side = pace.valueAsNumber, pause = holds.checked ? side : 0
    return [side,pause,side,pause]
  }
  const sum = values => values.reduce((a,b)=>a+b,0)
  const period = () => sum(times())
  const clock = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0') + (seconds % 1 ? '.5' : '')
  const durations = document.querySelectorAll('[data-count]')
  const edit = get('edit-time')
  if (edit) {
    edit.addEventListener('click', () => {
      if (!get('parts').hidden && fields.some(el=>!el.validity.valid)) {
        fields.find(el=>!el.validity.valid).reportValidity()
        return
      }
      const open = get('parts').hidden
      get('parts').hidden = !open
      edit.setAttribute('aria-expanded',String(open))
      edit.textContent = open ? 'Done' : 'Edit timing'
    })
    for (const link of document.querySelectorAll('[data-edit]')) link.addEventListener('click', () => {
      if (get('parts').hidden) edit.click()
    })
    get('reset-time').addEventListener('click', () => {
      for (const el of [...fields, rounds]) el.value = el.defaultValue
      mute.checked = night.checked = false
      sync()
    })
    for (const button of durations) button.addEventListener('click', () => {
      rounds.value = button.dataset.count
      sync()
    })
  }
  // At a tie prefer the shorter session. Never silently substitute a partial round.
  const nearest = mins => Math.max(1, Math.ceil(mins * 60 / period() - 0.5))
  const video = document.querySelector('.round-preview video')
  const watch = document.querySelector('.round-preview button')
  const caption = document.querySelector('.box-deck figcaption')
  const initialCaption = caption.textContent
  function showExample(values, match) {
    // Use an actual recorded round. Label it as an example whenever the player differs.
    let key = match
    if (!key && values.every(v=>v===values[0]) && [3,5].includes(values[0])) key = 'box'+values[0]
    const custom = !key
    if (custom) key = pace && !holds.checked ? 'even' : preset
    const recording = library[key]?.times || values
    const name = recording.filter(Boolean).join('–')
    const duration = sum(recording)
    if (night.checked && key==='box') key = 'box-night'
    if (night.checked && key==='easy') key = 'night'
    const exampleOnly = custom || (night.checked && !key.endsWith('night'))
    const src = '/media/flight-' + key + '.mp4'
    if (video.getAttribute('src') !== src) {
      video.pause()
      video.controls = false
      video.poster = '/images/flight-' + key + '.webp'
      video.src = src
      video.load()
      watch.hidden = false
    }
    video.setAttribute('aria-label','Kito demonstrating one ' + name + ' round')
    watch.querySelector('span').lastChild.textContent = (exampleOnly ? ' Example ' : ' Watch ') + name + ' · ' + duration + 's'
    caption.textContent = exampleOnly ? 'This clip shows ' + name + '. Play opens your chosen settings.' :
      match === preset ? initialCaption : 'Follow Kito the flying fox through a ' + name + ' round. Breathe in as he climbs and out as he glides.'
  }
  // Keep the existing no-script flight links. Add a separate path straight to the game
  // when tapping the card itself would load the timing into the editor.
  for (const edit of document.querySelectorAll('.box-choices [data-flight], .box-picks [data-flight]')) {
    const card = document.createElement('div')
    card.className = 'timer-card'
    const name = Array.from(edit.childNodes, node => node.textContent.trim()).filter(Boolean).join(' ')
    edit.setAttribute('aria-description', 'Adjust this timing above')
    const launch = document.createElement('a')
    launch.href = edit.href
    launch.className = 'timer-play'
    launch.textContent = 'Play'
    launch.setAttribute('aria-label', 'Play ' + name)
    edit.replaceWith(card)
    card.append(edit, launch)
  }
  // Rebuild from the original targets so a muted preset stays muted when Mute is off.
  const shortcuts = Array.from(document.querySelectorAll('.timer-play, #alternatives .box-picks > a[href^="/play/?"]'),
    link => [link, link.href])
  function sync() {
    for (const [link, target] of shortcuts) {
      const url = new URL(target)
      if (night.checked) url.searchParams.set('night', '1')
      if (mute.checked) url.searchParams.set('mute', '1')
      link.href = url.href
    }
    const values = times(), count = rounds.valueAsNumber
    const valid = fields.map(input => {
      const ok = input.validity.valid
      input.setAttribute('aria-invalid', String(!ok))
      return ok
    })
    const timingOK = valid.every(Boolean)
    rounds.setAttribute('aria-invalid',String(!rounds.validity.valid))
    if (pace) document.querySelector('label[for=pace]').textContent = holds.checked ? 'Seconds per side' : 'Seconds in & out'
    for (const button of increments) {
      const input = button.parentElement.querySelector('input')
      button.disabled = input.validity.valid && input.valueAsNumber === Number(button.dataset.change === '1' ? input.max : input.min)
    }
    for (const button of minutes) {
      const n = nearest(Number(button.dataset.min))
      button.disabled = !timingOK || n > Number(rounds.max)
      button.setAttribute('aria-pressed', String(!button.disabled && n === count))
    }
    for (const button of durations) {
      const n = Number(button.dataset.count)
      button.disabled = !timingOK
      button.textContent = timingOK ? clock(period()*n) : '—'
      button.classList.toggle('long',button.textContent.length>5)
      button.setAttribute('aria-pressed',String(timingOK && n===count))
      button.setAttribute('aria-label',button.textContent+' · '+n+(n===1?' round':' rounds'))
    }
    const ok = timingOK && rounds.validity.valid
    const label = play.querySelector('span')
    document.querySelectorAll('.box-phases b').forEach((node, index) => {
      node.textContent = !timingOK ? '—' : values[index] ? values[index] + 's' : 'Off'
    })
    copy.disabled = !ok
    if (!ok) {
      play.removeAttribute('href')
      document.querySelector('header nav a:last-child').setAttribute('href','#setup')
      play.setAttribute('aria-disabled','true')
      label.textContent = 'Check timing'
      status.textContent = !timingOK ? 'Use 0.5 to 30 seconds in half-second steps.' : 'Choose 1 to 100 whole rounds.'
      return
    }
    const match = Object.keys(library).find(key=>library[key].times.every((v,i)=>v===values[i]))
    showExample(values,match)
    if (pace) {
      const [evenLink, boxLink] = document.querySelectorAll('.box-toggle a')
      evenLink.hidden = !holds.checked && values[0] === 5
      boxLink.hidden = holds.checked && values[0] === 4 && count === 4
    }
    const name = library[match]?.label || (pace ? (holds.checked ? 'Box' : 'Even') : 'Custom')
    const query = new URLSearchParams()
    if (match) query.set('preset',match)
    else phaseNames.forEach((key,i)=>query.set(key,values[i]))
    query.set('rounds',count)
    if (mute.checked) query.set('mute','1')
    if (night.checked) query.set('night','1')
    play.setAttribute('href','/play/?' + query)
    document.querySelector('header nav a:last-child').setAttribute('href',play.getAttribute('href'))
    play.removeAttribute('aria-disabled')
    const duration = clock(period() * count)
    label.textContent = 'Play ' + name + ' · ' + duration
    status.textContent = count + (count === 1 ? ' round' : ' rounds') + ' × ' + period() + 's = ' + duration +
      ' · Plus 3s countdown'
  }
  for (const el of options) el.addEventListener('input', sync)
  for (const button of increments) button.addEventListener('click', () => {
    const field = button.parentElement.querySelector('input')
    if (button.dataset.change === '1') field.stepUp()
    else field.stepDown()
    sync()
  })
  for (const button of minutes) button.addEventListener('click', () => {
    rounds.value = nearest(Number(button.dataset.min))
    sync()
  })
  copy.addEventListener('click', () => FlightLinks.copy(copy, new URL(play.getAttribute('href'), 'https://lung.work').href))
  // Shortcuts are also usable as standalone links without JavaScript.
  for (const link of document.querySelectorAll('[data-flight]')) {
    link.addEventListener('click', event => {
      if (event.button || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return
      const q = new URL(link.href).searchParams
      const pattern = library[q.get('preset')]
      if (q.has('preset') && !pattern) return
      const parts = pattern?.times || phaseNames.map(key=>Number(q.get(key)))
      event.preventDefault()
      if (pace) {
        holds.checked = parts[1]>0
        pace.value = parts[0]
      } else fields.forEach((input,i)=>input.value=parts[i])
      rounds.value = q.get('rounds') || pattern?.rounds
      if (q.has('mute')) mute.checked = true
      if (q.has('night')) night.checked = true
      sync()
      play.focus({preventScroll:true})
      get('flight').scrollIntoView({block:'center'})
      if (play.getBoundingClientRect().bottom > innerHeight) play.scrollIntoView({block:'center'})
    })
  }
  sync()
  document.querySelector('.box-adjust').hidden = copy.hidden = false
  window.addEventListener('pageshow',sync)

  // The lesson always demonstrates the original pattern described in the steps.
  const demo = document.querySelector('.box-demo')
  const fox = get('box-fox'), trace = get('box-trace')
  const cue = get('box-cue'), count = get('box-count'), follow = get('box-follow')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const lesson = library[preset].times
  const length = sum(lesson)
  const points = [[0,168],[0,0],[168,0],[168,168],[0,168]]
  if (!pace) {
    points[0] = [0,88]
    lesson.forEach((len,i)=>{points[i+1] = [points[i][0]+212*len/length,i<2?0:88]})
  }
  let start, tick
  function stop(done) {
    cancelAnimationFrame(tick)
    tick = null
    follow.textContent = done ? '↻ Try again' : pace ? '▶ Follow the square' : '▶ Follow Kito'
    cue.textContent = done ? 'Round complete' : 'One round'
    count.textContent = length+'s'
    fox.setAttribute('x',0)
    fox.setAttribute('y',points[0][1])
    trace?.setAttribute('stroke-dashoffset',done ? 0 : 16)
  }
  function frame(now) {
    const t = Math.max(0, (now - start) / 1000)
    if (t >= length) return stop(true)
    let stage = 0, offset = 0
    while (t >= offset+lesson[stage]) offset += lesson[stage++]
    const phrase = ['Breathe in','Hold','Breathe out','Rest'][stage]
    if (cue.textContent !== phrase) cue.textContent = phrase
    const text = Math.ceil(offset + lesson[stage] - t) + 's'
    if (count.textContent !== text) count.textContent = text
    const progress = reduced.matches ? offset : t
    trace?.setAttribute('stroke-dashoffset',16 - progress)
    const fraction = (progress-offset)/lesson[stage]
    for (const [i, axis] of ['x','y'].entries()) {
      const from = points[stage][i], to = points[stage+1][i]
      fox.setAttribute(axis,from + (to - from) * fraction)
    }
    tick = requestAnimationFrame(frame)
  }
  follow.addEventListener('click', () => {
    if (tick != null) return stop(false)
    video.pause()
    follow.textContent = '■ Stop'
    start = performance.now()
    frame(start)
  })
  document.addEventListener('visibilitychange', () => { if (document.hidden && tick != null) stop(false) })
  video.addEventListener('play', () => { if (tick != null) stop(false) })
  demo.hidden = false
})()
