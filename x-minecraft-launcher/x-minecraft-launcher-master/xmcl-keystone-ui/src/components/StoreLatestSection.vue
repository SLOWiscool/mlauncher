<template>
  <section class="mb-12" role="region" :aria-labelledby="headingId">
    <h2
      :id="headingId"
      class="text-2xl font-bold mb-6 flex items-center gap-3"
    >
      <v-icon color="green" size="large" aria-hidden="true">xmcl:minecraft</v-icon>
      {{ t('store.latestMinecraft') }}
      <v-btn
        class="ml-2"
        icon="refresh"
        variant="text"
        size="small"
        :aria-label="t('shared.refresh')"
        @click="refresh"
      />
    </h2>
    <div
      v-roving-tabindex
      role="group"
      :aria-labelledby="headingId"
      class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
    >
      <StoreExploreCardModern
        v-for="item in displayItems"
        :key="`minecraft-${item.id}`"
        :value="item"
        @click="emit('enter', item.type, item.id)"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useId } from 'vue'
import { useRecentMinecraftItems } from '@/composables/useRecentMinecraftItems'
import StoreExploreCardModern from './StoreExploreCardModern.vue'

const emit = defineEmits<{ enter: [type: string, id: string] }>()

const { t } = useI18n()
const headingId = useId()

const galleryMappings = ref<Record<string, { name: string; description: string }>>({})
const { recentMinecraftItems: allItems } = useRecentMinecraftItems(galleryMappings)

const offset = ref(0)

const displayItems = computed(() => {
  const items = allItems.value
  if (items.length === 0) return []
  const o = offset.value % items.length
  const rotated = [...items.slice(o), ...items.slice(0, o)]
  return rotated.slice(0, 8)
})

const refresh = () => {
  offset.value += 8
}
</script>
