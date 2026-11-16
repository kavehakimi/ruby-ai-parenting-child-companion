import { supabase } from './supabase'

export type ParentGeneralMessage = {
  id: string
  role: 'parent' | 'assistant'
  content: string
  provider: string
  createdAt: string
}

const demoStorageKey = 'ruby-demo-parent-general-chat'

const toMessage = (row: Record<string, unknown>): ParentGeneralMessage => ({
  id: String(row.id),
  role: row.role === 'parent' ? 'parent' : 'assistant',
  content: String(row.content ?? ''),
  provider: String(row.provider ?? 'mock-ai-provider'),
  createdAt: String(row.created_at ?? row.createdAt ?? new Date().toISOString()),
})

const getDemoMessages = () => {
  const raw = localStorage.getItem(demoStorageKey)
  return raw ? (JSON.parse(raw) as Record<string, unknown>[]).map(toMessage) : []
}

export const parentGeneralChatService = {
  async list(): Promise<{ data: ParentGeneralMessage[]; error?: string }> {
    if (!supabase) return { data: getDemoMessages() }

    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return { data: [], error: 'نشستت تموم شده؛ دوباره وارد شو.' }

    const { data, error } = await supabase
      .from('parent_general_messages')
      .select('id, role, content, provider, created_at')
      .eq('parent_id', userData.user.id)
      .order('created_at', { ascending: true })

    if (error) return { data: [], error: 'تاریخچه گفت‌وگو دریافت نشد.' }
    return { data: (data ?? []).map((row) => toMessage(row as Record<string, unknown>)) }
  },

  async saveExchange(parentText: string, assistantText: string): Promise<{ data?: ParentGeneralMessage[]; error?: string }> {
    const createdAt = new Date().toISOString()
    if (!supabase) {
      const messages: ParentGeneralMessage[] = [
        { id: crypto.randomUUID(), role: 'parent', content: parentText, provider: 'parent', createdAt },
        { id: crypto.randomUUID(), role: 'assistant', content: assistantText, provider: 'mock-ai-provider', createdAt: new Date(Date.now() + 1).toISOString() },
      ]
      localStorage.setItem(demoStorageKey, JSON.stringify([...getDemoMessages(), ...messages]))
      return { data: messages }
    }

    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return { error: 'نشستت تموم شده؛ دوباره وارد شو.' }

    const { data, error } = await supabase
      .from('parent_general_messages')
      .insert([
        { parent_id: userData.user.id, role: 'parent', content: parentText, provider: 'parent' },
        { parent_id: userData.user.id, role: 'assistant', content: assistantText, provider: 'mock-ai-provider' },
      ])
      .select('id, role, content, provider, created_at')

    if (error || !data) return { error: 'ذخیره پیام ممکن نشد. دوباره امتحان کن.' }
    return { data: data.map((row) => toMessage(row as Record<string, unknown>)) }
  },
}
