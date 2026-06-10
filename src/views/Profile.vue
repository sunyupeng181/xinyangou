<template>
  <div class="profile-page">
    <van-nav-bar title="个人中心" fixed placeholder />

    <!-- 头像 + 基本信息 -->
    <div class="profile-header">
      <div class="avatar">{{ avatarLetter }}</div>
      <div class="profile-info">
        <div class="profile-name">{{ authStore.user?.username }}</div>
        <div class="profile-email">{{ authStore.user?.email }}</div>
      </div>
    </div>

    <!-- 余额卡片 -->
    <div class="balance-card" @click="showTopUp = true">
      <div class="balance-left">
        <van-icon name="gold-coin-o" size="28" color="#fff176" />
        <div>
          <div class="balance-label">愿望余额</div>
          <div class="balance-amount">¥{{ balanceStore.balance.toFixed(2) }}</div>
        </div>
      </div>
      <div class="balance-btn">充值 +</div>
    </div>

    <!-- 密钥码卡片 -->
    <div class="key-card">
      <div class="key-header">
        <van-icon name="shield-o" size="18" color="#4fc3f7" />
        <span class="key-title">个人密钥码</span>
      </div>
      <div v-if="secretKey" class="key-body">
        <span class="key-value">{{ secretKey }}</span>
        <van-button size="mini" type="primary" plain round @click="copyKey">复制</van-button>
      </div>
      <div v-else class="key-body">
        <span class="key-empty">尚未生成密钥码</span>
        <van-button size="mini" type="primary" round :loading="generatingKey" @click="handleGenerateKey">生成</van-button>
      </div>
      <div class="key-tip">将此码分享给好友，对方绑定后可查看你的愿望清单</div>
    </div>

    <!-- 功能列表 -->
    <van-cell-group inset title="社交" style="margin-top: 16px;">
      <van-cell title="绑定好友密钥码" icon="friends-o" is-link @click="showBind = true" />
      <van-cell title="已绑定好友" icon="contact-o" is-link :value="boundUsers.length ? `@${boundUsers[0].username}` : '未绑定'" @click="showBoundList = true" />
      <van-cell title="通知" icon="bell" is-link @click="openNotifications">
        <template #value>
          <van-badge v-if="unreadCount > 0" :content="unreadCount" max="99" />
          <span v-else style="color:#bbb;font-size:13px;">无新通知</span>
        </template>
      </van-cell>
    </van-cell-group>

    <van-cell-group inset title="账号设置" style="margin-top: 12px;">
      <van-cell title="编辑个人信息" icon="edit" is-link @click="showEditProfile = true" />
      <van-cell title="修改密码" icon="lock" is-link @click="showEditPassword = true" />
    </van-cell-group>

    <van-cell-group inset style="margin-top: 12px;">
      <van-cell title="退出登录" icon="exit" title-class="logout-text" @click="handleLogout" />
    </van-cell-group>

    <!-- 绑定好友弹窗 -->
    <van-popup v-model:show="showBind" position="bottom" round :style="{ maxHeight: '50vh' }">
      <div class="popup-header">
        <span>绑定好友密钥码</span>
        <van-icon name="cross" @click="showBind = false" />
      </div>
      <van-form @submit="handleBind" style="padding-bottom: 24px;">
        <van-cell-group inset>
          <van-field
            v-model="bindKeyInput"
            label="密钥码"
            placeholder="输入好友的8位密钥码"
            maxlength="8"
            :rules="[{ required: true, message: '请输入密钥码' }, { validator: v => v.length === 8, message: '密钥码为8位' }]"
          />
        </van-cell-group>
        <div style="padding: 16px 16px 0;">
          <van-button block type="primary" native-type="submit" :loading="binding" round>发送绑定申请</van-button>
        </div>
      </van-form>
    </van-popup>

    <!-- 已绑定好友列表 -->
    <van-popup v-model:show="showBoundList" position="bottom" round :style="{ maxHeight: '70vh' }">
      <div class="popup-header">
        <span>已绑定好友</span>
        <van-icon name="cross" @click="showBoundList = false" />
      </div>
      <div v-if="boundUsers.length === 0" style="padding: 40px 0;">
        <van-empty description="暂无绑定好友" />
      </div>
      <van-cell-group v-else inset style="margin-bottom: 24px;">
        <van-cell
          v-for="u in boundUsers"
          :key="u.id"
          :title="`@${u.username}`"
          icon="contact-o"
        >
          <template #right-icon>
            <van-button size="mini" type="danger" plain round @click="handleUnbind(u)">解绑</van-button>
          </template>
        </van-cell>
      </van-cell-group>
    </van-popup>

    <!-- 通知弹窗 -->
    <van-popup v-model:show="showNotifications" position="bottom" round :style="{ maxHeight: '70vh' }">
      <div class="popup-header">
        <span>通知</span>
        <van-icon name="cross" @click="showNotifications = false" />
      </div>
      <div v-if="notifications.length === 0" style="padding: 40px 0;">
        <van-empty description="暂无通知" />
      </div>
      <van-cell-group v-else inset style="margin-bottom: 24px;">
        <div v-for="n in notifications" :key="n.id" class="notif-item">
          <div v-if="n.type === 'bind_request'" class="notif-content">
            <van-icon name="friends-o" size="18" color="#4fc3f7" />
            <span class="notif-text"><b>@{{ n.fromUsername }}</b> 想与你绑定好友</span>
          </div>
          <div v-else class="notif-content">
            <van-icon name="close" size="18" color="#f44336" />
            <span class="notif-text"><b>@{{ n.fromUsername }}</b> 拒绝了你的绑定申请</span>
          </div>
          <div class="notif-actions">
            <template v-if="n.type === 'bind_request'">
              <van-button size="mini" type="success" round :loading="acceptingId === n.id" @click="handleAccept(n)">同意</van-button>
              <van-button size="mini" type="danger" plain round :loading="rejectingId === n.id" @click="handleReject(n)">拒绝</van-button>
            </template>
            <van-button v-else size="mini" plain round @click="handleDismiss(n)">知道了</van-button>
          </div>
        </div>
      </van-cell-group>
    </van-popup>

    <!-- 编辑个人信息弹窗 -->
    <van-popup v-model:show="showEditProfile" position="bottom" round :style="{ maxHeight: '60vh' }">
      <div class="popup-header">
        <span>编辑个人信息</span>
        <van-icon name="cross" @click="showEditProfile = false" />
      </div>
      <van-form @submit="handleSaveProfile" style="padding-bottom: 24px;">
        <van-cell-group inset>
          <van-field v-model="profileForm.username" label="用户名" placeholder="请输入新用户名"
            :rules="[{ required: true, message: '请输入用户名' }]" />
          <van-field :model-value="authStore.user?.email" label="邮箱" readonly disabled />
        </van-cell-group>
        <div style="padding: 16px 16px 0;">
          <van-button block type="primary" native-type="submit" :loading="savingProfile" round>保存</van-button>
        </div>
      </van-form>
    </van-popup>

    <!-- 修改密码弹窗 -->
    <van-popup v-model:show="showEditPassword" position="bottom" round :style="{ maxHeight: '60vh' }">
      <div class="popup-header">
        <span>修改密码</span>
        <van-icon name="cross" @click="showEditPassword = false" />
      </div>
      <van-form @submit="handleSavePassword" style="padding-bottom: 24px;">
        <van-cell-group inset>
          <van-field v-model="passwordForm.newPassword" type="password" label="新密码" placeholder="至少6位"
            :rules="[{ required: true, message: '请输入新密码' }, { validator: v => v.length >= 6, message: '密码不能少于6位' }]" />
          <van-field v-model="passwordForm.confirmPassword" type="password" label="确认密码" placeholder="再次输入新密码"
            :rules="[{ required: true, message: '请确认密码' }, { validator: v => v === passwordForm.newPassword, message: '两次密码不一致' }]" />
        </van-cell-group>
        <div style="padding: 16px 16px 0;">
          <van-button block type="primary" native-type="submit" :loading="savingPassword" round>确认修改</van-button>
        </div>
      </van-form>
    </van-popup>

    <!-- 充值弹窗 -->
    <van-popup v-model:show="showTopUp" position="bottom" round :style="{ maxHeight: '50vh' }">
      <div class="popup-header">
        <span>充值余额</span>
        <van-icon name="cross" @click="showTopUp = false" />
      </div>
      <van-form @submit="handleTopUp" style="padding-bottom: 24px;">
        <van-cell-group inset>
          <van-field v-model="topUpStr" type="number" label="充值金额" placeholder="请输入充值金额"
            :rules="[{ required: true, message: '请输入金额' }, { validator: v => Number(v) > 0, message: '金额必须大于0' }]">
            <template #left-icon>
              <span style="color:#f44336;font-weight:700;margin-right:2px;">¥</span>
            </template>
          </van-field>
        </van-cell-group>
        <div style="padding: 16px 16px 0;">
          <van-button block type="primary" native-type="submit" :loading="toppingUp" round>确认充值</van-button>
        </div>
      </van-form>
    </van-popup>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import { useAuthStore } from '../stores/auth'
import { useBalanceStore } from '../stores/balance'
import {
  apiUpdateProfile, apiUpdatePassword, apiLogout,
  apiGetSecretKey, apiGenerateSecretKey,
  apiBindUser, apiGetBoundUsers, apiUnbindUser,
  apiGetNotifications, apiAcceptBind, apiRejectBind, apiDismissNotification,
  type AppNotification
} from '../api/mock'

const router = useRouter()
const authStore = useAuthStore()
const balanceStore = useBalanceStore()

const showEditProfile = ref(false)
const showEditPassword = ref(false)
const showTopUp = ref(false)
const showBind = ref(false)
const showBoundList = ref(false)
const showNotifications = ref(false)
const savingProfile = ref(false)
const savingPassword = ref(false)
const toppingUp = ref(false)
const binding = ref(false)
const generatingKey = ref(false)

const secretKey = ref<string | null>(null)
const boundUsers = ref<{ id: string; username: string }[]>([])
const bindKeyInput = ref('')
const topUpStr = ref('')
const profileForm = ref({ username: authStore.user?.username || '' })
const passwordForm = ref({ newPassword: '', confirmPassword: '' })

const notifications = ref<AppNotification[]>([])
const acceptingId = ref<number | null>(null)
const rejectingId = ref<number | null>(null)
const unreadCount = computed(() => notifications.value.length)

let pollTimer: ReturnType<typeof setInterval> | null = null

const avatarLetter = computed(() => (authStore.user?.username || '?')[0].toUpperCase())

onMounted(async () => {
  balanceStore.fetchBalance(authStore.user!.id)
  secretKey.value = await apiGetSecretKey(authStore.user!.id)
  boundUsers.value = await apiGetBoundUsers(authStore.user!.id)
  await loadNotifications()
  pollTimer = setInterval(loadNotifications, 30000)
})

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer)
})

async function loadNotifications() {
  try {
    notifications.value = await apiGetNotifications(authStore.user!.id)
  } catch { /* 静默失败 */ }
}

async function handleGenerateKey() {
  generatingKey.value = true
  try {
    secretKey.value = await apiGenerateSecretKey(authStore.user!.id)
    showToast({ type: 'success', message: '密钥码生成成功' })
  } catch (e: any) {
    showToast({ type: 'fail', message: e.message })
  } finally {
    generatingKey.value = false
  }
}

function copyKey() {
  if (!secretKey.value) return
  navigator.clipboard.writeText(secretKey.value)
    .then(() => showToast({ type: 'success', message: '已复制到剪贴板' }))
    .catch(() => showToast({ type: 'fail', message: '复制失败，请手动复制' }))
}

async function handleBind() {
  binding.value = true
  try {
    const { targetUsername } = await apiBindUser(authStore.user!.id, bindKeyInput.value)
    showToast({ type: 'success', message: `已向 @${targetUsername} 发送绑定申请，等待对方同意` })
    showBind.value = false
    bindKeyInput.value = ''
  } catch (e: any) {
    showToast({ type: 'fail', message: e.message })
  } finally {
    binding.value = false
  }
}

async function handleUnbind(user: { id: string; username: string }) {
  await showConfirmDialog({ title: '解绑好友', message: `确定解绑 @${user.username}？解绑后双方都无法查看对方愿望` })
  await apiUnbindUser(authStore.user!.id, user.id)
  boundUsers.value = boundUsers.value.filter(u => u.id !== user.id)
  showToast({ type: 'success', message: '已解绑' })
}

async function handleSaveProfile() {
  savingProfile.value = true
  try {
    const updated = await apiUpdateProfile(authStore.user!.id, { username: profileForm.value.username })
    authStore.login(updated, authStore.token!)
    showToast({ type: 'success', message: '修改成功' })
    showEditProfile.value = false
  } catch (e: any) {
    showToast({ type: 'fail', message: e.message })
  } finally {
    savingProfile.value = false
  }
}

async function handleSavePassword() {
  savingPassword.value = true
  try {
    await apiUpdatePassword(passwordForm.value.newPassword)
    showToast({ type: 'success', message: '密码修改成功，请重新登录' })
    showEditPassword.value = false
    passwordForm.value = { newPassword: '', confirmPassword: '' }
    await apiLogout()
    authStore.logout()
    router.push('/login')
  } catch (e: any) {
    showToast({ type: 'fail', message: e.message })
  } finally {
    savingPassword.value = false
  }
}

async function handleTopUp() {
  toppingUp.value = true
  try {
    await balanceStore.topUp(authStore.user!.id, parseFloat(topUpStr.value))
    showToast({ type: 'success', message: '充值成功' })
    showTopUp.value = false
    topUpStr.value = ''
  } catch (e: any) {
    showToast({ type: 'fail', message: e.message })
  } finally {
    toppingUp.value = false
  }
}

async function openNotifications() {
  await loadNotifications()
  showNotifications.value = true
}

async function handleAccept(n: AppNotification) {
  acceptingId.value = n.id
  try {
    await apiAcceptBind(n.id, n.fromUserId, authStore.user!.id)
    notifications.value = notifications.value.filter(x => x.id !== n.id)
    boundUsers.value = await apiGetBoundUsers(authStore.user!.id)
    showToast({ type: 'success', message: `已与 @${n.fromUsername} 绑定成功` })
  } catch (e: any) {
    showToast({ type: 'fail', message: e.message })
  } finally {
    acceptingId.value = null
  }
}

async function handleReject(n: AppNotification) {
  rejectingId.value = n.id
  try {
    await apiRejectBind(n.id, n.fromUserId, authStore.user!.id)
    notifications.value = notifications.value.filter(x => x.id !== n.id)
    showToast({ type: 'success', message: '已拒绝绑定申请' })
  } catch (e: any) {
    showToast({ type: 'fail', message: e.message })
  } finally {
    rejectingId.value = null
  }
}

async function handleDismiss(n: AppNotification) {
  await apiDismissNotification(n.id)
  notifications.value = notifications.value.filter(x => x.id !== n.id)
}

async function handleLogout() {
  await apiLogout()
  authStore.logout()
  router.push('/login')
}
</script>

<style scoped>
.profile-page {
  min-height: 100vh;
  background: #f0f7ff;
}

.profile-header {
  display: flex;
  align-items: center;
  gap: 16px;
  background: linear-gradient(135deg, #4fc3f7, #66bb6a);
  padding: 28px 20px;
}

.avatar {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: rgba(255,255,255,0.3);
  color: #fff;
  font-size: 28px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border: 2px solid rgba(255,255,255,0.5);
}

.profile-info { flex: 1; min-width: 0; }
.profile-name { font-size: 20px; font-weight: 700; color: #fff; margin-bottom: 4px; }
.profile-email { font-size: 13px; color: rgba(255,255,255,0.85); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.balance-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: linear-gradient(135deg, #43a047, #66bb6a);
  border-radius: 16px;
  margin: 12px 16px 0;
  padding: 16px 20px;
  box-shadow: 0 4px 16px rgba(102,187,106,0.35);
  cursor: pointer;
}
.balance-left { display: flex; align-items: center; gap: 12px; }
.balance-label { font-size: 12px; color: rgba(255,255,255,0.8); margin-bottom: 2px; }
.balance-amount { font-size: 24px; font-weight: 700; color: #fff; }
.balance-btn { background: rgba(255,255,255,0.25); color: #fff; font-size: 13px; font-weight: 600; padding: 6px 14px; border-radius: 20px; }

.key-card {
  background: #fff;
  border-radius: 16px;
  margin: 12px 16px 0;
  padding: 14px 16px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
}
.key-header { display: flex; align-items: center; gap: 6px; margin-bottom: 10px; }
.key-title { font-size: 14px; font-weight: 600; color: #333; }
.key-body { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; }
.key-value { font-size: 22px; font-weight: 700; letter-spacing: 4px; color: #4fc3f7; font-family: monospace; flex: 1; }
.key-empty { font-size: 14px; color: #bbb; flex: 1; }
.key-tip { font-size: 12px; color: #bbb; }

.popup-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 16px 8px;
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

:deep(.logout-text) { color: #f44336 !important; }

.notif-item {
  padding: 12px 16px;
  border-bottom: 1px solid #f5f5f5;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.notif-item:last-child {
  border-bottom: none;
}

.notif-content {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: #333;
}

.notif-text {
  flex: 1;
  line-height: 1.4;
}

.notif-actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}
</style>
