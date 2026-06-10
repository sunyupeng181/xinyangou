import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase } from '../api/supabase'

export const useBalanceStore = defineStore('balance', () => {
  const balance = ref<number>(0)

  async function fetchBalance(userId: string) {
    const { data } = await supabase
      .from('profiles')
      .select('balance')
      .eq('id', userId)
      .single()
    balance.value = data?.balance ?? 0
  }

  async function topUp(userId: string, amount: number) {
    if (amount <= 0) throw new Error('充值金额必须大于0')
    const newBalance = balance.value + amount
    const { error } = await supabase
      .from('profiles')
      .update({ balance: newBalance })
      .eq('id', userId)
    if (error) throw new Error(error.message)
    balance.value = newBalance
  }

  async function deduct(userId: string, amount: number) {
    const newBalance = balance.value - amount
    const { error } = await supabase
      .from('profiles')
      .update({ balance: newBalance })
      .eq('id', userId)
    if (error) throw new Error(error.message)
    balance.value = newBalance
  }

  return { balance, fetchBalance, topUp, deduct }
})
