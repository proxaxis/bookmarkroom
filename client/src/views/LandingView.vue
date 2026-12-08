<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'

import { useAuthStore } from '@/stores/auth.js'

const auth = useAuthStore()
const router = useRouter()

onMounted(async () => {
  if (!auth.loaded) await auth.fetchMe()
  if (auth.user) router.replace({ name: 'app-home' })
})
</script>

<template>
  <div class="landing">
    <header class="top">
      <span class="logo">BookmarkRoom</span>
      <a class="login" href="/auth/connect">Googleでログイン</a>
    </header>

    <section class="hero">
      <h1>ブックマークを、<br />部屋ごとに整える。</h1>
      <p>
        BookmarkRoomはURLを「リスト」に保存して整理するブックマーク管理アプリです。
        フォルダとタグ、メモで、あとから見つけやすく。
      </p>
      <a class="cta" href="/auth/connect">Googleではじめる</a>
    </section>

    <section class="features">
      <div class="feature">
        <h3>リストとフォルダ</h3>
        <p>用途ごとにリストを作り、フォルダ階層で整理できます。</p>
      </div>
      <div class="feature">
        <h3>タグとメモ</h3>
        <p>個人タグ・全体タグで横断検索。各URLにメモも残せます。</p>
      </div>
      <div class="feature">
        <h3>AI概要</h3>
        <p>ページ内容をブラウザ内のAIが要約。内容を開かずに把握できます。</p>
      </div>
      <div class="feature premium">
        <h3>プレミアム — 月額500円</h3>
        <p>サイト生存チェック、みんなのブックマークランキングなど。</p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.landing {
  max-width: 880px;
  margin: 0 auto;
  padding: 0 24px 64px;
  font-family: system-ui, sans-serif;
  color: #1e2430;
}
.top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 0;
}
.logo {
  font-weight: 700;
  font-size: 20px;
}
.login {
  color: #3b6fd4;
  text-decoration: none;
}
.hero {
  padding: 96px 0 64px;
}
.hero h1 {
  font-size: 44px;
  line-height: 1.25;
  margin: 0 0 20px;
}
.hero p {
  font-size: 17px;
  color: #556;
  max-width: 560px;
  margin: 0 0 32px;
}
.cta {
  display: inline-block;
  background: #3b6fd4;
  color: #fff;
  padding: 12px 28px;
  border-radius: 8px;
  text-decoration: none;
  font-weight: 600;
}
.features {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
}
.feature {
  border: 1px solid #e3e6ee;
  border-radius: 10px;
  padding: 20px;
}
.feature h3 {
  margin: 0 0 8px;
  font-size: 16px;
}
.feature p {
  margin: 0;
  color: #556;
  font-size: 14px;
}
.feature.premium {
  border-color: #d4b36a;
  background: #fdf9f0;
}
</style>
