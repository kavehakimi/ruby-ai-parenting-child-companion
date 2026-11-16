import { ArrowRight, Home, Mic, RotateCcw, Volume2 } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { authService } from '../lib/auth'
import { childrenService, type ChildProfile } from '../lib/children'
import { stories, storyPath, type StoryDefinition, type StoryId } from '../lib/stories'

type SpeechResultEvent = { results: { 0: { 0: { transcript: string } } } }
type Recognition = {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  start: () => void
  stop: () => void
  onresult: ((event: SpeechResultEvent) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
}
type RecognitionConstructor = new () => Recognition

const voiceRates = { calm: 0.82, cheerful: 0.96, storyteller: 0.88 } as const

export function StorySelectionPage() {
  const { childId = '' } = useParams()
  const navigate = useNavigate()
  const recognitionRef = useRef<Recognition | null>(null)
  const [child, setChild] = useState<ChildProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedStoryId, setSelectedStoryId] = useState<StoryId | null>(null)
  const [speaking, setSpeaking] = useState(false)
  const [listening, setListening] = useState(false)
  const [voiceMessage, setVoiceMessage] = useState('')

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
      recognitionRef.current?.stop()
      window.speechSynthesis?.cancel()
    }
  }, [childId, navigate])

  const speak = useCallback((text: string) => {
    if (!child || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const message = new SpeechSynthesisUtterance(text)
    message.lang = 'fa-IR'
    message.rate = voiceRates[child.voiceStyle]
    message.pitch = child.voiceStyle === 'cheerful' ? 1.12 : 1
    message.onstart = () => setSpeaking(true)
    message.onend = () => setSpeaking(false)
    message.onerror = () => setSpeaking(false)
    window.speechSynthesis.speak(message)
  }, [child])

  const chooseStory = useCallback((story: StoryDefinition) => {
    setSelectedStoryId(story.id)
    setVoiceMessage('')
    let currentSession: Record<string, unknown> = { childId }
    try {
      currentSession = JSON.parse(sessionStorage.getItem('ruby-current-session') ?? '{}')
    } catch {
      currentSession = { childId }
    }
    sessionStorage.setItem('ruby-current-session', JSON.stringify({
      ...currentSession,
      childId,
      storyId: story.id,
      storyTitle: story.title,
      storyTopic: story.topic,
      storySelectedAt: new Date().toISOString(),
    }))
    speak(`چه انتخاب خوبی! قصه‌ی ${story.title}، درباره‌ی ${story.topic}ه. آماده‌ای با هم شروع کنیم؟`)
  }, [childId, speak])

  const startListening = () => {
    const browserWindow = window as Window & {
      SpeechRecognition?: RecognitionConstructor
      webkitSpeechRecognition?: RecognitionConstructor
    }
    const RecognitionAPI = browserWindow.SpeechRecognition ?? browserWindow.webkitSpeechRecognition
    if (!RecognitionAPI) {
      setVoiceMessage('این مرورگر شنیدن صدا رو پشتیبانی نمی‌کنه؛ روی کارت قصه بزن.')
      return
    }
    window.speechSynthesis?.cancel()
    const recognition = new RecognitionAPI()
    recognitionRef.current = recognition
    recognition.lang = 'fa-IR'
    recognition.interimResults = false
    recognition.maxAlternatives = 1
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript.trim()
      if (['بادبادک', 'دوستی', 'دوست', 'نیلا', 'پوفی'].some((word) => transcript.includes(word))) chooseStory(stories[2])
      else if (['رنگ', 'رنگ‌ها', 'قاطی', 'احساس'].some((word) => transcript.includes(word))) chooseStory(stories[1])
      else if (['تاریک', 'تاریکی', 'چراغ', 'شب', 'ترس'].some((word) => transcript.includes(word))) chooseStory(stories[0])
      else setVoiceMessage(`شنیدم «${transcript}». اسم یکی از قصه‌ها رو بگو یا روی کارت قصه بزن.`)
    }
    recognition.onerror = () => setVoiceMessage('صدات رو خوب نشنیدم؛ دوباره امتحان کن.')
    recognition.onend = () => setListening(false)
    setVoiceMessage('')
    setListening(true)
    recognition.start()
  }

  if (loading) return <main className="grid min-h-screen place-items-center bg-cyan-50 text-lg font-bold text-teal-800">روبی داره آماده میشه…</main>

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
    <main className="child-world min-h-screen px-4 py-5 sm:px-8 sm:py-7" dir="rtl">
      <header className="mx-auto flex max-w-5xl items-center justify-between">
        <div className="flex items-center gap-3 rounded-full bg-white/85 px-4 py-2 shadow-sm backdrop-blur">
          <span className="text-3xl" aria-hidden="true">🦊</span>
          <strong className="text-xl text-teal-900">روبی</strong>
        </div>
        <button onClick={() => navigate('/parent')} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white/85 px-4 py-2 font-bold text-slate-600 shadow-sm backdrop-blur hover:bg-white">
          <Home size={21} /><span className="hidden sm:inline">پنل والد</span>
        </button>
      </header>

      <section className="mx-auto flex max-w-4xl flex-col items-center pb-12 pt-8 text-center sm:pt-12">
        <button onClick={() => speak(`${child.displayName} جان، بیا یک قصه انتخاب کنیم. می‌تونی چراغ کوچولوی شب، رنگ‌های قاطی‌پاطی، یا بادبادک دوستی رو انتخاب کنی.`)} className="grid size-24 place-items-center rounded-[2rem] bg-white text-5xl shadow-xl shadow-cyan-900/10 transition hover:-translate-y-1" aria-label="شنیدن معرفی قصه">
          {speaking ? <Volume2 className="animate-pulse text-teal-600" size={40} /> : '🦊'}
        </button>
        <p className="mt-5 text-lg font-bold text-teal-700">{child.displayName} جان</p>
        <h1 className="mt-2 text-3xl font-black leading-relaxed text-slate-900 sm:text-5xl">کدوم قصه رو انتخاب می‌کنی؟</h1>
        <p className="mt-3 text-base leading-8 text-slate-600 sm:text-lg">روی قصه بزن، یا اسمش رو به روبی بگو.</p>

        <div className="mt-8 grid w-full gap-5 lg:grid-cols-3">
          {stories.map((story) => {
            const selected = selectedStoryId === story.id
            return <button key={story.id} onClick={() => chooseStory(story)} aria-pressed={selected} className={`story-card overflow-hidden rounded-[2.25rem] border-2 bg-white text-right shadow-xl transition hover:-translate-y-1 ${selected ? 'border-teal-500 ring-4 ring-teal-500/20' : 'border-white hover:border-amber-300'}`}>
              {story.id === 'fear-of-darkness' ? <div className="story-night relative flex min-h-52 items-center justify-center overflow-hidden p-8"><span className="story-moon" aria-hidden="true">🌙</span><span className="relative z-10 text-8xl drop-shadow-lg" aria-hidden="true">🦊</span><span className="story-lantern relative z-10" aria-hidden="true">🏮</span></div>
                : story.id === 'mixed-colors' ? <div className="relative flex min-h-52 items-center justify-center overflow-hidden bg-gradient-to-br from-amber-200 via-fuchsia-200 to-cyan-200 p-8"><span className="absolute right-8 top-7 text-5xl">🌈</span><span className="relative z-10 text-8xl drop-shadow-lg">🦊</span><span className="absolute bottom-7 left-8 text-6xl">🎨</span></div>
                  : <div className="relative flex min-h-52 items-center justify-center overflow-hidden bg-gradient-to-br from-sky-200 via-emerald-100 to-amber-100 p-8"><span className="absolute right-7 top-6 text-5xl">🐰</span><span className="relative z-10 text-8xl drop-shadow-lg">🦊</span><span className="absolute bottom-6 left-7 text-7xl">🪁</span></div>}
              <div className="p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><span className={`rounded-full px-3 py-1 text-sm font-black ${story.id === 'mixed-colors' ? 'bg-fuchsia-100 text-fuchsia-800' : story.id === 'friendship-kite' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{story.topic}</span><h2 className="mt-3 text-2xl font-black text-slate-900">{story.title}</h2></div></div><p className="mt-3 font-medium leading-8 text-slate-600">{story.description}</p><span className="mt-4 inline-block rounded-full bg-teal-50 px-4 py-2 text-sm font-bold text-teal-700">{story.duration}</span></div>
            </button>
          })}
        </div>

        <button onClick={startListening} disabled={listening} className={`mt-6 inline-flex min-h-20 min-w-64 items-center justify-center gap-3 rounded-[2rem] px-8 text-xl font-black text-white shadow-xl transition hover:-translate-y-1 disabled:cursor-wait sm:min-w-80 ${listening ? 'bg-rose-500 shadow-rose-700/20' : 'bg-teal-600 shadow-teal-800/20 hover:bg-teal-700'}`}>
          <Mic className={listening ? 'animate-pulse' : ''} size={31} />
          {listening ? 'دارم گوش می‌دم…' : 'اسم قصه رو می‌گم'}
        </button>

        {voiceMessage && <p role="status" className="mt-4 max-w-xl rounded-2xl bg-white/80 px-5 py-3 font-bold leading-7 text-slate-600">{voiceMessage}</p>}

        {selectedStoryId && (
          <div className="mt-7 w-full max-w-2xl rounded-[2rem] border border-white bg-white/90 p-6 shadow-xl shadow-cyan-900/10 backdrop-blur">
            <p className="text-xl font-black text-teal-800">عالیه! «{stories.find((item) => item.id === selectedStoryId)?.title}» انتخاب شد 🎉</p>
            <p className="mt-2 font-bold leading-7 text-slate-600">در مرحله بعد، قصه رو اسلایدبه‌اسلاید دنبال می‌کنی.</p>
            <div className="mt-5 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button onClick={() => navigate(storyPath(child.id, selectedStoryId))} className="inline-flex min-h-14 items-center gap-2 rounded-2xl bg-amber-300 px-6 font-black text-amber-950 shadow-lg shadow-amber-700/10 transition hover:-translate-y-1 hover:bg-amber-400">
                قصه رو شروع کن <ArrowRight size={18} className="rotate-180" />
              </button>
              <button onClick={() => { setSelectedStoryId(null); sessionStorage.setItem('ruby-current-session', JSON.stringify({ childId })) }} className="inline-flex min-h-12 items-center gap-2 rounded-full px-4 font-bold text-slate-500 hover:bg-slate-100">
                <RotateCcw size={18} />انتخاب دوباره
              </button>
            </div>
          </div>
        )}

        <button onClick={() => navigate(`/child/${child.id}/mood`)} className="mt-7 font-bold text-slate-500 hover:text-slate-800">برگشت به انتخاب احساس</button>
      </section>
    </main>
  )
}
