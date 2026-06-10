<template>
  <van-dropdown-menu active-color="#4fc3f7">
    <van-dropdown-item v-model="current" :options="options" @change="onChange" />
  </van-dropdown-menu>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

type SortKey = 'time_desc' | 'time_asc' | 'price_desc' | 'price_asc'

const props = defineProps<{ modelValue: SortKey }>()
const emit = defineEmits<{ 'update:modelValue': [val: SortKey] }>()

const current = ref<SortKey>(props.modelValue)

watch(() => props.modelValue, v => { current.value = v })

function onChange(val: SortKey) {
  emit('update:modelValue', val)
}

const options = [
  { text: '时间倒序', value: 'time_desc' },
  { text: '时间正序', value: 'time_asc' },
  { text: '价格从高到低', value: 'price_desc' },
  { text: '价格从低到高', value: 'price_asc' },
]
</script>

<style scoped>
:deep(.van-dropdown-menu__bar) {
  background: #f0f7ff;
  box-shadow: none;
  height: 32px;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
}

:deep(.van-dropdown-menu__title) {
  font-size: 13px;
  padding: 0 10px;
}
</style>
