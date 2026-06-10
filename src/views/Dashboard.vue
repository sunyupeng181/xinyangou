<template>
  <div class="dashboard">
    <van-nav-bar title="心愿购 🎁" fixed placeholder />

    <!-- PC 端布局 -->
    <div class="pc-layout" v-if="!isMobile">
      <div class="pc-panel">
        <!-- 统计卡片 -->
        <div class="stats-card">
          <div class="stat-item">
            <div class="stat-value">{{ myOngoingCount }}</div>
            <div class="stat-label">进行中</div>
          </div>
          <div class="stat-divider" />
          <div class="stat-item">
            <div class="stat-value">{{ myCompletedCount }}</div>
            <div class="stat-label">已完成</div>
          </div>
          <div class="stat-divider" />
          <div class="stat-item highlight">
            <div class="stat-value">¥{{ myTotalPrice }}</div>
            <div class="stat-label">愿望总额</div>
          </div>
        </div>

        <div class="panel-header">
          <span>我的愿望清单</span>
          <div class="header-actions">
            <SortDropdown v-model="mySortKey" />
            <van-button type="default" size="small" icon="replay" round @click="loadMine" />
          </div>
        </div>
        <van-loading v-if="loadingMine" class="loading-center" />
        <div v-else-if="wishStore.myWishes.length === 0" class="empty">
          <van-empty description="还没有愿望，快去添加吧~" />
        </div>
        <div v-else class="wish-list">
          <WishCard
            v-for="wish in sortedMyWishes"
            :key="wish.id"
            :wish="wish"
            :is-mine="true"
            @edit="openEdit"
            @delete="confirmDelete"
          />
        </div>
      </div>

      <div class="pc-panel">
        <div class="panel-header">
          <span>别人的愿望清单</span>
          <div class="header-actions">
            <SortDropdown v-model="othersSortKey" />
            <van-button type="default" size="small" icon="replay" round @click="loadOthers" />
          </div>
        </div>
        <van-loading v-if="loadingOthers" class="loading-center" />
        <div v-else-if="wishStore.othersWishes.length === 0" class="empty">
          <van-empty description="暂无绑定好友的愿望" />
        </div>
        <div v-else class="wish-list">
          <WishCard
            v-for="wish in sortedOthersWishes"
            :key="wish.id"
            :wish="wish"
            :is-mine="false"
            :show-username="true"
            @complete="confirmComplete"
          />
        </div>
      </div>
    </div>

    <!-- Mobile 端 Tab 布局 -->
    <div class="mobile-layout" v-else>
      <van-tabs v-model:active="activeTab" sticky offset-top="46px">
        <van-tab title="我的愿望" name="mine">
          <div class="tab-content">
            <!-- 统计卡片 -->
            <div class="stats-card">
              <div class="stat-item">
                <div class="stat-value">{{ myOngoingCount }}</div>
                <div class="stat-label">进行中</div>
              </div>
              <div class="stat-divider" />
              <div class="stat-item">
                <div class="stat-value">{{ myCompletedCount }}</div>
                <div class="stat-label">已完成</div>
              </div>
              <div class="stat-divider" />
              <div class="stat-item highlight">
                <div class="stat-value">¥{{ myTotalPrice }}</div>
                <div class="stat-label">愿望总额</div>
              </div>
            </div>

            <div class="list-toolbar">
              <SortDropdown v-model="mySortKey" />
            </div>

            <van-loading v-if="loadingMine" class="loading-center" />
            <div v-else-if="wishStore.myWishes.length === 0" class="empty">
              <van-empty description="还没有愿望，快去添加吧~" />
            </div>
            <div v-else>
              <WishCard
                v-for="wish in sortedMyWishes"
                :key="wish.id"
                :wish="wish"
                :is-mine="true"
                @edit="openEdit"
                @delete="confirmDelete"
              />
            </div>
          </div>
        </van-tab>

        <van-tab title="你的愿望" name="others">
          <div class="tab-content">
            <div class="list-toolbar">
              <SortDropdown v-model="othersSortKey" />
            </div>
            <van-loading v-if="loadingOthers" class="loading-center" />
            <div v-else-if="wishStore.othersWishes.length === 0" class="empty">
              <van-empty description="暂无绑定好友的愿望" />
            </div>
            <div v-else>
              <WishCard
                v-for="wish in sortedOthersWishes"
                :key="wish.id"
                :wish="wish"
                :is-mine="false"
                :show-username="true"
                @complete="confirmComplete"
              />
            </div>
          </div>
        </van-tab>
      </van-tabs>
    </div>

    <WishFormPopup
      v-model="showAddPopup"
      :edit-wish="editingWish"
      :loading="submitting"
      @submit="handleWishSubmit"
    />

    <CompleteWishPopup
      v-model="showCompletePopup"
      :wish="completingWish"
      :balance="balanceStore.balance"
      :loading="completing"
      @submit="handleCompleteSubmit"
    />

    <div class="fab" @click="openAdd">
      <van-icon name="plus" size="24" color="#fff" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { showToast, showConfirmDialog } from 'vant'
import { useAuthStore } from '../stores/auth'
import { useWishStore } from '../stores/wish'
import { useBalanceStore } from '../stores/balance'
import type { Wish } from '../stores/wish'
import { apiFetchMyWishes, apiFetchBoundWishes, apiGetBoundUsers, apiAddWish, apiUpdateWish, apiDeleteWish, apiCompleteWish } from '../api/mock'
import WishCard from '../components/WishCard.vue'
import WishFormPopup from '../components/WishFormPopup.vue'
import SortDropdown from '../components/SortDropdown.vue'
import CompleteWishPopup from '../components/CompleteWishPopup.vue'

const authStore = useAuthStore()
const wishStore = useWishStore()
const balanceStore = useBalanceStore()

const activeTab = ref('mine')
const showAddPopup = ref(false)
const editingWish = ref<Wish | null>(null)
const submitting = ref(false)
const loadingMine = ref(false)
const loadingOthers = ref(false)
const isMobile = ref(window.innerWidth < 768)

type SortKey = 'time_desc' | 'time_asc' | 'price_desc' | 'price_asc'
const mySortKey = ref<SortKey>('time_desc')
const othersSortKey = ref<SortKey>('time_desc')

function sortWishes(wishes: Wish[], key: SortKey) {
  return [...wishes].sort((a, b) => {
    if (key === 'time_desc') return new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
    if (key === 'time_asc') return new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    if (key === 'price_desc') return (b.price ?? 0) - (a.price ?? 0)
    if (key === 'price_asc') return (a.price ?? 0) - (b.price ?? 0)
    return 0
  })
}

const sortedMyWishes = computed(() => sortWishes(wishStore.myWishes, mySortKey.value))
const sortedOthersWishes = computed(() => sortWishes(wishStore.othersWishes, othersSortKey.value))

// 统计数据
const myOngoingCount = computed(() => wishStore.myWishes.filter(w => w.status === 'ongoing').length)
const myCompletedCount = computed(() => wishStore.myWishes.filter(w => w.status === 'completed').length)
const myTotalPrice = computed(() => {
  const total = wishStore.myWishes
    .filter(w => w.status === 'ongoing' && w.price != null)
    .reduce((sum, w) => sum + (w.price ?? 0), 0)
  return total.toFixed(2)
})

function onResize() { isMobile.value = window.innerWidth < 768 }
onMounted(() => {
  window.addEventListener('resize', onResize)
  loadMine()
  loadOthers()
  balanceStore.fetchBalance(authStore.user!.id)
})
onUnmounted(() => window.removeEventListener('resize', onResize))

async function loadMine() {
  loadingMine.value = true
  try {
    const wishes = await apiFetchMyWishes(authStore.user!.id)
    wishStore.setMyWishes(wishes)
  } finally {
    loadingMine.value = false
  }
}

async function loadOthers() {
  loadingOthers.value = true
  try {
    const boundUsers = await apiGetBoundUsers(authStore.user!.id)
    const boundUserIds = boundUsers.map(u => u.id)
    const wishes = await apiFetchBoundWishes(boundUserIds)
    wishStore.setOthersWishes(wishes)
  } finally {
    loadingOthers.value = false
  }
}

function openEdit(wish: Wish) {
  editingWish.value = wish
  showAddPopup.value = true
}

function openAdd() {
  editingWish.value = null
  showAddPopup.value = true
}

async function handleWishSubmit(data: { name: string; price: number | null; note: string; image: string | null }) {
  submitting.value = true
  try {
    if (editingWish.value) {
      const updated = await apiUpdateWish(editingWish.value.id, data)
      wishStore.updateWish(updated)
      showToast({ type: 'success', message: '修改成功' })
    } else {
      const wish = await apiAddWish(authStore.user!.id, authStore.user!.username, data)
      wishStore.addWish(wish)
      showToast({ type: 'success', message: '添加成功' })
    }
    showAddPopup.value = false
    editingWish.value = null
  } catch (e: any) {
    showToast({ type: 'fail', message: e.message })
  } finally {
    submitting.value = false
  }
}

async function confirmDelete(wish: Wish) {
  await showConfirmDialog({ title: '确认删除', message: `确定要删除「${wish.name}」吗？` })
  await apiDeleteWish(wish.id)
  wishStore.removeWish(wish.id)
  showToast({ type: 'success', message: '删除成功' })
}

const completingWish = ref<Wish | null>(null)
const showCompletePopup = ref(false)
const completing = ref(false)

function confirmComplete(wish: Wish) {
  completingWish.value = wish
  showCompletePopup.value = true
}

async function handleCompleteSubmit(actualCost: number) {
  if (!completingWish.value) return
  completing.value = true
  try {
    const updated = await apiCompleteWish(completingWish.value.id, authStore.user!.id, actualCost)
    wishStore.completeOthersWish(completingWish.value.id, updated.endTime!, updated.actualCost)
    await balanceStore.deduct(authStore.user!.id, actualCost)
    showToast({ type: 'success', message: '太棒了！愿望已完成 🎉' })
    showCompletePopup.value = false
    completingWish.value = null
  } catch (e: any) {
    showToast({ type: 'fail', message: e.message })
  } finally {
    completing.value = false
  }
}

</script>

<style scoped>
.dashboard {
  min-height: 100vh;
  background: #f0f7ff;
  padding-bottom: 80px;
}

.pc-layout {
  display: flex;
  gap: 20px;
  padding: 20px;
  max-width: 1100px;
  margin: 0 auto;
}

.pc-panel {
  flex: 1;
  min-width: 0;
}

/* 统计卡片 */
.stats-card {
  display: flex;
  align-items: center;
  background: linear-gradient(135deg, #4fc3f7, #66bb6a);
  border-radius: 16px;
  padding: 16px 0;
  margin-bottom: 16px;
  box-shadow: 0 4px 16px rgba(79, 195, 247, 0.3);
}

.stat-item {
  flex: 1;
  text-align: center;
}

.stat-item.highlight .stat-value {
  color: #fff176;
}

.stat-value {
  font-size: 20px;
  font-weight: 700;
  color: #fff;
  line-height: 1.2;
}

.stat-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.8);
  margin-top: 4px;
}

.stat-divider {
  width: 1px;
  height: 36px;
  background: rgba(255, 255, 255, 0.3);
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 16px;
  font-weight: 700;
  color: #222;
  margin-bottom: 14px;
  padding: 0 4px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.list-toolbar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 10px;
}

.wish-list {
  display: flex;
  flex-direction: column;
}

.tab-content {
  padding: 12px;
}

.loading-center {
  display: flex;
  justify-content: center;
  padding: 60px 0;
}

.empty {
  padding: 40px 0;
}

.fab {
  position: fixed;
  right: 24px;
  bottom: 80px;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: linear-gradient(135deg, #4fc3f7, #66bb6a);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 16px rgba(79, 195, 247, 0.5);
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
  z-index: 999;
}

.fab:hover {
  transform: scale(1.1);
  box-shadow: 0 6px 24px rgba(79, 195, 247, 0.6);
}

.fab:active {
  transform: scale(0.95);
}
</style>
