<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import BookmarkForm from '@/components/BookmarkForm.vue'
import BookmarkItem from '@/components/BookmarkItem.vue'
import { useListsStore } from '@/stores/lists.js'
import { useTagsStore } from '@/stores/tags.js'

const route = useRoute()
const listsStore = useListsStore()
const tagsStore = useTagsStore()

const loading = ref(true)
const notFound = ref(false)
const showBookmarkForm = ref(false)
const editing = ref(null)

watch(
  () => route.params.id,
  async (id) => {
    if (!id) return
    loading.value = true
    notFound.value = false
    try {
      await listsStore.fetchDetail(id)
    } catch {
      notFound.value = true
    } finally {
      loading.value = false
    }
  },
  { immediate: true },
)

const detail = computed(() => listsStore.detail)
const tagFilter = computed(() => route.query.tag ?? null)

const bookmarks = computed(() => {
  const all = detail.value?.bookmarks ?? []
  if (!tagFilter.value) return all
  return all.filter((b) => b.tags.some((t) => t.name === tagFilter.value))
})

// フォルダのフルパスを表示用に辿る
function folderPath(id) {
  if (!id || !detail.value) return ''
  const byId = new Map(detail.value.folders.map((f) => [f.id, f]))
  const parts = []
  let cur = byId.get(id)
  let guard = 0
  while (cur && guard++ < 20) {
    parts.unshift(cur.name)
    cur = cur.parent_id != null ? byId.get(cur.parent_id) : null
  }
  return parts.join(' / ')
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

async function removeBookmark(bookmark) {
  if (!confirm(`「${bookmark.title || bookmark.url}」を削除しますか？`)) return
  await listsStore.deleteBookmark(bookmark.id)
}
</script>

<template>
  <div v-if="loading">読み込み中…</div>
  <div v-else-if="notFound">リストが見つかりません。</div>
  <div v-else-if="detail">
    <header class="head">
      <h2>{{ detail.list.name }} <span class="sub">全件 ({{ bookmarks.length }})</span></h2>
      <div class="head-ops">
        <router-link :to="{ name: 'list', params: { id: route.params.id } }">
          フォルダ表示
        </router-link>
        <button @click=";(editing = null), (showBookmarkForm = !showBookmarkForm)">
          ＋URL追加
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

    <BookmarkItem
      v-for="b in bookmarks"
      :key="b.id"
      :bookmark="b"
      :folder-name="folderPath(b.folder_id)"
      @edit=";(editing = $event), (showBookmarkForm = true)"
      @deleted="removeBookmark"
    />
    <p v-if="!bookmarks.length" class="empty">ブックマークがありません。</p>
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
.sub {
  font-size: 14px;
  color: #778;
  font-weight: 400;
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
.filter {
  font-size: 13px;
  background: #fdf6e3;
  padding: 6px 10px;
  border-radius: 6px;
}
.empty {
  color: #99a;
}
</style>
