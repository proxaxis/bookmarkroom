<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import BookmarkForm from '@/components/BookmarkForm.vue'
import BookmarkItem from '@/components/BookmarkItem.vue'
import FolderNode from '@/components/FolderNode.vue'
import { api } from '@/api.js'
import { useAuthStore } from '@/stores/auth.js'
import { useListsStore } from '@/stores/lists.js'
import { useTagsStore } from '@/stores/tags.js'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const listsStore = useListsStore()
const tagsStore = useTagsStore()

const loading = ref(true)
const notFound = ref(false)
const showBookmarkForm = ref(false)
const editing = ref(null)
const showFolderForm = ref(false)
const newFolderName = ref('')
const newFolderParent = ref('')
const checkingAll = ref(false)

async function load(id) {
  loading.value = true
  notFound.value = false
  try {
    await listsStore.fetchDetail(id)
  } catch {
    notFound.value = true
  } finally {
    loading.value = false
  }
}
watch(() => route.params.id, (id) => id && load(id), { immediate: true })

const detail = computed(() => listsStore.detail)
const tagFilter = computed(() => route.query.tag ?? null)

const filteredBookmarks = computed(() => {
  const all = detail.value?.bookmarks ?? []
  if (!tagFilter.value) return all
  return all.filter((b) => b.tags.some((t) => t.name === tagFilter.value))
})

const rootFolders = computed(
  () => detail.value?.folders.filter((f) => f.parent_id === null) ?? [],
)
const unfiled = computed(() => filteredBookmarks.value.filter((b) => b.folder_id === null))

function folderName(id) {
  return detail.value?.folders.find((f) => f.id === id)?.name ?? ''
}

async function saveBookmark(data) {
  if (editing.value) {
    await listsStore.updateBookmark(editing.value.id, data)
  } else {
    await listsStore.addBookmark(Number(route.params.id), data)
  }
  showBookmarkForm.value = false
  editing.value = null
  tagsStore.fetchTags()
}

function startEdit(bookmark) {
  editing.value = bookmark
  showBookmarkForm.value = true
}

async function removeBookmark(bookmark) {
  if (!confirm(`「${bookmark.title || bookmark.url}」を削除しますか？`)) return
  await listsStore.deleteBookmark(bookmark.id)
}

async function addFolder() {
  if (!newFolderName.value.trim()) return
  await listsStore.createFolder(Number(route.params.id), {
    name: newFolderName.value.trim(),
    parent_id: newFolderParent.value === '' ? null : Number(newFolderParent.value),
  })
  newFolderName.value = ''
  newFolderParent.value = ''
  showFolderForm.value = false
}

async function removeFolder(folder) {
  if (!confirm(`フォルダ「${folder.name}」を削除しますか？中のブックマークは未分類になります。`))
    return
  await listsStore.deleteFolder(folder.id)
}

async function checkAll() {
  checkingAll.value = true
  try {
    const results = await api.post(`/api/premium/lists/${route.params.id}/check`)
    const ok = results.filter((r) => r.ok).length
    alert(`生存チェック完了: ${ok}/${results.length} 件が正常でした`)
  } catch (e) {
    alert(`チェック失敗: ${e.message}`)
  } finally {
    checkingAll.value = false
  }
}
</script>

<template>
  <div v-if="loading">読み込み中…</div>
  <div v-else-if="notFound">リストが見つかりません。</div>
  <div v-else-if="detail">
    <header class="head">
      <h2>{{ detail.list.name }}</h2>
      <div class="head-ops">
        <router-link :to="{ name: 'list-all', params: { id: route.params.id } }">
          一覧表示
        </router-link>
        <button @click=";(editing = null), (showBookmarkForm = !showBookmarkForm)">
          ＋URL追加
        </button>
        <button class="ghost" @click="showFolderForm = !showFolderForm">＋フォルダ</button>
        <button v-if="auth.user?.is_premium" class="ghost" :disabled="checkingAll" @click="checkAll">
          {{ checkingAll ? 'チェック中…' : '全件生存チェック' }}
        </button>
      </div>
    </header>

    <p v-if="tagFilter" class="filter">
      タグ「{{ tagFilter }}」で絞り込み中
      <router-link :to="{ query: {} }">解除</router-link>
    </p>

    <BookmarkForm
      v-if="showBookmarkForm"
      :folders="detail.folders"
      :initial="editing"
      @save="saveBookmark"
      @cancel=";(showBookmarkForm = false), (editing = null)"
    />

    <form v-if="showFolderForm" class="folder-form" @submit.prevent="addFolder">
      <input v-model="newFolderName" placeholder="フォルダ名" />
      <select v-model="newFolderParent">
        <option value="">ルート</option>
        <option v-for="f in detail.folders" :key="f.id" :value="f.id">{{ f.name }} の中</option>
      </select>
      <button type="submit">作成</button>
    </form>

    <FolderNode
      v-for="f in rootFolders"
      :key="f.id"
      :folder="f"
      :folders="detail.folders"
      :bookmarks="filteredBookmarks"
      @edit-bookmark="startEdit"
      @delete-bookmark="removeBookmark"
      @delete-folder="removeFolder"
    />

    <h3 v-if="unfiled.length" class="unfiled">未分類</h3>
    <BookmarkItem
      v-for="b in unfiled"
      :key="b.id"
      :bookmark="b"
      :folder-name="folderName(b.folder_id)"
      @edit="startEdit"
      @deleted="removeBookmark"
    />
    <p v-if="!filteredBookmarks.length && !rootFolders.length" class="empty">
      ブックマークがありません。「＋URL追加」から登録してください。
    </p>
  </div>
</template>

<style scoped>
.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
h2 {
  margin: 0;
}
.head-ops {
  display: flex;
  align-items: center;
  gap: 10px;
}
.head-ops a {
  font-size: 13px;
  color: #3b6fd4;
}
button {
  padding: 7px 14px;
  border: none;
  border-radius: 6px;
  background: #3b6fd4;
  color: #fff;
  cursor: pointer;
}
button.ghost {
  background: #fff;
  border: 1px solid #d5dae4;
  color: #445;
}
.filter {
  font-size: 13px;
  background: #fdf6e3;
  padding: 6px 10px;
  border-radius: 6px;
}
.folder-form {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}
.folder-form input,
.folder-form select {
  padding: 7px 10px;
  border: 1px solid #d5dae4;
  border-radius: 6px;
  font: inherit;
}
.unfiled {
  color: #556;
  border-bottom: 1px solid #e3e6ee;
  padding-bottom: 6px;
}
.empty {
  color: #99a;
}
</style>
