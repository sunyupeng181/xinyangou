import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface Wish {
  id: number
  userId: string
  username: string
  name: string
  price: number | null
  note: string
  image: string | null
  status: 'ongoing' | 'completed'
  startTime: string
  endTime: string | null
  actualCost: number | null
}

export const useWishStore = defineStore('wish', () => {
  const myWishes = ref<Wish[]>([])
  const othersWishes = ref<Wish[]>([])

  function setMyWishes(wishes: Wish[]) {
    myWishes.value = wishes
  }

  function setOthersWishes(wishes: Wish[]) {
    othersWishes.value = wishes
  }

  function addWish(wish: Wish) {
    myWishes.value.unshift(wish)
  }

  function updateWish(updated: Wish) {
    const idx = myWishes.value.findIndex(w => w.id === updated.id)
    if (idx !== -1) myWishes.value[idx] = updated
  }

  function removeWish(id: number) {
    myWishes.value = myWishes.value.filter(w => w.id !== id)
  }

  function completeOthersWish(id: number, endTime: string, actualCost: number | null) {
    const idx = othersWishes.value.findIndex(w => w.id === id)
    if (idx !== -1) {
      othersWishes.value[idx].status = 'completed'
      othersWishes.value[idx].endTime = endTime
      othersWishes.value[idx].actualCost = actualCost
    }
  }

  return { myWishes, othersWishes, setMyWishes, setOthersWishes, addWish, updateWish, removeWish, completeOthersWish }
})
