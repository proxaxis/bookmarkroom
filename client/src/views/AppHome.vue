<script setup>
import { useListsStore } from '@/stores/lists.js'

const listsStore = useListsStore()
</script>

<template>
  <div>
    <h2>ようこそ</h2>
    <p v-if="listsStore.lists.length">左のペインからリストを選択してください。</p>
    <p v-else>まだリストがありません。左の「＋」から最初のリストを作成しましょう。</p>
  </div>
</template>

<style scoped>
h2 {
  margin-top: 0;
}
p {
  color: #556;
}
</style>
