import { BookOpen, Headphones, Home, Pause, Play, RotateCcw, SkipBack, SkipForward, Volume2 } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { authService } from '../lib/auth'
import { childrenService, type ChildProfile } from '../lib/children'

const scenes = [
  {
    title: 'خورشید خداحافظی می‌کند',
    emoji: '🌇',
    text: 'یک عصر قشنگ، خورشید آرام‌آرام پشت تپه‌ها پنهان شد. روبیِ کوچولو کنار پنجره ایستاده بود و آسمان نارنجی را تماشا می‌کرد. وقتی اتاق کم‌کم تاریک شد، دل روبی کمی تندتر زد. او با خودش گفت: نکند وقتی چراغ خاموش شود، چیز ترسناکی در اتاق باشد؟',
    audio: '/audio/fear-of-darkness/scene-1.mp3',
  },
  {
    title: 'یک صدای عجیب',
    emoji: '🌙',
    text: 'مامان روبی چراغ خواب کوچکش را روشن کرد، پتو را روی او کشید و گفت: شب به‌خیر عزیزم. چند لحظه بعد، روبی صدای خش‌خشی شنید. گوش‌هایش را تیز کرد و زیر پتو رفت. اما بعد، خیلی آرام سرش را بیرون آورد و خوب نگاه کرد. صدا از پرده بود که باد آن را تکان می‌داد.',
    audio: '/audio/fear-of-darkness/scene-2.mp3',
  },
  {
    title: 'راز سایه‌ها',
    emoji: '🔦',
    text: 'روبی چراغ‌قوه کوچکش را برداشت. نور را روی دیوار انداخت و دید سایه‌ی بزرگی که شبیه هیولا بود، فقط سایه‌ی عروسک خرسی اوست. چراغ‌قوه را بالا و پایین برد و سایه هم کوچک و بزرگ شد. روبی خندید و گفت: پس سایه‌ها فقط وقتی نور به چیزی می‌تابد ساخته می‌شوند؛ آن‌ها نمی‌توانند به من آسیب بزنند.',
    audio: '/audio/fear-of-darkness/scene-3.mp3',
  },
]

export function StoryPlayerPage() {
  const { childId = '' } = useParams()
  const navigate = useNavigate()
  const sceneRef = useRef(0)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const continuousRef = useRef(false)
  const [child, setChild] = useState<ChildProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sceneIndex, setSceneIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [paused, setPaused] = useState(false)
  const [finished, setFinished] = useState(false)
  const [showFullText, setShowFullText] = useState(false)
  const [audioError, setAudioError] = useState('')

  useEffect(() => { sceneRef.current = sceneIndex }, [sceneIndex])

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
    return () => {
      active = false
      audioRef.current?.pause()
    }
  }, [childId, navigate])

  const saveProgress = useCallback((index: number, isFinished = false) => {
    let currentSession: Record<string, unknown> = { childId }
    try { currentSession = JSON.parse(sessionStorage.getItem('ruby-current-session') ?? '{}') } catch { /* keep fallback */ }
    sessionStorage.setItem('ruby-current-session', JSON.stringify({
      ...currentSession,
      childId,
      storyId: 'fear-of-darkness',
      storyTitle: 'چراغ کوچولوی شب',
      storyScene: index + 1,
      storyStartedAt: currentSession.storyStartedAt ?? new Date().toISOString(),
      ...(isFinished ? { storyCompletedAt: new Date().toISOString() } : {}),
    }))
  }, [childId])

  const stopPlayback = useCallback(() => {
    continuousRef.current = false
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
    }
    setPlaying(false)
    setPaused(false)
  }, [])

  const playScene = useCallback((index: number, continuous = false) => {
    const audio = audioRef.current
    if (!audio) return
    continuousRef.current = continuous
    setAudioError('')
    sceneRef.current = index
    setSceneIndex(index)
    setFinished(false)
    saveProgress(index)
    audio.src = scenes[index].audio
    audio.currentTime = 0
    void audio.play().catch(() => {
      setPlaying(false)
      setPaused(false)
      setAudioError('صدا پخش نشد. صدای دستگاه رو بررسی کن و دوباره روی دکمه پخش بزن.')
    })
  }, [saveProgress])

  const togglePlayback = () => {
    const audio = audioRef.current
    if (!audio) return
    if (!playing) return playScene(sceneIndex, continuousRef.current)
    if (paused) {
      void audio.play()
    } else {
      audio.pause()
    }
  }

  const moveTo = (index: number) => {
    const safeIndex = Math.max(0, Math.min(scenes.length - 1, index))
    stopPlayback()
    sceneRef.current = safeIndex
    setSceneIndex(safeIndex)
    setFinished(false)
    saveProgress(safeIndex)
  }

  const listenToAll = () => {
    setShowFullText(false)
    playScene(0, true)
  }

  const toggleFullText = () => {
    stopPlayback()
    setShowFullText((value) => !value)
  }

  const handleAudioEnded = () => {
    const current = sceneRef.current
    if (continuousRef.current && current < scenes.length - 1) {
      playScene(current + 1, true)
      return
    }
    setPlaying(false)
    setPaused(false)
    continuousRef.current = false
    if (current === scenes.length - 1) {
      setFinished(true)
      saveProgress(current, true)
    }
  }

  if (loading) return <main className="grid min-h-screen place-items-center bg-indigo-950 text-lg font-bold text-amber-100">روبی داره قصه رو آماده می‌کنه…</main>

  if (error || !child) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 px-5" dir="rtl">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-xl">
          <p className="text-lg font-bold text-rose-700">{error}</p>
          <button onClick={() => navigate('/parent')} className="mt-6 rounded-2xl bg-teal-700 px-6 py-3 font-bold text-white">بازگشت به پنل والد</button>
        </div>
      </main>
    )
  }

  const scene = scenes[sceneIndex]
  const progress = ((sceneIndex + (finished ? 1 : 0)) / scenes.length) * 100

  return (
    <main className="story-player min-h-screen px-4 py-5 text-white sm:px-8 sm:py-7" dir="rtl">
      <audio
        ref={audioRef}
        preload="auto"
        onPlay={() => { setPlaying(true); setPaused(false); setAudioError('') }}
        onPause={() => { if (audioRef.current && !audioRef.current.ended) setPaused(true) }}
        onEnded={handleAudioEnded}
        onError={() => { setPlaying(false); setPaused(false); setAudioError('فایل صوتی بارگذاری نشد. اتصال اینترنت رو بررسی کن و دوباره امتحان کن.') }}
      />
      <header className="mx-auto flex max-w-5xl items-center justify-between">
        <div className="flex items-center gap-3 rounded-full bg-white/10 px-4 py-2 shadow-sm backdrop-blur">
          <span className="text-3xl" aria-hidden="true">🦊</span>
          <strong className="text-xl text-amber-100">روبی</strong>
        </div>
        <button onClick={() => { stopPlayback(); navigate('/parent') }} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white/10 px-4 py-2 font-bold text-white/80 backdrop-blur hover:bg-white/20">
          <Home size={21} /><span className="hidden sm:inline">پنل والد</span>
        </button>
      </header>

      <section className="mx-auto flex max-w-4xl flex-col items-center pb-12 pt-7 text-center sm:pt-10">
        <p className="font-bold text-amber-200">چراغ کوچولوی شب</p>
        <h1 className="mt-2 text-2xl font-black sm:text-4xl">{showFullText ? 'همه‌ی قصه' : scene.title}</h1>

        <div className="mt-6 grid w-full max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
          <button onClick={listenToAll} className="inline-flex min-h-16 items-center justify-center gap-3 rounded-2xl bg-amber-300 px-5 text-lg font-black text-amber-950 shadow-lg transition hover:-translate-y-1 hover:bg-amber-200">
            <Headphones size={26} />کل قصه رو گوش می‌دم
          </button>
          <button onClick={toggleFullText} className="inline-flex min-h-16 items-center justify-center gap-3 rounded-2xl bg-white/15 px-5 text-lg font-black text-white transition hover:-translate-y-1 hover:bg-white/20">
            <BookOpen size={26} />{showFullText ? 'برگشت به اسلایدها' : 'کل قصه رو می‌خونم'}
          </button>
        </div>

        {!showFullText && (
          <>
            <div className="mt-5 h-3 w-full max-w-2xl overflow-hidden rounded-full bg-white/15" aria-label={`بخش ${sceneIndex + 1} از ${scenes.length}`}>
              <div className="h-full rounded-full bg-amber-300 transition-all duration-500" style={{ width: `${Math.max(progress, 8)}%` }} />
            </div>
            <p className="mt-2 text-sm font-bold text-white/60">اسلاید {sceneIndex + 1} از {scenes.length}</p>
          </>
        )}

        {showFullText ? (
          <div className="mt-6 grid w-full max-w-2xl gap-4 text-right">
            {scenes.map((item, index) => (
              <article key={item.title} className="rounded-[2rem] border border-white/15 bg-white/10 p-5 backdrop-blur sm:p-7">
                <div className="flex items-center gap-4">
                  <span className="text-4xl" aria-hidden="true">{item.emoji}</span>
                  <div><span className="text-sm font-bold text-amber-200">بخش {index + 1}</span><h2 className="text-xl font-black text-white">{item.title}</h2></div>
                </div>
                <p className="mt-4 text-lg font-medium leading-10 text-white/90">{item.text}</p>
                <button onClick={() => { setShowFullText(false); playScene(index, false) }} className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-full bg-white/10 px-5 font-black text-amber-100 hover:bg-white/20"><Volume2 size={20} />صدای این بخش</button>
              </article>
            ))}
          </div>
        ) : (
          <div className="story-scene-card mt-6 w-full max-w-2xl rounded-[2.5rem] border border-white/15 bg-white/10 p-6 shadow-2xl backdrop-blur sm:p-9">
            <div className={`story-scene-emoji ${playing && !paused ? 'story-breathe' : ''}`} aria-hidden="true">{scene.emoji}</div>
            <p className="mt-5 text-right text-lg font-medium leading-10 text-white/90 sm:text-xl sm:leading-10">{scene.text}</p>
          </div>
        )}

        {!showFullText && (
          <>
            <div className="mt-7 flex w-full max-w-2xl items-center justify-between gap-3">
              <button onClick={() => moveTo(sceneIndex - 1)} disabled={sceneIndex === 0} className="inline-flex min-h-14 items-center gap-2 rounded-2xl bg-white/10 px-4 font-black text-white transition hover:bg-white/20 disabled:opacity-30" aria-label="اسلاید قبلی"><SkipForward size={23} />قبلی</button>
              <button onClick={togglePlayback} className="flex min-h-24 min-w-40 shrink-0 flex-col items-center justify-center gap-1 rounded-[2rem] bg-amber-300 px-5 text-amber-950 shadow-2xl shadow-amber-950/30 transition hover:scale-105 hover:bg-amber-200" aria-label={!playing ? 'شنیدن همین اسلاید' : paused ? 'ادامه صدای اسلاید' : 'توقف صدای اسلاید'}>
                {!playing || paused ? <Play size={36} fill="currentColor" /> : <Pause size={36} fill="currentColor" />}
                <span className="text-sm font-black">{!playing ? 'صدای همین اسلاید' : paused ? 'ادامه صدا' : 'توقف صدا'}</span>
              </button>
              <button onClick={() => moveTo(sceneIndex + 1)} disabled={sceneIndex === scenes.length - 1} className="inline-flex min-h-14 items-center gap-2 rounded-2xl bg-white/10 px-4 font-black text-white transition hover:bg-white/20 disabled:opacity-30" aria-label="اسلاید بعدی">بعدی<SkipBack size={23} /></button>
            </div>

            <p role="status" className="mt-4 flex items-center gap-2 font-bold text-amber-100">
              <Volume2 className={playing && !paused ? 'animate-pulse' : ''} size={20} />
              {!playing ? 'صدای همین اسلاید رو بشنو' : paused ? 'صدا مکث شده' : continuousRef.current ? 'کل داستان در حال پخشه…' : 'روبی این بخش رو می‌خونه…'}
            </p>

            {audioError && <p role="alert" className="mt-3 max-w-xl rounded-2xl bg-rose-500/20 px-5 py-3 font-bold leading-7 text-rose-100">{audioError}</p>}

            <button onClick={() => playScene(sceneIndex, false)} className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-full px-5 font-bold text-white/70 hover:bg-white/10 hover:text-white"><RotateCcw size={19} />دوباره همین بخش رو بخون</button>
          </>
        )}

        {finished && (
          <div className="mt-7 w-full max-w-2xl rounded-[2rem] bg-white p-6 text-slate-900 shadow-2xl">
            <p className="text-2xl font-black text-teal-800">قصه تموم شد ⭐</p>
            <p className="mt-2 text-lg font-bold leading-8 text-slate-600">آفرین {child.displayName}! حالا روبی می‌خواد نظر تو رو درباره قصه بشنوه.</p>
            <button onClick={() => navigate(`/child/${child.id}/story/fear-of-darkness/response`)} className="mt-5 min-h-14 rounded-2xl bg-amber-300 px-7 font-black text-amber-950 shadow-lg transition hover:-translate-y-1 hover:bg-amber-200">حالا نوبت منه</button>
            <p className="mt-2 text-sm font-bold text-slate-400">می‌تونی انتخاب کنی، حرف بزنی یا چند کلمه بنویسی.</p>
          </div>
        )}

        <button onClick={() => { stopPlayback(); navigate(`/child/${child.id}/stories`) }} className="mt-7 font-bold text-white/60 hover:text-white">برگشت به انتخاب قصه</button>
      </section>
    </main>
  )
}
