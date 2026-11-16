import { Home, Mic, RotateCcw, Volume2 } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { authService } from '../lib/auth'
import { childrenService, type ChildProfile } from '../lib/children'

type MoodId = 'happy' | 'calm' | 'okay' | 'sad' | 'worried'

type SpeechResultEvent = {
  results: { 0: { 0: { transcript: string } } }
}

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

const moods: { id: MoodId; label: string; emoji: string; color: string; words: string[] }[] = [
  { id: 'happy', label: 'خیلی خوب', emoji: '😄', color: 'border-amber-300 bg-amber-50 text-amber-900', words: ['خیلی خوب', 'عالی', 'خوشحال', 'شاد'] },
  { id: 'calm', label: 'آروم', emoji: '🙂', color: 'border-emerald-300 bg-emerald-50 text-emerald-900', words: ['آروم', 'آرام', 'خوبم', 'حالم خوبه'] },
  { id: 'okay', label: 'معمولی', emoji: '😐', color: 'border-sky-300 bg-sky-50 text-sky-900', words: ['معمولی', 'بد نیست', 'نمی‌دونم', 'نمیدونم'] },
  { id: 'sad', label: 'ناراحت', emoji: '😔', color: 'border-indigo-300 bg-indigo-50 text-indigo-900', words: ['ناراحت', 'غمگین', 'دلم گرفته'] },
  { id: 'worried', label: 'نگران', emoji: '😟', color: 'border-rose-300 bg-rose-50 text-rose-900', words: ['نگران', 'ترسیده', 'می‌ترسم', 'میترسم', 'ترس دارم'] },
]

const voiceRates = { calm: 0.82, cheerful: 0.96, storyteller: 0.88 } as const

const findMoodFromSpeech = (transcript: string) =>
  moods.find((mood) => mood.words.some((word) => transcript.includes(word)))

const moodResponse = (mood: MoodId, childName: string) => {
  const responses: Record<MoodId, string> = {
    happy: `${childName} جون، خیلی خوشحالم که حالت خیلی خوبه!`,
    calm: `${childName} جون، چه خوب که آرومی؛ منم از بودن کنارت خوشحالم.`,
    okay: `${childName} جون، می‌فهمم؛ بعضی وقت‌ها حالمون معمولیه. بیا با هم یه قصه قشنگ شروع کنیم.`,
    sad: `${childName} جون، می‌بینم که ناراحتی. من کنارت هستم و با هم سعی می‌کنیم حالت بهتر بشه.`,
    worried: `${childName} جون، می‌بینم که نگرانی. من کنارت هستم و با هم آروم‌آروم پیش می‌ریم.`,
  }
  return responses[mood]
}

export function InitialMoodPage() {
  const { childId = '' } = useParams()
  const navigate = useNavigate()
  const recognitionRef = useRef<Recognition | null>(null)
  const [child, setChild] = useState<ChildProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedMood, setSelectedMood] = useState<MoodId | null>(null)
  const [listening, setListening] = useState(false)
  const [speaking, setSpeaking] = useState(false)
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

  const chooseMood = (mood: (typeof moods)[number]) => {
    if (!child) return
    setSelectedMood(mood.id)
    setVoiceMessage('')
    sessionStorage.setItem('ruby-current-session', JSON.stringify({
      clientSessionId: crypto.randomUUID(),
      childId,
      initialMood: mood.id,
      initialMoodLabel: mood.label,
      selectedAt: new Date().toISOString(),
    }))
    speak(moodResponse(mood.id, child.displayName))
  }

  const startListening = () => {
    const browserWindow = window as Window & {
      SpeechRecognition?: RecognitionConstructor
      webkitSpeechRecognition?: RecognitionConstructor
    }
    const RecognitionAPI = browserWindow.SpeechRecognition ?? browserWindow.webkitSpeechRecognition
    if (!RecognitionAPI) {
      setVoiceMessage('این مرورگر شنیدن صدا رو پشتیبانی نمی‌کنه؛ یکی از شکل‌ها رو انتخاب کن.')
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
      const mood = findMoodFromSpeech(transcript)
      if (mood) chooseMood(mood)
      else setVoiceMessage(`شنیدم «${transcript}». یک‌بار دیگه بگو یا یکی از شکل‌ها رو انتخاب کن.`)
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

  const selected = moods.find((mood) => mood.id === selectedMood)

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

      <section className="mx-auto flex max-w-5xl flex-col items-center pb-12 pt-8 text-center sm:pt-12">
        <button onClick={() => speak(`${child.displayName} جان، الان چه حسی داری؟ می‌تونی یکی از شکل‌ها رو انتخاب کنی، یا روی میکروفن بزنی و احساست رو بهم بگی.`)} className="grid size-24 place-items-center rounded-[2rem] bg-white text-5xl shadow-xl shadow-cyan-900/10 transition hover:-translate-y-1" aria-label="شنیدن سؤال روبی">
          {speaking ? <Volume2 className="animate-pulse text-teal-600" size={40} /> : '🦊'}
        </button>
        <p className="mt-5 text-lg font-bold text-teal-700">{child.displayName} جان</p>
        <h1 className="mt-2 text-3xl font-black leading-relaxed text-slate-900 sm:text-5xl">الان چه حسی داری؟</h1>
        <p className="mt-3 text-base leading-8 text-slate-600 sm:text-lg">روی شکلی که شبیه حالته بزن، یا احساست رو به روبی بگو.</p>

        <div className="mt-7 grid w-full grid-cols-2 gap-3 sm:grid-cols-5 sm:gap-4">
          {moods.map((mood) => (
            <button key={mood.id} onClick={() => chooseMood(mood)} aria-pressed={selectedMood === mood.id} className={`mood-card min-h-36 rounded-[2rem] border-2 p-4 shadow-sm transition hover:-translate-y-1 ${mood.color} ${selectedMood === mood.id ? 'ring-4 ring-teal-500/30 scale-[1.03]' : ''}`}>
              <span className="block text-5xl sm:text-6xl" aria-hidden="true">{mood.emoji}</span>
              <strong className="mt-3 block text-lg sm:text-xl">{mood.label}</strong>
            </button>
          ))}
        </div>

        <button onClick={startListening} disabled={listening} className={`mt-7 inline-flex min-h-20 min-w-64 items-center justify-center gap-3 rounded-[2rem] px-8 text-xl font-black text-white shadow-xl transition hover:-translate-y-1 disabled:cursor-wait sm:min-w-80 ${listening ? 'bg-rose-500 shadow-rose-700/20' : 'bg-teal-600 shadow-teal-800/20 hover:bg-teal-700'}`}>
          <Mic className={listening ? 'animate-pulse' : ''} size={31} />
          {listening ? 'دارم گوش می‌دم…' : 'احساسم رو می‌گم'}
        </button>

        {voiceMessage && <p role="status" className="mt-4 max-w-xl rounded-2xl bg-white/80 px-5 py-3 font-bold leading-7 text-slate-600">{voiceMessage}</p>}

        {selected && (
          <div className="mt-7 w-full max-w-xl rounded-[2rem] border border-white bg-white/85 p-6 shadow-xl shadow-cyan-900/10 backdrop-blur">
            <div className="flex items-center gap-4 text-right">
              <span className="relative grid size-20 shrink-0 place-items-center rounded-[1.6rem] bg-amber-100 text-5xl shadow-sm" aria-label="روبی، روباه همراه کودک">
                🦊
                <span className="absolute -bottom-2 -left-2 grid size-9 place-items-center rounded-full border-2 border-white bg-white text-xl shadow-sm" aria-hidden="true">{selected.emoji}</span>
              </span>
              <p className="text-lg font-black leading-9 text-slate-900 sm:text-xl">{moodResponse(selected.id, child.displayName)}</p>
            </div>
            <button onClick={() => { setSelectedMood(null); sessionStorage.removeItem('ruby-current-session') }} className="mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 font-bold text-slate-500 hover:bg-slate-100"><RotateCcw size={18} />انتخاب دوباره</button>
            <button
              onClick={() => navigate(`/child/${child.id}/stories`)}
              className="mt-4 min-h-16 w-full rounded-2xl bg-amber-300 px-6 py-3 text-lg font-black text-amber-950 shadow-lg shadow-amber-700/10 transition hover:-translate-y-1 hover:bg-amber-400"
            >
              بریم قصه انتخاب کنیم
            </button>
          </div>
        )}
      </section>
    </main>
  )
}
