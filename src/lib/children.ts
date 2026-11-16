import { supabase } from './supabase'

export type VoiceStyle = 'calm' | 'cheerful' | 'storyteller'

export type ChildProfile = {
  id: string
  displayName: string
  age: 6 | 7 | 8
  interests: string[]
  parentTopics: string[]
  voiceStyle: VoiceStyle
  isActive: boolean
  createdAt: string
}

export type NewChildProfile = Omit<ChildProfile, 'id' | 'createdAt'>

const demoStorageKey = 'ai-parenting-child-companion-demo-children'

const toProfile = (row: Record<string, unknown>): ChildProfile => ({
  id: String(row.id),
  displayName: String(row.display_name),
  age: Number(row.age) as 6 | 7 | 8,
  interests: (row.interests as string[]) ?? [],
  parentTopics: (row.parent_topics as string[]) ?? [],
  voiceStyle: row.voice_style as VoiceStyle,
  isActive: Boolean(row.is_active),
  createdAt: String(row.created_at),
})

const getDemoChildren = (): ChildProfile[] => {
  const value = localStorage.getItem(demoStorageKey)
  return value ? (JSON.parse(value) as ChildProfile[]) : []
}

export const childrenService = {
  async list(): Promise<{ data: ChildProfile[]; error?: string }> {
    if (!supabase) return { data: getDemoChildren() }

    const { data, error } = await supabase
      .from('children')
      .select('id, display_name, age, interests, parent_topics, voice_style, is_active, created_at')
      .order('created_at', { ascending: true })

    if (error) return { data: [], error: 'دریافت پروفایل‌ها ممکن نشد.' }
    return { data: (data ?? []).map((row) => toProfile(row as Record<string, unknown>)) }
  },

  async create(profile: NewChildProfile): Promise<{ data?: ChildProfile; error?: string }> {
    if (!supabase) {
      const child: ChildProfile = {
        ...profile,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      }
      localStorage.setItem(demoStorageKey, JSON.stringify([...getDemoChildren(), child]))
      return { data: child }
    }

    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return { error: 'نشست شما پایان یافته است. دوباره وارد شوید.' }

    const { data, error } = await supabase
      .from('children')
      .insert({
        parent_id: userData.user.id,
        display_name: profile.displayName.trim(),
        age: profile.age,
        interests: profile.interests,
        parent_topics: profile.parentTopics,
        voice_style: profile.voiceStyle,
        is_active: profile.isActive,
        parental_consent_at: new Date().toISOString(),
      })
      .select('id, display_name, age, interests, parent_topics, voice_style, is_active, created_at')
      .single()

    if (error || !data) return { error: 'ذخیره پروفایل ممکن نشد. لطفاً دوباره تلاش کنید.' }
    return { data: toProfile(data as Record<string, unknown>) }
  },

  async getById(id: string): Promise<{ data?: ChildProfile; error?: string }> {
    if (!supabase) {
      const child = getDemoChildren().find((profile) => profile.id === id)
      return child ? { data: child } : { error: 'پروفایل کودک پیدا نشد.' }
    }

    const { data, error } = await supabase
      .from('children')
      .select('id, display_name, age, interests, parent_topics, voice_style, is_active, created_at')
      .eq('id', id)
      .single()

    if (error || !data) return { error: 'پروفایل کودک پیدا نشد یا اجازه دسترسی به آن وجود ندارد.' }
    return { data: toProfile(data as Record<string, unknown>) }
  },
}
