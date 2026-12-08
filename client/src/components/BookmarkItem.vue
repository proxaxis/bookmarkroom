<script setup>
import { ref } from 'vue'

import { api } from '@/api.js'
import { useAuthStore } from '@/stores/auth.js'

import SummaryPanel from './SummaryPanel.vue'

const props = defineProps({
  bookmark: { type: Object, required: true },
  folderName: { type: String, default: '' },
})
const emit = defineEmits(['edit', 'deleted'])

const auth = useAuthStore()
const showSummary = ref(false)
const check = ref(null)
const checking = ref(false)

async function runCheck() {
  checking.value = true
  try {
    check.value = await api.post(`/api/premium/bookmarks/${props.bookmark.id}/check`)
  } catch (e) {
    check.value = { ok: false, error: e.message }
  } finally {
    checking.value = false
  }
}
</script>

<template>
  <div class="item">
    <div class="row">
      <a class="title" :href="bookmark.url" target="_blank" rel="noopener">
        {{ bookmark.title || bookmark.url }}
      </a>
      <span class="buttons">
        <button class="ghost" @click="emit('edit', bookmark)">編集</button>
        <button class="ghost danger" @click="emit('deleted', bookmark)">削除</button>
      </span>
    </div>
    <div class="url">{{ bookmark.url }}<span v-if="folderName" class="folder"> / {{ folderName }}</span></div>
    <p v-if="bookmark.memo" class="memo">{{ bookmark.memo }}</p>
    <div v-if="bookmark.tags?.length" class="tags">
      <span
        v-for="t in bookmark.tags"
        :key="t.id"
        class="tag"
        :class="{ global: t.scope === 'global' }"
        >{{ t.name }}</span
      >
    </div>
    <div v-if="auth.user?.is_premium" class="premium-actions">
      <button class="ghost" :disabled="checking" @click="runCheck">
        {{ checking ? '確認中…' : '生存チェック' }}
      </button>
      <span v-if="check" :class="['check', check.ok ? 'ok' : 'ng']">
        {{ check.ok ? `OK (${check.status})` : `NG (${check.status ?? check.error})` }}
      </span>
      <button class="ghost" @click="showSummary = !showSummary">
        {{ showSummary ? '概要を閉じる' : 'AI概要' }}
      </button>
    </div>
    <SummaryPanel v-if="showSummary" :bookmark="bookmark" />
  </div>
</template>

<style scoped>
.item {
  padding: 12px;
  border: 1px solid #e3e6ee;
  border-radius: 8px;
  margin-bottom: 10px;
  background: #fff;
}
.row {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}
.title {
  font-weight: 600;
  color: #24457e;
  text-decoration: none;
}
.title:hover {
  text-decoration: underline;
}
.buttons {
  white-space: nowrap;
}
.url {
  font-size: 12px;
  color: #778;
  word-break: break-all;
}
.folder {
  color: #446;
}
.memo {
  margin: 6px 0 0;
  font-size: 13px;
  color: #445;
  white-space: pre-wrap;
}
.tags {
  margin-top: 6px;
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.tag {
  font-size: 11px;
  background: #e8ecf5;
  color: #345;
  border-radius: 10px;
  padding: 2px 8px;
}
.tag.global {
  background: #f3e8cf;
  color: #6a5320;
}
.premium-actions {
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
}
.check {
  font-size: 12px;
}
.check.ok {
  color: #1a7f37;
}
.check.ng {
  color: #c0392b;
}
button.ghost {
  margin-left: 6px;
  padding: 4px 10px;
  border: 1px solid #d5dae4;
  border-radius: 5px;
  background: #fff;
  color: #445;
  font-size: 12px;
  cursor: pointer;
}
button.ghost:first-child {
  margin-left: 0;
}
button.danger {
  color: #c0392b;
}
</style>
