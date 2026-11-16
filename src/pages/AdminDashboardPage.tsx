import { ArrowRight, Baby, BookOpen, Brain, CalendarDays, CheckCircle2, LayoutDashboard, MessageCircle, Power, Search, ShieldCheck, UserRound, XCircle } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Brand } from '../components/Brand'
import { adminService, type AdminParentAccount, type AdminSessionOverview } from '../lib/admin'
import { authService } from '../lib/auth'

const moods: Record<string, string> = { happy: '😄 خیلی خوب', calm: '🙂 آروم', okay: '😐 معمولی', sad: '😔 ناراحت', worried: '😟 نگران' }
const memoryLabels: Record<string, string> = { not_created: 'بدون پیشنهاد', pending: 'در انتظار والد', approved: 'تأییدشده', rejected: 'ردشده' }
const feedbackLabels: Record<number, string> = { 1: 'مفید نبود', 2: 'تا حدی مفید', 3: 'مفید بود' }
const formatDate = (value: string) => new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))

export function AdminDashboardPage() {
  const navigate = useNavigate()
  const [sessions, setSessions] = useState<AdminSessionOverview[]>([])
  const [accounts, setAccounts] = useState<AdminParentAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [query, setQuery] = useState('')
  const [savingKey, setSavingKey] = useState('')

  useEffect(() => { (async () => {
    if (!await authService.getCurrentUser()) return navigate('/', { replace: true })
    if (!await adminService.isAdmin()) { setError('اجازه دسترسی به پنل مدیر را نداری.'); setLoading(false); return }
    const [sessionsResult, accountsResult] = await Promise.all([adminService.listSessions(), adminService.listAccounts()])
    setSessions(sessionsResult.data)
    setAccounts(accountsResult.data)
    setError(sessionsResult.error ?? accountsResult.error ?? '')
    setLoading(false)
  })() }, [navigate])

  const filteredAccounts = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('fa')
    if (!normalized) return accounts
    return accounts.filter((parent) => `${parent.fullName} ${parent.email} ${parent.children.map((child) => child.displayName).join(' ')}`.toLocaleLowerCase('fa').includes(normalized))
  }, [accounts, query])

  const changeParentStatus = async (parent: AdminParentAccount) => {
    const next = !parent.isActive
    if (!next && !window.confirm(`حساب والد «${parent.fullName}» غیرفعال شود؟`)) return
    setSavingKey(`parent-${parent.id}`); setNotice(''); setError('')
    const result = await adminService.setParentActive(parent.id, next)
    if (result.ok) {
      setAccounts((current) => current.map((item) => item.id === parent.id ? { ...item, isActive: next } : item))
      setNotice(next ? 'حساب والد فعال شد.' : 'حساب والد غیرفعال شد و دیگر نمی‌تواند وارد برنامه شود.')
    } else setError(result.error ?? 'تغییر وضعیت حساب ممکن نشد.')
    setSavingKey('')
  }

  const changeChildStatus = async (parentId: string, childId: string, currentStatus: boolean) => {
    const next = !currentStatus
    if (!next && !window.confirm('این پروفایل کودک غیرفعال شود؟')) return
    setSavingKey(`child-${childId}`); setNotice(''); setError('')
    const result = await adminService.setChildActive(childId, next)
    if (result.ok) {
      setAccounts((current) => current.map((parent) => parent.id === parentId ? { ...parent, children: parent.children.map((child) => child.id === childId ? { ...child, isActive: next } : child) } : parent))
      setNotice(next ? 'پروفایل کودک فعال شد.' : 'پروفایل کودک غیرفعال شد.')
    } else setError(result.error ?? 'تغییر وضعیت پروفایل ممکن نشد.')
    setSavingKey('')
  }

  if (loading) return <main className="grid min-h-screen place-items-center bg-slate-50 font-bold text-teal-800">در حال آماده‌کردن پنل مدیر…</main>
  const childCount = accounts.reduce((sum, parent) => sum + parent.children.length, 0)

  return <main className="min-h-screen bg-slate-50" dir="rtl">
    <header className="border-b border-slate-200 bg-white px-4 py-4 sm:px-8"><div className="mx-auto flex max-w-6xl items-center justify-between"><Brand compact /><button onClick={() => navigate('/parent')} className="inline-flex items-center gap-2 rounded-xl px-4 py-2 font-bold text-slate-600 hover:bg-slate-100"><ArrowRight size={19}/>پنل والد</button></div></header>
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <div className="rounded-[2rem] bg-gradient-to-l from-slate-900 to-teal-800 p-8 text-white"><span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-black"><ShieldCheck size={18}/>مدیر سامانه</span><h1 className="mt-4 text-3xl font-black">داشبورد مدیریتی روبی</h1><p className="mt-3 text-slate-200">مدیریت جمع‌وجور حساب‌های والد، پروفایل‌های کودک و اطلاعات پایه جلسه‌ها.</p></div>
      {error && <p className="mt-6 rounded-2xl bg-rose-50 p-5 font-bold text-rose-800">{error}</p>}
      {notice && <p className="mt-6 rounded-2xl bg-emerald-50 p-5 font-bold text-emerald-800">{notice}</p>}

      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        <div className="rounded-3xl bg-white p-6 shadow-sm"><UserRound className="text-teal-600"/><strong className="mt-3 block text-3xl">{accounts.length.toLocaleString('fa-IR')}</strong><span className="text-sm text-slate-500">حساب والد</span></div>
        <div className="rounded-3xl bg-white p-6 shadow-sm"><Baby className="text-cyan-600"/><strong className="mt-3 block text-3xl">{childCount.toLocaleString('fa-IR')}</strong><span className="text-sm text-slate-500">پروفایل کودک</span></div>
        <div className="rounded-3xl bg-white p-6 shadow-sm"><LayoutDashboard className="text-violet-600"/><strong className="mt-3 block text-3xl">{sessions.length.toLocaleString('fa-IR')}</strong><span className="text-sm text-slate-500">جلسه ثبت‌شده</span></div>
        <div className="rounded-3xl bg-white p-6 shadow-sm"><MessageCircle className="text-amber-600"/><strong className="mt-3 block text-3xl">{sessions.filter((session) => session.feedbackRating).length.toLocaleString('fa-IR')}</strong><span className="text-sm text-slate-500">بازخورد والد</span></div>
      </div>

      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-xl font-black">حساب‌های والد و کودک</h2><p className="mt-1 text-sm text-slate-500">مشاهده حساب‌ها و فعال یا غیرفعال‌کردن دسترسی آن‌ها</p></div><label className="relative block sm:w-80"><Search className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" size={19}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="جست‌وجوی نام یا ایمیل…" className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-4 pr-11 outline-none focus:border-teal-500"/></label></div>
        <div className="mt-5 space-y-4">{filteredAccounts.length === 0 ? <p className="rounded-2xl bg-slate-50 p-7 text-center font-bold text-slate-400">حسابی پیدا نشد.</p> : filteredAccounts.map((parent) => <article key={parent.id} className="overflow-hidden rounded-3xl border border-slate-200">
          <div className="flex flex-col gap-4 bg-slate-50 p-5 lg:flex-row lg:items-center lg:justify-between"><div className="flex items-start gap-3"><span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-teal-100 text-teal-700"><UserRound/></span><div><div className="flex flex-wrap items-center gap-2"><strong className="text-lg text-slate-900">{parent.fullName}</strong>{parent.isCurrentUser && <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-bold text-violet-700">مدیر فعلی</span>}<span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${parent.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{parent.isActive ? <CheckCircle2 size={14}/> : <XCircle size={14}/>} {parent.isActive ? 'فعال' : 'غیرفعال'}</span></div><span dir="ltr" className="mt-1 block text-left text-sm text-slate-500">{parent.email}</span><span className="mt-2 block text-xs text-slate-400">عضویت: {formatDate(parent.createdAt)} · {parent.children.length.toLocaleString('fa-IR')} کودک · {parent.sessionCount.toLocaleString('fa-IR')} جلسه</span></div></div><button disabled={parent.isCurrentUser || savingKey === `parent-${parent.id}`} onClick={() => changeParentStatus(parent)} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${parent.isActive ? 'border border-rose-200 bg-white text-rose-700 hover:bg-rose-50' : 'bg-emerald-600 text-white hover:bg-emerald-700'}`}><Power size={17}/>{savingKey === `parent-${parent.id}` ? 'در حال ثبت…' : parent.isActive ? 'غیرفعال‌کردن والد' : 'فعال‌کردن والد'}</button></div>
          <div className="divide-y divide-slate-100">{parent.children.length === 0 ? <p className="p-5 text-sm font-bold text-slate-400">این والد هنوز پروفایل کودکی نساخته است.</p> : parent.children.map((child) => <div key={child.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-cyan-100 text-cyan-700"><Baby size={20}/></span><div><strong>{child.displayName}</strong><span className="mr-2 text-sm text-slate-500">{child.age.toLocaleString('fa-IR')} ساله</span><span className={`mr-2 rounded-full px-2 py-0.5 text-xs font-bold ${child.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{child.isActive ? 'فعال' : 'غیرفعال'}</span><span className="mt-1 block text-xs text-slate-400">ساخته‌شده در {formatDate(child.createdAt)}</span></div></div><button disabled={savingKey === `child-${child.id}`} onClick={() => changeChildStatus(parent.id, child.id, child.isActive)} className={`rounded-xl px-4 py-2 text-sm font-bold disabled:opacity-50 ${child.isActive ? 'border border-slate-200 text-slate-600 hover:bg-slate-50' : 'bg-teal-600 text-white hover:bg-teal-700'}`}>{savingKey === `child-${child.id}` ? 'در حال ثبت…' : child.isActive ? 'غیرفعال‌کردن کودک' : 'فعال‌کردن کودک'}</button></div>)}</div>
        </article>)}</div>
      </section>

      <section className="mt-6 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-200 p-6"><h2 className="text-xl font-black">جلسه‌های اخیر</h2></div>{sessions.length===0?<p className="p-8 text-center font-bold text-slate-400">هنوز جلسه‌ای ثبت نشده است.</p>:<div className="divide-y divide-slate-100">{sessions.map((session)=><article key={session.sessionId} className="grid gap-4 p-5 lg:grid-cols-[1.2fr_1fr_1fr_1fr]"><div><strong className="block text-slate-900">{session.childName}</strong><span className="mt-1 flex items-center gap-1 text-sm text-slate-500"><BookOpen size={15}/>{session.storyTitle}</span></div><div><span className="flex items-center gap-1 text-xs font-bold text-slate-400"><CalendarDays size={14}/>زمان جلسه</span><span className="mt-1 block text-sm font-bold">{formatDate(session.completedAt)}</span></div><div><span className="text-xs font-bold text-slate-400">تغییر احساس</span><span className="mt-1 block text-sm font-bold">{moods[session.initialMood]} ← {moods[session.finalMood]}</span></div><div className="flex flex-wrap gap-2"><span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-800"><Brain size={14}/>{memoryLabels[session.memoryStatus] ?? session.memoryStatus}</span><span className="rounded-full bg-cyan-50 px-3 py-1 text-xs font-bold text-cyan-800">{session.feedbackRating ? feedbackLabels[session.feedbackRating] : 'بدون بازخورد'}</span></div></article>)}</div>}</section>
    </section>
  </main>
}
