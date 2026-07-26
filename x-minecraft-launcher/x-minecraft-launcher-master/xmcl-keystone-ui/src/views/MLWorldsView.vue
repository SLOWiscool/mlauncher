<template>
  <div class="ml-worlds">
    <div class="ml-worlds-bg">
      <div class="ml-worlds-orb ml-worlds-orb--1" />
      <div class="ml-worlds-orb ml-worlds-orb--2" />
    </div>

    <div class="ml-worlds-scroll">
      <div class="ml-worlds-content">
        <div class="ml-hero">
          <div class="ml-hero-greeting">Worlds</div>
          <div class="ml-hero-sub">Browse and launch your Minecraft worlds</div>
        </div>

        <div v-if="instances.length === 0" class="ml-empty">
          <div class="ml-empty-emoji">🌍</div>
          <p class="ml-empty-text">No worlds found</p>
          <p class="ml-empty-sub">Create an instance and play Minecraft to generate worlds</p>
        </div>

        <div v-else-if="allSaves.length === 0" class="ml-empty">
          <div class="ml-empty-emoji">🌍</div>
          <p class="ml-empty-text">No worlds found</p>
          <p class="ml-empty-sub">Launch an instance and create a new world to get started</p>
        </div>

        <div v-else class="ml-worlds-grid">
          <div
            v-for="sv in allSaves"
            :key="sv.path"
            class="ml-world-card"
            @click="selectWorld(sv)"
          >
            <div class="ml-world-card-glow" />
            <div class="ml-world-card-top">
              <div class="ml-world-card-icon">
                <img
                  v-if="sv.icon && sv.icon !== 'about:blank'"
                  :src="sv.icon"
                  class="w-full h-full object-cover"
                  alt=""
                />
                <svg v-else class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
                </svg>
              </div>
              <div class="ml-world-card-info">
                <div class="ml-world-card-name">{{ sv.levelName || sv.name }}</div>
                <div class="ml-world-card-meta">
                  <span v-if="sv.gameVersion" class="ml-world-card-tag">{{ sv.gameVersion }}</span>
                  <span v-if="sv.mode !== undefined" class="ml-world-card-tag">{{ modeLabel(sv.mode) }}</span>
                  <span v-if="sv.lastPlayed" class="ml-world-card-date">{{ formatDate(sv.lastPlayed) }}</span>
                </div>
              </div>
              <button class="ml-world-card-play" @click.stop="launchWorld(sv)" title="Play this world">
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
              </button>
            </div>
            <div v-if="sv.time" class="ml-world-card-stats">
              <div class="ml-world-stat">
                <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                {{ formatPlayTime(sv.time) }}
              </div>
              <div v-if="sv.seed" class="ml-world-stat">
                <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                Seed: {{ sv.seed }}
              </div>
              <div v-if="sv.advancements !== undefined" class="ml-world-stat">
                <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                {{ sv.advancements }} advancement{{ sv.advancements !== 1 ? 's' : '' }}
              </div>
            </div>
            <div class="ml-world-card-instance">{{ sv.instanceName }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { useService } from '@/composables/service'
import { InstanceSavesServiceKey, InstanceServiceKey } from '@xmcl/runtime-api'
import { useState } from '@/composables/syncableState'
import { Saves } from '@xmcl/runtime-api'
import type { InstanceSave } from '@xmcl/runtime-api'

const router = useRouter()

const { getSharedInstancesState, launch } = useService(InstanceServiceKey)
const { state: instancesState } = useState(getSharedInstancesState)

const instances = computed(() => instancesState.value?.instances ?? [])

const firstInstancePath = computed(() => instances.value[0]?.path || '')

const { watch } = useService(InstanceSavesServiceKey)
const { state } = useState(() => firstInstancePath.value ? watch(firstInstancePath.value) : undefined, Saves)

const allSaves = computed(() => {
  const saves = state.value?.saves || []
  return [...saves].sort((a, b) => (b.lastPlayed || 0) - (a.lastPlayed || 0))
})

function modeLabel(mode: number) {
  const labels = ['Survival', 'Creative', 'Adventure', 'Spectator']
  return labels[mode] || 'Unknown'
}

function formatDate(ts: number) {
  const d = new Date(ts)
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days} days ago`
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function formatPlayTime(ticks: number) {
  const hours = Math.floor(ticks / 72000)
  const minutes = Math.floor((ticks % 72000) / 1200)
  if (hours === 0) return `${minutes}m`
  return `${hours}h ${minutes}m`
}

function selectWorld(sv: InstanceSave) {
  const inst = instances.value.find(i => i.path === firstInstancePath.value)
  if (inst) {
    router.push({ path: '/', query: { instance: inst.path } })
  }
}

function launchWorld(sv: InstanceSave) {
  const inst = instances.value.find(i => i.path === firstInstancePath.value)
  if (inst) {
    launch(inst.path)
  }
}
</script>

<style scoped>
.ml-worlds {
  @apply flex-1 relative;
  background: #0b0c0e;
}

.ml-worlds-scroll {
  @apply h-full overflow-y-auto;
}

.ml-worlds-bg {
  @apply absolute inset-0 overflow-hidden pointer-events-none;
}

.ml-worlds-orb {
  @apply absolute rounded-full;
  filter: blur(80px);
  opacity: 0.1;
}

.ml-worlds-orb--1 {
  width: 500px; height: 500px; top: -150px; right: -100px;
  background: radial-gradient(circle, rgba(34,211,238,0.3), transparent);
  animation: orb-float 8s ease-in-out infinite;
}

.ml-worlds-orb--2 {
  width: 400px; height: 400px; bottom: -100px; left: -100px;
  background: radial-gradient(circle, rgba(34,211,238,0.15), transparent);
  animation: orb-float 10s ease-in-out infinite reverse;
}

@keyframes orb-float {
  0%, 100% { transform: translate(0, 0) scale(1); }
  25% { transform: translate(30px, -30px) scale(1.1); }
  50% { transform: translate(-20px, 20px) scale(0.95); }
  75% { transform: translate(20px, 10px) scale(1.05); }
}

.ml-worlds-content {
  @apply relative z-10 p-8;
}

.ml-hero {
  @apply mb-8;
}

.ml-hero-greeting {
  @apply text-[32px] font-extrabold tracking-tight leading-tight;
  background: linear-gradient(135deg, #f3f4f6 0%, rgba(34,211,238,0.6) 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.ml-hero-sub {
  @apply text-sm mt-1.5;
  color: rgba(156, 163, 175, 0.5);
}

.ml-empty {
  @apply flex flex-col items-center justify-center py-24 gap-3;
}

.ml-empty-emoji {
  @apply text-5xl mb-1;
  filter: grayscale(1) brightness(0.6);
}

.ml-empty-text {
  @apply text-base font-semibold;
  color: rgba(243, 244, 246, 0.4);
}

.ml-empty-sub {
  @apply text-sm;
  color: rgba(156, 163, 175, 0.3);
}

.ml-worlds-grid {
  @apply grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3;
}

.ml-world-card {
  @apply rounded-xl p-4 transition-all duration-300 cursor-pointer relative overflow-hidden;
  background: rgba(22, 23, 29, 0.3);
  border: 1px solid rgba(35, 38, 47, 0.3);
}

.ml-world-card:hover {
  transform: translateY(-2px);
  border-color: rgba(34,211,238,0.15);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15), 0 0 16px rgba(34,211,238,0.04);
}

.ml-world-card-glow {
  @apply absolute -inset-2 opacity-0 transition-opacity duration-300 pointer-events-none;
  background: radial-gradient(ellipse at 50% 0%, rgba(34,211,238,0.06), transparent);
}

.ml-world-card:hover .ml-world-card-glow {
  opacity: 1;
}

.ml-world-card-top {
  @apply flex items-center gap-3 relative;
}

.ml-world-card-icon {
  @apply w-11 h-11 rounded-xl flex items-center justify-center shrink-0 overflow-hidden;
  background: rgba(11, 12, 14, 0.5);
  border: 1px solid rgba(35, 38, 47, 0.2);
  color: rgba(75, 85, 99, 0.4);
}

.ml-world-card-info {
  @apply min-w-0 flex-1;
}

.ml-world-card-name {
  @apply text-sm font-semibold truncate;
  color: rgba(243, 244, 246, 0.85);
}

.ml-world-card-meta {
  @apply flex items-center gap-1.5 mt-1 flex-wrap;
}

.ml-world-card-tag {
  @apply text-[10px] font-medium px-1.5 py-0.5 rounded;
  background: rgba(34,211,238,0.08);
  color: rgba(34,211,238,0.6);
}

.ml-world-card-date {
  @apply text-[10px];
  color: rgba(156, 163, 175, 0.4);
}

.ml-world-card-play {
  @apply w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 shrink-0;
  background: rgba(34,211,238,0.08);
  color: rgba(34,211,238,0.6);
  border: 1px solid rgba(34,211,238,0.1);
}

.ml-world-card-play:hover {
  background: rgba(34,211,238,0.15);
  color: rgba(34,211,238,0.9);
  border-color: rgba(34,211,238,0.2);
  box-shadow: 0 4px 12px rgba(34,211,238,0.1);
}

.ml-world-card-stats {
  @apply flex items-center gap-3 mt-3 pt-3 relative;
  border-top: 1px solid rgba(35, 38, 47, 0.15);
}

.ml-world-stat {
  @apply text-[10px] flex items-center gap-1;
  color: rgba(156, 163, 175, 0.4);
}

.ml-world-card-instance {
  @apply text-[10px] mt-2;
  color: rgba(156, 163, 175, 0.25);
}
</style>
