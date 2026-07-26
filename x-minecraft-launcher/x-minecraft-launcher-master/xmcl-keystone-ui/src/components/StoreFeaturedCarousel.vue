<template>
  <div class="mb-12">
    <h2 class="text-2xl font-bold mb-6 flex items-center gap-3">
      <v-icon color="orange" size="large">local_fire_department</v-icon>
      {{ t('store.trending') }}
    </h2>
    <v-carousel
      cycle
      height="400"
      hide-delimiter-background
      show-arrows="hover"
      color="white"
      class="rounded-3xl overflow-hidden"
      interval="6000"
    >
      <template #prev="{ props: btnProps }">
        <v-btn
          variant="plain"
          icon="chevron_left"
          :color="arrowColor"
          @click="btnProps.onClick"
        />
      </template>
      <template #next="{ props: btnProps }">
        <v-btn
          variant="plain"
          icon="chevron_right"
          :color="arrowColor"
          @click="btnProps.onClick"
        />
      </template>
      <v-carousel-item v-for="(g, i) in popularItems" :key="i">
        <StoreGallery :gallery="g" @enter="emit('enter', g.type, g.id)" />
      </v-carousel-item>
    </v-carousel>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTheme } from 'vuetify'
import StoreGallery from './StoreGallery.vue'
import { usePopularItems } from '@/composables/usePopularItems'

const emit = defineEmits<{ enter: [type: string, id: string] }>()

const { t } = useI18n()
const theme = useTheme()
const isDark = computed(() => theme.global.name.value === 'dark')
const arrowColor = computed(() => (isDark.value ? 'white' : 'black'))

const galleryMappings = ref<Record<string, { name: string; description: string }>>({})
const { popularItems } = usePopularItems(galleryMappings)
</script>
