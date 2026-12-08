<script setup>
import { onMounted, ref } from 'vue'

import { api } from '@/api.js'
import { summarizeWithWebLLM, webGpuSupported } from '@/llm.js'
import { fetchPageContent } from '@/page-content.js'

const props = defineProps({
  bookmark: { type: Object, required: true },
})

const summary = ref(null)
const generatedAt = ref(null)
const status = ref('')
const busy = ref(false)
const partial = ref('')
const supported = webGpuSupported()

onMounted(async () => {
  try {
    const data = await api.get(`/api/premium/bookmarks/${props.bookmark.id}/summary`)
    summary.value = data.content
    generatedAt.value = data.generated_at
  } catch {
    // 未生成なら何もしない
  }
})

async function generate() {
  busy.value = true
  partial.value = ''
  try {
    status.value = 'ページ本文を取得中…'
    const { text, via } = await fetchPageContent(props.bookmark)
    status.value = `モデルを準備中… (本文: ${via === 'direct' ? 'ブラウザ' : 'サーバ'}経由)`
    const { content } = await summarizeWithWebLLM(text, {
      onProgress: (p) => {
        status.value = `モデル準備中: ${p.text}`
      },
      onToken: (t) => {
        partial.value = t
        status.value = '生成中…'
      },
    })
    status.value = '保存中…'
    const saved = await api.put(`/api/premium/bookmarks/${props.bookmark.id}/summary`, {
      content,
      model: 'webllm',
    })
    summary.value = saved.content
    generatedAt.value = new Date().toISOString()
    partial.value = ''
    status.value = ''
  } catch (e) {
    status.value = `エラー: ${e.data?.detail || e.message}`
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="summary">
    <template v-if="summary">
      <p class="content">{{ summary }}</p>
      <p class="meta">生成日時: {{ generatedAt }}</p>
      <button :disabled="busy" @click="generate">再生成</button>
    </template>
    <template v-else>
      <p v-if="!supported" class="warn">
        このブラウザはWebGPU非対応のためAI概要を生成できません (Chrome/Edge 推奨)
      </p>
      <button v-else :disabled="busy" @click="generate">AI概要を生成</button>
    </template>
    <p v-if="status" class="status">{{ status }}</p>
    <p v-if="partial" class="content partial">{{ partial }}</p>
  </div>
</template>

<style scoped>
.summary {
  margin-top: 8px;
  padding: 10px 12px;
  background: #f4f7ff;
  border-radius: 6px;
  font-size: 13px;
}
.content {
  margin: 0 0 6px;
  white-space: pre-wrap;
}
.partial {
  color: #557;
}
.meta,
.status {
  margin: 4px 0;
  font-size: 12px;
  color: #778;
}
.warn {
  margin: 0;
  color: #a33;
}
button {
  padding: 5px 12px;
  border: none;
  border-radius: 5px;
  background: #3b6fd4;
  color: #fff;
  font-size: 12px;
  cursor: pointer;
}
button:disabled {
  opacity: 0.5;
}
</style>
