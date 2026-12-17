const retry = document.getElementById('retry')
retry.onclick = () => location.reload()
import('/main.js').catch((error) => {
  console.error(error)
  document.getElementById('loading').textContent = /WebGL/i.test(error.message)
    ? 'This browser could not start 3D graphics. Enable WebGL 2 or try another browser.'
    : 'Could not reach Fazuul. Check your Wi-Fi and try again.'
  retry.hidden = false
})
