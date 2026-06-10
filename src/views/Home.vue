<template>
  <div class="home">
    <van-nav-bar title="首页" />
    <div class="content">
      <van-cell-group inset style="margin-bottom: 16px;">
        <van-cell title="欢迎使用 Vue 3 + Vant">
          <template #label>这是一个移动端应用模板</template>
        </van-cell>
      </van-cell-group>

      <van-button block type="primary" size="large" style="margin-bottom: 12px;" @click="handleClick">
        点击按钮
      </van-button>

      <van-button block type="default" size="large" style="margin-bottom: 16px;" @click="goToAbout">
        关于页面
      </van-button>

      <van-cell-group inset title="功能列表">
        <van-cell title="Vue 3 + TypeScript" />
        <van-cell title="Vant" />
        <van-cell title="Vue Router" />
        <van-cell title="Pinia 状态管理" />
      </van-cell-group>
    </div>
  </div>
</template>

<script setup lang="ts">
import { showToast } from 'vant'
import { useRouter } from 'vue-router'

const router = useRouter()

const handleClick = () => {
  showToast('按钮被点击了！')
}

const goToAbout = () => {
  router.push('/about')
}
</script>

<style scoped>
.home {
  min-height: 100vh;
  background-color: #f5f5f5;
}

.content {
  padding: 16px;
}
</style>
