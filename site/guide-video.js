// Leave native controls available without JavaScript. Load the clip only on request.
const preview = document.querySelector('.round-preview')
if (preview) {
  const clip = preview.querySelector('video')
  const watch = preview.querySelector('button')
  function resetPreview() {
    const focused = document.activeElement === clip
    clip.controls = false
    clip.load()
    watch.hidden = false
    if (focused) watch.focus({preventScroll:true})
  }
  clip.controls = false
  watch.hidden = false
  watch.addEventListener('click', async () => {
    watch.hidden = true
    clip.controls = true
    clip.focus({preventScroll:true})
    try { await clip.play() } catch { /* Native controls still work if playback is interrupted. */ }
  })
  clip.addEventListener('ended', resetPreview)
}
