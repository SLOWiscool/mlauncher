<template>
  <div class="ml-settings">
    <div class="ml-settings-bg">
      <div class="ml-settings-orb ml-settings-orb--1" />
      <div class="ml-settings-orb ml-settings-orb--2" />
    </div>

    <div class="ml-settings-content">
      <h1 class="ml-settings-title">Settings</h1>

      <div class="ml-settings-grid">
        <div class="ml-glass-panel">
          <label class="ml-glass-label">Java Path</label>
          <div class="ml-glass-input-row">
            <input
              :value="javaPath"
              readonly
              class="ml-glass-input ml-glass-input--readonly"
              placeholder="Auto-detected"
            />
            <button class="ml-glass-btn">
              Browse
            </button>
          </div>
          <p class="ml-glass-hint">Normally auto-detected by Solstice</p>
        </div>

        <div class="ml-glass-panel">
          <label class="ml-glass-label">Memory Allocation</label>
          <div class="ml-slider-row">
            <input
              type="range"
              v-model.number="ramMb"
              min="1024"
              max="16384"
              step="256"
              class="ml-slider"
            />
            <span class="ml-slider-value">{{ ramDisplay }}</span>
          </div>
        </div>

        <div class="ml-glass-panel">
          <label class="ml-glass-label">JVM Arguments</label>
          <textarea
            v-model="jvmArgs"
            class="ml-glass-textarea"
            rows="3"
            placeholder="-Xmx2G -XX:+UnlockExperimentalVMOptions"
          ></textarea>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { kSettingsState } from '@/composables/setting'
import { injection } from '@/util/inject'

const { state } = injection(kSettingsState)

const javaPath = computed(() => state.value?.globalJava ?? '')
const ramMb = ref(state.value?.globalMaxMemory ?? 2048)
const ramDisplay = computed(() => `${(ramMb.value / 1024).toFixed(ramMb.value % 1024 === 0 ? 0 : 1).replace('.0', '')} GB (${ramMb.value.toLocaleString()} MB)`)
const jvmArgs = ref((state.value?.globalVmOptions ?? ['-Xmx2G', '-XX:+UnlockExperimentalVMOptions', '-XX:+UseG1GC']).join(' '))
</script>

<style scoped>
.ml-settings {
  @apply flex-1 overflow-y-auto relative;
  background: #0d0e11;
}

.ml-settings-bg {
  @apply absolute inset-0 overflow-hidden pointer-events-none;
}

.ml-settings-orb {
  @apply absolute rounded-full;
  filter: blur(80px);
  opacity: 0.12;
}

.ml-settings-orb--1 {
  width: 450px;
  height: 450px;
  top: -100px;
  right: -80px;
  background: radial-gradient(circle, rgba(0, 175, 92, 0.3), transparent);
  animation: orb-settings 10s ease-in-out infinite;
}

.ml-settings-orb--2 {
  width: 350px;
  height: 350px;
  bottom: -60px;
  left: -60px;
  background: radial-gradient(circle, rgba(0, 175, 92, 0.2), transparent);
  animation: orb-settings 8s ease-in-out infinite reverse;
}

@keyframes orb-settings {
  0%, 100% { transform: translate(0, 0) scale(1); }
  33% { transform: translate(20px, -20px) scale(1.05); }
  66% { transform: translate(-15px, 10px) scale(0.95); }
}

.ml-settings-content {
  @apply relative z-10 p-6;
}

.ml-settings-title {
  @apply text-2xl font-extrabold mb-8;
  background: linear-gradient(135deg, #f3f4f6 0%, rgba(0, 175, 92, 0.7) 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.ml-settings-grid {
  @apply max-w-2xl flex flex-col gap-5;
}

.ml-glass-panel {
  @apply rounded-xl p-5 relative overflow-hidden;
  background: rgba(22, 23, 29, 0.45);
  border: 1px solid rgba(35, 38, 47, 0.3);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.ml-glass-panel::before {
  content: '';
  @apply absolute inset-0 pointer-events-none;
  background: linear-gradient(135deg, rgba(0, 175, 92, 0.03) 0%, transparent 50%);
}

.ml-glass-label {
  @apply text-sm font-semibold mb-2 block relative;
  color: rgba(243, 244, 246, 0.85);
}

.ml-glass-input-row {
  @apply flex gap-2 relative;
}

.ml-glass-input {
  @apply flex-1 text-sm px-3 py-2 rounded-lg transition-all duration-200 outline-none;
  background: rgba(11, 12, 14, 0.5);
  border: 1px solid rgba(35, 38, 47, 0.3);
  color: rgba(156, 163, 175, 0.6);
}

.ml-glass-input:focus {
  border-color: rgba(0, 175, 92, 0.3);
  box-shadow: 0 0 12px rgba(0, 175, 92, 0.05);
}

.ml-glass-input--readonly {
  cursor: default;
}

.ml-glass-btn {
  @apply px-4 py-2 rounded-lg text-xs font-medium transition-all duration-200;
  background: rgba(35, 38, 47, 0.4);
  color: rgba(243, 244, 246, 0.7);
  border: 1px solid rgba(35, 38, 47, 0.2);
}

.ml-glass-btn:hover {
  background: rgba(35, 38, 47, 0.6);
  color: #f3f4f6;
  border-color: rgba(0, 175, 92, 0.2);
}

.ml-glass-hint {
  @apply text-xs mt-1.5 relative;
  color: rgba(75, 85, 99, 0.6);
}

.ml-slider-row {
  @apply flex items-center gap-4 py-1 relative;
}

.ml-slider {
  @apply flex-1 h-1.5 rounded-full appearance-none cursor-pointer outline-none;
  background: rgba(35, 38, 47, 0.4);
  accent-color: #00af5c;
}

.ml-slider::-webkit-slider-thumb {
  @apply w-4 h-4 rounded-full appearance-none;
  background: linear-gradient(135deg, #00af5c, #00bd64);
  box-shadow: 0 0 8px rgba(0, 175, 92, 0.3);
  border: 2px solid rgba(11, 12, 14, 0.8);
}

.ml-slider-value {
  @apply text-sm font-mono min-w-[90px] text-right;
  color: rgba(0, 175, 92, 0.8);
}

.ml-glass-textarea {
  @apply w-full text-sm p-3 rounded-lg outline-none resize-none transition-all duration-200 font-mono;
  background: rgba(11, 12, 14, 0.5);
  border: 1px solid rgba(35, 38, 47, 0.3);
  color: rgba(0, 175, 92, 0.7);
}

.ml-glass-textarea:focus {
  border-color: rgba(0, 175, 92, 0.3);
  box-shadow: 0 0 12px rgba(0, 175, 92, 0.05);
}
</style>
