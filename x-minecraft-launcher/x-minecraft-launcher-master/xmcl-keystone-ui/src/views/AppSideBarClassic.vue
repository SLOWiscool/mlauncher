<template>
  <div
    v-if="!isHorizontal"
    data-testid="app-sidebar"
    role="navigation"
    aria-orientation="vertical"
    :aria-label="navigationAriaLabel"
    class="sidebar moveable z-10"
    :style="{ backgroundColor: sideBarColor }"
  >
    <div class="sidebar__top">
      <AppSideBarItem
        data-testid="nav-home"
        v-shared-tooltip.right="() => t('home')"
        to="/library"
        :active="route.path === '/library'"
        :aria-label="t('home')"
      >
        <v-icon class="sidebar-item__icon" :size="24">
          home
        </v-icon>
      </AppSideBarItem>

      <AppSideBarItem
        data-testid="nav-store"
        v-shared-tooltip.right="() => t('store.name', 2)"
        to="/store"
        :active="route.path === '/store'"
        :aria-label="storeAriaLabel"
      >
        <v-icon class="sidebar-item__icon" :size="24">
          store
        </v-icon>
      </AppSideBarItem>

      <AppSideBarItem
        data-testid="nav-console"
        v-shared-tooltip.right="() => t('console')"
        to="/console"
        :active="route.path === '/console'"
        :aria-label="t('console')"
      >
        <v-icon class="sidebar-item__icon" :size="24">
          terminal
        </v-icon>
      </AppSideBarItem>

      <AppSideBarItem
        data-testid="nav-settings"
        v-shared-tooltip.right="() => t('setting.name', 2)"
        to="/setting"
        :active="route.path === '/setting'"
        :aria-label="settingsAriaLabel"
      >
        <v-badge
          right
          overlap
          :model-value="state?.updateStatus !== 'none'"
        >
          <template #badge>
            <span aria-hidden="true">{{ 1 }}</span>
          </template>
          <v-icon class="sidebar-item__icon" :size="24">
            settings
          </v-icon>
        </v-badge>
      </AppSideBarItem>
    </div>

    <div class="sidebar__bottom">
      <AppSideBarItem
        id="my-stuff-button"
        data-testid="nav-accounts"
        v-shared-tooltip.right="() => t('myStuff')"
        to="/me"
      >
        <PlayerAvatar
          class="overflow-hidden rounded-full"
          :src="gameProfile?.textures?.SKIN?.url"
          :dimension="32"
        />
      </AppSideBarItem>
    </div>
  </div>

  <div
    v-else
    role="navigation"
    aria-orientation="horizontal"
    :aria-label="navigationAriaLabel"
    class="sidebar-horizontal moveable z-10 rounded-[0.75rem] flex flex-row items-center px-2 h-12 mx-2 my-2 elevation-4"
    :style="{ backgroundColor: sideBarColor }"
  >
    <div v-roving-tabindex role="group" class="flex flex-row items-center flex-grow-0">
      <v-btn icon to="/library" :aria-label="t('home')" class="non-moveable mr-1">
        <v-icon>home</v-icon>
      </v-btn>
      <v-btn icon to="/store" :aria-label="storeAriaLabel" class="non-moveable mr-1">
        <v-icon :size="24">store</v-icon>
      </v-btn>
      <v-btn icon :aria-label="t('console')" class="non-moveable mr-1">
        <v-icon :size="24">terminal</v-icon>
      </v-btn>
      <v-divider vertical class="mx-2 h-6" />
    </div>

    <div class="flex-grow-1 overflow-hidden h-full flex items-center relative" style="min-width: 0;" v-roving-tabindex role="group">
      <AppSideBarInstances />
    </div>

    <div v-roving-tabindex role="group" class="flex flex-row items-center flex-grow-0">
      <v-divider vertical class="mx-2 h-6" />
      <v-btn icon to="/setting" :aria-label="settingsAriaLabel" class="non-moveable mr-1">
        <v-badge right overlap :model-value="state?.updateStatus !== 'none'">
          <template #badge><span aria-hidden="true">{{ 1 }}</span></template>
          <v-icon :size="24">settings</v-icon>
        </v-badge>
      </v-btn>
      <v-btn icon to="/me" :aria-label="t('myStuff')" class="non-moveable">
        <PlayerAvatar :src="gameProfile?.textures?.SKIN?.url" :dimension="28" />
      </v-btn>
    </div>
  </div>
</template>

<script lang="ts" setup>
import PlayerAvatar from '@/components/PlayerAvatar.vue'
import { useDragAutoScroll } from '@/composables/dragAutoScroll'
import { kSettingsState } from '@/composables/setting'
import { useInjectSidebarSettings } from '@/composables/sidebarSettings'
import { kUserContext } from '@/composables/user'
import { vRovingTabindex } from '@/directives/rovingTabindex'
import { vSharedTooltip } from '@/directives/sharedTooltip'
import { injection } from '@/util/inject'
import { useEventListener } from '@vueuse/core'
import AppSideBarInstances from './AppSideBarInstances.vue'
import AppSideBarItem from './AppSideBarItem.vue'

const { sideBarColor } = injection(kTheme)
const { state } = injection(kSettingsState)
const { gameProfile } = injection(kUserContext)
const { position } = useInjectSidebarSettings()

const isHorizontal = computed(() => position.value === 'top' || position.value === 'bottom')

const { t } = useI18n()
const route = useRoute()

const navigationAriaLabel = 'Sidebar navigation'
const storeAriaLabel = computed(() => t('store.name', 2))
const settingsAriaLabel = computed(() => t('setting.name', 2))
</script>

<style scoped>
.sidebar {
  min-width: 64px;
  width: 64px;
  max-height: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px 0;
  overflow: hidden;
}

.sidebar__top {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
  gap: 4px;
}

.sidebar__bottom {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-bottom: 12px;
}
</style>
