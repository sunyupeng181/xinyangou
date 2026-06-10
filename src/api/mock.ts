import { supabase } from './supabase'
import type { User } from '../stores/auth'
import type { Wish } from '../stores/wish'

// Supabase 数据库行类型（snake_case）
interface WishRow {
  id: number
  user_id: string
  username: string
  name: string
  price: number | null
  note: string | null
  image: string | null
  status: 'ongoing' | 'completed'
  start_time: string
  end_time: string | null
  actual_cost: number | null
}

function rowToWish(row: WishRow): Wish {
  return {
    id: row.id,
    userId: row.user_id,
    username: row.username,
    name: row.name,
    price: row.price,
    note: row.note || '',
    image: row.image,
    status: row.status,
    startTime: row.start_time,
    endTime: row.end_time,
    actualCost: row.actual_cost ?? null,
  }
}

// ---- 用户认证（使用 Supabase Auth）----

export async function apiRegister(username: string, email: string, password: string): Promise<User> {
  // 先检查用户名是否已存在
  const { data: existing } = await supabase
    .from('profiles')
    .select('id')
    .eq('username', username)
    .maybeSingle()

  if (existing) throw new Error('用户名已存在')

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { username } }
  })

  if (error) {
    if (error.message.includes('already registered')) throw new Error('邮箱已被注册')
    throw new Error(error.message)
  }

  if (!data.user) throw new Error('注册失败，请重试')

  // 写入 profiles 表
  await supabase.from('profiles').upsert({
    id: data.user.id,
    username,
    email,
  })

  return { id: data.user.id, username, email }
}

export async function apiLogin(account: string, password: string): Promise<{ user: User; token: string }> {
  // 判断是邮箱还是用户名
  let email = account
  if (!account.includes('@')) {
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('email')
      .eq('username', account)
      .maybeSingle()
    if (error || !profile) throw new Error('用户名/邮箱或密码错误')
    email = profile.email
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    if (error.code === 'email_not_confirmed') throw new Error('邮箱未验证，请先到 Supabase 后台确认账号，或重新注册')
    throw new Error('用户名/邮箱或密码错误')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('username')
    .eq('id', data.user.id)
    .single()

  const user: User = {
    id: data.user.id,
    username: profile?.username || data.user.user_metadata?.username || email,
    email: data.user.email!,
  }

  return { user, token: data.session.access_token }
}

export async function apiLogout(): Promise<void> {
  await supabase.auth.signOut()
}

// ---- 愿望 CRUD ----

export async function apiFetchMyWishes(userId: string): Promise<Wish[]> {
  const { data, error } = await supabase
    .from('wishes')
    .select('*')
    .eq('user_id', userId)
    .order('start_time', { ascending: false })

  if (error) throw new Error(error.message)
  return (data as WishRow[]).map(rowToWish)
}

export async function apiFetchOthersWishes(userId: string): Promise<Wish[]> {
  const { data, error } = await supabase
    .from('wishes')
    .select('*')
    .neq('user_id', userId)
    .order('start_time', { ascending: false })

  if (error) throw new Error(error.message)
  return (data as WishRow[]).map(rowToWish)
}

export async function apiAddWish(
  userId: string,
  username: string,
  data: { name: string; price: number | null; note: string; image: string | null }
): Promise<Wish> {
  const { data: row, error } = await supabase
    .from('wishes')
    .insert({
      user_id: userId,
      username,
      name: data.name,
      price: data.price,
      note: data.note || null,
      image: data.image,
      status: 'ongoing',
      start_time: new Date().toISOString(),
      end_time: null,
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  return rowToWish(row as WishRow)
}

export async function apiUpdateWish(
  id: number,
  data: { name: string; price: number | null; note: string; image: string | null }
): Promise<Wish> {
  const { data: row, error } = await supabase
    .from('wishes')
    .update({
      name: data.name,
      price: data.price,
      note: data.note || null,
      image: data.image,
    })
    .eq('id', id)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return rowToWish(row as WishRow)
}

export async function apiDeleteWish(id: number): Promise<void> {
  const { error } = await supabase.from('wishes').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

export async function apiUpdateProfile(userId: string, data: { username: string }): Promise<User> {
  // 检查用户名是否被其他人占用
  const { data: existing } = await supabase
    .from('profiles')
    .select('id')
    .eq('username', data.username)
    .neq('id', userId)
    .maybeSingle()

  if (existing) throw new Error('用户名已被占用')

  const { data: profile, error } = await supabase
    .from('profiles')
    .update({ username: data.username })
    .eq('id', userId)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return { id: profile.id, username: profile.username, email: profile.email }
}

export async function apiUpdatePassword(newPassword: string): Promise<void> {
  if (newPassword.length < 6) throw new Error('密码不能少于6位')
  const { error } = await supabase.auth.updateUser({ password: newPassword })
  if (error) throw new Error(error.message)
}

export async function apiCompleteWish(id: number, currentUserId: string, actualCost: number): Promise<Wish> {
  const { data: existing, error: fetchError } = await supabase
    .from('wishes')
    .select('user_id')
    .eq('id', id)
    .single()

  if (fetchError || !existing) throw new Error('愿望不存在')
  if (existing.user_id === currentUserId) throw new Error('不能完成自己的愿望')

  const endTime = new Date().toISOString()
  const { data: row, error } = await supabase
    .from('wishes')
    .update({ status: 'completed', end_time: endTime, actual_cost: actualCost })
    .eq('id', id)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return rowToWish(row as WishRow)
}

// ---- 密钥码 ----

function generateKey(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let key = ''
  for (let i = 0; i < 8; i++) key += chars[Math.floor(Math.random() * chars.length)]
  return key
}

export async function apiGetSecretKey(userId: string): Promise<string | null> {
  const { data } = await supabase.from('profiles').select('secret_key').eq('id', userId).single()
  return data?.secret_key ?? null
}

export async function apiGenerateSecretKey(userId: string): Promise<string> {
  let key = ''
  let attempts = 0
  while (attempts < 10) {
    key = generateKey()
    const { data: existing } = await supabase.from('profiles').select('id').eq('secret_key', key).maybeSingle()
    if (!existing) break
    attempts++
  }
  const { error } = await supabase.from('profiles').update({ secret_key: key }).eq('id', userId)
  if (error) throw new Error(error.message)
  return key
}

// ---- 绑定关系 ----

export async function apiBindUser(userId: string, secretKey: string): Promise<{ targetUsername: string }> {
  const upperKey = secretKey.toUpperCase()
  const { data: target, error: findErr } = await supabase
    .from('profiles')
    .select('id, username')
    .eq('secret_key', upperKey)
    .maybeSingle()

  if (findErr || !target) throw new Error('密钥码不存在，请确认后重试')
  if (target.id === userId) throw new Error('不能绑定自己')

  // 检查自己是否已有绑定
  const { data: myBinding } = await supabase
    .from('bindings')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle()
  if (myBinding) throw new Error('你已绑定了一位好友，请先解绑后再绑定新好友')

  // 检查对方是否已有绑定
  const { data: targetBinding } = await supabase
    .from('bindings')
    .select('id')
    .eq('user_id', target.id)
    .maybeSingle()
  if (targetBinding) throw new Error('对方已绑定了其他好友，无法绑定')

  // 检查是否已有待处理的申请
  const { data: pendingNotif } = await supabase
    .from('notifications')
    .select('id')
    .eq('from_user_id', userId)
    .eq('to_user_id', target.id)
    .eq('type', 'bind_request')
    .maybeSingle()
  if (pendingNotif) throw new Error(`已向 @${target.username} 发送过申请，请等待对方处理`)

  // 发送绑定申请通知
  const { error } = await supabase.from('notifications').insert({
    to_user_id: target.id,
    from_user_id: userId,
    type: 'bind_request',
    status: 'unread',
  })
  if (error) throw new Error(error.message)
  return { targetUsername: target.username }
}

export async function apiGetBoundUsers(userId: string): Promise<{ id: string; username: string }[]> {
  const { data, error } = await supabase
    .from('bindings')
    .select('bound_user_id, profiles!bindings_bound_user_id_fkey(id, username)')
    .eq('user_id', userId)
  if (error) throw new Error(error.message)
  return (data ?? []).map((row: any) => ({
    id: row.profiles.id,
    username: row.profiles.username,
  }))
}

export async function apiFetchBoundWishes(boundUserIds: string[]): Promise<Wish[]> {
  if (boundUserIds.length === 0) return []
  const { data, error } = await supabase
    .from('wishes')
    .select('*')
    .in('user_id', boundUserIds)
    .order('start_time', { ascending: false })
  if (error) throw new Error(error.message)
  return (data as WishRow[]).map(rowToWish)
}

export async function apiUnbindUser(userId: string, boundUserId: string): Promise<void> {
  await supabase.from('bindings').delete()
    .eq('user_id', userId).eq('bound_user_id', boundUserId)
  await supabase.from('bindings').delete()
    .eq('user_id', boundUserId).eq('bound_user_id', userId)
}

// ---- 通知 ----

export interface AppNotification {
  id: number
  toUserId: string
  fromUserId: string
  fromUsername: string
  type: 'bind_request' | 'bind_rejected'
  status: 'unread' | 'read'
  createdAt: string
}

export async function apiGetNotifications(userId: string): Promise<AppNotification[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('id, to_user_id, from_user_id, type, status, created_at, profiles!notifications_from_user_id_fkey(username)')
    .eq('to_user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return (data ?? []).map((row: any) => ({
    id: row.id,
    toUserId: row.to_user_id,
    fromUserId: row.from_user_id,
    fromUsername: row.profiles?.username ?? '未知用户',
    type: row.type,
    status: row.status,
    createdAt: row.created_at,
  }))
}

export async function apiAcceptBind(notifId: number, fromUserId: string, toUserId: string): Promise<void> {
  // 建立双向绑定
  const { error: bindErr } = await supabase.from('bindings').insert([
    { user_id: toUserId, bound_user_id: fromUserId },
    { user_id: fromUserId, bound_user_id: toUserId },
  ])
  if (bindErr) throw new Error(bindErr.message)
  // 删除申请通知
  await supabase.from('notifications').delete().eq('id', notifId)
}

export async function apiRejectBind(notifId: number, fromUserId: string, toUserId: string): Promise<void> {
  // 删除申请通知
  await supabase.from('notifications').delete().eq('id', notifId)
  // 给申请方发拒绝通知
  await supabase.from('notifications').insert({
    to_user_id: fromUserId,
    from_user_id: toUserId,
    type: 'bind_rejected',
    status: 'unread',
  })
}

export async function apiDismissNotification(notifId: number): Promise<void> {
  await supabase.from('notifications').delete().eq('id', notifId)
}
