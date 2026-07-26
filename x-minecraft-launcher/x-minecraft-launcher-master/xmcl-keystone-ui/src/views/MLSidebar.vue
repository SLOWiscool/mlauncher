<template>
  <div class="ml-sidebar">
    <div class="ml-sidebar-glass" />
    <div class="ml-sidebar-shimmer" />

    <div class="flex flex-col items-center w-full px-2 relative z-10">
      <div class="ml-logo">
        S
      </div>

      <nav ref="navRef" class="flex flex-col gap-1 w-full relative">
        <div class="ml-indicator" :style="indicatorStyle">
          <div class="ml-indicator-inner" />
          <div class="ml-indicator-glow" />
        </div>

        <button
          v-for="(item, i) in mainNav"
          :key="item.id"
          :ref="el => setButtonRef(i, el as HTMLElement)"
          :class="[
            'ml-nav-btn',
            isActive(item) ? 'ml-nav-btn--active' : ''
          ]"
          @click="navigate(item.route)"
          :title="item.label"
        >
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="item.icon" />
        </button>
      </nav>

      <div class="ml-divider" />

      <nav class="flex flex-col gap-1 w-full relative">
        <button
          v-for="(item, i) in contentNav"
          :key="item.id"
          :ref="el => setContentRef(i, el as HTMLElement)"
          :class="[
            'ml-nav-btn ml-nav-btn--sm',
            isActive(item) ? 'ml-nav-btn--active' : ''
          ]"
          @click="navigate(item.route)"
          :title="item.label"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="item.icon" />
        </button>
      </nav>
    </div>

    <div class="relative z-10 flex flex-col items-center gap-2">
      <div
        class="ml-avatar"
        :class="{ 'ml-avatar--unsigned': !isLoggedIn }"
        @click="handleAvatarClick"
        :title="isLoggedIn ? (gameProfile?.name || 'Account') : 'Sign In'"
      >
        <template v-if="isLoggedIn">
          <img
            v-if="gameProfile?.name"
            :src="`https://minotar.net/avatar/${gameProfile.name}/36`"
            class="w-full h-full object-cover"
            alt="avatar"
          />
          <svg v-else class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        </template>
        <svg v-else class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
          <polyline points="10 17 15 12 10 7" />
          <line x1="15" y1="12" x2="3" y2="12" />
        </svg>
        <div class="ml-avatar-badge">+</div>
      </div>
      <span v-if="isLoggedIn" class="ml-avatar-name">{{ gameProfile?.name }}</span>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { useRouter, useRoute } from 'vue-router'
import { injection } from '@/util/inject'
import { kUserContext } from '@/composables/user'

const router = useRouter()
const route = useRoute()
const { gameProfile } = injection(kUserContext)
const navRef = ref<HTMLElement | null>(null)
const buttonRefs = ref<HTMLElement[]>([])
const contentRefs = ref<HTMLElement[]>([])

function setButtonRef(i: number, el: HTMLElement) {
  buttonRefs.value[i] = el
}

function setContentRef(i: number, el: HTMLElement) {
  contentRefs.value[i] = el
}

const activeRoute = computed(() => route.path)

const mainNav = [
  {
    id: 'home',
    label: 'Home',
    route: '/library',
    icon: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  },
  {
    id: 'console',
    label: 'Console',
    route: '/console',
    icon: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',
  },
  {
    id: 'settings',
    label: 'Settings',
    route: '/settings',
    icon: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  },
]

const contentNav = [
  {
    id: 'store',
    label: 'Store',
    route: '/store',
    icon: '<path d="M4 4h16v4H4z"/><path d="M4 14h16v4H4z"/><path d="M4 9h16v5H4z"/>',
  },
  {
    id: 'resourcepacks',
    label: 'Resource Packs',
    route: '/resourcepacks',
    icon: '<circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>',
  },
  {
    id: 'shaders',
    label: 'Shaders',
    route: '/shaderpacks',
    icon: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  },
  {
    id: 'worlds',
    label: 'Worlds',
    route: '/worlds',
    icon: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  },
]

const allNavItems = [...mainNav, ...contentNav]

const activeIndex = computed(() => {
  const idx = allNavItems.findIndex(i => isActive(i))
  return idx >= 0 ? idx : 0
})

const activeNavSet = computed(() => {
  const len = mainNav.length
  if (activeIndex.value < len) return 'main'
  return 'content'
})

const indicatorStyle = computed(() => {
  const allRefs = [...buttonRefs.value, ...contentRefs.value]
  const btn = allRefs[activeIndex.value]
  if (!btn || !navRef.value) return { opacity: 0 }
  const navRect = navRef.value.getBoundingClientRect()
  const btnRect = btn.getBoundingClientRect()
  return {
    top: `${btnRect.top - navRect.top}px`,
    height: `${btnRect.height}px`,
    opacity: 1,
  }
})

const isLoggedIn = computed(() => !!gameProfile.value?.name)

function handleAvatarClick() {
  if (isLoggedIn.value) {
    router.push('/me')
  } else {
    showAuth()
  }
}

function showAuth() {
  window.dispatchEvent(new CustomEvent('solstice:show-auth'))
}

function navigate(routePath: string) {
  const [path, queryString] = routePath.split('?')
  if (queryString) {
    const params = Object.fromEntries(new URLSearchParams(queryString))
    router.push({ path, query: params })
  } else {
    router.push(routePath)
  }
}

function isActive(item: { route: string }) {
  const basePath = item.route.split('?')[0]
  if (basePath !== route.path) return false
  if (item.route.includes('type=')) {
    const itemType = new URLSearchParams(item.route.split('?')[1]).get('type')
    return route.query.type === itemType
  }
  return true
}
</script>

<style scoped>
.ml-sidebar {
  @apply w-[72px] h-full flex flex-col items-center justify-between py-4 z-50 select-none relative overflow-hidden;
  background: rgba(11, 12, 14, 0.85);
  border-right: 1px solid rgba(35, 38, 47, 0.4);
}

.ml-sidebar-glass {
  @apply absolute inset-0 pointer-events-none;
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  background: linear-gradient(180deg, rgba(0, 175, 92, 0.03) 0%, transparent 30%, transparent 70%, rgba(0, 175, 92, 0.02) 100%);
}

.ml-sidebar-shimmer {
  @apply absolute inset-0 pointer-events-none;
  background: linear-gradient(90deg, transparent, rgba(0, 175, 92, 0.03) 50%, transparent);
  animation: sidebar-shimmer 4s ease-in-out infinite;
}

@keyframes sidebar-shimmer {
  0%, 100% { transform: translateX(-100%); }
  50% { transform: translateX(100%); }
}

.ml-logo {
  @apply h-[40px] w-[40px] flex items-center justify-center text-white font-black text-base rounded-xl mb-4 relative overflow-hidden;
  background: linear-gradient(135deg, #00af5c, #00bd64, #00d46a);
  box-shadow: 0 4px 16px rgba(0, 175, 92, 0.25), inset 0 1px 0 rgba(255,255,255,0.2);
}

.ml-logo::after {
  content: '';
  @apply absolute inset-0;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2) 50%, transparent);
  animation: sidebar-shimmer 3s ease-in-out infinite;
}

.ml-divider {
  @apply w-8 h-px my-2;
  background: rgba(35, 38, 47, 0.4);
}

.ml-nav-btn {
  @apply w-full h-[38px] flex items-center justify-center rounded-lg transition-all duration-200 relative;
  color: rgba(156, 163, 175, 0.6);
}

.ml-nav-btn:hover {
  color: #f3f4f6;
  background: rgba(22, 23, 29, 0.5);
}

.ml-nav-btn--active {
  color: #00af5c;
  background: rgba(22, 23, 29, 0.7);
  border: 1px solid rgba(35, 38, 47, 0.6);
  box-shadow: 0 0 12px rgba(0, 175, 92, 0.08);
}

.ml-nav-btn--sm {
  @apply h-[32px];
}

.ml-indicator {
  @apply absolute left-0 w-[3px] rounded-r-full pointer-events-none z-10 transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)];
}

.ml-indicator-inner {
  @apply w-full h-full rounded-r-full relative overflow-hidden;
  background: linear-gradient(180deg, rgba(0, 175, 92, 0.7) 0%, rgba(0, 175, 92, 0.3) 50%, transparent 100%);
  box-shadow: 0 0 8px rgba(0, 175, 92, 0.3), inset 0 0 4px rgba(0, 175, 92, 0.15);
  backdrop-filter: blur(2px);
}

.ml-indicator-inner::before {
  content: '';
  @apply absolute top-0 left-0 right-0;
  height: 60%;
  background: linear-gradient(180deg, rgba(255,255,255,0.12) 0%, transparent 100%);
  border-radius: inherit;
}

.ml-indicator-inner::after {
  content: '';
  @apply absolute bottom-0 left-0 right-0 h-[3px];
  background: linear-gradient(90deg, transparent, rgba(0, 175, 92, 0.5), transparent);
  border-radius: inherit;
  animation: liquid-drop 2.5s ease-in-out infinite;
}

.ml-indicator-glow {
  @apply absolute -left-[2px] w-[7px] rounded-r-full opacity-60;
  top: 10%;
  height: 80%;
  background: rgba(0, 175, 92, 0.15);
  filter: blur(4px);
  transition: inherit;
}

@keyframes liquid-drop {
  0% { transform: translateX(-100%); opacity: 0; }
  30% { opacity: 1; }
  70% { opacity: 1; }
  100% { transform: translateX(100%); opacity: 0; }
}

.ml-avatar {
  @apply w-8 h-8 rounded-full overflow-hidden cursor-pointer transition-all duration-200 flex items-center justify-center relative;
  border: 1px solid rgba(35, 38, 47, 0.5);
  background: rgba(22, 23, 29, 0.6);
  backdrop-filter: blur(8px);
  color: rgba(156, 163, 175, 0.4);
}

.ml-avatar:hover {
  border-color: rgba(0, 175, 92, 0.5);
  box-shadow: 0 0 12px rgba(0, 175, 92, 0.15);
  transform: scale(1.05);
  color: rgba(0, 175, 92, 0.6);
}

.ml-avatar--unsigned {
  border: 1.5px dashed rgba(35, 38, 47, 0.4);
  background: rgba(22, 23, 29, 0.3);
}

.ml-avatar--unsigned:hover {
  border-color: rgba(0, 175, 92, 0.4);
  border-style: solid;
}

.ml-avatar-badge {
  @apply absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full flex items-center justify-center text-[7px] font-bold leading-none;
  background: linear-gradient(135deg, #00af5c, #00bd64);
  color: white;
  box-shadow: 0 1px 4px rgba(0, 175, 92, 0.3);
  opacity: 0;
  transition: opacity 0.2s;
}

.ml-avatar--unsigned .ml-avatar-badge {
  opacity: 1;
}

.ml-avatar-name {
  @apply text-[9px] font-medium truncate max-w-[56px] text-center leading-tight;
  color: rgba(156, 163, 175, 0.4);
}
</style>
