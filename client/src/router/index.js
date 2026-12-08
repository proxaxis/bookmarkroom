import { createRouter, createWebHistory } from 'vue-router'

import { useAuthStore } from '@/stores/auth.js'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'landing', component: () => import('@/views/LandingView.vue') },
    {
      path: '/auth/authorized',
      name: 'authorized',
      component: () => import('@/views/AuthAuthorized.vue'),
    },
    {
      path: '/auth/unauthorized',
      name: 'unauthorized',
      component: () => import('@/views/AuthUnauthorized.vue'),
    },
    {
      path: '/',
      component: () => import('@/views/AppLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        { path: 'app', name: 'app-home', component: () => import('@/views/AppHome.vue') },
        { path: 'l/:id', name: 'list', component: () => import('@/views/ListView.vue') },
        { path: 'la/:id', name: 'list-all', component: () => import('@/views/ListAllView.vue') },
        { path: 'premium', name: 'premium', component: () => import('@/views/PremiumView.vue') },
      ],
    },
  ],
})

router.beforeEach(async (to) => {
  if (!to.matched.some((r) => r.meta.requiresAuth)) return true
  const auth = useAuthStore()
  if (!auth.loaded) await auth.fetchMe()
  if (!auth.user) return { name: 'landing' }
  return true
})

export default router
