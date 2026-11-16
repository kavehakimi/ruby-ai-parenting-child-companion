import { supabase } from './supabase'

export type AdminSessionOverview = {
  sessionId: string
  parentId: string
  childName: string
  storyTitle: string
  initialMood: string
  finalMood: string
  completedAt: string
  memoryStatus: string
  feedbackRating: number | null
}

export type AdminChildAccount = {
  id: string
  parentId: string
  displayName: string
  age: number
  isActive: boolean
  createdAt: string
}

export type AdminParentAccount = {
  id: string
  fullName: string
  email: string
  isActive: boolean
  isCurrentUser: boolean
  createdAt: string
  sessionCount: number
  children: AdminChildAccount[]
}

export const adminService = {
  async isAdmin() {
    if (!supabase) return true
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return false
    const { data } = await supabase.from('admin_users').select('user_id').eq('user_id', userData.user.id).maybeSingle()
    return Boolean(data)
  },

  async listSessions(): Promise<{ data: AdminSessionOverview[]; error?: string }> {
    if (!supabase) return { data: [] }
    const { data, error } = await supabase.from('admin_session_overview')
      .select('session_id, parent_id, child_display_name, story_title, initial_mood, final_mood, completed_at, memory_status, feedback_rating')
      .order('completed_at', { ascending: false }).limit(100)
    if (error) return { data: [], error: 'دریافت اطلاعات پنل مدیر ممکن نشد.' }
    return { data: (data ?? []).map((row) => ({
      sessionId: String(row.session_id), parentId: String(row.parent_id), childName: String(row.child_display_name), storyTitle: String(row.story_title),
      initialMood: String(row.initial_mood), finalMood: String(row.final_mood), completedAt: String(row.completed_at),
      memoryStatus: String(row.memory_status), feedbackRating: row.feedback_rating == null ? null : Number(row.feedback_rating),
    })) }
  },

  async listAccounts(): Promise<{ data: AdminParentAccount[]; error?: string }> {
    if (!supabase) return { data: [] }
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return { data: [], error: 'نشست مدیر پایان یافته است.' }
    const [parentsResult, childrenResult, sessionsResult] = await Promise.all([
      supabase.from('parent_profiles').select('user_id, email, full_name, is_active, created_at').order('created_at', { ascending: false }),
      supabase.from('children').select('id, parent_id, display_name, age, is_active, created_at').order('created_at', { ascending: true }),
      supabase.from('admin_session_overview').select('parent_id'),
    ])
    if (parentsResult.error || childrenResult.error || sessionsResult.error) {
      return { data: [], error: 'دریافت حساب‌های والد و کودک ممکن نشد.' }
    }
    const children = (childrenResult.data ?? []).map((row) => ({
      id: String(row.id), parentId: String(row.parent_id), displayName: String(row.display_name), age: Number(row.age),
      isActive: Boolean(row.is_active), createdAt: String(row.created_at),
    }))
    const sessionCounts = new Map<string, number>()
    for (const row of sessionsResult.data ?? []) {
      const parentId = String(row.parent_id)
      sessionCounts.set(parentId, (sessionCounts.get(parentId) ?? 0) + 1)
    }
    return { data: (parentsResult.data ?? []).map((row) => {
      const parentId = String(row.user_id)
      return {
        id: parentId,
        fullName: String(row.full_name),
        email: String(row.email ?? ''),
        isActive: Boolean(row.is_active),
        isCurrentUser: parentId === userData.user.id,
        createdAt: String(row.created_at),
        sessionCount: sessionCounts.get(parentId) ?? 0,
        children: children.filter((child) => child.parentId === parentId),
      }
    }) }
  },

  async setParentActive(parentId: string, isActive: boolean): Promise<{ ok: boolean; error?: string }> {
    if (!supabase) return { ok: true }
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user || userData.user.id === parentId) return { ok: false, error: 'حساب مدیر فعلی را نمی‌توان غیرفعال کرد.' }
    const { error } = await supabase.from('parent_profiles').update({ is_active: isActive }).eq('user_id', parentId)
    return error ? { ok: false, error: 'تغییر وضعیت حساب والد ممکن نشد.' } : { ok: true }
  },

  async setChildActive(childId: string, isActive: boolean): Promise<{ ok: boolean; error?: string }> {
    if (!supabase) return { ok: true }
    const { error } = await supabase.from('children').update({ is_active: isActive }).eq('id', childId)
    return error ? { ok: false, error: 'تغییر وضعیت پروفایل کودک ممکن نشد.' } : { ok: true }
  },
}
