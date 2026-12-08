import { ref } from 'vue'
import { defineStore } from 'pinia'

import { api } from '@/api.js'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const loaded = ref(false)

  async function fetchMe() {
    try {
      user.value = await api.get('/api/me')
    } catch {
      user.value = null
    } finally {
      loaded.value = true
    }
  }

  async function logout() {
    try {
      await api.post('/auth/logout')
    } finally {
      user.value = null
    }
  }

  return { user, loaded, fetchMe, logout }
})
