<template>
  <div class="ml-dashboard">
    <div class="ml-dashboard-bg">
      <div class="ml-dashboard-orb ml-dashboard-orb--1" />
      <div class="ml-dashboard-orb ml-dashboard-orb--2" />
      <div class="ml-dashboard-orb ml-dashboard-orb--3" />
    </div>

    <div class="ml-dashboard-scroll">
      <div class="ml-dashboard-content">
        <div class="ml-dashboard-main">
          <div class="ml-hero">
            <div class="ml-hero-greeting">{{ greeting }}</div>
            <div class="ml-hero-sub">{{ greetingSub }}</div>
          </div>

          <div class="ml-categories">
            <div
              v-for="cat in categories"
              :key="cat.id"
              class="ml-cat-card"
              @click="browseCategory(cat)"
            >
              <div class="ml-cat-card-bg" :style="{ background: cat.gradient }" />
              <div class="ml-cat-card-shimmer" />
              <div class="ml-cat-card-icon" v-html="cat.icon" />
              <div class="ml-cat-card-info">
                <div class="ml-cat-card-title">{{ cat.label }}</div>
                <div class="ml-cat-card-count">{{ cat.count }}+ available</div>
              </div>
              <svg class="ml-cat-card-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="9 18 15 12 9 6" /></svg>
            </div>
          </div>

          <div class="ml-section-header">
            <div class="ml-section-header-left">
              <svg class="ml-section-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/></svg>
              <span>Instances</span>
              <span class="ml-section-header-count">{{ instances.length }}</span>
            </div>
            <button class="ml-section-header-action" @click="createInstance">
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              New Instance
            </button>
          </div>

          <div v-if="instances.length === 0" class="ml-empty">
            <div class="ml-empty-graphic">
              <svg viewBox="0 0 80 80" fill="none" stroke="currentColor" stroke-width="1">
                <rect x="10" y="15" width="60" height="40" rx="4" stroke-opacity="0.2" />
                <path d="M30 63h20" stroke-opacity="0.2" />
                <path d="M40 55v12" stroke-opacity="0.2" />
                <circle cx="22" cy="35" r="3" fill="currentColor" fill-opacity="0.1" stroke="none" />
                <circle cx="40" cy="35" r="8" fill="currentColor" fill-opacity="0.1" stroke="none" />
                <circle cx="58" cy="35" r="5" fill="currentColor" fill-opacity="0.08" stroke="none" />
              </svg>
            </div>
            <p class="ml-empty-title">No instances yet</p>
            <p class="ml-empty-sub">Create your first instance to start modding Minecraft</p>
            <button class="ml-empty-action" @click="createInstance">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Create Instance
            </button>
          </div>

          <div v-else class="ml-grid">
            <div
              v-for="inst in instances"
              :key="inst.path"
              class="ml-card"
              @click="openInstance(inst)"
            >
              <div class="ml-card-bg" />
              <div class="ml-card-glow" />
              <div class="ml-card-top">
                <div class="ml-card-icon">
                  <img
                    v-if="inst.icon"
                    :src="inst.icon"
                    class="w-full h-full object-cover"
                    alt=""
                  />
                  <svg v-else class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8"/><path d="M12 17v4"/>
                  </svg>
                </div>
                <div class="ml-card-meta">
                  <div class="ml-card-name">{{ inst.name }}</div>
                  <div class="ml-card-version">{{ inst.runtime?.minecraft || '?' }}</div>
                </div>
              </div>
              <div class="ml-card-divider" />
              <div class="ml-card-bottom">
                <div class="ml-card-status" :class="inst.state === 'ready' ? 'ml-card-status--ready' : 'ml-card-status--loading'">
                  <span class="ml-card-status-dot" />
                  {{ inst.state === 'ready' ? 'Ready' : inst.state || 'Unknown' }}
                </div>
                <button
                  class="ml-card-play"
                  @click.stop="launchInstance(inst)"
                >
                  <svg class="w-3 h-3" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                  Launch
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="ml-dashboard-side">
          <div class="ml-panel ml-news-panel">
            <div class="ml-panel-header">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h2"/></svg>
              Latest News
            </div>
            <div class="ml-panel-body">
              <div
                v-for="(item, i) in news"
                :key="i"
                class="ml-news-item"
              >
                <div class="ml-news-dot" :style="{ animationDelay: `${i * 0.5}s` }" />
                <div class="ml-news-content">
                  <div class="ml-news-title">{{ item.title }}</div>
                  <div class="ml-news-summary">{{ item.summary }}</div>
                </div>
              </div>
            </div>
            <div class="ml-panel-footer">
              <button class="ml-panel-footer-btn">
                View all news
                <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
              </button>
            </div>
          </div>

          <div class="ml-panel ml-servers-panel">
            <div class="ml-panel-header">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><path d="M6 6h.01M6 18h.01"/></svg>
              Quick Access
            </div>
            <div class="ml-panel-body ml-panel-body--compact">
              <button class="ml-quick-btn" @click="browseCategory({ route: '/store' } as any)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16v4H4z"/><path d="M4 14h16v4H4z"/><path d="M4 9h16v5H4z"/></svg>
                Browse Mods
              </button>
              <button class="ml-quick-btn" @click="browseCategory({ route: '/resourcepacks' } as any)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
                Resource Packs
              </button>
              <button class="ml-quick-btn" @click="openSettings">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                Settings
              </button>
              <button class="ml-quick-btn ml-quick-btn--accent" @click="showAuth">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
                {{ isLoggedIn ? 'Account' : 'Sign In' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { kUserContext } from '@/composables/user'
import { useService } from '@/composables/service'
import { useState } from '@/composables/syncableState'
import { InstanceServiceKey, InstanceState } from '@xmcl/runtime-api'
import type { Instance } from '@xmcl/instance'
import { injection } from '@/util/inject'

const router = useRouter()
const { gameProfile } = injection(kUserContext)
const { getSharedInstancesState } = useService(InstanceServiceKey)
const { state } = useState(getSharedInstancesState, class extends InstanceState {})

const instances = computed(() => state.value?.instances ?? [])
const isLoggedIn = computed(() => !!gameProfile.value?.name)

const username = computed(() => gameProfile.value?.name || 'Player')

const greeting = computed(() => {
  const h = new Date().getHours()
  const timeGreeting = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
  return isLoggedIn.value ? `${timeGreeting}, ${username.value}` : 'Welcome to Solstice'
})

const greetingSub = computed(() => {
  return isLoggedIn.value
    ? `${instances.value.length} instance${instances.value.length !== 1 ? 's' : ''} ready`
    : 'Sign in to sync your profile and manage your instances'
})

const categories = [
  {
    id: 'store',
    label: 'Modpacks',
    route: '/store',
    count: '12k+',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 4h7v7H4z"/><path d="M4 13h7v7H4z"/><path d="M13 4h7v7h-7z"/><path d="M13 13h7v7h-7z"/></svg>',
    gradient: 'linear-gradient(135deg, rgba(0,175,92,0.15), rgba(0,175,92,0.05))',
  },
  {
    id: 'resourcepacks',
    label: 'Resource Packs',
    route: '/resourcepacks',
    count: '8k+',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>',
    gradient: 'linear-gradient(135deg, rgba(236,72,153,0.15), rgba(236,72,153,0.05))',
  },
  {
    id: 'shaders',
    label: 'Shaders',
    route: '/shaderpacks',
    count: '2k+',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    gradient: 'linear-gradient(135deg, rgba(250,204,21,0.15), rgba(250,204,21,0.05))',
  },
  {
    id: 'worlds',
    label: 'Worlds',
    route: '/worlds',
    count: '--',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    gradient: 'linear-gradient(135deg, rgba(34,211,238,0.15), rgba(34,211,238,0.05))',
  },
]

const news = [
  { title: 'Solstice v1.0 Released', summary: 'Experience the all-new Solstice launcher with a redesigned UI, faster downloads, and improved mod support for Minecraft 1.21.' },
  { title: 'Fabric 1.21.4 Now Supported', summary: 'The latest Fabric Loader is now compatible. Update your mods and enjoy the newest Minecraft features.' },
  { title: 'Performance Improvements', summary: 'We have optimized asset loading and reduced memory usage. Launch times improved by up to 40%.' },
]

function browseCategory(cat: { route: string }) {
  router.push(cat.route)
}

function createInstance() {
  router.push({ path: '/', query: { create: '1' } })
}

function openInstance(inst: Instance) {
  router.push({ path: '/', query: { instance: inst.path } })
}

function launchInstance(inst: Instance) {
  router.push({ path: '/', query: { instance: inst.path } })
}

function openSettings() {
  router.push('/settings')
}

function showAuth() {
  window.dispatchEvent(new CustomEvent('solstice:show-auth'))
}
</script>

<style scoped>
.ml-dashboard {
  @apply flex-1 relative;
  background: #0b0c0e;
}

.ml-dashboard-scroll {
  @apply h-full overflow-y-auto;
}

.ml-dashboard-bg {
  @apply absolute inset-0 overflow-hidden pointer-events-none;
}

.ml-dashboard-orb {
  @apply absolute rounded-full;
  filter: blur(80px);
  opacity: 0.12;
}

.ml-dashboard-orb--1 {
  width: 500px; height: 500px; top: -150px; right: -100px;
  background: radial-gradient(circle, rgba(0, 175, 92, 0.4), transparent);
  animation: orb-float 8s ease-in-out infinite;
}

.ml-dashboard-orb--2 {
  width: 400px; height: 400px; bottom: -100px; left: -100px;
  background: radial-gradient(circle, rgba(0, 175, 92, 0.2), transparent);
  animation: orb-float 10s ease-in-out infinite reverse;
}

.ml-dashboard-orb--3 {
  width: 300px; height: 300px; top: 40%; left: 50%;
  background: radial-gradient(circle, rgba(0, 175, 92, 0.15), transparent);
  animation: orb-float 12s ease-in-out infinite 2s;
}

@keyframes orb-float {
  0%, 100% { transform: translate(0, 0) scale(1); }
  25% { transform: translate(30px, -30px) scale(1.1); }
  50% { transform: translate(-20px, 20px) scale(0.95); }
  75% { transform: translate(20px, 10px) scale(1.05); }
}

.ml-dashboard-content {
  @apply relative z-10 p-8 flex gap-8 min-h-full;
}

.ml-dashboard-main {
  @apply flex-1 min-w-0;
}

.ml-dashboard-side {
  @apply w-[320px] shrink-0 flex flex-col gap-4;
}

.ml-hero {
  @apply mb-8;
}

.ml-hero-greeting {
  @apply text-[32px] font-extrabold tracking-tight leading-tight;
  background: linear-gradient(135deg, #f3f4f6 0%, rgba(0, 175, 92, 0.6) 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.ml-hero-sub {
  @apply text-sm mt-1.5;
  color: rgba(156, 163, 175, 0.5);
}

.ml-categories {
  @apply grid grid-cols-3 gap-3 mb-8;
}

.ml-cat-card {
  @apply rounded-xl p-4 cursor-pointer transition-all duration-300 relative overflow-hidden;
  background: rgba(22, 23, 29, 0.4);
  border: 1px solid rgba(35, 38, 47, 0.3);
}

.ml-cat-card:hover {
  transform: translateY(-2px);
  border-color: rgba(35, 38, 47, 0.6);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
}

.ml-cat-card-bg {
  @apply absolute inset-0 opacity-0 transition-opacity duration-300;
}

.ml-cat-card:hover .ml-cat-card-bg {
  opacity: 1;
}

.ml-cat-card-shimmer {
  @apply absolute inset-0 pointer-events-none opacity-0 transition-opacity duration-300;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.03) 50%, transparent);
}

.ml-cat-card:hover .ml-cat-card-shimmer {
  opacity: 1;
  animation: card-shimmer 2s ease-in-out infinite;
}

.ml-cat-card-icon {
  @apply w-7 h-7 mb-2.5 relative;
  color: rgba(243, 244, 246, 0.6);
}

.ml-cat-card:hover .ml-cat-card-icon {
  color: rgba(243, 244, 246, 0.9);
}

.ml-cat-card-info {
  @apply relative;
}

.ml-cat-card-title {
  @apply text-sm font-semibold mb-0.5;
  color: rgba(243, 244, 246, 0.85);
}

.ml-cat-card-count {
  @apply text-xs;
  color: rgba(156, 163, 175, 0.4);
}

.ml-cat-card-arrow {
  @apply absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 opacity-0 transition-all duration-300;
  color: rgba(0, 175, 92, 0.5);
  transform: translateY(-50%) translateX(-4px);
}

.ml-cat-card:hover .ml-cat-card-arrow {
  opacity: 1;
  transform: translateY(-50%) translateX(0);
}

@keyframes card-shimmer {
  0%, 100% { transform: translateX(-100%); }
  50% { transform: translateX(100%); }
}

.ml-section-header {
  @apply flex items-center justify-between mb-4;
}

.ml-section-header-left {
  @apply flex items-center gap-2 text-sm font-semibold;
  color: rgba(243, 244, 246, 0.8);
}

.ml-section-header-icon {
  @apply w-4 h-4;
  color: rgba(156, 163, 175, 0.5);
}

.ml-section-header-count {
  @apply text-[11px] font-medium px-1.5 py-0.5 rounded-md;
  background: rgba(35, 38, 47, 0.4);
  color: rgba(156, 163, 175, 0.5);
}

.ml-section-header-action {
  @apply text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all duration-200;
  background: rgba(0, 175, 92, 0.1);
  color: rgba(0, 175, 92, 0.8);
  border: 1px solid rgba(0, 175, 92, 0.15);
}

.ml-section-header-action:hover {
  background: rgba(0, 175, 92, 0.15);
  border-color: rgba(0, 175, 92, 0.25);
  box-shadow: 0 4px 12px rgba(0, 175, 92, 0.1);
}

.ml-empty {
  @apply flex flex-col items-center justify-center py-20 gap-3;
}

.ml-empty-graphic {
  @apply w-20 h-20 mb-2;
  color: rgba(156, 163, 175, 0.08);
}

.ml-empty-title {
  @apply text-base font-semibold;
  color: rgba(243, 244, 246, 0.5);
}

.ml-empty-sub {
  @apply text-sm;
  color: rgba(156, 163, 175, 0.35);
}

.ml-empty-action {
  @apply mt-2 text-sm font-semibold px-4 py-2 rounded-lg flex items-center gap-2 transition-all duration-200;
  background: rgba(0, 175, 92, 0.1);
  color: rgba(0, 175, 92, 0.8);
  border: 1px solid rgba(0, 175, 92, 0.15);
}

.ml-empty-action:hover {
  background: rgba(0, 175, 92, 0.15);
  border-color: rgba(0, 175, 92, 0.25);
  box-shadow: 0 4px 12px rgba(0, 175, 92, 0.1);
}

.ml-grid {
  @apply grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3;
}

.ml-card {
  @apply rounded-xl p-4 transition-all duration-300 cursor-pointer relative overflow-hidden;
  background: rgba(22, 23, 29, 0.3);
  border: 1px solid rgba(35, 38, 47, 0.3);
}

.ml-card:hover {
  transform: translateY(-2px);
  border-color: rgba(0, 175, 92, 0.15);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15), 0 0 16px rgba(0, 175, 92, 0.04);
}

.ml-card-bg {
  @apply absolute inset-0 opacity-0 transition-opacity duration-300 pointer-events-none;
  background: linear-gradient(180deg, rgba(0, 175, 92, 0.03) 0%, transparent 100%);
}

.ml-card:hover .ml-card-bg {
  opacity: 1;
}

.ml-card-glow {
  @apply absolute -inset-2 opacity-0 transition-opacity duration-300 pointer-events-none;
  background: radial-gradient(ellipse at 50% 0%, rgba(0, 175, 92, 0.06), transparent);
}

.ml-card:hover .ml-card-glow {
  opacity: 1;
}

.ml-card-top {
  @apply flex items-center gap-3 relative;
}

.ml-card-icon {
  @apply w-10 h-10 rounded-lg flex items-center justify-center shrink-0 overflow-hidden;
  background: rgba(11, 12, 14, 0.5);
  border: 1px solid rgba(35, 38, 47, 0.2);
  color: rgba(75, 85, 99, 0.4);
}

.ml-card-meta {
  @apply min-w-0;
}

.ml-card-name {
  @apply text-sm font-semibold truncate;
  color: rgba(243, 244, 246, 0.85);
}

.ml-card-version {
  @apply text-[11px] mt-0.5;
  color: rgba(156, 163, 175, 0.4);
}

.ml-card-divider {
  @apply h-px my-3;
  background: rgba(35, 38, 47, 0.2);
}

.ml-card-bottom {
  @apply flex items-center justify-between relative;
}

.ml-card-status {
  @apply text-[11px] flex items-center gap-1.5 font-medium;
  color: rgba(156, 163, 175, 0.5);
}

.ml-card-status-dot {
  @apply w-1.5 h-1.5 rounded-full;
}

.ml-card-status--ready .ml-card-status-dot {
  background: rgba(0, 175, 92, 0.6);
  box-shadow: 0 0 6px rgba(0, 175, 92, 0.3);
}

.ml-card-status--loading .ml-card-status-dot {
  background: rgba(250, 204, 21, 0.6);
  animation: pulse-dot 1.5s ease-in-out infinite;
}

.ml-card-play {
  @apply text-[11px] font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all duration-200;
  background: linear-gradient(135deg, rgba(0, 175, 92, 0.8), rgba(0, 189, 100, 0.8));
  color: white;
}

.ml-card-play:hover {
  background: linear-gradient(135deg, rgba(0, 175, 92, 1), rgba(0, 189, 100, 1));
  box-shadow: 0 4px 12px rgba(0, 175, 92, 0.2);
  transform: scale(1.03);
}

@keyframes pulse-dot {
  0%, 100% { opacity: 0.5; transform: scale(1); }
  50% { opacity: 1; transform: scale(1.3); }
}

.ml-panel {
  @apply rounded-xl relative overflow-hidden;
  background: rgba(22, 23, 29, 0.3);
  border: 1px solid rgba(35, 38, 47, 0.3);
  backdrop-filter: blur(12px);
}

.ml-panel-header {
  @apply text-[11px] font-bold uppercase tracking-wider px-4 py-3 flex items-center gap-2;
  color: rgba(156, 163, 175, 0.45);
  border-bottom: 1px solid rgba(35, 38, 47, 0.15);
}

.ml-panel-body {
  @apply p-3 flex flex-col gap-1.5;
}

.ml-panel-body--compact {
  @apply p-2 gap-1;
}

.ml-panel-footer {
  @apply border-t border-[rgba(35,38,47,0.15)] px-4 py-2.5;
}

.ml-panel-footer-btn {
  @apply text-[11px] font-semibold flex items-center gap-1 transition-colors duration-200 w-full justify-center;
  color: rgba(156, 163, 175, 0.5);
}

.ml-panel-footer-btn:hover {
  color: rgba(0, 175, 92, 0.7);
}

.ml-news-item {
  @apply flex items-start gap-2.5 p-2.5 rounded-lg transition-all duration-200 cursor-pointer;
}

.ml-news-item:hover {
  background: rgba(11, 12, 14, 0.3);
}

.ml-news-dot {
  @apply w-1.5 h-1.5 rounded-full shrink-0 mt-1;
  background: rgba(0, 175, 92, 0.5);
  animation: news-dot 2s ease-in-out infinite;
  box-shadow: 0 0 6px rgba(0, 175, 92, 0.3);
}

@keyframes news-dot {
  0%, 100% { opacity: 0.4; transform: scale(1); }
  50% { opacity: 1; transform: scale(1.3); box-shadow: 0 0 10px rgba(0, 175, 92, 0.5); }
}

.ml-news-content {
  @apply min-w-0;
}

.ml-news-title {
  @apply text-[12px] font-semibold mb-0.5 leading-snug;
  color: rgba(243, 244, 246, 0.75);
}

.ml-news-summary {
  @apply text-[11px] leading-relaxed;
  color: rgba(156, 163, 175, 0.4);
}

.ml-quick-btn {
  @apply w-full text-[12px] font-medium px-3 py-2 rounded-lg flex items-center gap-2.5 transition-all duration-200;
  color: rgba(156, 163, 175, 0.6);
  background: rgba(11, 12, 14, 0.3);
  border: 1px solid rgba(35, 38, 47, 0.2);
}

.ml-quick-btn:hover {
  color: rgba(243, 244, 246, 0.8);
  background: rgba(11, 12, 14, 0.5);
  border-color: rgba(35, 38, 47, 0.4);
}

.ml-quick-btn svg {
  @apply w-4 h-4 shrink-0;
}

.ml-quick-btn--accent {
  color: rgba(0, 175, 92, 0.7);
  border-color: rgba(0, 175, 92, 0.15);
  background: rgba(0, 175, 92, 0.08);
}

.ml-quick-btn--accent:hover {
  color: rgba(0, 175, 92, 1);
  background: rgba(0, 175, 92, 0.12);
  border-color: rgba(0, 175, 92, 0.25);
}
</style>
