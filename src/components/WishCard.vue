<template>
  <van-swipe-cell :disabled="!isMine">
    <template #right>
      <div class="swipe-actions">
        <div class="swipe-btn edit" @click="$emit('edit', wish)">
          <van-icon name="edit" size="20" />
          <span>编辑</span>
        </div>
        <div class="swipe-btn delete" @click="$emit('delete', wish)">
          <van-icon name="delete-o" size="20" />
          <span>删除</span>
        </div>
      </div>
    </template>

    <div class="wish-card" :class="{ completed: wish.status === 'completed' }">
      <div class="wish-image-wrap">
        <div class="wish-image" @click="wish.image && (previewVisible = true)">
          <img v-if="wish.image" :src="wish.image" :alt="wish.name" />
          <div v-else class="no-image">🎁</div>
        </div>
      </div>

      <div class="wish-info">
        <div class="wish-header">
          <span class="wish-name">{{ wish.name }}</span>
          <van-tag v-if="wish.status === 'completed'" type="success" size="mini">已完成</van-tag>
          <van-tag v-else color="#e8f4ff" text-color="#4fc3f7" size="mini">进行中</van-tag>
        </div>
        <div v-if="wish.price != null" class="wish-price">¥{{ wish.price.toFixed(2) }}</div>
        <div class="wish-footer">
          <div class="wish-meta">
            <span v-if="showUsername" class="wish-user">
              <van-icon name="contact" size="12" />
              {{ wish.username }}
            </span>
            <span class="wish-time">
              <van-icon name="clock-o" size="12" />
              {{ formatDateTime(wish.startTime) }}
            </span>
          </div>
          <div v-if="wish.status === 'completed' && wish.endTime" class="wish-end">
            <van-icon name="success" size="12" />
            完成于 {{ formatDateTime(wish.endTime) }}
          </div>
          <div v-if="wish.status === 'completed' && wish.actualCost != null" class="wish-actual-cost">
            <van-icon name="gold-coin-o" size="12" />
            实际花费 ¥{{ wish.actualCost.toFixed(2) }}
          </div>
        </div>
        <div v-if="!isMine && wish.status === 'ongoing'" class="wish-actions">
          <van-button size="mini" type="success" round @click="$emit('complete', wish)">
            🎁 完成此愿望
          </van-button>
        </div>
      </div>
    </div>
  </van-swipe-cell>

  <!-- 大图预览 -->
  <van-image-preview
    v-if="wish.image"
    v-model:show="previewVisible"
    :images="[wish.image]"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { Wish } from '../stores/wish'

defineProps<{
  wish: Wish
  isMine?: boolean
  showUsername?: boolean
}>()

defineEmits<{
  edit: [wish: Wish]
  delete: [wish: Wish]
  complete: [wish: Wish]
}>()

const previewVisible = ref(false)

function formatDateTime(iso: string) {
  const d = new Date(iso)
  const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`
  return `${date} ${time}`
}
</script>

<style scoped>
.wish-card {
  display: flex;
  align-items: center;
  background: #fff;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  margin-bottom: 12px;
  transition: transform 0.2s, box-shadow 0.2s, opacity 0.3s;
}

.wish-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.1);
}

.wish-card.completed {
  opacity: 0.7;
}

.wish-image-wrap {
  padding: 10px 0 10px 12px;
  flex-shrink: 0;
}

.wish-image {
  width: 90px;
  height: 90px;
  border-radius: 12px;
  overflow: hidden;
  background: linear-gradient(135deg, #e0f7fa, #e8f5e9);
  cursor: pointer;
  flex-shrink: 0;
}

.wish-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.no-image {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36px;
  cursor: default;
}

.wish-info {
  flex: 1;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.wish-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.wish-name {
  font-size: 15px;
  font-weight: 600;
  color: #222;
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.wish-price {
  font-size: 16px;
  color: #f44336;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.wish-footer {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: auto;
}

.wish-meta {
  display: flex;
  gap: 10px;
  font-size: 12px;
  color: #bbb;
  align-items: center;
  flex-wrap: wrap;
}

.wish-user {
  color: #4fc3f7;
  display: flex;
  align-items: center;
  gap: 2px;
}

.wish-time {
  display: flex;
  align-items: center;
  gap: 2px;
}

.wish-end {
  font-size: 12px;
  color: #66bb6a;
  display: flex;
  align-items: center;
  gap: 3px;
}

.wish-actual-cost {
  font-size: 12px;
  color: #ffa726;
  display: flex;
  align-items: center;
  gap: 3px;
  font-weight: 500;
}

.wish-actions {
  margin-top: 4px;
}

/* 左划操作按钮 */
.swipe-actions {
  display: flex;
  height: 100%;
}

.swipe-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 64px;
  gap: 4px;
  font-size: 12px;
  color: #fff;
  cursor: pointer;
}

.swipe-btn.edit {
  background: #4fc3f7;
}

.swipe-btn.delete {
  background: #f44336;
}
</style>
