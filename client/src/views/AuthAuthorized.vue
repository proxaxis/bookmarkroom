<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'

import { useAuthStore } from '@/stores/auth.js'

const auth = useAuthStore()
const router = useRouter()

onMounted(async () => {
  await auth.fetchMe()
  if (auth.user) {
    router.replace({ name: 'app-home' })
  } else {
    router.replace({ name: 'unauthorized', query: { reason: 'session_failed' } })
  }
})
</script>

<template>
  <p class="msg">ログインしています…</p>
</template>

<style scoped>
.msg {
  text-align: center;
  margin-top: 40vh;
  color: #556;
  font-family: system-ui, sans-serif;
}
</style>
