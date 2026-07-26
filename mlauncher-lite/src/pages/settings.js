async function loadSettings() {
  const s = await window.mlauncher.getSettings()
  document.getElementById('setting-java').value = s.javaPath || ''
  document.getElementById('setting-ram-slider').value = s.ram || 2048
  updateRamDisplay(s.ram || 2048)
}

document.getElementById('setting-ram-slider').addEventListener('input', e => updateRamDisplay(parseInt(e.target.value)))

function updateRamDisplay(val) {
  document.getElementById('setting-ram-display').textContent = val + ' MB'
}

document.getElementById('btn-detect-java').addEventListener('click', async () => {
  const path = await window.mlauncher.detectJava()
  if (path) {
    document.getElementById('setting-java').value = path
    showToast('Java: ' + path.split('\\').pop())
  } else {
    showToast('No Java found')
  }
})

document.getElementById('btn-save-settings').addEventListener('click', async () => {
  await window.mlauncher.saveSettings({
    javaPath: document.getElementById('setting-java').value.trim(),
    ram: parseInt(document.getElementById('setting-ram-slider').value) || 2048,
    autoDetectJava: true
  })
  const s = document.getElementById('settings-status')
  s.textContent = '✓ Saved'
  setTimeout(() => s.textContent = '', 2000)
})

loadSettings()
