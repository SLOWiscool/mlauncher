document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const page = btn.dataset.page
    if (!page) return
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'))
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'))
    btn.classList.add('active')
    document.getElementById('page-' + page).classList.add('active')
    document.querySelector('.statusbar-title').textContent = { instances: 'Instances', settings: 'Settings' }[page] || page
  })
})

function showModal(title, bodyHtml) {
  const overlay = document.getElementById('modal-overlay')
  overlay.classList.remove('hidden')
  document.getElementById('modal-title').textContent = title
  document.getElementById('modal-body').innerHTML = bodyHtml
}

function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden')
}

document.getElementById('modal-overlay').addEventListener('click', e => {
  if (e.target === e.currentTarget) closeModal()
})

function showToast(msg) {
  const el = document.createElement('div')
  el.textContent = msg
  Object.assign(el.style, {
    position: 'fixed', bottom: '24px', right: '24px',
    background: '#27292e', color: '#fff', padding: '10px 18px',
    borderRadius: '8px', zIndex: '300', fontSize: '13px',
    boxShadow: '0 8px 24px rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.06)'
  })
  document.body.appendChild(el)
  setTimeout(() => el.remove(), 2500)
}
