<template>
  <van-popup v-model:show="visible" position="bottom" round :style="{ maxHeight: '60vh' }">
    <div class="popup-header">
      <span>完成愿望</span>
      <van-icon name="cross" @click="visible = false" />
    </div>
    <div class="wish-info-row" v-if="wish">
      <span class="wish-title">{{ wish.name }}</span>
      <span class="wish-owner">@{{ wish.username }}</span>
    </div>
    <van-form @submit="handleSubmit" style="padding-bottom: 24px;">
      <van-cell-group inset>
        <van-field
          v-model="costStr"
          type="number"
          label="实际花费"
          placeholder="请输入实际花费金额"
          :rules="[{ required: true, message: '请输入金额' }, { validator: v => Number(v) >= 0, message: '金额不能为负数' }]"
        >
          <template #left-icon>
            <span style="color:#f44336;font-weight:700;margin-right:2px;">¥</span>
          </template>
        </van-field>
      </van-cell-group>
      <div class="balance-tip" v-if="balance !== null">
        当前余额：<span class="balance-val">¥{{ balance.toFixed(2) }}</span>
        <span v-if="costNum > balance" class="balance-warn"> （余额不足）</span>
      </div>
      <div style="padding: 8px 16px 0;">
        <van-button block type="success" native-type="submit" :loading="loading" round>
          确认完成
        </van-button>
      </div>
    </van-form>
  </van-popup>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { Wish } from '../stores/wish'

const props = defineProps<{
  modelValue: boolean
  wish: Wish | null
  balance: number
  loading?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [val: boolean]
  submit: [actualCost: number]
}>()

const costStr = ref('')

const visible = computed({
  get: () => props.modelValue,
  set: v => emit('update:modelValue', v)
})

const costNum = computed(() => parseFloat(costStr.value) || 0)

watch(() => props.modelValue, v => {
  if (v && props.wish) {
    costStr.value = props.wish.price != null ? String(props.wish.price) : ''
  }
})

function handleSubmit() {
  emit('submit', costNum.value)
}
</script>

<style scoped>
.popup-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 16px 8px;
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.wish-info-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 16px 12px;
}

.wish-title {
  font-size: 14px;
  font-weight: 600;
  color: #333;
}

.wish-owner {
  font-size: 13px;
  color: #4fc3f7;
}

.balance-tip {
  padding: 8px 16px 4px;
  font-size: 13px;
  color: #888;
}

.balance-val {
  color: #66bb6a;
  font-weight: 600;
}

.balance-warn {
  color: #f44336;
  font-weight: 500;
}
</style>
