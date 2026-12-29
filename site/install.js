'use strict'
const button = document.getElementById('install-copy')
const command = document.getElementById('command')
const statusLine = document.getElementById('install-status')
let reset
button.hidden = false
button.addEventListener('click', async () => {
  clearTimeout(reset)
  try {
    await navigator.clipboard.writeText(command.textContent)
    button.textContent = 'Copied!'
    statusLine.textContent = 'Command copied. Paste it in your terminal.'
  } catch {
    const range = document.createRange()
    range.selectNodeContents(command)
    window.getSelection().removeAllRanges()
    window.getSelection().addRange(range)
    statusLine.textContent = 'Copy the selected command manually.'
  }
  reset = setTimeout(() => {
    button.textContent = 'Copy command'
    statusLine.textContent = ''
  }, 4000)
})
