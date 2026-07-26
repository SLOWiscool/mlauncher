async function loadInstances() {
  try {
    const instances = await window.mlauncher.getInstances()
    const list = document.getElementById('instance-list')
    if (instances.length === 0) {
      list.innerHTML = `
        <div class="empty-state">
          <div class="big-icon">📦</div>
          <h3>No instances yet</h3>
          <p>Create a new instance to start playing Minecraft</p>
          <button class="btn btn-primary" onclick="showNewInstanceModal()">+ New Instance</button>
        </div>`
      return
    }
    const html = instances.map(inst => {
      return `<div class="instance-card" data-id="${inst.id}">
        <div class="instance-card-icon">
          <div class="icon-placeholder">⛏️</div>
          <div class="instance-card-play-overlay">
            <button class="instance-card-play-btn" onclick="event.stopPropagation(); launchInstance('${inst.id}')" title="Play">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            </button>
          </div>
        </div>
        <div class="instance-card-info">
          <div class="instance-card-name">${esc(inst.name)}</div>
          <div class="instance-card-version">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M12 12h.01"/></svg>
            <span class="version-text">${esc(inst.version)}${inst.loader ? ' + ' + esc(inst.loader) : ''}</span>
          </div>
        </div>
        <div class="instance-card-actions">
          <button onclick="event.stopPropagation(); openInstanceSettings('${inst.id}')" title="Settings">⚙</button>
          <button class="danger" onclick="event.stopPropagation(); deleteInstance('${inst.id}')" title="Delete">🗑</button>
        </div>
      </div>`
    }).join('')
    list.innerHTML = html
  } catch (e) {
    console.error('loadInstances error:', e)
    document.getElementById('instance-list').innerHTML = '<div style="color:red">Error: ' + e.message + '</div>'
  }
}

function esc(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]) }

async function deleteInstance(id) {
  if (!confirm('Delete this instance?')) return
  const instances = await window.mlauncher.getInstances()
  await window.mlauncher.saveInstances(instances.filter(i => i.id !== id))
  showToast('Deleted')
  loadInstances()
}

function showNewInstanceModal() {
  showModal('New Instance', `
    <div class="form-group">
      <label>Instance Name</label>
      <input type="text" id="inp-name" value="My Instance">
    </div>
    <div class="form-group">
      <label>Minecraft Version</label>
      <select id="inp-version"><option>Loading...</option></select>
    </div>
    <div class="form-group">
      <label>Offline Username</label>
      <input type="text" id="inp-username" value="Player">
      <div class="hint">Used when playing without a Microsoft account</div>
    </div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:1.5rem">
      <button class="btn" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" id="btn-create-instance">Create</button>
    </div>
  `)

  fetch('https://launchermeta.mojang.com/mc/game/version_manifest_v2.json')
    .then(r => r.json())
    .then(m => {
      const sel = document.getElementById('inp-version')
      sel.innerHTML = m.versions.filter(v => v.type === 'release').map(v => `<option value="${v.id}">${v.id}</option>`).join('')
    })
    .catch(() => {
      document.getElementById('inp-version').innerHTML = '<option value="1.21.1">1.21.1</option><option value="1.21">1.21</option><option value="1.20.6">1.20.6</option>'
    })

  document.getElementById('btn-create-instance').addEventListener('click', async () => {
    const name = document.getElementById('inp-name').value.trim() || 'My Instance'
    const version = document.getElementById('inp-version').value
    const offlineName = document.getElementById('inp-username').value.trim() || 'Player'
    if (!version) return showToast('Select a version')

    const instances = await window.mlauncher.getInstances()
    instances.push({
      id: 'inst_' + Date.now(), name, version,
      loader: null, loaderVersion: null,
      offlineName, auth: null, created: Date.now()
    })
    await window.mlauncher.saveInstances(instances)
    closeModal()
    showToast('Created')
    loadInstances()
  })
}

async function openInstanceSettings(id) {
  const instances = await window.mlauncher.getInstances()
  const inst = instances.find(i => i.id === id)
  if (!inst) return

  showModal(esc(inst.name), `
    <div class="instance-detail-bar">
      <span class="badge">${esc(inst.version)}</span>
      <span>${inst.offlineName || 'Offline'}</span>
    </div>
    <div class="form-group">
      <label>Extra JVM Arguments</label>
      <input type="text" id="inp-jvm-args" placeholder="-Dfml.ignoreInvalidMinecraftCertificates=true">
    </div>
    <div style="display:flex;gap:8px;justify-content:flex-end">
      <button class="btn" onclick="closeModal()">Close</button>
      <button class="btn btn-primary" id="btn-launch">▶ Launch</button>
    </div>
    <div class="launch-log" id="launch-log">Ready to launch ${esc(inst.version)}...</div>
  `)

  document.getElementById('btn-launch').addEventListener('click', () => launchInstance(id))
}

async function launchInstance(id) {
  const log = document.getElementById('launch-log')
  if (!log) { await openInstanceSettings(id); return launchInstance(id) }
  const btn = document.getElementById('btn-launch')
  log.textContent = 'Starting...'
  btn.disabled = true; btn.textContent = '⏳ Launching...'

  window.mlauncher.onLaunchLog(d => { log.textContent += '\n' + d; log.scrollTop = log.scrollHeight })
  window.mlauncher.onLaunchError(d => { log.textContent += '\n⚠ ' + d; log.scrollTop = log.scrollHeight })

  const result = await window.mlauncher.launchInstance(id)
  if (result?.error) { log.textContent += '\n❌ ' + result.error; btn.disabled = false; btn.textContent = '▶ Launch' }
}

document.getElementById('btn-new-instance').addEventListener('click', showNewInstanceModal)
loadInstances()
