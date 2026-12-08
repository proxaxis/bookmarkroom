<script setup>
import BookmarkItem from './BookmarkItem.vue'

defineProps({
  folder: { type: Object, required: true },
  folders: { type: Array, default: () => [] },
  bookmarks: { type: Array, default: () => [] },
})
const emit = defineEmits(['edit-bookmark', 'delete-bookmark', 'delete-folder'])

function childrenOf(id, folders) {
  return folders.filter((f) => f.parent_id === id)
}
function bookmarksIn(id, bookmarks) {
  return bookmarks.filter((b) => b.folder_id === id)
}
</script>

<template>
  <div class="node">
    <div class="folder-head">
      <span class="fname">📁 {{ folder.name }}</span>
      <button class="ghost danger" @click="emit('delete-folder', folder)">削除</button>
    </div>
    <div class="indent">
      <BookmarkItem
        v-for="b in bookmarksIn(folder.id, bookmarks)"
        :key="b.id"
        :bookmark="b"
        @edit="emit('edit-bookmark', $event)"
        @deleted="emit('delete-bookmark', $event)"
      />
      <FolderNode
        v-for="child in childrenOf(folder.id, folders)"
        :key="child.id"
        :folder="child"
        :folders="folders"
        :bookmarks="bookmarks"
        @edit-bookmark="emit('edit-bookmark', $event)"
        @delete-bookmark="emit('delete-bookmark', $event)"
        @delete-folder="emit('delete-folder', $event)"
      />
      <p
        v-if="!childrenOf(folder.id, folders).length && !bookmarksIn(folder.id, bookmarks).length"
        class="empty"
      >
        空のフォルダ
      </p>
    </div>
  </div>
</template>

<style scoped>
.node {
  margin-bottom: 14px;
}
.folder-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 0;
  border-bottom: 1px solid #e3e6ee;
  margin-bottom: 8px;
}
.fname {
  font-weight: 600;
  color: #345;
}
.indent {
  margin-left: 18px;
}
.empty {
  color: #99a;
  font-size: 13px;
  margin: 4px 0;
}
button.ghost {
  padding: 3px 10px;
  border: 1px solid #d5dae4;
  border-radius: 5px;
  background: #fff;
  color: #c0392b;
  font-size: 12px;
  cursor: pointer;
}
</style>
