import { supabase } from './supabase'

export type AuthResult = { ok: true; requiresEmailConfirmation?: boolean } | { ok: false; message: string }

const inactiveAccountMessage = 'این حساب توسط مدیر سامانه غیرفعال شده است.'

const persianAuthMessage = (message: string) => {
  const normalized = message.toLowerCase()
  if (normalized.includes('invalid login credentials')) return 'ایمیل یا رمز عبور صحیح نیست.'
  if (normalized.includes('user already registered')) return 'قبلاً حسابی با این ایمیل ساخته شده است.'
  if (normalized.includes('password should be')) return 'رمز عبور باید حداقل ۸ نویسه داشته باشد.'
  if (normalized.includes('email rate limit')) return 'تعداد ایمیل‌های ارسالی زیاد بوده است. کمی بعد دوباره تلاش کنید.'
  return 'انجام عملیات ممکن نشد. لطفاً دوباره تلاش کنید.'
}

export const authService = {
  async signUp(email: string, password: string, fullName: string): Promise<AuthResult> {
    if (!supabase) {
      localStorage.setItem('ai-parenting-child-companion-demo-user', JSON.stringify({ email, fullName }))
      return { ok: true }
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: window.location.origin,
      },
    })

    if (error) return { ok: false, message: persianAuthMessage(error.message) }
    return { ok: true, requiresEmailConfirmation: !data.session }
  },

  async signIn(email: string, password: string): Promise<AuthResult> {
    if (!supabase) {
      localStorage.setItem('ai-parenting-child-companion-demo-user', JSON.stringify({ email, fullName: 'والد آزمایشی' }))
      return { ok: true }
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { ok: false, message: persianAuthMessage(error.message) }
    if (data.user) {
      const { data: profile } = await supabase
        .from('parent_profiles')
        .select('is_active')
        .eq('user_id', data.user.id)
        .maybeSingle()
      if (profile?.is_active === false) {
        await supabase.auth.signOut()
        return { ok: false, message: inactiveAccountMessage }
      }
    }
    return { ok: true }
  },

  async signOut() {
    localStorage.removeItem('ai-parenting-child-companion-demo-user')
    if (supabase) await supabase.auth.signOut()
  },

  async getCurrentUser() {
    if (!supabase) {
      const raw = localStorage.getItem('ai-parenting-child-companion-demo-user')
      return raw ? (JSON.parse(raw) as { email: string; fullName: string }) : null
    }

    const { data } = await supabase.auth.getUser()
    if (!data.user) return null
    const { data: profile } = await supabase
      .from('parent_profiles')
      .select('is_active')
      .eq('user_id', data.user.id)
      .maybeSingle()
    if (profile?.is_active === false) {
      await supabase.auth.signOut()
      return null
    }
    return { email: data.user.email ?? '', fullName: String(data.user.user_metadata.full_name ?? 'والد') }
  },
}
