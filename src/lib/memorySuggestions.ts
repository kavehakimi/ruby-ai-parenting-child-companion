import type { MockMemorySuggestion } from './mockAiProvider'
import { supabase } from './supabase'

type SaveInput = {
  childId: string
  sessionId: string
  suggestion: MockMemorySuggestion
}

export type MemorySuggestionStatus = 'pending' | 'approved' | 'rejected'

export type MemorySuggestion = {
  id: string
  childId: string
  sessionId: string
  category: string
  title: string
  content: string
  rationale: string
  status: MemorySuggestionStatus
  provider: string
  createdAt: string
  reviewedAt: string | null
}

const demoStorageKey = 'ai-parenting-child-companion-demo-memory-suggestions'

const toMemorySuggestion = (row: Record<string, unknown>): MemorySuggestion => ({
  id: String(row.id),
  childId: String(row.child_id ?? row.childId),
  sessionId: String(row.session_id ?? row.sessionId),
  category: String(row.category),
  title: String(row.title),
  content: String(row.content),
  rationale: String(row.rationale),
  status: String(row.status ?? 'pending') as MemorySuggestionStatus,
  provider: String(row.provider ?? 'mock-ai-provider'),
  createdAt: String(row.created_at ?? row.createdAt),
  reviewedAt: row.reviewed_at || row.reviewedAt ? String(row.reviewed_at ?? row.reviewedAt) : null,
})

const getDemoSuggestions = (): Record<string, unknown>[] => {
  const raw = localStorage.getItem(demoStorageKey)
  return raw ? JSON.parse(raw) as Record<string, unknown>[] : []
}

export const memorySuggestionsService = {
  async save(input: SaveInput): Promise<{ data?: { id: string }; error?: string }> {
    if (!input.childId || !input.sessionId) return { error: 'اطلاعات جلسه برای پیشنهاد حافظه کامل نیست.' }

    if (!supabase) {
      const suggestions = getDemoSuggestions()
      const existing = suggestions.find((item) => String(item.sessionId) === input.sessionId)
      if (existing) return { data: { id: String(existing.id) } }
      const id = crypto.randomUUID()
      localStorage.setItem(demoStorageKey, JSON.stringify([...suggestions, {
        id,
        childId: input.childId,
        sessionId: input.sessionId,
        ...input.suggestion,
        status: 'pending',
        reviewedAt: null,
        createdAt: new Date().toISOString(),
      }]))
      return { data: { id } }
    }

    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return { error: 'نشست والد پایان یافته است. دوباره وارد شوید.' }

    const { data, error } = await supabase
      .from('memory_suggestions')
      .insert({
        parent_id: userData.user.id,
        child_id: input.childId,
        session_id: Number(input.sessionId),
        category: input.suggestion.category,
        title: input.suggestion.title,
        content: input.suggestion.content,
        rationale: input.suggestion.rationale,
        status: 'pending',
        provider: input.suggestion.provider,
      })
      .select('id')
      .single()

    if (!error && data) return { data: { id: String(data.id) } }

    if (error?.code === '23505') {
      const { data: existing } = await supabase
        .from('memory_suggestions')
        .select('id')
        .eq('session_id', Number(input.sessionId))
        .eq('parent_id', userData.user.id)
        .maybeSingle()
      if (existing) return { data: { id: String(existing.id) } }
    }

    return { error: 'ذخیره پیشنهاد حافظه ممکن نشد. اتصال اینترنت رو بررسی کن و دوباره امتحان کن.' }
  },

  async getBySessionId(sessionId: string): Promise<{ data?: MemorySuggestion; error?: string }> {
    if (!supabase) {
      const suggestion = getDemoSuggestions().find((item) => String(item.sessionId) === sessionId)
      return suggestion ? { data: toMemorySuggestion(suggestion) } : {}
    }

    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return { error: 'نشست والد پایان یافته است. دوباره وارد شوید.' }

    const { data, error } = await supabase
      .from('memory_suggestions')
      .select('id, child_id, session_id, category, title, content, rationale, status, provider, created_at, reviewed_at')
      .eq('session_id', Number(sessionId))
      .eq('parent_id', userData.user.id)
      .maybeSingle()

    if (error) return { error: 'دریافت پیشنهاد حافظه ممکن نشد.' }
    return data ? { data: toMemorySuggestion(data as Record<string, unknown>) } : {}
  },

  async review(id: string, status: Exclude<MemorySuggestionStatus, 'pending'>): Promise<{ data?: MemorySuggestion; error?: string }> {
    const reviewedAt = new Date().toISOString()
    if (!supabase) {
      const suggestions = getDemoSuggestions()
      const index = suggestions.findIndex((item) => String(item.id) === id)
      if (index < 0) return { error: 'پیشنهاد حافظه پیدا نشد.' }
      suggestions[index] = { ...suggestions[index], status, reviewedAt }
      localStorage.setItem(demoStorageKey, JSON.stringify(suggestions))
      return { data: toMemorySuggestion(suggestions[index]) }
    }

    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return { error: 'نشست والد پایان یافته است. دوباره وارد شوید.' }

    const { data, error } = await supabase
      .from('memory_suggestions')
      .update({ status, reviewed_at: reviewedAt })
      .eq('id', Number(id))
      .eq('parent_id', userData.user.id)
      .select('id, child_id, session_id, category, title, content, rationale, status, provider, created_at, reviewed_at')
      .single()

    if (error || !data) return { error: 'ثبت تصمیم ممکن نشد. دوباره تلاش کن.' }
    return { data: toMemorySuggestion(data as Record<string, unknown>) }
  },
}
