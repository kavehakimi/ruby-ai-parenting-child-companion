import { supabase } from './supabase'

export type FeedbackRating = 1 | 2 | 3

export type ParentFeedback = {
  id: string
  childId: string
  sessionId: string
  rating: FeedbackRating
  comment: string
  createdAt: string
  updatedAt: string
}

type SaveFeedbackInput = {
  childId: string
  sessionId: string
  rating: FeedbackRating
  comment: string
}

const demoStorageKey = 'ai-parenting-child-companion-demo-parent-feedback'

const toFeedback = (row: Record<string, unknown>): ParentFeedback => ({
  id: String(row.id),
  childId: String(row.child_id ?? row.childId),
  sessionId: String(row.session_id ?? row.sessionId),
  rating: Number(row.rating) as FeedbackRating,
  comment: String(row.comment ?? ''),
  createdAt: String(row.created_at ?? row.createdAt),
  updatedAt: String(row.updated_at ?? row.updatedAt),
})

const getDemoFeedback = (): Record<string, unknown>[] => {
  const raw = localStorage.getItem(demoStorageKey)
  return raw ? JSON.parse(raw) as Record<string, unknown>[] : []
}

export const parentFeedbackService = {
  async getBySessionId(sessionId: string): Promise<{ data?: ParentFeedback; error?: string }> {
    if (!supabase) {
      const feedback = getDemoFeedback().find((item) => String(item.sessionId) === sessionId)
      return feedback ? { data: toFeedback(feedback) } : {}
    }

    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return { error: 'نشست والد پایان یافته است. دوباره وارد شوید.' }

    const { data, error } = await supabase
      .from('parent_feedback')
      .select('id, child_id, session_id, rating, comment, created_at, updated_at')
      .eq('session_id', Number(sessionId))
      .eq('parent_id', userData.user.id)
      .maybeSingle()

    if (error) return { error: 'دریافت بازخورد قبلی ممکن نشد.' }
    return data ? { data: toFeedback(data as Record<string, unknown>) } : {}
  },

  async save(input: SaveFeedbackInput): Promise<{ data?: ParentFeedback; error?: string }> {
    const comment = input.comment.trim()
    if (![1, 2, 3].includes(input.rating)) return { error: 'لطفاً میزان مفید بودن جلسه را انتخاب کن.' }
    if (comment.length > 1000) return { error: 'متن بازخورد باید حداکثر ۱۰۰۰ نویسه باشد.' }

    const now = new Date().toISOString()
    if (!supabase) {
      const items = getDemoFeedback()
      const index = items.findIndex((item) => String(item.sessionId) === input.sessionId)
      const next = {
        id: index >= 0 ? items[index].id : crypto.randomUUID(),
        ...input,
        comment,
        createdAt: index >= 0 ? items[index].createdAt : now,
        updatedAt: now,
      }
      if (index >= 0) items[index] = next
      else items.push(next)
      localStorage.setItem(demoStorageKey, JSON.stringify(items))
      return { data: toFeedback(next) }
    }

    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return { error: 'نشست والد پایان یافته است. دوباره وارد شوید.' }

    const { data, error } = await supabase
      .from('parent_feedback')
      .upsert({
        parent_id: userData.user.id,
        child_id: input.childId,
        session_id: Number(input.sessionId),
        rating: input.rating,
        comment: comment || null,
        updated_at: now,
      }, { onConflict: 'session_id' })
      .select('id, child_id, session_id, rating, comment, created_at, updated_at')
      .single()

    if (error || !data) return { error: 'ثبت بازخورد ممکن نشد. دوباره تلاش کن.' }
    return { data: toFeedback(data as Record<string, unknown>) }
  },
}
