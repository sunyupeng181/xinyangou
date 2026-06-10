<template>
  <van-popup
    v-model:show="visible"
    position="bottom"
    round
    :style="{ maxHeight: '90vh', overflowY: 'auto' }"
  >
    <div class="popup-header">
      <span>{{ isEdit ? '编辑愿望' : '新增愿望' }}</span>
      <van-icon name="cross" @click="visible = false" />
    </div>

    <van-form @submit="handleSubmit" class="wish-form">
      <van-cell-group inset>
        <van-field
          v-model="form.name"
          name="name"
          label="愿望名称"
          placeholder="请输入愿望名称"
          :rules="[{ required: true, message: '请输入愿望名称' }]"
        />
        <van-field
          v-model="form.priceStr"
          name="price"
          label="价格"
          type="number"
          placeholder="可选，输入价格"
        />
        <van-field
          v-model="form.note"
          name="note"
          label="备注"
          type="textarea"
          placeholder="可选，添加备注"
          rows="2"
          autosize
        />
      </van-cell-group>

      <!-- 图片上传 -->
      <div class="image-section">
        <div class="image-label">愿望图片（可选）</div>
        <div class="image-preview" v-if="form.image">
          <img :src="form.image" alt="预览" />
          <van-icon name="cross" class="remove-img" @click="form.image = null" />
        </div>
        <van-uploader
          v-else
          :after-read="handleImageUpload"
          accept="image/*"
          :max-count="1"
        >
          <van-button icon="photograph" type="default" size="small">选择图片</van-button>
        </van-uploader>
      </div>

      <div class="form-btn">
        <van-button block type="primary" native-type="submit" :loading="loading" round>
          {{ isEdit ? '保存修改' : '添加愿望' }}
        </van-button>
      </div>
    </van-form>
  </van-popup>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { showToast } from 'vant'
import type { Wish } from '../stores/wish'

const props = defineProps<{
  modelValue: boolean
  editWish?: Wish | null
  loading?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [val: boolean]
  submit: [data: { name: string; price: number | null; note: string; image: string | null }]
}>()

const loading = computed(() => props.loading ?? false)
const isEdit = computed(() => !!props.editWish)

const form = ref({ name: '', priceStr: '', note: '', image: null as string | null })

const visible = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v)
})

watch(() => props.modelValue, (v) => {
  if (v) {
    if (props.editWish) {
      form.value = {
        name: props.editWish.name,
        priceStr: props.editWish.price != null ? String(props.editWish.price) : '',
        note: props.editWish.note || '',
        image: props.editWish.image,
      }
    } else {
      form.value = { name: '', priceStr: '', note: '', image: null }
    }
  }
})

function handleImageUpload(file: any) {
  const reader = new FileReader()
  reader.onload = (e) => {
    form.value.image = e.target?.result as string
  }
  reader.readAsDataURL(file.file)
}

async function handleSubmit() {
  const price = form.value.priceStr !== '' ? parseFloat(form.value.priceStr) : null
  emit('submit', {
    name: form.value.name,
    price,
    note: form.value.note,
    image: form.value.image,
  })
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

.wish-form {
  padding-bottom: 24px;
}

.image-section {
  padding: 12px 16px;
}

.image-label {
  font-size: 14px;
  color: #646566;
  margin-bottom: 10px;
}

.image-preview {
  position: relative;
  display: inline-block;
}

.image-preview img {
  width: 100px;
  height: 100px;
  object-fit: cover;
  border-radius: 8px;
}

.remove-img {
  position: absolute;
  top: -6px;
  right: -6px;
  background: rgba(0,0,0,0.5);
  color: #fff;
  border-radius: 50%;
  padding: 2px;
  cursor: pointer;
}

.form-btn {
  padding: 8px 16px 0;
}
</style>
