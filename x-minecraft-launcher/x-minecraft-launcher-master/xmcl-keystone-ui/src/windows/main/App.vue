<template>
  <v-app v-if="!showSetup" class="h-full max-h-screen overflow-hidden" :class="{ 'dark': isDark }">
    <div class="w-screen h-screen overflow-hidden select-none text-white font-sans antialiased flex relative" style="background:#0d0e11">
      <div class="absolute inset-0 overflow-hidden pointer-events-none">
        <div class="absolute rounded-full" style="width:600px;height:600px;top:-200px;right:-150px;background:radial-gradient(circle,rgba(0,175,92,0.06),transparent);filter:blur(100px);animation:bg-orb 12s ease-in-out infinite" />
        <div class="absolute rounded-full" style="width:500px;height:500px;bottom:-150px;left:-150px;background:radial-gradient(circle,rgba(0,175,92,0.04),transparent);filter:blur(100px);animation:bg-orb 15s ease-in-out infinite reverse" />
      </div>
      <MLSidebar />
      <div class="flex-1 flex flex-col min-w-0 h-full relative z-10">
        <MLTopBar />
        <router-view v-slot="{ Component }">
          <transition name="fade-transition" mode="out-in">
            <component :is="Component" class="flex-1 flex flex-col min-h-0" />
          </transition>
        </router-view>
      </div>
    </div>

    <AppContextMenu />
    <AppNotifier />
    <AppCommandPalette />
    <AppAgentChat v-if="developerMode" />
    <AppFeedbackDialog />
    <AppTaskDialog />
    <AppAddInstanceDialog />
    <AppModpackUpdateDialog />
    <AppShareInstanceDialog />
    <AppInstanceDeleteDialog />
    <AppGameExitDialog />
    <AppLaunchBlockedDialog />
    <AppUnauthenticatedWarningDialog />
    <AppImageDialog />
    <AppJoinServerDialog />
    <AppSharedTooltip />
    <AppInstallSkipDialog />
    <AppMigrateWizardDialog />
    <AppMinecraftFriendsDialog />
    <UserProfileDialog :value="userProfileDialogShown" @input="userProfileDialogShown = $event" />
    <AppModrinthLoginDialog />
    <AppSideBarGroupSettingDialog :default-color="defaultColor" />
    <ModGroupSelectDialog />
    <MLAuthDialog v-if="showAuth" @close="showAuth = false" />
    <AppGamepadPrompt />
  </v-app>
  <v-app v-else class="h-full max-h-screen overflow-hidden" :class="{ 'dark': isDark }">
    <div class="w-screen h-screen overflow-hidden" style="background:#0d0e11">
      <Setup @ready="onReady" />
    </div>
    <UserProfileDialog :value="userProfileDialogShown" @input="userProfileDialogShown = $event" />
    <AppFeedbackDialog />
    <AppGamepadPrompt />
  </v-app>
</template>

<script lang=ts setup>
import '@/assets/common.css'
import AppImageDialog from '@/components/AppImageDialog.vue'
import AppSharedTooltip from '@/components/AppSharedTooltip.vue'
import { useAuthProfileImportNotification } from '@/composables/authProfileImport'
import { useAgentChatHotkey } from '@/composables/agentChat'
import { kAgent, installAgentDevLauncher, useAgent } from '@/composables/agent'
import { useCommandPaletteHotkey } from '@/composables/commandPalette'
import { useDefaultErrorHandler } from '@/composables/errorHandler'
import { kInstance } from '@/composables/instance'
import { kLaunchButton, useLaunchButton } from '@/composables/launchButton'
import { kLocalizedContent, useLocalizedContentControl } from '@/composables/localizedContent'
import { useNotifier } from '@/composables/notifier'
import { kCompact } from '@/composables/scrollTop'
import { kSettingsState } from '@/composables/setting'
import { kTheme } from '@/composables/theme'
import { kTutorial } from '@/composables/tutorial'
import { kInFocusMode } from '@/composables/uiLayout'
import { kSidebarSettings, useInjectSidebarSettings, useSidebarSettings } from '@/composables/sidebarSettings'
import { basename } from '@/util/basename'
import { injection } from '@/util/inject'
import AppAddInstanceDialog from '@/views/AppAddInstanceDialog.vue'
import AppModpackUpdateDialog from '@/views/AppModpackUpdateDialog.vue'
import AppAgentChat from '@/views/AppAgentChat.vue'
import AppCommandPalette from '@/views/AppCommandPalette.vue'
import AppContextMenu from '@/views/AppContextMenu.vue'
import AppFeedbackDialog from '@/views/AppFeedbackDialog.vue'
import AppGameExitDialog from '@/views/AppGameExitDialog.vue'
import AppInstallSkipDialog from '@/views/AppInstallSkipDialog.vue'
import AppInstanceDeleteDialog from '@/views/AppInstanceDeleteDialog.vue'
import AppLaunchBlockedDialog from '@/views/AppLaunchBlockedDialog.vue'
import AppUnauthenticatedWarningDialog from '@/views/AppUnauthenticatedWarningDialog.vue'
import AppJoinServerDialog from '@/views/AppJoinServerDialog.vue'
import AppMigrateWizardDialog from '@/views/AppMigrateWizardDialog.vue'
import AppMinecraftFriendsDialog from '@/views/AppMinecraftFriendsDialog.vue'
import UserProfileDialog from '@/components/UserProfileDialog.vue'
import AppModrinthLoginDialog from '@/views/AppModrinthLoginDialog.vue'
import AppNotifier from '@/views/AppNotifier.vue'
import AppShareInstanceDialog from '@/views/AppShareInstanceDialog.vue'
import AppTaskDialog from '@/views/AppTaskDialog.vue'
import Setup from '@/views/Setup.vue'
import MLSidebar from '@/views/MLSidebar.vue'
import MLTopBar from '@/views/MLTopBar.vue'
import MLAuthDialog from '@/views/MLAuthDialog.vue'
import { useLocalStorage, useMediaQuery } from '@vueuse/core'
import { kInstanceLauncher, useInstanceLauncher } from '@/composables/instanceLauncher'
import { kMinecraftFriends, useMinecraftFriendsImpl } from '@/composables/minecraftFriends'
import { useUserMenuControl } from '@/composables/userMenu'
import { UserSkinRenderPaused } from '@/composables/userSkin'
import AppSideBarGroupSettingDialog from '@/views/AppSideBarGroupSettingDialog.vue'
import ModGroupSelectDialog from '@/views/ModGroupSelectDialog.vue'
import AppGamepadPrompt from '@/views/AppGamepadPrompt.vue'
import { useInstanceGroupDefaultColor } from '@/composables/instanceGroup'

const showSetup = ref(location.search.indexOf('bootstrap') !== -1)
const { state } = injection(kSettingsState)
const developerMode = computed(() => state.value?.developerMode ?? false)

provide('streamerMode', useLocalStorage('streamerMode', false, { writeDefaults: false }))
provide(kLocalizedContent, useLocalizedContentControl())
provide(kInstanceLauncher, useInstanceLauncher())
provide(kMinecraftFriends, useMinecraftFriendsImpl())

const agent = useAgent()
provide(kAgent, agent)
installAgentDevLauncher(agent)

const userProfileDialogShown = ref(false)
const userMenu = useUserMenuControl()
userMenu.on(() => { userProfileDialogShown.value = true })
const showAuth = ref(false)
onMounted(() => {
  window.addEventListener('solstice:show-auth', () => { showAuth.value = true })
})
const route = useRoute()
provide(UserSkinRenderPaused, computed(() => !userProfileDialogShown.value && route.path !== '/me'))

useCommandPaletteHotkey()
useAgentChatHotkey(developerMode)

const defaultColor = useInstanceGroupDefaultColor()

const modes = useLocalStorage('instanceEnabledDashboard', {} as Record<string, boolean>)
const { path } = injection(kInstance)
const isLessThan490px = useMediaQuery('(max-height: 570px)')
provide(kInFocusMode, computed({
  get() {
    const less = isLessThan490px.value
    const isDashboard = modes.value[basename(path.value)]
    if (isDashboard === undefined) return true
    if (less) return false
    return !isDashboard
  },
  set(inFocus) {
    const isDashboard = !inFocus
    modes.value = { ...modes.value, [basename(path.value)]: isDashboard }
  },
}))

provide(kLaunchButton, useLaunchButton())

const compact = ref(false)
provide(kCompact, compact)

const headerHeight = ref(0)
provide('headerHeight', headerHeight)

const { appBarColor, dark } = injection(kTheme)

watch(dark, (newVal) => {
  state.value?.themeSet(newVal === 'system' ? newVal : newVal ? 'dark' : 'light')
}, { immediate: true })

const tutor = injection(kTutorial)
const onReady = async (data: any) => {
  await nextTick()
  showSetup.value = false
  await nextTick()
  if (state.value) {
    state.value.themeSet(data.theme)
  } else {
    const unwatch = watch(state, (state) => {
      if (state) {
        state.themeSet(data.theme)
      }
      unwatch()
    })
  }
  tutor.start()
}

const { isDark } = injection(kTheme)
const { notify } = useNotifier()
useDefaultErrorHandler(notify)
useAuthProfileImportNotification(notify)
</script>

<style>
@keyframes bg-orb {
  0%, 100% { transform: translate(0, 0) scale(1); }
  25% { transform: translate(40px, -30px) scale(1.1); }
  50% { transform: translate(-30px, 40px) scale(0.9); }
  75% { transform: translate(20px, 20px) scale(1.05); }
}

.v-input__icon--prepend {
  margin-right: 7px;
}
img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}
</style>
