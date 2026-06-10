<template>
  <div class="auth-page">
    <div class="auth-card">
      <div class="logo">
        <span class="logo-icon">🎁</span>
        <h1>心愿购</h1>
        <p>记录你的每一个小心愿</p>
      </div>

      <van-tabs v-model:active="activeTab" animated>
        <!-- 登录 -->
        <van-tab title="登录" name="login">
          <van-form @submit="handleLogin" class="form">
            <van-cell-group inset>
              <van-field
                v-model="loginForm.account"
                name="account"
                label="账号"
                placeholder="用户名或邮箱"
                :rules="[{ required: true, message: '请输入账号' }]"
              />
              <van-field
                v-model="loginForm.password"
                type="password"
                name="password"
                label="密码"
                placeholder="请输入密码"
                :rules="[{ required: true, message: '请输入密码' }]"
              />
            </van-cell-group>
            <div class="form-btn">
              <van-button block type="primary" native-type="submit" :loading="loading" round>
                登录
              </van-button>
            </div>
          </van-form>
        </van-tab>

        <!-- 注册 -->
        <van-tab title="注册" name="register">
          <van-form @submit="handleRegister" class="form">
            <van-cell-group inset>
              <van-field
                v-model="registerForm.username"
                name="username"
                label="用户名"
                placeholder="请输入用户名"
                :rules="[{ required: true, message: '请输入用户名' }]"
              />
              <van-field
                v-model="registerForm.email"
                name="email"
                label="邮箱"
                placeholder="请输入邮箱"
                :rules="[{ required: true, message: '请输入邮箱' }, { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: '邮箱格式不正确' }]"
              />
              <van-field
                v-model="registerForm.password"
                type="password"
                name="password"
                label="密码"
                placeholder="至少6位"
                :rules="[{ required: true, message: '请输入密码' }, { validator: (v) => v.length >= 6, message: '密码不能少于6位' }]"
              />
            </van-cell-group>
            <div class="form-btn">
              <van-button block type="primary" native-type="submit" :loading="loading" round>
                注册
              </van-button>
            </div>
          </van-form>
        </van-tab>
      </van-tabs>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { useAuthStore } from '../stores/auth'
import { apiLogin, apiRegister } from '../api/mock'

const router = useRouter()
const authStore = useAuthStore()
const activeTab = ref('login')
const loading = ref(false)

const loginForm = ref({ account: '', password: '' })
const registerForm = ref({ username: '', email: '', password: '' })

async function handleLogin() {
  loading.value = true
  try {
    const { user, token } = await apiLogin(loginForm.value.account, loginForm.value.password)
    authStore.login(user, token)
    showToast({ type: 'success', message: '登录成功' })
    router.push('/dashboard')
  } catch (e: any) {
    showToast({ type: 'fail', message: e.message })
  } finally {
    loading.value = false
  }
}

async function handleRegister() {
  loading.value = true
  try {
    await apiRegister(registerForm.value.username, registerForm.value.email, registerForm.value.password)
    showToast({ type: 'success', message: '注册成功，请登录' })
    loginForm.value = { account: '', password: '' }
    registerForm.value = { username: '', email: '', password: '' }
    activeTab.value = 'login'
  } catch (e: any) {
    showToast({ type: 'fail', message: e.message })
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #e0f7fa 0%, #e8f5e9 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.auth-card {
  width: 100%;
  max-width: 420px;
  background: #fff;
  border-radius: 20px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  padding-bottom: 24px;
}

.logo {
  text-align: center;
  padding: 36px 20px 20px;
  background: linear-gradient(135deg, #4fc3f7, #66bb6a);
}

.logo-icon {
  font-size: 48px;
  display: block;
  margin-bottom: 8px;
}

.logo h1 {
  color: #fff;
  font-size: 28px;
  margin: 0 0 6px;
}

.logo p {
  color: rgba(255, 255, 255, 0.85);
  font-size: 14px;
}

.form {
  padding-top: 16px;
}

.form-btn {
  padding: 20px 16px 0;
}
</style>
