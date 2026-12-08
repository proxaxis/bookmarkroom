<script setup>
import { onMounted, ref } from 'vue'

import { api } from '@/api.js'
import { useAuthStore } from '@/stores/auth.js'

const auth = useAuthStore()
const plan = ref(null)
const ranking = ref(null)
const message = ref('')
const busy = ref(false)

onMounted(async () => {
  try {
    const plans = await api.get('/api/billing/plans')
    plan.value = plans[0] ?? null
  } catch {
    // 無視
  }
  if (auth.user?.is_premium) loadRanking()
})

async function loadRanking() {
  try {
    ranking.value = await api.get('/api/premium/ranking')
  } catch (e) {
    message.value = `ランキング取得失敗: ${e.message}`
  }
}

async function checkout() {
  busy.value = true
  message.value = ''
  try {
    await api.post('/api/billing/checkout')
  } catch (e) {
    message.value = e.data?.message || e.message
  } finally {
    busy.value = false
  }
}

async function devEnablePremium() {
  const r = await api.post('/api/dev/premium', { enabled: !auth.user?.is_premium })
  await auth.fetchMe()
  message.value = r.is_premium ? 'プレミアムを有効化しました' : 'プレミアムを無効化しました'
  if (r.is_premium) loadRanking()
}
</script>

<template>
  <div class="premium">
    <h2>プレミアムプラン</h2>

    <div class="card">
      <p class="price">月額 <strong>¥500</strong></p>
      <ul class="features">
        <li>ブックマーク先サイトの生存チェック</li>
        <li>他ユーザのブックマークランキング</li>
        <li>AIによるページ概要生成 (ブラウザ内推論)</li>
      </ul>
    </div>

    <template v-if="auth.user?.is_premium">
      <p class="joined">プレミアム加入中です</p>
    </template>
    <template v-else>
      <button :disabled="busy" @click="checkout">プレミアムにアップグレード</button>
      <button class="ghost" @click="devEnablePremium">開発用: プレミアムを有効化</button>
    </template>

    <p v-if="message" class="message">{{ message }}</p>

    <template v-if="auth.user?.is_premium && ranking">
      <h3>みんなのブックマークランキング</h3>
      <div class="rankings">
        <div>
          <h4>ドメイン別</h4>
          <table>
            <thead>
              <tr><th>#</th><th>ドメイン</th><th>保存数</th></tr>
            </thead>
            <tbody>
              <tr v-for="(r, i) in ranking.by_domain" :key="r.domain">
                <td>{{ i + 1 }}</td>
                <td>{{ r.domain }}</td>
                <td>{{ r.bookmark_count }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div>
          <h4>URL別</h4>
          <table>
            <thead>
              <tr><th>#</th><th>URL</th><th>保存数</th></tr>
            </thead>
            <tbody>
              <tr v-for="(r, i) in ranking.by_url" :key="r.url">
                <td>{{ i + 1 }}</td>
                <td class="url-cell">
                  <a :href="r.url" target="_blank" rel="noopener">{{ r.url }}</a>
                </td>
                <td>{{ r.bookmark_count }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.premium h2 {
  margin-top: 0;
}
.card {
  border: 1px solid #d4b36a;
  background: #fdf9f0;
  border-radius: 10px;
  padding: 20px;
  max-width: 480px;
  margin-bottom: 16px;
}
.price {
  font-size: 20px;
  margin: 0 0 12px;
}
.features {
  margin: 0;
  padding-left: 20px;
  color: #556;
}
.joined {
  color: #1a7f37;
  font-weight: 600;
}
.message {
  color: #a33;
  font-size: 13px;
}
button {
  padding: 9px 18px;
  border: none;
  border-radius: 6px;
  background: #3b6fd4;
  color: #fff;
  cursor: pointer;
  margin-right: 8px;
}
button.ghost {
  background: #fff;
  border: 1px solid #d5dae4;
  color: #445;
}
.rankings {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 24px;
}
h4 {
  margin-bottom: 8px;
}
table {
  border-collapse: collapse;
  width: 100%;
  font-size: 13px;
}
th,
td {
  text-align: left;
  padding: 5px 8px;
  border-bottom: 1px solid #e3e6ee;
}
.url-cell a {
  color: #24457e;
  word-break: break-all;
}
</style>
