import { ArrowLeft, CheckCircle2, Clock3, FileText, HeartHandshake, LayoutDashboard, LogOut, Plus, ShieldCheck, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Brand } from '../components/Brand'
import { authService } from '../lib/auth'
import { childrenService, type ChildProfile } from '../lib/children'
import { storySessionsService, type StorySession } from '../lib/storySessions'
import { adminService } from '../lib/admin'

const moodMeta = {
  happy: { emoji: '😄', label: 'خیلی خوب' },
  calm: { emoji: '🙂', label: 'آروم' },
  okay: { emoji: '😐', label: 'معمولی' },
  sad: { emoji: '😔', label: 'ناراحت' },
  worried: { emoji: '😟', label: 'نگران' },
}

const formatDate = (value: string) => new Intl.DateTimeFormat('fa-IR', { month: 'short', day: 'numeric' }).format(new Date(value))

export function ParentHomePage() {
  const [name, setName] = useState('والد')
  const [children, setChildren] = useState<ChildProfile[]>([])
  const [loadingChildren, setLoadingChildren] = useState(true)
  const [latestSessions, setLatestSessions] = useState<Record<string, StorySession>>({})
  const [loadError, setLoadError] = useState('')
  const [isAdmin, setIsAdmin] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    authService.getCurrentUser().then(async (user) => {
      if (!user) navigate('/', { replace: true })
      else {
        setName(user.fullName || 'والد')
        setIsAdmin(await adminService.isAdmin())
        const [childrenResult, sessionsResult] = await Promise.all([
          childrenService.list(),
          storySessionsService.listRecent(30),
        ])
        setChildren(childrenResult.data)
        const latestByChild = sessionsResult.data.reduce<Record<string, StorySession>>((result, session) => {
          if (!result[session.childId]) result[session.childId] = session
          return result
        }, {})
        setLatestSessions(latestByChild)
        setLoadError(childrenResult.error ?? sessionsResult.error ?? '')
        setLoadingChildren(false)
      }
    })
  }, [navigate])

  const logout = async () => {
    await authService.signOut()
    navigate('/', { replace: true })
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Brand compact />
          <div className="flex items-center gap-2">{isAdmin && <button onClick={() => navigate('/admin')} className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-200"><LayoutDashboard size={18}/>پنل مدیر</button>}<button onClick={logout} className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100"><LogOut size={18} />خروج</button></div>
        </div>
      </header>
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
        {Boolean(location.state?.childCreated) && <div className="mb-5 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 font-bold text-emerald-800"><CheckCircle2 size={21} />پروفایل کودک با موفقیت ساخته شد.</div>}
        <div className="rounded-[2rem] bg-gradient-to-l from-teal-700 to-cyan-600 p-8 text-white shadow-xl shadow-teal-900/10 sm:p-10">
          <p className="text-sm text-teal-100">پنل والد</p>
          <h1 className="mt-2 text-3xl font-black">سلام {name}</h1>
          <p className="mt-3 max-w-xl leading-8 text-teal-50">پروفایل کودک را بسازید تا تجربه داستانی متناسب با سن و علایق او آماده شود.</p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          <button onClick={() => navigate('/parent/advisor')} className="group rounded-3xl border border-violet-200 bg-gradient-to-br from-violet-700 to-fuchsia-600 p-8 text-right text-white shadow-lg shadow-violet-900/10 transition hover:-translate-y-0.5 hover:shadow-xl">
            <span className="grid size-12 place-items-center rounded-2xl bg-white/15"><HeartHandshake /></span>
            <strong className="mt-5 block text-lg">گفت‌وگو با مشاور والدین</strong>
            <span className="mt-2 block text-sm leading-7 text-violet-50">مستقل از جلسه‌های کودک، سؤال بپرس و پیشنهادهای عمومی فرزندپروری بگیر.</span>
          </button>
          <button onClick={() => navigate('/parent/children/new')} className="group rounded-3xl border-2 border-dashed border-teal-300 bg-white p-8 text-right transition hover:border-teal-600 hover:shadow-lg hover:shadow-teal-900/5">
            <span className="grid size-12 place-items-center rounded-2xl bg-teal-50 text-teal-700"><Plus /></span>
            <strong className="mt-5 block text-lg text-slate-900">ایجاد پروفایل کودک</strong>
            <span className="mt-2 block text-sm leading-7 text-slate-500">نام مستعار، سن، علایق و سبک صدا را مشخص کنید.</span>
          </button>
          <div className="rounded-3xl border border-slate-200 bg-white p-8">
            <span className="grid size-12 place-items-center rounded-2xl bg-cyan-50 text-cyan-700"><ShieldCheck /></span>
            <strong className="mt-5 block text-lg text-slate-900">حریم خصوصی از ابتدا</strong>
            <span className="mt-2 block text-sm leading-7 text-slate-500">اطلاعات خانواده‌ها در Supabase با سیاست‌های RLS از یکدیگر جدا شده‌اند.</span>
          </div>
        </div>

        <section className="mt-8">
          <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-black text-slate-900">پروفایل‌های کودک</h2><span className="rounded-full bg-slate-200 px-3 py-1 text-sm font-bold text-slate-600">{children.length} پروفایل</span></div>
          {loadError && <p className="rounded-2xl bg-rose-50 p-4 text-sm font-bold text-rose-700">{loadError}</p>}
          {loadingChildren ? <div className="rounded-3xl border border-slate-200 bg-white p-7 text-slate-500">در حال دریافت پروفایل‌ها و جلسه‌ها…</div> : children.length === 0 ? <div className="rounded-3xl border border-slate-200 bg-white p-7 text-center"><span className="mx-auto grid size-12 place-items-center rounded-2xl bg-slate-100 text-slate-500"><UserRound /></span><p className="mt-4 font-bold text-slate-700">هنوز پروفایلی ساخته نشده است.</p></div> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children.map((child) => {
            const latest = latestSessions[child.id]
            const initial = latest ? moodMeta[latest.initialMood] : null
            const final = latest ? moodMeta[latest.finalMood] : null
            return <article key={child.id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-start justify-between"><span className="grid size-12 place-items-center rounded-2xl bg-cyan-50 text-cyan-700"><UserRound /></span><span className={`rounded-full px-3 py-1 text-xs font-bold ${child.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{child.isActive ? 'فعال' : 'غیرفعال'}</span></div><h3 className="mt-4 text-lg font-black text-slate-900">{child.displayName}</h3><p className="mt-1 text-sm text-slate-500">{child.age} ساله · صدای {child.voiceStyle === 'calm' ? 'آرام' : child.voiceStyle === 'cheerful' ? 'شاد' : 'قصه‌گو'}</p>{child.interests.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{child.interests.slice(0, 3).map((item) => <span key={item} className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">{item}</span>)}</div>}
              {latest ? <div className="mt-5 rounded-2xl border border-cyan-100 bg-cyan-50/70 p-4"><div className="flex items-center justify-between gap-2"><span className="flex items-center gap-2 text-sm font-black text-cyan-900"><FileText size={17} />آخرین جلسه</span><span className="flex items-center gap-1 text-xs font-bold text-slate-500"><Clock3 size={14} />{formatDate(latest.completedAt)}</span></div><p className="mt-2 text-sm font-bold text-slate-700">{latest.storyTitle}</p><div className="mt-3 flex items-center justify-center gap-3 rounded-xl bg-white px-3 py-2 text-sm font-bold"><span>{initial?.emoji} {initial?.label}</span><ArrowLeft size={17} className="text-teal-600" /><span>{final?.emoji} {final?.label}</span></div><button onClick={() => navigate(`/parent/sessions/${latest.id}`)} className="mt-3 w-full rounded-xl bg-white px-4 py-2.5 font-black text-teal-700 shadow-sm transition hover:bg-teal-600 hover:text-white">مشاهده خلاصه جلسه</button></div> : <p className="mt-5 rounded-2xl bg-slate-50 px-4 py-3 text-center text-sm font-bold text-slate-400">هنوز جلسه‌ای ثبت نشده است.</p>}
              <button disabled={!child.isActive} onClick={() => navigate(`/child/${child.id}`)} className="mt-4 w-full rounded-2xl bg-teal-600 px-4 py-3 font-black text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-slate-300">ورود به دنیای روبی</button></article>
          })}</div>}
        </section>
      </section>
    </main>
  )
}
