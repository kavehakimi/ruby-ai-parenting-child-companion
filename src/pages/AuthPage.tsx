import { useEffect, useState, type FormEvent } from 'react'
import { Check, Download, Eye, EyeOff, LockKeyhole, Mail, Share, ShieldCheck, Smartphone, UserRound, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Brand } from '../components/Brand'
import { authService } from '../lib/auth'
import { isSupabaseConfigured } from '../lib/supabase'

type Mode = 'login' | 'register'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

export function AuthPage() {
  const [mode, setMode] = useState<Mode>('login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [acceptTerms, setAcceptTerms] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [showInstallHelp, setShowInstallHelp] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const displayMode = window.matchMedia('(display-mode: standalone)')
    const detectInstalled = () => setIsInstalled(displayMode.matches || ('standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone)))
    const captureInstallPrompt = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as BeforeInstallPromptEvent)
    }
    const markInstalled = () => {
      setIsInstalled(true)
      setInstallPrompt(null)
    }

    detectInstalled()
    displayMode.addEventListener('change', detectInstalled)
    window.addEventListener('beforeinstallprompt', captureInstallPrompt)
    window.addEventListener('appinstalled', markInstalled)
    return () => {
      displayMode.removeEventListener('change', detectInstalled)
      window.removeEventListener('beforeinstallprompt', captureInstallPrompt)
      window.removeEventListener('appinstalled', markInstalled)
    }
  }, [])

  const installApp = async () => {
    if (isInstalled) return
    if (!installPrompt) {
      setShowInstallHelp(true)
      return
    }
    await installPrompt.prompt()
    const choice = await installPrompt.userChoice
    if (choice.outcome === 'accepted') setIsInstalled(true)
    setInstallPrompt(null)
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setMessage(null)

    if (mode === 'register' && !acceptTerms) {
      setMessage({ type: 'error', text: 'برای ایجاد حساب، پذیرش شرایط استفاده و حریم خصوصی ضروری است.' })
      return
    }
    if (password.length < 8) {
      setMessage({ type: 'error', text: 'رمز عبور باید حداقل ۸ نویسه داشته باشد.' })
      return
    }

    setLoading(true)
    const result = mode === 'register'
      ? await authService.signUp(email.trim(), password, fullName.trim())
      : await authService.signIn(email.trim(), password)
    setLoading(false)

    if (!result.ok) {
      setMessage({ type: 'error', text: result.message })
      return
    }
    if (result.requiresEmailConfirmation) {
      setMessage({ type: 'success', text: 'حساب ساخته شد. برای ادامه، ایمیل تأیید را بررسی کنید.' })
      return
    }
    navigate('/parent')
  }

  const switchMode = (next: Mode) => {
    if (next === mode) return
    setMode(next)
    setFullName('')
    setEmail('')
    setPassword('')
    setShowPassword(false)
    setAcceptTerms(false)
    setMessage(null)
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_right,_#ccfbf1_0,_transparent_36%),linear-gradient(135deg,#f8fafc_0%,#ecfeff_100%)] px-4 py-8 sm:py-12">
      <div className="mx-auto grid min-h-[calc(100vh-6rem)] max-w-6xl overflow-hidden rounded-[2rem] border border-white/80 bg-white shadow-2xl shadow-teal-950/10 lg:grid-cols-[1.05fr_.95fr]">
        <section className="relative hidden overflow-hidden bg-gradient-to-br from-teal-700 via-teal-600 to-cyan-600 p-12 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="absolute -left-20 -top-20 size-72 rounded-full bg-white/10" />
          <div className="absolute -bottom-32 -right-16 size-96 rounded-full bg-cyan-300/10" />
          <div className="relative">
            <span className="inline-flex rounded-full bg-white/15 px-4 py-2 text-sm backdrop-blur">نسخه نمایشی MVP</span>
            <h1 className="mt-8 max-w-lg text-4xl font-black leading-[1.55]">جایی امن برای قصه‌ها، احساس‌ها و گفت‌وگوهای کودک</h1>
            <p className="mt-5 max-w-md text-base leading-8 text-teal-50">والد مسیر را مدیریت می‌کند؛ کودک در محیطی ساده، صوتی و متناسب با سن ۶ تا ۸ سال تعامل خواهد داشت.</p>
          </div>
          <div className="relative grid gap-4">
            <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-4 backdrop-blur"><ShieldCheck /><span>حریم خصوصی و کنترل والد از ابتدا</span></div>
            <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-4 backdrop-blur"><UserRound /><span>یک حساب امن برای مدیریت تجربه کودک</span></div>
          </div>
        </section>

        <section className="flex items-center p-6 sm:p-10 lg:p-14">
          <div className="mx-auto w-full max-w-md">
            <Brand />
            <div className="mt-10 grid grid-cols-2 rounded-2xl bg-slate-100 p-1.5 text-sm font-bold">
              <button onClick={() => switchMode('login')} className={`rounded-xl px-4 py-3 transition ${mode === 'login' ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-500'}`}>ورود</button>
              <button onClick={() => switchMode('register')} className={`rounded-xl px-4 py-3 transition ${mode === 'register' ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-500'}`}>ایجاد حساب والد</button>
            </div>

            <div className="mt-8">
              <h2 className="text-2xl font-black text-slate-900">{mode === 'login' ? 'خوش آمدید' : 'حساب والد را ایجاد کنید'}</h2>
              <p className="mt-2 text-sm leading-7 text-slate-500">{mode === 'login' ? 'برای ادامه وارد حساب خود شوید.' : 'در مرحله بعد می‌توانید پروفایل کودک را بسازید.'}</p>
            </div>

            {!isSupabaseConfigured && (
              <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
                حالت نمایشی فعال است؛ هر ایمیل معتبر و رمز ۸ نویسه‌ای پذیرفته می‌شود.
              </div>
            )}

            <form key={mode} className="mt-7 space-y-5" onSubmit={submit} autoComplete={mode === 'login' ? 'on' : 'off'}>
              {mode === 'register' && (
                <label className="block">
                  <span className="mb-2 block text-sm font-bold text-slate-700">نام و نام خانوادگی والد</span>
                  <span className="relative block">
                    <UserRound className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                    <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="field" placeholder="مثلاً کاوه حکیمی" autoComplete="name" />
                  </span>
                </label>
              )}

              <label className="block">
                <span className="mb-2 block text-sm font-bold text-slate-700">ایمیل</span>
                <span className="relative block">
                  <Mail className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                  <input required dir="ltr" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field text-left" placeholder="parent@example.com" autoComplete={mode === 'login' ? 'username' : 'off'} />
                </span>
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-bold text-slate-700">رمز عبور</span>
                <span className="relative block">
                  <LockKeyhole className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                  <input required dir="ltr" minLength={8} type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} className="field px-12 text-left" placeholder="حداقل ۸ نویسه" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-label={showPassword ? 'مخفی‌کردن رمز' : 'نمایش رمز'}>{showPassword ? <EyeOff size={20} /> : <Eye size={20} />}</button>
                </span>
              </label>

              {mode === 'register' && (
                <label className="flex items-start gap-3 text-sm leading-6 text-slate-600">
                  <input type="checkbox" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} className="mt-1 size-4 accent-teal-600" />
                  <span>شرایط استفاده و سیاست حریم خصوصی نسخه آزمایشی را می‌پذیرم.</span>
                </label>
              )}

              {message && <div role="alert" className={`rounded-2xl px-4 py-3 text-sm leading-6 ${message.type === 'error' ? 'border border-rose-200 bg-rose-50 text-rose-700' : 'border border-emerald-200 bg-emerald-50 text-emerald-700'}`}>{message.text}</div>}

              <button disabled={loading} className="w-full rounded-2xl bg-teal-600 px-5 py-3.5 font-extrabold text-white shadow-lg shadow-teal-700/20 transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60">
                {loading ? 'لطفاً صبر کنید…' : mode === 'login' ? 'ورود به پنل والد' : 'ایجاد حساب والد'}
              </button>
            </form>

            <div className="mt-6 border-t border-slate-100 pt-5 text-center">
              <button
                type="button"
                onClick={installApp}
                disabled={isInstalled}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${isInstalled ? 'cursor-default bg-emerald-50 text-emerald-700' : 'text-teal-700 hover:bg-teal-50'}`}
              >
                {isInstalled ? <Check size={19} /> : <Download size={19} />}
                {isInstalled ? 'روبی روی این دستگاه نصب شده' : 'نصب روبی روی گوشی یا کامپیوتر'}
              </button>
              <p className="mt-2 text-xs leading-6 text-slate-400">بعد از نصب، روبی با آیکن خودش و بدون نوار مرورگر باز می‌شود.</p>
            </div>

            <p className="mt-4 text-center text-xs leading-6 text-slate-400">این نسخه برای توسعه و نمایش MVP آماده شده و هنوز برای استفاده واقعی کودک منتشر نشده است.</p>
          </div>
        </section>
      </div>

      {showInstallHelp && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 p-4 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-labelledby="install-help-title">
          <section className="w-full max-w-md rounded-[1.75rem] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="grid size-12 place-items-center rounded-2xl bg-teal-50 text-teal-700"><Smartphone size={25} /></span>
                <div>
                  <h2 id="install-help-title" className="font-black text-slate-900">نصب روبی روی صفحه اصلی</h2>
                  <p className="mt-1 text-xs text-slate-500">فقط چند ثانیه زمان می‌برد</p>
                </div>
              </div>
              <button type="button" onClick={() => setShowInstallHelp(false)} className="rounded-full p-2 text-slate-400 hover:bg-slate-100" aria-label="بستن"><X size={21} /></button>
            </div>

            <div className="mt-6 space-y-3 text-sm leading-7 text-slate-700">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="font-extrabold text-slate-900">در آیفون و Safari</p>
                <p className="mt-1 flex flex-wrap items-center gap-1.5">دکمه <Share size={17} className="text-blue-600" /> <b>Share</b> را بزن، بعد <b>Add to Home Screen</b> و سپس <b>Add</b> را انتخاب کن.</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="font-extrabold text-slate-900">در Android یا کامپیوتر</p>
                <p className="mt-1">منوی مرورگر را باز کن و گزینه <b>Install app</b> یا <b>Add to Home screen</b> را بزن.</p>
              </div>
            </div>

            <button type="button" onClick={() => setShowInstallHelp(false)} className="mt-5 w-full rounded-2xl bg-teal-600 px-5 py-3 font-extrabold text-white hover:bg-teal-700">متوجه شدم</button>
          </section>
        </div>
      )}
    </main>
  )
}
