<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useAuthStore } from '@/stores/auth.js'
import { useListsStore } from '@/stores/lists.js'
import { useTagsStore } from '@/stores/tags.js'

const auth = useAuthStore()
const listsStore = useListsStore()
const tagsStore = useTagsStore()
const route = useRoute()
const router = useRouter()

const newListName = ref('')
const addingList = ref(false)

onMounted(() => {
  listsStore.fetchLists()
  tagsStore.fetchTags()
})

async function addList() {
  if (!newListName.value.trim()) return
  const list = await listsStore.createList(newListName.value.trim())
  newListName.value = ''
  addingList.value = false
  router.push({ name: 'list', params: { id: list.id } })
}

async function removeList(list) {
  if (!confirm(`リスト「${list.name}」を削除しますか？中のブックマークも消えます。`)) return
  await listsStore.deleteList(list.id)
  if (Number(route.params.id) === list.id) router.push({ name: 'app-home' })
}

async function renameList(list) {
  const name = prompt('新しいリスト名', list.name)
  if (name?.trim()) await listsStore.renameList(list.id, name.trim())
}

function filterTag(tag) {
  const target = route.name === 'list-all' ? 'list-all' : route.name === 'list' ? 'list' : null
  if (target) {
    router.push({ name: target, params: route.params, query: { tag: tag.name } })
  }
}

async function logout() {
  await auth.logout()
  router.push({ name: 'landing' })
}
</script>

<template>
  <div class="layout">
    <aside class="pane">
      <div class="brand"><router-link to="/app">BookmarkRoom</router-link></div>

      <div class="user">
        <img v-if="auth.user?.picture" :src="auth.user.picture" class="avatar" alt="" />
        <span class="name">{{ auth.user?.name || auth.user?.email }}</span>
        <span v-if="auth.user?.is_premium" class="badge">PREMIUM</span>
        <button class="ghost" @click="logout">ログアウト</button>
      </div>

      <section>
        <h4>
          リスト
          <button class="ghost" @click="addingList = !addingList">＋</button>
        </h4>
        <form v-if="addingList" class="new-list" @submit.prevent="addList">
          <input v-model="newListName" placeholder="リスト名" autofocus />
          <button type="submit">作成</button>
        </form>
        <ul class="items">
          <li v-for="l in listsStore.lists" :key="l.id" :class="{ active: Number(route.params.id) === l.id }">
            <router-link :to="{ name: 'list', params: { id: l.id } }">{{ l.name }}</router-link>
            <span class="ops">
              <router-link :to="{ name: 'list-all', params: { id: l.id } }" title="フォルダ無視で一覧">la</router-link>
              <button class="ghost" @click="renameList(l)">改名</button>
              <button class="ghost danger" @click="removeList(l)">×</button>
            </span>
          </li>
          <li v-if="!listsStore.lists.length" class="empty">リストがありません</li>
        </ul>
      </section>

      <section v-if="tagsStore.tags.length">
        <h4>タグ</h4>
        <div class="tags">
          <button
            v-for="t in tagsStore.tags"
            :key="t.id"
            class="tag"
            :class="{ global: t.scope === 'global', on: route.query.tag === t.name }"
            @click="filterTag(t)"
          >
            {{ t.name }}<span class="count">{{ t.usage_count }}</span>
          </button>
        </div>
      </section>

      <section>
        <router-link class="premium-link" :to="{ name: 'premium' }">プレミアム</router-link>
      </section>
    </aside>

    <main class="main">
      <router-view />
    </main>
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  min-height: 100vh;
  font-family: system-ui, sans-serif;
  color: #1e2430;
}
.pane {
  width: 260px;
  flex-shrink: 0;
  border-right: 1px solid #e3e6ee;
  padding: 16px;
  background: #fafbfd;
  overflow-y: auto;
}
.brand {
  font-weight: 700;
  font-size: 18px;
  margin-bottom: 12px;
}
.brand a {
  color: inherit;
  text-decoration: none;
}
.user {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  padding-bottom: 12px;
  border-bottom: 1px solid #e3e6ee;
  margin-bottom: 12px;
  font-size: 13px;
}
.avatar {
  width: 24px;
  height: 24px;
  border-radius: 50%;
}
.badge {
  font-size: 10px;
  font-weight: 700;
  color: #8a6d1f;
  background: #f3e8cf;
  padding: 2px 6px;
  border-radius: 4px;
}
section {
  margin-bottom: 18px;
}
h4 {
  margin: 0 0 8px;
  font-size: 13px;
  color: #556;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.items {
  list-style: none;
  margin: 0;
  padding: 0;
}
.items li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 5px 6px;
  border-radius: 6px;
  font-size: 14px;
}
.items li.active {
  background: #e8ecf5;
}
.items li a {
  color: #24457e;
  text-decoration: none;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ops {
  display: flex;
  gap: 4px;
  align-items: center;
  font-size: 11px;
}
.ops a {
  color: #778;
}
.empty {
  color: #99a;
  font-size: 13px;
}
.new-list {
  display: flex;
  gap: 6px;
  margin-bottom: 8px;
}
.new-list input {
  flex: 1;
  min-width: 0;
  padding: 5px 8px;
  border: 1px solid #d5dae4;
  border-radius: 5px;
  font: inherit;
  font-size: 13px;
}
.new-list button,
button.ghost {
  padding: 4px 8px;
  border: 1px solid #d5dae4;
  border-radius: 5px;
  background: #fff;
  color: #445;
  font-size: 11px;
  cursor: pointer;
}
button.danger {
  color: #c0392b;
}
.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.tag {
  font-size: 11px;
  background: #e8ecf5;
  color: #345;
  border: none;
  border-radius: 10px;
  padding: 3px 9px;
  cursor: pointer;
}
.tag.global {
  background: #f3e8cf;
  color: #6a5320;
}
.tag.on {
  outline: 2px solid #3b6fd4;
}
.count {
  margin-left: 4px;
  color: #889;
}
.premium-link {
  color: #8a6d1f;
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
}
.main {
  flex: 1;
  padding: 24px 32px;
  overflow-y: auto;
}
</style>
