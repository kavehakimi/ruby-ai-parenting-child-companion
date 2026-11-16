import { ArrowRight, BookOpen, Home, RotateCcw, SkipBack, SkipForward } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { authService } from '../lib/auth'
import { childrenService, type ChildProfile } from '../lib/children'

const scenes = [
  {
    title: 'یک صبح قاطی‌پاطی',
    emoji: '🌈',
    text: 'یک صبح، روبی از خواب بیدار شد و دید رنگ‌های توی دلش حسابی قاطی شده‌اند. یک گوشه زرد بود، یک گوشه آبی، چند لکه قرمز هم این طرف و آن طرف می‌دویدند. روبی نمی‌دانست خوشحال است، ناراحت است یا عصبانی. فقط گفت: «نمی‌دونم چه‌مه؛ همه‌ی رنگ‌هام قاطی شده!»',
  },
  {
    title: 'هر احساس یک رنگ دارد',
    emoji: '🎨',
    text: 'روبی دفتر رنگ‌هایش را باز کرد. زرد گفت: «من شادی‌ام؛ وقتی بازی می‌کنی توی دلت می‌درخشم.» آبی گفت: «من ناراحتی‌ام؛ گاهی دوست دارم کسی کنارم باشد.» قرمز گفت: «من عصبانیت‌ام؛ می‌گویم چیزی درست پیش نرفته.» خاکستری هم گفت: «من نگرانی‌ام؛ کمک می‌کنم بیشتر مراقب باشی.» روبی فهمید هیچ‌کدام از رنگ‌ها بد نیستند؛ هرکدام می‌خواهند چیزی به او بگویند.',
  },
  {
    title: 'حالا می‌توانم بگویم',
    emoji: '💬',
    text: 'روبی چند نفس آرام کشید و به رنگ‌های دلش نگاه کرد. بعد گفت: «الان کمی قرمزم، چون برج اسباب‌بازی‌ام خراب شد؛ یک ذره هم آبیم، چون برایش زحمت کشیده بودم.» مامان روبی او را بغل کرد و گفت: «وقتی اسم احساست رو می‌گی، من بهتر می‌فهمم چطور کمکت کنم.» رنگ‌ها هنوز آنجا بودند، اما دیگر قاطی‌پاطی و ترسناک نبودند. روبی لبخند زد؛ حالا زبان رنگ‌های دلش را بلد بود.',
  },
]

export function MixedColorsStoryPage() {
  const { childId = '' } = useParams()
  const navigate = useNavigate()
  const [child, setChild] = useState<ChildProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sceneIndex, setSceneIndex] = useState(0)
  const [showFullText, setShowFullText] = useState(false)
  const [finished, setFinished] = useState(false)

  useEffect(() => {
    let active = true
    const load = async () => {
      const user = await authService.getCurrentUser()
      if (!user) return navigate('/', { replace: true })
      const result = await childrenService.getById(childId)
      if (!active) return
      if (result.error || !result.data) setError(result.error ?? 'پروفایل کودک پیدا نشد.')
      else if (!result.data.isActive) setError('این پروفایل در حال حاضر فعال نیست.')
      else setChild(result.data)
      setLoading(false)
    }
    load()
    return () => { active = false }
  }, [childId, navigate])

  const saveProgress = useCallback((index: number, isFinished = false) => {
    let currentSession: Record<string, unknown> = { childId }
    try { currentSession = JSON.parse(sessionStorage.getItem('ruby-current-session') ?? '{}') } catch { /* keep fallback */ }
    sessionStorage.setItem('ruby-current-session', JSON.stringify({
      ...currentSession,
      childId,
      storyId: 'mixed-colors',
      storyTitle: 'روبی و رنگ‌های قاطی‌پاطی',
      storyTopic: 'شناخت و بیان احساسات',
      storyScene: index + 1,
      storyStartedAt: currentSession.storyStartedAt ?? new Date().toISOString(),
      ...(isFinished ? { storyCompletedAt: new Date().toISOString() } : {}),
    }))
  }, [childId])

  const moveTo = (index: number) => {
    const safeIndex = Math.max(0, Math.min(scenes.length - 1, index))
    setSceneIndex(safeIndex)
    setFinished(false)
    saveProgress(safeIndex)
  }

  const next = () => {
    if (sceneIndex < scenes.length - 1) return moveTo(sceneIndex + 1)
    setFinished(true)
    saveProgress(sceneIndex, true)
  }

  if (loading) return <main className="grid min-h-screen place-items-center bg-fuchsia-950 text-lg font-bold text-amber-100">روبی داره قصه رو آماده می‌کنه…</main>
  if (error || !child) return <main className="grid min-h-screen place-items-center bg-slate-50 px-5" dir="rtl"><div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-xl"><p className="text-lg font-bold text-rose-700">{error}</p><button onClick={() => navigate('/parent')} className="mt-6 rounded-2xl bg-teal-700 px-6 py-3 font-bold text-white">بازگشت به پنل والد</button></div></main>

  const scene = scenes[sceneIndex]
  const progress = ((sceneIndex + (finished ? 1 : 0)) / scenes.length) * 100

  return <main className="min-h-screen bg-gradient-to-b from-fuchsia-950 via-violet-950 to-indigo-950 px-4 py-5 text-white sm:px-8 sm:py-7" dir="rtl">
    <header className="mx-auto flex max-w-5xl items-center justify-between"><div className="flex items-center gap-3 rounded-full bg-white/10 px-4 py-2"><span className="text-3xl">🦊</span><strong className="text-xl text-amber-100">روبی</strong></div><button onClick={() => navigate('/parent')} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white/10 px-4 font-bold text-white/80"><Home size={21}/><span className="hidden sm:inline">پنل والد</span></button></header>
    <section className="mx-auto flex max-w-4xl flex-col items-center pb-12 pt-7 text-center sm:pt-10">
      <p className="font-bold text-fuchsia-200">شناخت و بیان احساسات</p>
      <h1 className="mt-2 text-2xl font-black sm:text-4xl">{showFullText ? 'همه‌ی قصه' : scene.title}</h1>
      <button onClick={() => { setShowFullText((value) => !value); setFinished(false) }} className="mt-5 inline-flex min-h-14 items-center gap-2 rounded-2xl bg-white/15 px-5 text-lg font-black hover:bg-white/20"><BookOpen size={24}/>{showFullText ? 'برگشت به اسلایدها' : 'کل قصه رو می‌خونم'}</button>

      {!showFullText && <><div className="mt-5 h-3 w-full max-w-2xl overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-fuchsia-300 transition-all" style={{ width: `${Math.max(progress, 8)}%` }}/></div><p className="mt-2 text-sm font-bold text-white/60">اسلاید {sceneIndex + 1} از {scenes.length}</p></>}

      {showFullText ? <div className="mt-6 grid w-full max-w-2xl gap-4 text-right">{scenes.map((item, index) => <article key={item.title} className="rounded-[2rem] border border-white/15 bg-white/10 p-5 sm:p-7"><div className="flex items-center gap-4"><span className="text-4xl">{item.emoji}</span><div><span className="text-sm font-bold text-fuchsia-200">بخش {index + 1}</span><h2 className="text-xl font-black">{item.title}</h2></div></div><p className="mt-4 text-lg font-medium leading-10 text-white/90">{item.text}</p></article>)}</div>
        : <div className="mt-6 w-full max-w-2xl rounded-[2.5rem] border border-white/15 bg-white/10 p-6 shadow-2xl sm:p-9"><div className="text-7xl">{scene.emoji}</div><p className="mt-5 text-right text-lg font-medium leading-10 text-white/90 sm:text-xl">{scene.text}</p></div>}

      {!showFullText && <div className="mt-7 flex w-full max-w-2xl items-center justify-between gap-3"><button onClick={() => moveTo(sceneIndex - 1)} disabled={sceneIndex === 0} className="inline-flex min-h-14 items-center gap-2 rounded-2xl bg-white/10 px-4 font-black disabled:opacity-30"><SkipForward size={23}/>قبلی</button><button onClick={next} className="inline-flex min-h-20 min-w-40 items-center justify-center gap-2 rounded-[2rem] bg-fuchsia-300 px-5 text-lg font-black text-fuchsia-950 shadow-xl hover:bg-fuchsia-200">{sceneIndex === scenes.length - 1 ? 'قصه تموم شد' : 'اسلاید بعدی'}<SkipBack size={23}/></button></div>}

      {showFullText && <button onClick={() => { setShowFullText(false); setSceneIndex(scenes.length - 1); setFinished(true); saveProgress(scenes.length - 1, true) }} className="mt-7 inline-flex min-h-16 items-center gap-2 rounded-2xl bg-fuchsia-300 px-7 text-lg font-black text-fuchsia-950">خوندن قصه تموم شد <ArrowRight className="rotate-180" size={20}/></button>}

      {finished && <div className="mt-7 w-full max-w-2xl rounded-[2rem] bg-white p-6 text-slate-900 shadow-2xl"><p className="text-2xl font-black text-fuchsia-800">قصه تموم شد 🌈</p><p className="mt-2 text-lg font-bold leading-8 text-slate-600">آفرین {child.displayName}! حالا روبی می‌خواد نظر تو رو درباره رنگ‌های احساس بشنوه.</p><button onClick={() => navigate(`/child/${child.id}/story/mixed-colors/response`)} className="mt-5 min-h-14 rounded-2xl bg-fuchsia-300 px-7 font-black text-fuchsia-950">حالا نوبت منه</button></div>}
      <button onClick={() => navigate(`/child/${child.id}/stories`)} className="mt-7 font-bold text-white/60 hover:text-white"><RotateCcw className="ml-2 inline" size={18}/>برگشت به انتخاب قصه</button>
    </section>
  </main>
}
