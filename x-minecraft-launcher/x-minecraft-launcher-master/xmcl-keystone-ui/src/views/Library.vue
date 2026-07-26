<template>
  <div class="library">
    <div class="library-header">
      <h1 class="library-title">Library</h1>
    </div>
    <div v-if="instances.length === 0" class="library-empty">
      <v-icon size="48" class="mb-4" style="opacity:0.3">inventory_2</v-icon>
      <p style="opacity:0.4">No instances yet</p>
    </div>
    <div v-else class="library-grid">
      <div
        v-for="inst in instances"
        :key="inst.path"
        class="instance-card"
        @click="openInstance(inst)"
      >
        <div class="instance-card-media">
          <div class="instance-card-icon-wrapper">
            <v-icon size="48" style="opacity:0.3">inventory_2</v-icon>
          </div>
          <div class="instance-card-play-overlay">
            <v-btn
              class="instance-card-play-btn"
              color="primary"
              icon
              size="large"
              @click.stop
            >
              <v-icon size="28">play_arrow</v-icon>
            </v-btn>
          </div>
        </div>
        <div class="instance-card-info">
          <div class="instance-card-name">{{ inst.name }}</div>
          <div class="instance-card-meta">
            <span class="instance-card-version">{{ inst.runtime?.minecraft || '?' }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { useRouter } from 'vue-router'
import { useService } from '@/composables/service'
import { useState } from '@/composables/syncableState'
import { InstanceServiceKey, InstanceState } from '@xmcl/runtime-api'
import type { Instance } from '@xmcl/instance'
import { markRaw } from 'vue'

const { t } = useI18n()
const router = useRouter()
const { getSharedInstancesState } = useService(InstanceServiceKey)
const { state, isValidating, error } = useState(getSharedInstancesState, class extends InstanceState {})

const instances = computed(() => state.value?.instances ?? [])

function openInstance(inst: Instance) {
  router.push({ path: '/', query: { instance: inst.path } })
}
</script>

<style scoped>
.library {
  padding: 32px;
  max-width: 1400px;
  margin: 0 auto;
  width: 100%;
}

.library-header {
  margin-bottom: 24px;
}

.library-title {
  font-size: 28px;
  font-weight: 700;
}

.library-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 0;
  gap: 8px;
}

.library-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 20px;
}

.instance-card {
  background: #161920;
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.instance-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
}

.instance-card-media {
  position: relative;
  aspect-ratio: 1;
  background: rgba(255, 255, 255, 0.04);
  display: flex;
  align-items: center;
  justify-content: center;
}

.instance-card-icon-wrapper {
  width: 64px;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.instance-card-icon {
  width: 100%;
  height: 100%;
  object-fit: contain;
  border-radius: 8px;
}

.instance-card-icon-fallback {
  opacity: 0.3;
}

.instance-card-play-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.5);
  opacity: 0;
  transition: opacity 0.2s ease;
}

.instance-card:hover .instance-card-play-overlay {
  opacity: 1;
}

.instance-card-play-btn {
  transform: scale(0.9);
  transition: transform 0.2s ease;
}

.instance-card:hover .instance-card-play-btn {
  transform: scale(1);
}

.instance-card-info {
  padding: 12px 14px 14px;
}

.instance-card-name {
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-bottom: 4px;
}

.instance-card-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
}

.instance-card-loader {
  background: rgba(255, 255, 255, 0.08);
  padding: 1px 6px;
  border-radius: 4px;
}
</style>
