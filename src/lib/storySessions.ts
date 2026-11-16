import { supabase } from './supabase'
import type { MockSessionSummary } from './mockAiProvider'

type SessionRecord = Record<string, unknown>
type MoodId = 'happy' | 'calm' | 'okay' | 'sad' | 'worried'

const demoStorageKey = 'ai-parenting-child-companion-demo-story-sessions'
const validMoods: MoodId[] = ['happy', 'calm', 'okay', 'sad', 'worried']

const isMood = (value: unknown): value is MoodId =>
  typeof value === 'string' && validMoods.includes(value as MoodId)

const asIsoDate = (value: unknown) => {
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) return null
  return new Date(value).toISOString()
}

const responseObject = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}

export type StorySession = {
  id: string
  childId: string
  storyTitle: string
  initialMood: MoodId
  finalMood: MoodId
  childResponse: Record<string, unknown>
  mockSummary: Partial<MockSessionSummary>
  startedAt: string
  completedAt: string
  createdAt: string
}

const toStorySession = (row: Record<string, unknown>): StorySession => ({
  id: String(row.id),
  childId: String(row.child_id ?? row.childId),
  storyTitle: String(row.story_title ?? row.storyTitle ?? 'چراغ کوچولوی شب'),
  initialMood: String(row.initial_mood ?? row.initialMood) as MoodId,
  finalMood: String(row.final_mood ?? row.finalMood) as MoodId,
  childResponse: responseObject(row.child_response ?? row.childResponse),
  mockSummary: responseObject(row.mock_summary ?? row.mockSummary) as Partial<MockSessionSummary>,
  startedAt: String(row.started_at ?? row.startedAt ?? row.storyStartedAt),
  completedAt: String(row.completed_at ?? row.completedAt ?? row.storyFlowCompletedAt),
  createdAt: String(row.created_at ?? row.createdAt),
})

const getDemoSessions = (): StorySession[] => {
  const raw = localStorage.getItem(demoStorageKey)
  return raw ? (JSON.parse(raw) as Record<string, unknown>[]).map(toStorySession) : []
}

export const storySessionsService = {
  async listRecent(limit = 20): Promise<{ data: StorySession[]; error?: string }> {
    if (!supabase) {
      return { data: getDemoSessions().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit) }
    }

    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return { data: [], error: 'نشست شما پایان یافته است. دوباره وارد شوید.' }

    const { data, error } = await supabase
      .from('story_sessions')
      .select('id, child_id, story_title, initial_mood, final_mood, child_response, mock_summary, started_at, completed_at, created_at')
      .eq('parent_id', userData.user.id)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) return { data: [], error: 'دریافت جلسه‌های اخیر ممکن نشد.' }
    return { data: (data ?? []).map((row) => toStorySession(row as Record<string, unknown>)) }
  },

  async getById(id: string): Promise<{ data?: StorySession; error?: string }> {
    if (!supabase) {
      const session = getDemoSessions().find((item) => item.id === id)
      return session ? { data: session } : { error: 'جلسه پیدا نشد.' }
    }

    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return { error: 'نشست شما پایان یافته است. دوباره وارد شوید.' }

    const { data, error } = await supabase
      .from('story_sessions')
      .select('id, child_id, story_title, initial_mood, final_mood, child_response, mock_summary, started_at, completed_at, created_at')
      .eq('id', id)
      .eq('parent_id', userData.user.id)
      .single()

    if (error || !data) return { error: 'جلسه پیدا نشد یا اجازه مشاهده آن وجود ندارد.' }
    return { data: toStorySession(data as Record<string, unknown>) }
  },

  async save(session: SessionRecord): Promise<{ data?: { id: string }; error?: string }> {
    if (typeof session.childId !== 'string' || !session.childId) return { error: 'شناسه کودک در جلسه پیدا نشد.' }
    if (!isMood(session.initialMood) || !isMood(session.finalMood)) return { error: 'احساس اول یا پایان جلسه کامل نشده است.' }

    const startedAt = asIsoDate(session.storyStartedAt) ?? asIsoDate(session.selectedAt)
    const completedAt = asIsoDate(session.storyFlowCompletedAt)
    if (!startedAt || !completedAt) return { error: 'زمان شروع یا پایان جلسه کامل نیست.' }

    const clientSessionId = typeof session.clientSessionId === 'string' && session.clientSessionId
      ? session.clientSessionId
      : crypto.randomUUID()
    if (!session.clientSessionId) {
      sessionStorage.setItem('ruby-current-session', JSON.stringify({ ...session, clientSessionId }))
    }

    if (!supabase) {
      const raw = localStorage.getItem(demoStorageKey)
      const sessions = raw ? JSON.parse(raw) as Record<string, unknown>[] : []
      const existing = sessions.find((item) => item.clientSessionId === clientSessionId)
      if (existing) return { data: { id: String(existing.id) } }
      const id = crypto.randomUUID()
      localStorage.setItem(demoStorageKey, JSON.stringify([...sessions, {
        id,
        clientSessionId,
        ...session,
        createdAt: new Date().toISOString(),
      }]))
      return { data: { id } }
    }

    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return { error: 'نشست والد پایان یافته است. دوباره وارد شوید.' }

    const row = {
      client_session_id: clientSessionId,
      parent_id: userData.user.id,
      child_id: session.childId,
      story_id: typeof session.storyId === 'string' ? session.storyId : 'fear-of-darkness',
      story_title: typeof session.storyTitle === 'string' ? session.storyTitle : 'چراغ کوچولوی شب',
      initial_mood: session.initialMood,
      final_mood: session.finalMood,
      child_response: responseObject(session.childResponse),
      mock_summary: responseObject(session.mockSummary),
      started_at: startedAt,
      completed_at: completedAt,
    }

    const { data, error } = await supabase
      .from('story_sessions')
      .insert(row)
      .select('id')
      .single()

    if (!error && data) return { data: { id: String(data.id) } }

    if (error?.code === '23505') {
      const { data: existing } = await supabase
        .from('story_sessions')
        .select('id')
        .eq('client_session_id', clientSessionId)
        .eq('parent_id', userData.user.id)
        .maybeSingle()
      if (existing) return { data: { id: String(existing.id) } }
    }

    return { error: 'ذخیره جلسه ممکن نشد. اتصال اینترنت رو بررسی کن و دوباره امتحان کن.' }
  },
}
