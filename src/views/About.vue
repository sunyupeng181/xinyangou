<template>
  <div class="about">
    <van-nav-bar title="关于" left-arrow @click-left="router.back()" />
    <div class="content">
      <van-cell-group inset title="关于本项目">
        <van-cell title="技术栈" />
        <van-cell>
          <template #title>
            <van-space wrap>
              <van-tag type="primary">Vue 3</van-tag>
              <van-tag type="primary">TypeScript</van-tag>
              <van-tag type="success">Vant</van-tag>
              <van-tag type="warning">Pinia</van-tag>
              <van-tag>Vue Router</van-tag>
            </van-space>
          </template>
        </van-cell>
      </van-cell-group>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()
</script>

<style scoped>
.about {
  min-height: 100vh;
  background-color: #f5f5f5;
}

.content {
  padding: 16px;
}
</style>
