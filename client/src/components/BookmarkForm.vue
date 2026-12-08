<script setup>
import { ref } from 'vue'

import TagInput from './TagInput.vue'

const props = defineProps({
  folders: { type: Array, default: () => [] },
  initial: { type: Object, default: null },
})
const emit = defineEmits(['save', 'cancel'])

const url = ref(props.initial?.url ?? '')
const title = ref(props.initial?.title ?? '')
const memo = ref(props.initial?.memo ?? '')
const folderId = ref(props.initial?.folder_id ?? '')
const personalTags = ref(
  (props.initial?.tags ?? []).filter((t) => t.scope === 'personal').map((t) => t.name),
)
const globalTags = ref(
  (props.initial?.tags ?? []).filter((t) => t.scope === 'global').map((t) => t.name),
)

function toTags(names, scope) {
  return names.map((name) => ({ name, scope }))
}

function save() {
  emit('save', {
    url: url.value.trim(),
    title: title.value.trim() || null,
    memo: memo.value.trim() || null,
    folder_id: folderId.value === '' ? null : Number(folderId.value),
    tags: [
      ...toTags(personalTags.value, 'personal'),
      ...toTags(globalTags.value, 'global'),
    ],
  })
}
</script>

<template>
  <form class="form" @submit.prevent="save">
    <input v-model="url" type="url" required placeholder="URL (https://…)" />
    <input v-model="title" type="text" placeholder="タイトル (省略可)" />
    <textarea v-model="memo" rows="2" placeholder="メモ"></textarea>
    <select v-model="folderId">
      <option value="">フォルダなし</option>
      <option v-for="f in folders" :key="f.id" :value="f.id">{{ f.name }}</option>
    </select>
    <TagInput v-model="personalTags" scope="personal" placeholder="個人タグ (検索・作成)" />
    <TagInput v-model="globalTags" scope="global" placeholder="全体タグ (検索・作成)" />
    <div class="actions">
      <button type="submit">{{ initial ? '保存' : '追加' }}</button>
      <button type="button" class="ghost" @click="emit('cancel')">キャンセル</button>
    </div>
  </form>
</template>

<style scoped>
.form {
  display: grid;
  gap: 8px;
  padding: 12px;
  border: 1px solid #e3e6ee;
  border-radius: 8px;
  background: #fafbfd;
  margin-bottom: 16px;
}
input,
textarea,
select {
  padding: 8px 10px;
  border: 1px solid #d5dae4;
  border-radius: 6px;
  font: inherit;
}
.actions {
  display: flex;
  gap: 8px;
}
button {
  padding: 8px 16px;
  border: none;
  border-radius: 6px;
  background: #3b6fd4;
  color: #fff;
  cursor: pointer;
}
button.ghost {
  background: #e8ebf1;
  color: #445;
}
</style>
