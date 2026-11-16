import { ArrowRight, Home, Mic, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { authService } from '../lib/auth'
import { childrenService, type ChildProfile } from '../lib/children'

export function ChildEnvironmentPage() {
  const { childId = '' } = useParams()
  const navigate = useNavigate()
  const [child, setChild] = useState<ChildProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [speaking, setSpeaking] = useState(false)
  const [audioError, setAudioError] = useState('')
  const welcomeAudioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    let active = true

    const load = async () => {
      const user = await authService.getCurrentUser()
      if (!user) {
        navigate('/', { replace: true })
        return
      }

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
      welcomeAudioRef.current?.pause()
    }
  }, [childId, navigate])

  const speakWelcome = () => {
    const audio = welcomeAudioRef.current
    if (!audio) return
    setAudioError('')
    audio.currentTime = 0
    void audio.play().catch(() => {
      setSpeaking(false)
      setAudioError('صدا پخش نشد. صدای دستگاه رو بررسی کن و دوباره روی دکمه بزن.')
    })
  }

  if (loading) {
    return <main className="grid min-h-screen place-items-center bg-cyan-50 text-lg font-bold text-teal-800">روبی داره آماده میشه…</main>
  }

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

  return (
    <main className="child-world min-h-screen overflow-hidden px-4 py-5 sm:px-8 sm:py-7" dir="rtl">
      <audio
        ref={welcomeAudioRef}
        src="/audio/ruby/welcome.mp3?v=2"
        preload="auto"
        onPlay={() => { setSpeaking(true); setAudioError('') }}
        onEnded={() => setSpeaking(false)}
        onPause={() => setSpeaking(false)}
        onError={() => { setSpeaking(false); setAudioError('فایل صدای روبی بارگذاری نشد. صفحه رو تازه کن و دوباره امتحان کن.') }}
      />
      <div className="mx-auto flex max-w-5xl items-center justify-between">
        <div className="flex items-center gap-3 rounded-full bg-white/85 px-4 py-2 shadow-sm backdrop-blur">
          <span className="text-3xl" aria-hidden="true">🦊</span>
          <strong className="text-xl text-teal-900">روبی</strong>
        </div>
        <button onClick={() => navigate('/parent')} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white/85 px-4 py-2 font-bold text-slate-600 shadow-sm backdrop-blur hover:bg-white" aria-label="بازگشت به پنل والد">
          <Home size={21} />
          <span className="hidden sm:inline">پنل والد</span>
        </button>
      </div>

      <section className="relative mx-auto mt-8 flex min-h-[calc(100vh-8rem)] max-w-5xl flex-col items-center justify-center pb-12 text-center">
        <div className="child-cloud child-cloud-one" />
        <div className="child-cloud child-cloud-two" />

        <div className="relative z-10 grid size-36 place-items-center rounded-[2.5rem] bg-white text-7xl shadow-2xl shadow-cyan-900/15 sm:size-44 sm:text-8xl" aria-label="روبی، روباه همراه کودک">
          🦊
          <span className="absolute -bottom-3 rounded-full bg-amber-300 px-4 py-1 text-sm font-black text-amber-950">دوست قصه‌گو</span>
        </div>

        <p className="relative z-10 mt-10 text-lg font-bold text-teal-700">سلام {child.displayName}!</p>
        <h1 className="relative z-10 mt-2 max-w-2xl text-3xl font-black leading-relaxed text-slate-900 sm:text-5xl">به دنیای روبی خوش اومدی</h1>
        <p className="relative z-10 mt-4 max-w-xl text-lg leading-9 text-slate-600 sm:text-xl">اینجا می‌تونیم با هم حرف بزنیم، احساس‌هامون رو بشناسیم و قصه بسازیم.</p>

        <button onClick={speakWelcome} className={`relative z-10 mt-9 inline-flex min-h-20 min-w-64 items-center justify-center gap-3 rounded-[2rem] px-8 text-xl font-black text-white shadow-xl transition hover:-translate-y-1 sm:min-w-80 ${speaking ? 'bg-amber-500 shadow-amber-700/20' : 'bg-teal-600 shadow-teal-800/20 hover:bg-teal-700'}`}>
          {speaking ? <Volume2 className="animate-pulse" size={30} /> : <Mic size={30} />}
          {speaking ? 'روبی داره حرف می‌زنه…' : 'صدای روبی رو بشنو'}
        </button>
        <p className="relative z-10 mt-3 text-base font-black text-teal-800">«سلام، حالت چطوره؟ خوبی؟»</p>
        {audioError && <p role="alert" className="relative z-10 mt-3 max-w-xl rounded-2xl bg-rose-100 px-5 py-3 font-bold leading-7 text-rose-700">{audioError}</p>}

        <button onClick={() => navigate(`/child/${child.id}/mood`)} className="relative z-10 mt-5 flex min-h-16 min-w-56 items-center justify-center gap-2 rounded-[1.5rem] bg-amber-300 px-7 py-3 text-lg font-black text-amber-950 shadow-lg shadow-amber-700/10 transition hover:-translate-y-1 hover:bg-amber-400">
          <ArrowRight size={17} className="rotate-180" />
          شروع کنیم
        </button>
      </section>
    </main>
  )
}
