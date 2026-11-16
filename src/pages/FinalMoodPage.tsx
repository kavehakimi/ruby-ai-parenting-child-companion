import { ArrowRight, Check, Home, Mic, RotateCcw, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { authService } from '../lib/auth'
import { childrenService, type ChildProfile } from '../lib/children'
import { storySessionsService } from '../lib/storySessions'
import { mockAiProvider } from '../lib/mockAiProvider'
import { memorySuggestionsService } from '../lib/memorySuggestions'
import { getStory } from '../lib/stories'

type MoodId = 'happy' | 'calm' | 'okay' | 'sad' | 'worried'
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

const moods: { id: MoodId; label: string; emoji: string; color: string; words: string[] }[] = [
  { id: 'happy', label: 'خیلی خوب', emoji: '😄', color: 'border-amber-300 bg-amber-50 text-amber-900', words: ['خیلی خوب', 'عالی', 'خوشحال', 'شاد'] },
  { id: 'calm', label: 'آروم', emoji: '🙂', color: 'border-emerald-300 bg-emerald-50 text-emerald-900', words: ['آروم', 'آرام', 'خوبم', 'حالم خوبه'] },
  { id: 'okay', label: 'معمولی', emoji: '😐', color: 'border-sky-300 bg-sky-50 text-sky-900', words: ['معمولی', 'بد نیست', 'نمی‌دونم', 'نمیدونم'] },
  { id: 'sad', label: 'ناراحت', emoji: '😔', color: 'border-indigo-300 bg-indigo-50 text-indigo-900', words: ['ناراحت', 'غمگین', 'دلم گرفته'] },
  { id: 'worried', label: 'نگران', emoji: '😟', color: 'border-rose-300 bg-rose-50 text-rose-900', words: ['نگران', 'ترسیده', 'می‌ترسم', 'میترسم', 'ترس دارم'] },
]

const finalMoodResponse = (mood: MoodId, childName: string) => {
  const responses: Record<MoodId, string> = {
    happy: `${childName} جان، خیلی خوشحالم که الان حالت خیلی خوبه!`,
    calm: `${childName} جان، خیلی خوشحالم که الان آرومی.`,
    okay: `${childName} جان، ممنون که گفتی حالت معمولیه؛ من همیشه به حرف‌هات گوش می‌دم.`,
    sad: `${childName} جان، می‌بینم که الان ناراحتی. من کنارت هستم و می‌تونیم آروم‌آروم درباره‌ش حرف بزنیم.`,
    worried: `${childName} جان، می‌بینم که الان نگرانی. من کنارت هستم و با هم آروم‌آروم پیش می‌ریم.`,
  }
  return responses[mood]
}

export function FinalMoodPage() {
  const { childId = '', storyId = 'fear-of-darkness' } = useParams()
  const navigate = useNavigate()
  const story = getStory(storyId)
  const recognitionRef = useRef<Recognition | null>(null)
  const [child, setChild] = useState<ChildProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedMood, setSelectedMood] = useState<MoodId | null>(null)
  const [listening, setListening] = useState(false)
  const [voiceMessage, setVoiceMessage] = useState('')
  const [completed, setCompleted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savingStep, setSavingStep] = useState<'summary' | 'session' | 'memory'>('summary')
  const [saveError, setSaveError] = useState('')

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
    }
  }, [childId, navigate])

  const chooseMood = (mood: (typeof moods)[number], via: 'card' | 'voice' = 'card') => {
    setSelectedMood(mood.id)
    setVoiceMessage(via === 'voice' && child ? `${finalMoodResponse(mood.id, child.displayName)} درست فهمیدم؟` : '')
  }

  const startListening = () => {
    const browserWindow = window as Window & {
      SpeechRecognition?: RecognitionConstructor
      webkitSpeechRecognition?: RecognitionConstructor
    }
    const RecognitionAPI = browserWindow.SpeechRecognition ?? browserWindow.webkitSpeechRecognition
    if (!RecognitionAPI) {
      setVoiceMessage('این مرورگر فعلاً نمی‌تونه صدات رو بشنوه؛ یکی از شکل‌ها رو انتخاب کن.')
      return
    }
    const recognition = new RecognitionAPI()
    recognitionRef.current = recognition
    recognition.lang = 'fa-IR'
    recognition.interimResults = false
    recognition.maxAlternatives = 1
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript.trim()
      const mood = moods.find((item) => item.words.some((word) => transcript.includes(word)))
      if (mood) chooseMood(mood, 'voice')
      else setVoiceMessage(`شنیدم «${transcript}». یک‌بار دیگه بگو یا یکی از شکل‌ها رو انتخاب کن.`)
    }
    recognition.onerror = () => setVoiceMessage('صدات رو خوب نشنیدم؛ دوباره امتحان کن.')
    recognition.onend = () => setListening(false)
    setVoiceMessage('دارم گوش می‌دم… احساست رو بگو.')
    setListening(true)
    recognition.start()
  }

  const finishStory = async () => {
    const mood = moods.find((item) => item.id === selectedMood)
    if (!mood) return
    setSaving(true)
    setSavingStep('summary')
    setSaveError('')
    let currentSession: Record<string, unknown> = { childId }
    try { currentSession = JSON.parse(sessionStorage.getItem('ruby-current-session') ?? '{}') } catch { /* keep fallback */ }
    const completedAt = new Date().toISOString()
    const sessionBeforeSummary = {
      ...currentSession,
      childId,
      finalMood: mood.id,
      finalMoodLabel: mood.label,
      finalMoodSelectedAt: completedAt,
      storyFlowCompletedAt: completedAt,
    }
    const mockSummary = await mockAiProvider.generate(sessionBeforeSummary)
    const completedSession = { ...sessionBeforeSummary, mockSummary }
    sessionStorage.setItem('ruby-current-session', JSON.stringify(completedSession))

    setSavingStep('session')
    const result = await storySessionsService.save(completedSession)
    if (!result.data) {
      setSaveError(result.error ?? 'ذخیره جلسه ممکن نشد. دوباره امتحان کن.')
      setSaving(false)
      return
    }

    setSavingStep('memory')
    const memorySuggestion = await mockAiProvider.generateMemorySuggestion(completedSession, mockSummary)
    const memoryResult = await memorySuggestionsService.save({
      childId,
      sessionId: result.data.id,
      suggestion: memorySuggestion,
    })
    if (!memoryResult.data) {
      setSaveError(memoryResult.error ?? 'ساخت پیشنهاد حافظه ممکن نشد. دوباره امتحان کن.')
      setSaving(false)
      return
    }
    sessionStorage.setItem('ruby-current-session', JSON.stringify({
      ...completedSession,
      savedSessionId: result.data.id,
      memorySuggestion,
      memorySuggestionId: memoryResult.data.id,
      savedAt: new Date().toISOString(),
    }))
    setSaving(false)
    setCompleted(true)
  }

  if (loading) return <main className="grid min-h-screen place-items-center bg-cyan-50 text-lg font-bold text-teal-800">روبی منتظر احساست می‌مونه…</main>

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

  if (completed && selected) {
    return (
      <main className="response-world grid min-h-screen place-items-center px-5 py-10" dir="rtl">
        <section className="w-full max-w-xl rounded-[2.5rem] bg-white p-7 text-center shadow-2xl sm:p-10">
          <div className="mx-auto grid size-28 place-items-center rounded-full bg-amber-100 text-6xl">🦊</div>
          <Sparkles className="mx-auto mt-5 text-amber-500" size={36} />
          <h1 className="mt-2 text-3xl font-black text-teal-800">آفرین {child.displayName} جان!</h1>
          <p className="mt-3 text-xl font-black leading-9 text-slate-700">قصه‌ی «{story.title}» تموم شد.</p>
          <div className={`mx-auto mt-6 max-w-sm rounded-[2rem] border-2 p-5 ${selected.color}`}>
            <span className="text-6xl">{selected.emoji}</span>
            <p className="mt-3 text-lg font-black leading-8">{finalMoodResponse(selected.id, child.displayName)}</p>
          </div>
          <p className="mt-5 font-bold leading-8 text-slate-500">ممنون که قصه رو شنیدی و احساست رو به روبی گفتی.</p>
          <button onClick={() => navigate(`/child/${child.id}`)} className="mt-6 min-h-16 w-full rounded-2xl bg-teal-600 px-6 text-lg font-black text-white shadow-lg transition hover:-translate-y-1 hover:bg-teal-700">برگشت به خانه روبی</button>
        </section>
      </main>
    )
  }

  return (
    <main className="response-world min-h-screen px-4 py-5 sm:px-8 sm:py-7" dir="rtl">
      <header className="mx-auto flex max-w-5xl items-center justify-between">
        <button onClick={() => navigate(`/child/${child.id}/story/${story.id}/response`)} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white/85 px-4 py-2 font-bold text-slate-600 shadow-sm"><ArrowRight size={21} />پاسخ من</button>
        <div className="flex items-center gap-3 rounded-full bg-white/85 px-4 py-2 shadow-sm"><span className="text-3xl">🦊</span><strong className="text-xl text-teal-900">روبی</strong></div>
        <button onClick={() => navigate('/parent')} className="grid size-12 place-items-center rounded-full bg-white/85 text-slate-600 shadow-sm" aria-label="پنل والد"><Home size={21} /></button>
      </header>

      <section className="mx-auto flex max-w-5xl flex-col items-center pb-14 pt-8 text-center sm:pt-12">
        <div className="grid size-24 place-items-center rounded-[2rem] bg-white text-6xl shadow-xl">🦊</div>
        <p className="mt-5 text-lg font-black text-teal-700">آخرین سؤال روبی</p>
        <h1 className="mt-2 text-3xl font-black leading-relaxed text-slate-900 sm:text-5xl">حالا که قصه تموم شد، چه حسی داری؟</h1>
        <p className="mt-3 text-base font-bold leading-8 text-slate-600 sm:text-lg">روی شکلی که شبیه حالته بزن، یا احساست رو به روبی بگو.</p>

        <div className="mt-7 grid w-full grid-cols-2 gap-3 sm:grid-cols-5 sm:gap-4">
          {moods.map((mood) => {
            const active = selectedMood === mood.id
            return (
              <button key={mood.id} onClick={() => chooseMood(mood)} aria-pressed={active} className={`mood-card relative min-h-36 rounded-[2rem] border-2 p-4 shadow-sm transition hover:-translate-y-1 ${mood.color} ${active ? 'scale-[1.03] ring-4 ring-teal-500/30' : ''}`}>
                {active && <span className="absolute left-3 top-3 grid size-8 place-items-center rounded-full bg-teal-600 text-white"><Check size={19} /></span>}
                <span className="block text-5xl sm:text-6xl">{mood.emoji}</span>
                <strong className="mt-3 block text-lg sm:text-xl">{mood.label}</strong>
              </button>
            )
          })}
        </div>

        <button onClick={startListening} disabled={listening} className={`mt-7 inline-flex min-h-20 min-w-64 items-center justify-center gap-3 rounded-[2rem] px-8 text-xl font-black text-white shadow-xl transition hover:-translate-y-1 disabled:cursor-wait sm:min-w-80 ${listening ? 'bg-rose-500' : 'bg-teal-600 hover:bg-teal-700'}`}>
          <Mic className={listening ? 'animate-pulse' : ''} size={31} />
          {listening ? 'دارم گوش می‌دم…' : 'احساسم رو می‌گم'}
        </button>

        {voiceMessage && <p role="status" className="mt-4 max-w-xl rounded-2xl bg-white/80 px-5 py-3 font-bold leading-7 text-slate-600">{voiceMessage}</p>}

        {selected && (
          <div className="mt-7 w-full max-w-xl rounded-[2rem] bg-white/90 p-6 shadow-xl">
            <div className="flex items-center gap-4 text-right">
              <span className="relative grid size-16 shrink-0 place-items-center rounded-2xl bg-amber-100 text-4xl" aria-hidden="true">
                🦊
                <span className="absolute -bottom-2 -left-2 text-3xl">{selected.emoji}</span>
              </span>
              <p className="text-xl font-black leading-9 text-slate-900">{finalMoodResponse(selected.id, child.displayName)}</p>
            </div>
            <button onClick={() => { setSelectedMood(null); setVoiceMessage('') }} className="mt-3 inline-flex items-center gap-2 rounded-full px-4 py-2 font-bold text-slate-500 hover:bg-slate-100"><RotateCcw size={18} />انتخاب دوباره</button>
            <button onClick={finishStory} disabled={saving} className="mt-4 min-h-16 w-full rounded-2xl bg-amber-300 px-6 text-lg font-black text-amber-950 shadow-lg transition hover:-translate-y-1 hover:bg-amber-200 disabled:cursor-wait disabled:bg-slate-200 disabled:text-slate-500">{saving ? savingStep === 'summary' ? 'روبی داره جلسه رو جمع‌بندی می‌کنه…' : savingStep === 'memory' ? 'روبی داره یک نکته برای والد آماده می‌کنه…' : 'دارم جلسه رو ذخیره می‌کنم…' : 'ثبت احساسم و پایان قصه'}</button>
            {saveError && <p role="alert" className="mt-3 rounded-2xl bg-rose-50 px-4 py-3 font-bold leading-7 text-rose-700">{saveError}</p>}
          </div>
        )}
      </section>
    </main>
  )
}
