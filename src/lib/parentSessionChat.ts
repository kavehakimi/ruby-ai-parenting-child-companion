import { supabase } from './supabase'

export type ParentSessionMessage = {
  id: string
  role: 'parent' | 'assistant'
  content: string
  provider: string
  createdAt: string
}

const demoKey = (sessionId: string) => `ruby-demo-parent-session-chat-${sessionId}`

const toMessage = (row: Record<string, unknown>): ParentSessionMessage => ({
  id: String(row.id),
  role: row.role === 'parent' ? 'parent' : 'assistant',
  content: String(row.content ?? ''),
  provider: String(row.provider ?? 'mock-ai-provider'),
  createdAt: String(row.created_at ?? row.createdAt ?? new Date().toISOString()),
})

const getDemoMessages = (sessionId: string): ParentSessionMessage[] => {
  const raw = localStorage.getItem(demoKey(sessionId))
  return raw ? (JSON.parse(raw) as Record<string, unknown>[]).map(toMessage) : []
}

export const parentSessionChatService = {
  async list(sessionId: string): Promise<{ data: ParentSessionMessage[]; error?: string }> {
    if (!supabase) return { data: getDemoMessages(sessionId) }

    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return { data: [], error: 'نشستت تموم شده؛ دوباره وارد شو.' }

    const { data, error } = await supabase
      .from('parent_session_messages')
      .select('id, role, content, provider, created_at')
      .eq('parent_id', userData.user.id)
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true })

    if (error) return { data: [], error: 'گفت‌وگوی این جلسه دریافت نشد.' }
    return { data: (data ?? []).map((row) => toMessage(row as Record<string, unknown>)) }
  },

  async saveExchange(input: { sessionId: string; childId: string; parentText: string; assistantText: string }): Promise<{ data?: ParentSessionMessage[]; error?: string }> {
    const createdAt = new Date().toISOString()
    if (!supabase) {
      const current = getDemoMessages(input.sessionId)
      const messages: ParentSessionMessage[] = [
        { id: crypto.randomUUID(), role: 'parent', content: input.parentText, provider: 'parent', createdAt },
        { id: crypto.randomUUID(), role: 'assistant', content: input.assistantText, provider: 'mock-ai-provider', createdAt: new Date(Date.now() + 1).toISOString() },
      ]
      localStorage.setItem(demoKey(input.sessionId), JSON.stringify([...current, ...messages]))
      return { data: messages }
    }

    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return { error: 'نشستت تموم شده؛ دوباره وارد شو.' }

    const rows = [
      { parent_id: userData.user.id, child_id: input.childId, session_id: input.sessionId, role: 'parent', content: input.parentText, provider: 'parent' },
      { parent_id: userData.user.id, child_id: input.childId, session_id: input.sessionId, role: 'assistant', content: input.assistantText, provider: 'mock-ai-provider' },
    ]
    const { data, error } = await supabase
      .from('parent_session_messages')
      .insert(rows)
      .select('id, role, content, provider, created_at')

    if (error || !data) return { error: 'ذخیره پیام ممکن نشد. دوباره امتحان کن.' }
    return { data: data.map((row) => toMessage(row as Record<string, unknown>)) }
  },
}
