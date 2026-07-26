<template>
  <div class="ml-topbar" style="-webkit-app-region: drag">
    <div class="ml-topbar-glass" />
    <div class="ml-topbar-shimmer" />

    <div class="flex items-center gap-2 relative z-10" style="-webkit-app-region: no-drag">
      <button class="ml-topbar-btn" @click="goBack" title="Back">
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>
      <button class="ml-topbar-btn" @click="goForward" title="Forward">
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>
      <div class="ml-topbar-breadcrumb">
        <span class="ml-topbar-brand">Solstice</span>
        <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
        <span class="ml-topbar-page">{{ pageTitle }}</span>
      </div>
    </div>

    <div class="ml-search" style="-webkit-app-region: no-drag">
      <div class="ml-search-icon">
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
        </svg>
      </div>
      <input
        v-model="searchQuery"
        type="text"
        placeholder="Search mods, instances, and more..."
        class="ml-search-input"
      />
    </div>

    <div class="flex items-center gap-1 relative z-10" style="-webkit-app-region: no-drag">
      <button class="ml-win-btn" @click="minimize" title="Minimize">
        <svg class="w-3.5 h-3.5" viewBox="0 0 12 12"><rect y="5" width="12" height="1.5" fill="currentColor"/></svg>
      </button>
      <button class="ml-win-btn" @click="maximize" title="Maximize">
        <svg class="w-3.5 h-3.5" viewBox="0 0 12 12"><rect x="1.5" y="1.5" width="9" height="9" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>
      </button>
      <button class="ml-win-btn ml-win-btn--close" @click="close" title="Close">
        <svg class="w-3.5 h-3.5" viewBox="0 0 12 12"><path d="M1.5 1.5l9 9M10.5 1.5l-9 9" stroke="currentColor" stroke-width="1.5"/></svg>
      </button>
    </div>
  </div>
</template>

<script lang="ts" setup>
const router = useRouter()
const route = useRoute()
const searchQuery = ref('')

const { minimize, maximize, close } = windowController

const pageTitle = computed(() => {
  const path = route.path
  const titles: Record<string, string> = {
    '/library': 'Home',
    '/settings': 'Settings',
    '/store': 'Browse',
    '/resourcepacks': 'Resource Packs',
    '/shaderpacks': 'Shaders',
    '/save': 'Worlds',
    '/me': 'Profile',
    '/console': 'Console',
  }
  const match = Object.entries(titles).find(([p]) => path.startsWith(p))
  return match ? match[1] : 'Home'
})

function goBack() { router.back() }
function goForward() { router.go(1) }
</script>

<style scoped>
.ml-topbar {
  @apply h-[52px] w-full px-4 flex items-center justify-between relative overflow-hidden;
  background: rgba(11, 12, 14, 0.75);
  border-bottom: 1px solid rgba(35, 38, 47, 0.25);
}

.ml-topbar-glass {
  @apply absolute inset-0 pointer-events-none;
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  background: linear-gradient(180deg, rgba(0, 175, 92, 0.03) 0%, transparent 100%);
}

.ml-topbar-shimmer {
  @apply absolute inset-0 pointer-events-none;
  background: linear-gradient(90deg, transparent, rgba(0, 175, 92, 0.015) 50%, transparent);
  animation: topbar-shimmer 5s ease-in-out infinite;
}

@keyframes topbar-shimmer {
  0%, 100% { transform: translateX(-100%); }
  50% { transform: translateX(100%); }
}

.ml-topbar-btn {
  @apply w-7 h-7 flex items-center justify-center rounded-lg transition-all duration-150;
  color: rgba(156, 163, 175, 0.5);
}

.ml-topbar-btn:hover {
  color: #f3f4f6;
  background: rgba(22, 23, 29, 0.5);
}

.ml-topbar-breadcrumb {
  @apply hidden sm:flex items-center gap-2 ml-1;
}

.ml-topbar-brand {
  @apply text-[13px] font-bold tracking-widest uppercase;
  background: linear-gradient(135deg, #f3f4f6 0%, rgba(0, 175, 92, 0.8) 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.ml-topbar-breadcrumb svg {
  color: rgba(156, 163, 175, 0.25);
}

.ml-topbar-page {
  @apply text-[13px] font-medium;
  color: rgba(156, 163, 175, 0.5);
}

.ml-search {
  @apply w-full max-w-[360px] h-[32px] flex items-center gap-2 rounded-lg px-3 transition-all duration-200 relative;
  background: rgba(22, 23, 29, 0.5);
  border: 1px solid rgba(35, 38, 47, 0.3);
}

.ml-search:focus-within {
  border-color: rgba(0, 175, 92, 0.3);
  background: rgba(22, 23, 29, 0.7);
  box-shadow: 0 0 12px rgba(0, 175, 92, 0.04);
}

.ml-search-icon {
  @apply shrink-0;
  color: rgba(75, 85, 99, 0.5);
}

.ml-search:focus-within .ml-search-icon {
  color: rgba(0, 175, 92, 0.5);
}

.ml-search-input {
  @apply bg-transparent border-0 outline-none w-full text-[12px];
  color: rgba(243, 244, 246, 0.8);
}

.ml-search-input::placeholder {
  color: rgba(75, 85, 99, 0.4);
}

.ml-win-btn {
  @apply w-7 h-7 flex items-center justify-center rounded-lg transition-all duration-150;
  color: rgba(156, 163, 175, 0.4);
}

.ml-win-btn:hover {
  background: rgba(22, 23, 29, 0.5);
  color: #f3f4f6;
}

.ml-win-btn--close:hover {
  background: rgba(255, 50, 50, 0.15);
  color: #ff4444;
}
</style>
