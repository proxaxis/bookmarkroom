<script setup>
import { useRoute } from 'vue-router'

const route = useRoute()
</script>

<template>
  <div class="box">
    <h1>ログインできませんでした</h1>
    <p v-if="route.query.reason" class="reason">理由: {{ route.query.reason }}</p>
    <p>
      <router-link to="/">トップに戻る</router-link>
      または
      <a href="/auth/connect">もう一度ログイン</a>
    </p>
  </div>
</template>

<style scoped>
.box {
  max-width: 480px;
  margin: 24vh auto 0;
  text-align: center;
  font-family: system-ui, sans-serif;
}
.reason {
  color: #a33;
  font-size: 14px;
}
</style>
