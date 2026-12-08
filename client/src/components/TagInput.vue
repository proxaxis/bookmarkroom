<script setup>
import { computed, ref } from 'vue'

import { useTagsStore } from '@/stores/tags.js'

const props = defineProps({
  // 選択中のタグ名の配列
  modelValue: { type: Array, default: () => [] },
  scope: { type: String, default: 'personal' }, // 'personal' | 'global'
  placeholder: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue'])

const tagsStore = useTagsStore()
const query = ref('')
const open = ref(false)

const suggestions = computed(() => {
  const q = query.value.trim().toLowerCase()
  return tagsStore.tags
    .filter((t) => t.scope === props.scope && !props.modelValue.includes(t.name))
    .filter((t) => !q || t.name.toLowerCase().includes(q))
    .slice(0, 8)
})

const canCreate = computed(() => {
  const q = query.value.trim()
  return (
    q !== '' &&
    !props.modelValue.includes(q) &&
    !tagsStore.tags.some((t) => t.scope === props.scope && t.name === q)
  )
})

const showDropdown = computed(() => open.value && (suggestions.value.length > 0 || canCreate.value))

function add(name) {
  const n = String(name ?? query.value).trim()
  if (!n || props.modelValue.includes(n)) {
    query.value = ''
    return
  }
  emit('update:modelValue', [...props.modelValue, n])
  query.value = ''
}

function remove(name) {
  emit(
    'update:modelValue',
    props.modelValue.filter((n) => n !== name),
  )
}

function onKeydown(e) {
  if (e.key === 'Enter' || e.key === ',' || e.key === '、') {
    e.preventDefault()
    add()
  } else if (e.key === 'Backspace' && !query.value && props.modelValue.length) {
    remove(props.modelValue[props.modelValue.length - 1])
  } else if (e.key === 'Escape') {
    open.value = false
  }
}
</script>

<template>
  <div class="tag-input">
    <span v-for="name in modelValue" :key="name" class="chip" :class="scope">
      {{ name }}
      <button type="button" class="x" @click="remove(name)">×</button>
    </span>
    <div class="field">
      <input
        v-model="query"
        type="text"
        :placeholder="modelValue.length ? '' : placeholder"
        @keydown="onKeydown"
        @focus="open = true"
        @blur="open = false"
      />
      <ul v-if="showDropdown" class="dropdown">
        <li v-for="t in suggestions" :key="t.id" @mousedown.prevent="add(t.name)">
          {{ t.name }} <span class="count">{{ t.usage_count }}</span>
        </li>
        <li v-if="canCreate" class="create" @mousedown.prevent="add(query)">
          「{{ query.trim() }}」を作成
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.tag-input {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  padding: 6px 8px;
  border: 1px solid #d5dae4;
  border-radius: 6px;
  background: #fff;
}
.chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  background: #e8ecf5;
  color: #345;
  border-radius: 10px;
  padding: 3px 6px 3px 10px;
}
.chip.global {
  background: #f3e8cf;
  color: #6a5320;
}
.x {
  border: none;
  background: none;
  color: inherit;
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
  padding: 0;
}
.field {
  position: relative;
  flex: 1;
  min-width: 120px;
}
input {
  width: 100%;
  border: none;
  outline: none;
  padding: 4px 2px;
  font: inherit;
}
.dropdown {
  position: absolute;
  top: 100%;
  left: -8px;
  right: -8px;
  margin: 4px 0 0;
  padding: 4px 0;
  list-style: none;
  background: #fff;
  border: 1px solid #d5dae4;
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  z-index: 10;
  max-height: 220px;
  overflow-y: auto;
}
.dropdown li {
  padding: 6px 12px;
  font-size: 13px;
  cursor: pointer;
}
.dropdown li:hover {
  background: #eef2fa;
}
.dropdown .create {
  color: #3b6fd4;
}
.count {
  font-size: 11px;
  color: #889;
}
</style>
