<template>
  <div class="main-layout">
    <div class="page-content">
      <router-view />
    </div>
    <div class="tab-bar">
      <div
        class="tab-item"
        :class="{ active: route.name === 'Dashboard' }"
        @click="router.push('/dashboard')"
      >
        <van-icon name="home-o" size="22" />
        <span>主页</span>
      </div>
      <div
        class="tab-item"
        :class="{ active: route.name === 'Profile' }"
        @click="router.push('/profile')"
      >
        <van-badge :content="unreadCount || undefined" max="99">
          <van-icon name="contact-o" size="22" />
        </van-badge>
        <span>我的</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { supabase } from '../api/supabase'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const unreadCount = ref(0)

async function fetchUnread() {
  if (!authStore.user) return
  const { count } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('to_user_id', authStore.user.id)
  unreadCount.value = count ?? 0
}

let timer: ReturnType<typeof setInterval> | null = null
onMounted(() => {
  fetchUnread()
  timer = setInterval(fetchUnread, 30000)
})
onUnmounted(() => { if (timer) clearInterval(timer) })
</script>

<style scoped>
.main-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.page-content {
  flex: 1;
  padding-bottom: 60px;
}

.tab-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 60px;
  background: #fff;
  display: flex;
  border-top: 1px solid #f0f0f0;
  box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.06);
  z-index: 100;
}

.tab-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  font-size: 11px;
  color: #bbb;
  cursor: pointer;
  transition: color 0.2s;
}

.tab-item.active {
  color: #4fc3f7;
}

.tab-item.active :deep(.van-icon) {
  color: #4fc3f7;
}
</style>
