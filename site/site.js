'use strict'
const links = window.LungLinks || {}
const byId = id => document.getElementById(id)
for (const name of document.querySelectorAll('[data-fox]')) name.textContent = links.fox || 'Kito'
for (const anchor of document.querySelectorAll('[data-link]')) {
  const value = links[anchor.dataset.link]
  if (!value || !/^(https:\/\/|mailto:)/i.test(value)) continue
  anchor.href = value
  anchor.hidden = false
  if (anchor.dataset.link === 'code') anchor.textContent = 'View source code'
  if (anchor.dataset.link === 'feedback' && value.startsWith('https://x.com/intent/')) {
    anchor.textContent = 'Post feedback on X'
  }
}

// Draw the same sprite frames as the game, with a static fallback for no script.
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const motion = byId('motion')
const pilot = document.querySelector('.pilot')
const trail = pilot.querySelector('.trail')
const canvas = document.createElement('canvas')
const ctx = canvas.getContext('2d')
let ticking = 0
let inView = true
let moving = !reduced.matches
for (let n = 0; n < 22; n++) {
  const particle = document.createElement('b')
  const x = (n * 37) % 100
  particle.style.left = x + '%'
  particle.style.top = 65 - x * .48 + Math.sin(n * 3.54) * (75 - x * .53) / 2 + '%'
  particle.style.setProperty('--delay', -n * .31 + 's')
  trail.append(particle)
}
function animate() {
  clearTimeout(ticking)
  if (!inView || !moving || document.hidden || typeof Sprites === 'undefined') return
  const pose = Sprites.frame(0, 0, 0, performance.now() / 1000)
  if (!canvas.isConnected) {
    canvas.width = pose.width
    canvas.height = pose.height
    pilot.querySelector('img').replaceWith(canvas)
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(pose, 0, 0)
  ticking = setTimeout(animate, 83)
}
function setMotion(on) {
  moving = on
  pilot.classList.toggle('moving', on)
  motion.setAttribute('aria-label', on ? 'Pause animation' : 'Play animation')
  motion.querySelector('use').setAttribute('href', on ? '#pause' : '#play')
  animate()
}
setMotion(moving)
motion.hidden = false
motion.addEventListener('click', () => setMotion(!moving))
reduced.addEventListener('change', () => setMotion(!reduced.matches))
document.addEventListener('visibilitychange', animate)
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting
    animate()
  }).observe(pilot)
}

const clip = byId('clip')
const routes = document.querySelectorAll('[data-route]')
function playClip() {
  if (reduced.matches || navigator.connection?.saveData) return
  clip.play().catch(() => {}) // Leave native controls available if autoplay is blocked.
}
for (const button of routes) button.addEventListener('click', () => {
  for (const other of routes) other.setAttribute('aria-pressed', String(button === other))
  const path = './media/' + button.dataset.route
  clip.setAttribute('aria-label', button.textContent + ' climb')
  clip.poster = path + '.png'
  clip.src = path + '.mp4'
  clip.play().catch(() => {})
})
if ('IntersectionObserver' in window) {
  let shouldPlay = true
  const inFrame = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio >= .4) {
      if (shouldPlay) playClip()
    } else if (!entry.isIntersecting) {
      if (!clip.paused) { shouldPlay = true; clip.pause() }
      else if (clip.currentTime > 0) shouldPlay = false
    }
  }, {threshold: [0, .4]})
  inFrame.observe(clip)
}

const dialog = document.querySelector('dialog')
const preview = dialog.querySelector('.preview')
function openPreview(e) {
  if (!dialog.showModal || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  e.preventDefault()
  const anchor = e.currentTarget
  const video = anchor.id === 'whole'
  const content = document.createElement(video ? 'video' : 'img')
  byId('caption').textContent = video ? 'One round of 6 · 6 · 9' : anchor.textContent
  if (video) {
    clip.pause()
    content.controls = true
    content.playsInline = true
    content.autoplay = true
  } else {
    content.alt = anchor.querySelector('img').alt
  }
  content.src = anchor.href
  preview.replaceChildren(content)
  dialog.showModal()
}
for (const anchor of document.querySelectorAll('.album a, #whole')) {
  anchor.addEventListener('click', openPreview)
}
for (const caption of document.querySelectorAll('.album span')) {
  caption.insertAdjacentHTML('beforeend', '<svg aria-hidden="true"><use href="#expand"/></svg>')
}
dialog.querySelector('button').addEventListener('click', () => dialog.close())
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close() })
dialog.addEventListener('close', () => {
  preview.querySelector('video')?.pause()
  preview.replaceChildren()
})

const copyButton = byId('copy')
const copyLabel = copyButton.querySelector('span')
const copyStatus = byId('copy-status')
const promptText = byId('prompt')
let copyTimer
copyButton.hidden = false
copyButton.addEventListener('click', async () => {
  clearTimeout(copyTimer)
  try {
    await navigator.clipboard.writeText(promptText.textContent)
    copyLabel.textContent = 'Copied!'
    copyStatus.textContent = 'Prompt copied to clipboard.'
  } catch {
    const range = document.createRange()
    range.selectNodeContents(promptText)
    const selection = window.getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    copyLabel.textContent = 'Copy manually'
    copyStatus.textContent = 'Clipboard unavailable. The prompt is selected for you to copy.'
  }
  copyTimer = setTimeout(() => {
    copyLabel.textContent = 'Copy prompt'
    copyStatus.textContent = ''
  }, 3000)
})
