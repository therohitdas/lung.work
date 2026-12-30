// This panel builds regular /play/ links. Only the game reads player settings.
;(() => {
  const get = id => document.getElementById(id)
  const pace = get('pace'), rounds = get('rounds'), holds = get('holds')
  const mute = get('muted'), night = get('night'), play = get('box-play')
  const copy = get('box-copy'), status = get('box-status')
  const minutes = document.querySelectorAll('[data-min]')
  const increments = document.querySelectorAll('[data-change]')
  const options = [pace, rounds, holds, mute, night]
  const period = () => pace.valueAsNumber * (holds.checked ? 4 : 2)
  const clock = seconds => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
  // At a tie prefer the shorter session. Never silently substitute a partial round.
  const nearest = mins => Math.max(1, Math.ceil(mins * 60 / period() - 0.5))
  const video = document.querySelector('.round-preview video')
  const watch = document.querySelector('.round-preview button')
  const caption = document.querySelector('.box-deck figcaption')
  function showExample(side) {
    // Recordings illustrate one round. Custom values still launch the exact configured game.
    const box = holds.checked
    const seconds = box ? ([3, 4, 5].includes(side) ? side : 4) : 5
    let key = box ? 'box' : 'even'
    if (box && seconds !== 4) key += seconds
    if (box && night.checked && seconds === 4) key = 'box-night'
    const name = box ? [seconds,seconds,seconds,seconds].join('–') : '5–5'
    const duration = seconds * (box ? 4 : 2)
    const src = '/media/flight-' + key + '.mp4'
    const exampleOnly = side !== seconds || (night.checked && key !== 'box-night')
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
      'Follow Kito the flying fox through a ' + name + ' round. Breathe in as he climbs and out as he glides.'
  }
  // Keep the existing no-script flight links. Add a separate path straight to the game
  // when tapping the card itself would load the timing into the editor.
  for (const edit of document.querySelectorAll('.box-choices [data-flight], .box-picks [data-flight]')) {
    const card = document.createElement('div')
    card.className = 'timer-card'
    const name = Array.from(edit.childNodes, node => node.textContent.trim()).filter(Boolean).join(' ')
    edit.setAttribute('aria-label', name + ', adjust timing')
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
    const side = pace.valueAsNumber, count = rounds.valueAsNumber
    const valid = [pace, rounds].map(input => {
      const ok = input.validity.valid
      input.setAttribute('aria-invalid', String(!ok))
      return ok
    })
    document.querySelector('label[for=pace]').textContent = holds.checked ? 'Seconds per side' : 'Seconds in & out'
    for (const button of increments) {
      const input = button.parentElement.querySelector('input')
      button.disabled = input.validity.valid && input.valueAsNumber === Number(button.dataset.change === '1' ? input.max : input.min)
    }
    for (const button of minutes) {
      const n = nearest(Number(button.dataset.min))
      button.disabled = !valid[0] || n > Number(rounds.max)
      button.setAttribute('aria-pressed', String(!button.disabled && n === count))
    }
    const ok = valid.every(Boolean)
    const label = play.querySelector('span')
    const hold = holds.checked ? side : 0
    document.querySelectorAll('.box-phases b').forEach((node, index) => {
      const value = index % 2 ? hold : side
      node.textContent = !valid[0] ? '—' : value ? value + 's' : 'Off'
    })
    copy.disabled = !ok
    if (!ok) {
      play.removeAttribute('href')
      document.querySelector('header nav a:last-child').setAttribute('href','#setup')
      play.setAttribute('aria-disabled','true')
      label.textContent = 'Check timing'
      status.textContent = !valid[0] ? 'Use 0.5 to 30 seconds in half-second steps.' : 'Choose 1 to 100 whole rounds.'
      return
    }
    showExample(side)
    const [evenLink, boxLink] = document.querySelectorAll('.box-toggle a')
    evenLink.hidden = !holds.checked && side === 5
    boxLink.hidden = holds.checked && side === 4 && count === 4
    const name = holds.checked ? 'Box' : 'Even'
    const query = new URLSearchParams()
    if (holds.checked && side === 4) query.set('preset','box')
    else if (!holds.checked && side === 5) query.set('preset','even')
    else for (const [k, n] of Object.entries({inhale:side, hold, exhale:side, rest:hold})) query.set(k, n)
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
      const even = q.get('preset') === 'even'
      event.preventDefault()
      holds.checked = !even
      pace.value = q.get('inhale') || (even ? 5 : 4)
      rounds.value = q.get('rounds')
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

  // A single, optional square rehearsal stays at the classic four-count pace.
  const demo = document.querySelector('.box-demo')
  const fox = get('box-fox'), trace = get('box-trace')
  const cue = get('box-cue'), count = get('box-count'), follow = get('box-follow')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const points = [[0,168],[0,0],[168,0],[168,168],[0,168]]
  let start, tick
  function stop(done) {
    cancelAnimationFrame(tick)
    tick = null
    follow.textContent = done ? '↻ Try again' : '▶ Follow the square'
    cue.textContent = done ? 'Round complete' : 'One round'
    count.textContent = '16s'
    fox.setAttribute('x',0)
    fox.setAttribute('y',168)
    trace.setAttribute('stroke-dashoffset',done ? 0 : 16)
  }
  function frame(now) {
    const t = Math.max(0, (now - start) / 1000)
    if (t >= 16) return stop(true)
    const stage = Math.floor(t/4)
    const phrase = ['Breathe in','Hold','Breathe out','Rest'][stage]
    if (cue.textContent !== phrase) cue.textContent = phrase
    const text = (4 - Math.floor(t % 4)) + 's'
    if (count.textContent !== text) count.textContent = text
    const progress = reduced.matches ? stage * 4 : t
    trace.setAttribute('stroke-dashoffset',16 - progress)
    const fraction = progress/4 - stage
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
