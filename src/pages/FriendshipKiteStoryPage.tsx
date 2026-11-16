import { ArrowRight, BookOpen, Home, RotateCcw, SkipBack, SkipForward } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { authService } from '../lib/auth'
import { childrenService, type ChildProfile } from '../lib/children'

type StoryOption = { id: string; emoji: string; label: string }
type Scene = { title: string; emoji: string; text: string; question?: string; options?: StoryOption[]; freePrompt?: string }

const scenes: Scene[] = [
  { title: 'خبر جشن بادبادک‌ها', emoji: '🎉', text: 'یک صبح آفتابی، روبی فهمید قرار است در دشت سبز جنگل جشن بادبادک‌ها برگزار شود. او با شوق پیش نیلا خرگوش و پوفی جوجه‌تیغی رفت و گفت: «بیایید یک بادبادک بزرگِ دوستی بسازیم!» هر سه خوشحال شدند و وسایلشان را کنار هم گذاشتند.' },
  { title: 'کارها را چطور تقسیم کنیم؟', emoji: '✂️', text: 'روبی دوست داشت دم بادبادک را بسازد، نیلا نقاشی‌اش خیلی خوب بود و پوفی بلد بود چوب‌ها را محکم ببندد. اما هر سه هم‌زمان شروع به حرف‌زدن کردند و صدای هم را نشنیدند.', question: 'دوست‌ها چطور می‌توانند کار را شروع کنند؟', options: [
    { id: 'divide-tasks', emoji: '🧩', label: 'هرکس کاری را که دوست دارد انتخاب کند' },
    { id: 'make-plan', emoji: '📝', label: 'اول با هم یک نقشه بکشند' },
    { id: 'take-turns', emoji: '🔄', label: 'نوبتی نظرشان را بگویند' },
  ] },
  { title: 'روبان آبی', emoji: '🎀', text: 'نیلا یک روبان آبی براق از کیفش بیرون آورد و گفت: «این روبان مخصوص خودمه و نمی‌خوام ببخشمش؛ ولی می‌تونیم برای بادبادک یک روبان دیگه پیدا کنیم.» روبی کمی ناراحت شد، اما یادش آمد دوست‌ها حق دارند درباره وسایل شخصی‌شان «نه» بگویند.', freePrompt: 'اگر جای روبی بودی، با مهربانی به نیلا چی می‌گفتی؟' },
  { title: 'یک راه تازه', emoji: '💡', text: 'روبی گفت: «باشه نیلا، روبانت برای خودت. بیا راهی پیدا کنیم که هر سه‌مون دوست داشته باشیم.» آن‌ها به جعبه وسایل جشن نگاه کردند؛ چند روبان رنگی و کاغذهای براق آنجا بود.', question: 'کدام راه‌حل را امتحان کنند؟', options: [
    { id: 'new-ribbons', emoji: '🌈', label: 'از چند روبان تازه استفاده کنند' },
    { id: 'paper-tail', emoji: '🔷', label: 'با کاغذهای رنگی دم بسازند' },
    { id: 'ask-organizer', emoji: '🙋', label: 'از مسئول جشن وسیله مناسب بخواهند' },
  ] },
  { title: 'پوفی ساکت شده', emoji: '🦔', text: 'وقتی روبی و نیلا سرگرم انتخاب رنگ‌ها بودند، دیدند پوفی ساکت گوشه‌ای نشسته است. پوفی آرام گفت: «من هم یک فکر داشتم، ولی فرصت نشد بگم.» روبی فهمید همکاری یعنی صدای همه شنیده شود.' },
  { title: 'نظر پوفی مهم است', emoji: '👂', text: 'روبی کنار پوفی نشست و گفت: «نظرت برای ما مهمه.» پوفی پیشنهاد کرد روی بادبادک سه پنجه کوچک بکشند؛ یکی برای هر دوست.', question: 'روبی و نیلا چطور به پوفی کمک کنند نظرش را بگوید؟', options: [
    { id: 'invite-pufi', emoji: '💬', label: 'از او بخواهند فکرش را تعریف کند' },
    { id: 'give-time', emoji: '⏳', label: 'کمی صبر کنند تا آماده شود' },
    { id: 'offer-choice', emoji: '🎨', label: 'بپرسند دوست دارد کدام بخش را بسازد' },
  ] },
  { title: 'باد تند ناگهانی', emoji: '💨', text: 'بادبادک تقریباً آماده بود که یک باد تند وزید و گوشه کاغذ را پاره کرد. هیچ‌کس مقصر نبود، اما همه ناراحت شدند. روبی گفت: «اول آروم می‌شیم، بعد با هم درستش می‌کنیم.» اگر کاری سخت یا ناامن باشد، کمک‌گرفتن از یک بزرگ‌تر کار درستی است.', question: 'حالا چه کار کنند؟', options: [
    { id: 'repair-together', emoji: '🩹', label: 'با هم قسمت پاره را تعمیر کنند' },
    { id: 'ask-adult', emoji: '🤝', label: 'برای قسمت سخت از یک بزرگ‌تر کمک بگیرند' },
    { id: 'smaller-kite', emoji: '🪁', label: 'یک بادبادک کوچک‌تر و محکم‌تر بسازند' },
  ] },
  { title: 'بادبادک دوستی پرواز کرد', emoji: '🪁', text: 'بالاخره بادبادک با دم رنگارنگ و سه پنجه کوچک آماده شد. روبی، نیلا و پوفی نخ را با هم گرفتند و بادبادک آرام‌آرام بالا رفت. آن‌ها فهمیدند دوستی یعنی خواسته‌مان را با مهربانی بگوییم، به «نه» هم احترام بگذاریم، به حرف هم گوش بدهیم و برای پیدا کردن راه‌حل همکاری کنیم.' },
]

export function FriendshipKiteStoryPage() {
  const { childId = '' } = useParams()
  const navigate = useNavigate()
  const [child, setChild] = useState<ChildProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sceneIndex, setSceneIndex] = useState(0)
  const [showFullText, setShowFullText] = useState(false)
  const [finished, setFinished] = useState(false)
  const [choices, setChoices] = useState<Record<number, string>>({})
  const [kindWords, setKindWords] = useState('')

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

  const saveProgress = useCallback((index: number, nextChoices: Record<number, string>, isFinished = false) => {
    let currentSession: Record<string, unknown> = { childId }
    try { currentSession = JSON.parse(sessionStorage.getItem('ruby-current-session') ?? '{}') } catch { /* keep fallback */ }
    sessionStorage.setItem('ruby-current-session', JSON.stringify({
      ...currentSession,
      childId,
      storyId: 'friendship-kite',
      storyTitle: 'روبی و بادبادک دوستی',
      storyTopic: 'دوستی و حل اختلاف',
      storyScene: index + 1,
      storyChoices: nextChoices,
      friendshipKindWords: kindWords.trim() || null,
      storyStartedAt: currentSession.storyStartedAt ?? new Date().toISOString(),
      ...(isFinished ? { storyCompletedAt: new Date().toISOString() } : {}),
    }))
  }, [childId, kindWords])

  const scene = scenes[sceneIndex]
  const needsChoice = Boolean(scene.options?.length && !choices[sceneIndex])
  const progress = ((sceneIndex + (finished ? 1 : 0)) / scenes.length) * 100
  const ending = useMemo(() => {
    const values = Object.values(choices)
    if (values.includes('ask-adult')) return 'کمک گرفتن هم بخشی از همکاریه 🤝'
    if (values.includes('paper-tail') || values.includes('smaller-kite')) return 'شما یک راه تازه و خلاقانه پیدا کردید 💡'
    return 'شما با شنیدن حرف هم، یک تیم عالی شدید 🌟'
  }, [choices])

  const choose = (id: string) => {
    const nextChoices = { ...choices, [sceneIndex]: id }
    setChoices(nextChoices)
    saveProgress(sceneIndex, nextChoices)
  }
  const moveTo = (index: number) => { const safe = Math.max(0, Math.min(scenes.length - 1, index)); setSceneIndex(safe); setFinished(false); saveProgress(safe, choices) }
  const next = () => { if (needsChoice) return; if (sceneIndex < scenes.length - 1) return moveTo(sceneIndex + 1); setFinished(true); saveProgress(sceneIndex, choices, true) }

  if (loading) return <main className="grid min-h-screen place-items-center bg-sky-950 text-lg font-bold text-amber-100">روبی داره بادبادک رو آماده می‌کنه…</main>
  if (error || !child) return <main className="grid min-h-screen place-items-center bg-slate-50 px-5" dir="rtl"><div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-xl"><p className="text-lg font-bold text-rose-700">{error}</p><button onClick={() => navigate('/parent')} className="mt-6 rounded-2xl bg-teal-700 px-6 py-3 font-bold text-white">بازگشت به پنل والد</button></div></main>

  return <main className="min-h-screen bg-gradient-to-b from-sky-950 via-teal-950 to-emerald-950 px-4 py-5 text-white sm:px-8 sm:py-7" dir="rtl">
    <header className="mx-auto flex max-w-5xl items-center justify-between"><div className="flex items-center gap-3 rounded-full bg-white/10 px-4 py-2"><span className="text-3xl">🦊</span><strong className="text-xl text-amber-100">روبی</strong></div><button onClick={() => navigate('/parent')} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white/10 px-4 font-bold text-white/80"><Home size={21}/><span className="hidden sm:inline">پنل والد</span></button></header>
    <section className="mx-auto flex max-w-4xl flex-col items-center pb-12 pt-7 text-center sm:pt-10">
      <p className="font-bold text-emerald-200">دوستی و حل اختلاف</p><h1 className="mt-2 text-2xl font-black sm:text-4xl">{showFullText ? 'همه‌ی قصه' : scene.title}</h1>
      <button onClick={() => { setShowFullText((value) => !value); setFinished(false) }} className="mt-5 inline-flex min-h-14 items-center gap-2 rounded-2xl bg-white/15 px-5 text-lg font-black hover:bg-white/20"><BookOpen size={24}/>{showFullText ? 'برگشت به اسلایدها' : 'کل قصه رو می‌خونم'}</button>
      {!showFullText && <><div className="mt-5 h-3 w-full max-w-2xl overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-emerald-300 transition-all" style={{ width: `${Math.max(progress, 8)}%` }}/></div><p className="mt-2 text-sm font-bold text-white/60">اسلاید {sceneIndex + 1} از {scenes.length}</p></>}

      {showFullText ? <div className="mt-6 grid w-full max-w-2xl gap-4 text-right">{scenes.map((item, index) => <article key={item.title} className="rounded-[2rem] border border-white/15 bg-white/10 p-5 sm:p-7"><div className="flex items-center gap-4"><span className="text-4xl">{item.emoji}</span><div><span className="text-sm font-bold text-emerald-200">بخش {index + 1}</span><h2 className="text-xl font-black">{item.title}</h2></div></div><p className="mt-4 text-lg font-medium leading-10 text-white/90">{item.text}</p></article>)}</div>
        : <div className="mt-6 w-full max-w-2xl rounded-[2.5rem] border border-white/15 bg-white/10 p-6 shadow-2xl sm:p-9"><div className="text-7xl">{scene.emoji}</div><p className="mt-5 text-right text-lg font-medium leading-10 text-white/90 sm:text-xl">{scene.text}</p>
          {scene.question && scene.options && <div className="mt-6 rounded-3xl bg-white/10 p-4"><p className="text-lg font-black text-amber-100">{scene.question}</p><div className="mt-4 grid gap-3 sm:grid-cols-3">{scene.options.map((option) => <button key={option.id} onClick={() => choose(option.id)} className={`rounded-2xl border-2 p-4 font-black leading-7 transition ${choices[sceneIndex] === option.id ? 'border-amber-300 bg-amber-300 text-slate-900' : 'border-white/20 bg-white/10 hover:bg-white/20'}`}><span className="mb-2 block text-3xl">{option.emoji}</span>{option.label}</button>)}</div>{needsChoice && <p className="mt-3 text-sm font-bold text-amber-200">یکی از راه‌ها رو انتخاب کن تا قصه ادامه پیدا کنه.</p>}</div>}
          {scene.freePrompt && <div className="mt-6 rounded-3xl bg-white/10 p-4 text-right"><label className="font-black text-amber-100">{scene.freePrompt}</label><textarea value={kindWords} onChange={(event) => setKindWords(event.target.value)} onBlur={() => saveProgress(sceneIndex, choices)} maxLength={200} rows={3} placeholder="اگر دوست داری، چند کلمه اینجا بنویس…" className="mt-3 w-full rounded-2xl border-2 border-white/20 bg-white/10 p-4 font-bold leading-8 text-white outline-none placeholder:text-white/40 focus:border-amber-300"/></div>}
        </div>}

      {!showFullText && <div className="mt-7 flex w-full max-w-2xl items-center justify-between gap-3"><button onClick={() => moveTo(sceneIndex - 1)} disabled={sceneIndex === 0} className="inline-flex min-h-14 items-center gap-2 rounded-2xl bg-white/10 px-4 font-black disabled:opacity-30"><SkipForward size={23}/>قبلی</button><button onClick={next} disabled={needsChoice} className="inline-flex min-h-20 min-w-40 items-center justify-center gap-2 rounded-[2rem] bg-emerald-300 px-5 text-lg font-black text-emerald-950 shadow-xl hover:bg-emerald-200 disabled:cursor-not-allowed disabled:bg-slate-400">{sceneIndex === scenes.length - 1 ? 'قصه تموم شد' : 'اسلاید بعدی'}<SkipBack size={23}/></button></div>}
      {showFullText && <button onClick={() => { setShowFullText(false); setSceneIndex(0) }} className="mt-7 inline-flex min-h-16 items-center gap-2 rounded-2xl bg-emerald-300 px-7 text-lg font-black text-emerald-950">انتخاب‌ها رو شروع می‌کنم <ArrowRight className="rotate-180" size={20}/></button>}
      {finished && <div className="mt-7 w-full max-w-2xl rounded-[2rem] bg-white p-6 text-slate-900 shadow-2xl"><p className="text-2xl font-black text-emerald-800">بادبادک دوستی پرواز کرد! 🪁</p><p className="mt-2 text-lg font-bold leading-8 text-slate-600">{ending}</p><button onClick={() => navigate(`/child/${child.id}/story/friendship-kite/response`)} className="mt-5 min-h-14 rounded-2xl bg-emerald-300 px-7 font-black text-emerald-950">حالا نوبت منه</button></div>}
      <button onClick={() => navigate(`/child/${child.id}/stories`)} className="mt-7 font-bold text-white/60 hover:text-white"><RotateCcw className="ml-2 inline" size={18}/>برگشت به انتخاب قصه</button>
    </section>
  </main>
}
