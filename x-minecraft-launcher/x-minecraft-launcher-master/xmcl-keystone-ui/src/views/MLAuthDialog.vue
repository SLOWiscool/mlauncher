<template>
  <div class="ml-auth-overlay" @click.self="close">
    <div class="ml-auth-bg">
      <div class="ml-auth-orb ml-auth-orb--1" />
      <div class="ml-auth-orb ml-auth-orb--2" />
      <div class="ml-auth-orb ml-auth-orb--3" />
    </div>

    <div class="ml-auth-panel">
      <div class="ml-auth-header">
        <div class="ml-auth-logo">S</div>
        <h2 class="ml-auth-title">Sign in to Solstice</h2>
        <p class="ml-auth-sub">Choose how you want to authenticate</p>
      </div>

      <div v-if="!selectedMethod" class="ml-auth-methods">
        <button class="ml-auth-card" @click="selectMethod('microsoft')">
          <div class="ml-auth-card-glow" />
          <div class="ml-auth-card-icon">
            <svg viewBox="0 0 23 23" fill="currentColor">
              <rect x="0" y="0" width="10.5" height="10.5" fill="#F25022" />
              <rect x="12.5" y="0" width="10.5" height="10.5" fill="#7FBA00" />
              <rect x="0" y="12.5" width="10.5" height="10.5" fill="#00A4EF" />
              <rect x="12.5" y="12.5" width="10.5" height="10.5" fill="#FFB900" />
            </svg>
          </div>
          <div class="ml-auth-card-text">
            <div class="ml-auth-card-title">Microsoft Account</div>
            <div class="ml-auth-card-desc">Sign in with your Microsoft account<br/>to access your Minecraft profile</div>
          </div>
          <div class="ml-auth-card-arrow">
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="9 18 15 12 9 6"/></svg>
          </div>
        </button>

        <button class="ml-auth-card" @click="selectMethod('offline')">
          <div class="ml-auth-card-glow" />
          <div class="ml-auth-card-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <circle cx="12" cy="8" r="4"/>
              <path d="M20 21a8 8 0 1 0-16 0"/>
            </svg>
          </div>
          <div class="ml-auth-card-text">
            <div class="ml-auth-card-title">Offline Mode</div>
            <div class="ml-auth-card-desc">Play without a Microsoft account.<br/>Just pick a username and go</div>
          </div>
          <div class="ml-auth-card-arrow">
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="9 18 15 12 9 6"/></svg>
          </div>
        </button>
      </div>

      <div v-if="selectedMethod === 'offline'" class="ml-auth-form">
        <div class="ml-auth-form-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="12" cy="8" r="4"/>
            <path d="M20 21a8 8 0 1 0-16 0"/>
          </svg>
        </div>
        <h3 class="ml-auth-form-title">Choose a Username</h3>
        <p class="ml-auth-form-sub">This name will appear in-game</p>
        <div class="ml-auth-input-group" :class="{ 'ml-auth-input-group--error': offlineError }">
          <input
            v-model="offlineUsername"
            type="text"
            class="ml-auth-input"
            placeholder="Enter your username..."
            maxlength="16"
            @keyup.enter="loginOffline"
            @input="offlineError = ''"
          />
          <div class="ml-auth-input-badge">3-16 chars, A-Z, 0-9, _</div>
        </div>
        <p v-if="offlineError" class="ml-auth-error">{{ offlineError }}</p>
        <div class="ml-auth-form-actions">
          <button class="ml-auth-btn ml-auth-btn--back" @click="selectedMethod = ''">Back</button>
          <button class="ml-auth-btn ml-auth-btn--primary" :disabled="!offlineUsername.trim() || loggingIn" @click="loginOffline">
            <div v-if="loggingIn" class="ml-auth-spinner" />
            <span v-else>Play Offline</span>
          </button>
        </div>
      </div>

      <div v-if="selectedMethod === 'microsoft'" class="ml-auth-form">
        <div class="ml-auth-form-icon">
          <svg viewBox="0 0 23 23" fill="currentColor">
            <rect x="0" y="0" width="10.5" height="10.5" fill="#F25022" />
            <rect x="12.5" y="0" width="10.5" height="10.5" fill="#7FBA00" />
            <rect x="0" y="12.5" width="10.5" height="10.5" fill="#00A4EF" />
            <rect x="12.5" y="12.5" width="10.5" height="10.5" fill="#FFB900" />
          </svg>
        </div>
        <h3 class="ml-auth-form-title">Microsoft Sign In</h3>
        <p class="ml-auth-form-sub">Opens Microsoft's login page in your browser</p>

        <div v-if="verificationUri" class="ml-auth-msflow">
          <div class="ml-auth-msflow-code">
            <span class="ml-auth-msflow-label">Your code:</span>
            <span class="ml-auth-msflow-value">{{ deviceCode }}</span>
          </div>
          <a :href="verificationUri" target="_blank" class="ml-auth-msflow-link" @click="openUrl(verificationUri)">
            <span>Open Login Page</span>
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
          </a>
          <p class="ml-auth-msflow-hint">Enter the code above on the Microsoft page<br/>to link your account to Solstice</p>
        </div>

        <div v-else class="ml-auth-msflow-waiting">
          <div class="ml-auth-spinner ml-auth-spinner--large" />
          <p>Preparing Microsoft login...</p>
        </div>

        <div class="ml-auth-form-actions">
          <button class="ml-auth-btn ml-auth-btn--back" @click="cancelMicrosoft">Cancel</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { useService } from '@/composables'
import { AUTHORITY_DEV, AUTHORITY_MICROSOFT, UserServiceKey } from '@xmcl/runtime-api'
import { injection } from '@/util/inject'
import { kUserContext } from '@/composables/user'

const emit = defineEmits<{ close: [] }>()
const { select } = injection(kUserContext)
const { login, abortLogin, on } = useService(UserServiceKey)

const selectedMethod = ref<'microsoft' | 'offline' | ''>('')
const offlineUsername = ref('')
const offlineError = ref('')
const loggingIn = ref(false)
const verificationUri = ref('')
const deviceCode = ref('')

on('microsoft-authorize-url', (url: string) => {
  verificationUri.value = url
})

on('device-code', (code: { userCode: string; verificationUri: string }) => {
  deviceCode.value = code.userCode
  verificationUri.value = code.verificationUri
})

async function selectMethod(method: 'microsoft' | 'offline') {
  selectedMethod.value = method
  if (method === 'microsoft') {
    await startMicrosoftLogin()
  }
}

async function startMicrosoftLogin() {
  verificationUri.value = ''
  deviceCode.value = ''
  try {
    await login({
      username: '',
      password: '',
      authority: AUTHORITY_MICROSOFT,
      properties: { mode: 'device' },
    })
    emit('close')
  } catch (e: any) {
    if (e?.message?.includes('canceled')) {
      selectedMethod.value = ''
    }
  }
}

async function loginOffline() {
  const name = offlineUsername.value.trim()
  if (!name) return
  if (!/^[a-zA-Z0-9_]{3,16}$/.test(name)) {
    offlineError.value = '3-16 characters, letters, numbers, and underscores only'
    return
  }
  loggingIn.value = true
  try {
    const profile = await login({
      username: name,
      password: '',
      authority: AUTHORITY_DEV,
      properties: {},
    })
    select(profile.id)
    emit('close')
  } catch (e: any) {
    offlineError.value = e?.message || 'Login failed'
  } finally {
    loggingIn.value = false
  }
}

async function cancelMicrosoft() {
  await abortLogin()
  selectedMethod.value = ''
  verificationUri.value = ''
  deviceCode.value = ''
}

function openUrl(url: string) {
  window.open(url, '_blank')
}

function close() {
  if (selectedMethod.value === 'microsoft') {
    abortLogin()
  }
  emit('close')
}
</script>

<style scoped>
.ml-auth-overlay {
  @apply fixed inset-0 z-[9999] flex items-center justify-center;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.ml-auth-bg {
  @apply absolute inset-0 overflow-hidden pointer-events-none;
}

.ml-auth-orb {
  @apply absolute rounded-full;
  filter: blur(100px);
  opacity: 0.12;
}

.ml-auth-orb--1 {
  width: 500px; height: 500px;
  top: -150px; right: -100px;
  background: radial-gradient(circle, rgba(0, 175, 92, 0.4), transparent);
  animation: orb-auth 10s ease-in-out infinite;
}

.ml-auth-orb--2 {
  width: 400px; height: 400px;
  bottom: -120px; left: -100px;
  background: radial-gradient(circle, rgba(0, 175, 92, 0.25), transparent);
  animation: orb-auth 8s ease-in-out infinite reverse;
}

.ml-auth-orb--3 {
  width: 300px; height: 300px;
  top: 40%; left: 60%;
  background: radial-gradient(circle, rgba(0, 175, 92, 0.15), transparent);
  animation: orb-auth 12s ease-in-out infinite 2s;
}

@keyframes orb-auth {
  0%, 100% { transform: translate(0, 0) scale(1); }
  25% { transform: translate(30px, -30px) scale(1.1); }
  50% { transform: translate(-20px, 20px) scale(0.95); }
  75% { transform: translate(20px, 10px) scale(1.05); }
}

.ml-auth-panel {
  @apply relative z-10 rounded-2xl p-8 w-full max-w-[460px] mx-4;
  background: rgba(22, 23, 29, 0.7);
  border: 1px solid rgba(35, 38, 47, 0.3);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.5), 0 0 40px rgba(0, 175, 92, 0.04);
}

.ml-auth-header {
  @apply text-center mb-8;
}

.ml-auth-logo {
  @apply w-12 h-12 flex items-center justify-center mx-auto mb-4 rounded-xl text-white font-black text-lg;
  background: linear-gradient(135deg, #00af5c, #00bd64);
  box-shadow: 0 4px 16px rgba(0, 175, 92, 0.25);
}

.ml-auth-title {
  @apply text-xl font-bold;
  background: linear-gradient(135deg, #f3f4f6, rgba(0, 175, 92, 0.7));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.ml-auth-sub {
  @apply text-sm mt-1;
  color: rgba(156, 163, 175, 0.5);
}

.ml-auth-methods {
  @apply flex flex-col gap-3;
}

.ml-auth-card {
  @apply rounded-xl p-4 flex items-center gap-4 text-left transition-all duration-200 cursor-pointer relative overflow-hidden;
  background: rgba(11, 12, 14, 0.4);
  border: 1px solid rgba(35, 38, 47, 0.3);
}

.ml-auth-card:hover {
  background: rgba(11, 12, 14, 0.6);
  border-color: rgba(0, 175, 92, 0.2);
  transform: translateX(3px);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
}

.ml-auth-card-glow {
  @apply absolute inset-0 opacity-0 transition-opacity duration-300 pointer-events-none;
  background: linear-gradient(90deg, rgba(0, 175, 92, 0.05), transparent);
}

.ml-auth-card:hover .ml-auth-card-glow {
  opacity: 1;
}

.ml-auth-card-icon {
  @apply w-10 h-10 shrink-0 flex items-center justify-center;
  color: rgba(156, 163, 175, 0.6);
}

.ml-auth-card-text {
  @apply flex-1 min-w-0;
}

.ml-auth-card-title {
  @apply text-sm font-semibold;
  color: rgba(243, 244, 246, 0.9);
}

.ml-auth-card-desc {
  @apply text-xs mt-0.5 leading-relaxed;
  color: rgba(156, 163, 175, 0.5);
}

.ml-auth-card-arrow {
  color: rgba(156, 163, 175, 0.3);
  transition: color 0.2s;
}

.ml-auth-card:hover .ml-auth-card-arrow {
  color: rgba(0, 175, 92, 0.6);
}

.ml-auth-form {
  @apply flex flex-col items-center;
}

.ml-auth-form-icon {
  @apply w-14 h-14 flex items-center justify-center mb-4 rounded-2xl;
  background: rgba(11, 12, 14, 0.4);
  border: 1px solid rgba(35, 38, 47, 0.3);
  color: rgba(0, 175, 92, 0.6);
}

.ml-auth-form-title {
  @apply text-lg font-bold mb-1;
  color: rgba(243, 244, 246, 0.9);
}

.ml-auth-form-sub {
  @apply text-xs mb-6;
  color: rgba(156, 163, 175, 0.5);
}

.ml-auth-input-group {
  @apply w-full rounded-xl overflow-hidden transition-all duration-200;
  background: rgba(11, 12, 14, 0.4);
  border: 1px solid rgba(35, 38, 47, 0.3);
}

.ml-auth-input-group:focus-within {
  border-color: rgba(0, 175, 92, 0.3);
  box-shadow: 0 0 16px rgba(0, 175, 92, 0.06);
}

.ml-auth-input-group--error {
  border-color: rgba(255, 80, 80, 0.3);
}

.ml-auth-input {
  @apply w-full bg-transparent border-0 outline-none text-sm px-4 py-3;
  color: rgba(243, 244, 246, 0.9);
}

.ml-auth-input::placeholder {
  color: rgba(75, 85, 99, 0.4);
}

.ml-auth-input-badge {
  @apply text-[10px] px-4 pb-2;
  color: rgba(75, 85, 99, 0.4);
}

.ml-auth-error {
  @apply text-xs mt-2;
  color: rgba(255, 80, 80, 0.7);
}

.ml-auth-form-actions {
  @apply flex gap-3 mt-6 w-full;
}

.ml-auth-btn {
  @apply flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 flex items-center justify-center;
}

.ml-auth-btn--back {
  background: rgba(35, 38, 47, 0.3);
  color: rgba(156, 163, 175, 0.6);
  border: 1px solid rgba(35, 38, 47, 0.2);
}

.ml-auth-btn--back:hover {
  background: rgba(35, 38, 47, 0.5);
  color: #f3f4f6;
}

.ml-auth-btn--primary {
  background: linear-gradient(135deg, rgba(0, 175, 92, 0.8), rgba(0, 189, 100, 0.8));
  color: white;
  border: 1px solid rgba(0, 175, 92, 0.2);
}

.ml-auth-btn--primary:hover:not(:disabled) {
  background: linear-gradient(135deg, #00af5c, #00bd64);
  box-shadow: 0 4px 16px rgba(0, 175, 92, 0.25);
}

.ml-auth-btn--primary:disabled {
  opacity: 0.4;
  cursor: default;
}

.ml-auth-spinner {
  @apply w-4 h-4 border-2 border-t-transparent rounded-full;
  border-color: rgba(255,255,255,0.2);
  border-top-color: white;
  animation: spin 0.6s linear infinite;
}

.ml-auth-spinner--large {
  @apply w-8 h-8 border-[3px];
  border-color: rgba(0, 175, 92, 0.2);
  border-top-color: rgba(0, 175, 92, 0.6);
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.ml-auth-msflow {
  @apply w-full flex flex-col items-center gap-3;
}

.ml-auth-msflow-code {
  @apply rounded-xl p-4 text-center w-full;
  background: rgba(11, 12, 14, 0.4);
  border: 1px solid rgba(35, 38, 47, 0.3);
}

.ml-auth-msflow-label {
  @apply text-xs block mb-1;
  color: rgba(156, 163, 175, 0.5);
}

.ml-auth-msflow-value {
  @apply text-2xl font-mono font-bold tracking-[0.25em];
  color: rgba(0, 175, 92, 0.8);
}

.ml-auth-msflow-link {
  @apply w-full py-3 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold transition-all duration-200;
  background: rgba(0, 175, 92, 0.1);
  color: rgba(0, 175, 92, 0.8);
  border: 1px solid rgba(0, 175, 92, 0.2);
}

.ml-auth-msflow-link:hover {
  background: rgba(0, 175, 92, 0.18);
  box-shadow: 0 4px 16px rgba(0, 175, 92, 0.15);
}

.ml-auth-msflow-hint {
  @apply text-xs text-center leading-relaxed;
  color: rgba(156, 163, 175, 0.4);
}

.ml-auth-msflow-waiting {
  @apply flex flex-col items-center gap-3 py-8;
  color: rgba(156, 163, 175, 0.5);
}
</style>
