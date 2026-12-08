import { ref } from 'vue'
import { defineStore } from 'pinia'

import { api } from '@/api.js'

export const useListsStore = defineStore('lists', () => {
  const lists = ref([])
  // { list, folders, bookmarks } — 現在開いているリストの詳細
  const detail = ref(null)

  async function fetchLists() {
    lists.value = await api.get('/api/lists')
  }

  async function createList(name) {
    const list = await api.post('/api/lists', { name })
    lists.value.push(list)
    return list
  }

  async function renameList(id, name) {
    const updated = await api.patch(`/api/lists/${id}`, { name })
    const l = lists.value.find((x) => x.id === id)
    if (l) l.name = updated.name
    if (detail.value?.list.id === id) detail.value.list.name = updated.name
    return updated
  }

  async function deleteList(id) {
    await api.del(`/api/lists/${id}`)
    lists.value = lists.value.filter((x) => x.id !== id)
    if (detail.value?.list.id === id) detail.value = null
  }

  async function fetchDetail(id) {
    detail.value = await api.get(`/api/lists/${id}`)
    return detail.value
  }

  async function createFolder(listId, { name, parent_id = null }) {
    const folder = await api.post(`/api/lists/${listId}/folders`, { name, parent_id })
    detail.value?.folders.push(folder)
    return folder
  }

  async function deleteFolder(id) {
    await api.del(`/api/folders/${id}`)
    if (detail.value) {
      detail.value.folders = detail.value.folders.filter((f) => f.id !== id)
      for (const b of detail.value.bookmarks) {
        if (b.folder_id === id) b.folder_id = null
      }
    }
  }

  async function addBookmark(listId, data) {
    const bookmark = await api.post(`/api/lists/${listId}/bookmarks`, data)
    detail.value?.bookmarks.unshift(bookmark)
    return bookmark
  }

  async function updateBookmark(id, data) {
    const bookmark = await api.patch(`/api/bookmarks/${id}`, data)
    if (detail.value) {
      const i = detail.value.bookmarks.findIndex((b) => b.id === id)
      if (i >= 0) detail.value.bookmarks[i] = bookmark
    }
    return bookmark
  }

  async function deleteBookmark(id) {
    await api.del(`/api/bookmarks/${id}`)
    if (detail.value) {
      detail.value.bookmarks = detail.value.bookmarks.filter((b) => b.id !== id)
    }
  }

  return {
    lists,
    detail,
    fetchLists,
    createList,
    renameList,
    deleteList,
    fetchDetail,
    createFolder,
    deleteFolder,
    addBookmark,
    updateBookmark,
    deleteBookmark,
  }
})
