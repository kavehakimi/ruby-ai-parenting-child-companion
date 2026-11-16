import { ArrowRight, Check, Home, Keyboard, Mic, RotateCcw, Send, Sparkles, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { authService } from '../lib/auth'
import { childrenService, type ChildProfile } from '../lib/children'
import { getStory, storyPath } from '../lib/stories'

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

export function StoryResponsePage() {
  const { childId = '', storyId = 'fear-of-darkness' } = useParams()
  const navigate = useNavigate()
  const story = getStory(storyId)
  const choices = story.choices
  const question = story.question
  const recognitionRef = useRef<Recognition | null>(null)
  const [child, setChild] = useState<ChildProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedChoice, setSelectedChoice] = useState('')
  const [voiceResponse, setVoiceResponse] = useState('')
  const [textResponse, setTextResponse] = useState('')
  const [listening, setListening] = useState(false)
  const [voiceMessage, setVoiceMessage] = useState('')
  const [saved, setSaved] = useState(false)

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

  const startListening = () => {
    const browserWindow = window as Window & {
      SpeechRecognition?: RecognitionConstructor
      webkitSpeechRecognition?: RecognitionConstructor
    }
    const RecognitionAPI = browserWindow.SpeechRecognition ?? browserWindow.webkitSpeechRecognition
    if (!RecognitionAPI) {
      setVoiceMessage('این مرورگر فعلاً نمی‌تونه صدات رو بشنوه. می‌تونی یک تصویر انتخاب کنی یا پایین بنویسی.')
      return
    }
    const recognition = new RecognitionAPI()
    recognitionRef.current = recognition
    recognition.lang = 'fa-IR'
    recognition.interimResults = false
    recognition.maxAlternatives = 1
    recognition.onresult = (event) => {
      setVoiceResponse(event.results[0][0].transcript.trim())
      setVoiceMessage('آفرین! روبی صدات رو شنید. 🎉')
    }
    recognition.onerror = () => setVoiceMessage('صدات رو خوب نشنیدم؛ دوباره امتحان کن یا از راه‌های دیگه جواب بده.')
    recognition.onend = () => setListening(false)
    setVoiceMessage('دارم گوش می‌دم… هر چی دوست داری بگو.')
    setListening(true)
    recognition.start()
  }

  const stopListening = () => {
    recognitionRef.current?.stop()
    setListening(false)
  }

  const hasResponse = Boolean(selectedChoice || voiceResponse.trim() || textResponse.trim())

  const saveResponse = () => {
    if (!hasResponse) return
    let currentSession: Record<string, unknown> = { childId }
    try { currentSession = JSON.parse(sessionStorage.getItem('ruby-current-session') ?? '{}') } catch { /* keep fallback */ }
    const selected = choices.find((choice) => choice.id === selectedChoice)
    const methods = [selectedChoice && 'choice', voiceResponse.trim() && 'voice', textResponse.trim() && 'text'].filter(Boolean)
    sessionStorage.setItem('ruby-current-session', JSON.stringify({
      ...currentSession,
      childId,
      childResponse: {
        questionId: story.questionId,
        question,
        methods,
        choiceId: selected?.id ?? null,
        choiceLabel: selected?.label ?? null,
        voiceTranscript: voiceResponse.trim() || null,
        writtenText: textResponse.trim() || null,
        recordedAt: new Date().toISOString(),
      },
    }))
    setSaved(true)
  }

  if (loading) return <main className="grid min-h-screen place-items-center bg-cyan-50 text-lg font-bold text-teal-800">روبی داره سؤالش رو آماده می‌کنه…</main>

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

  if (saved) {
    return (
      <main className="response-world grid min-h-screen place-items-center px-5 py-10" dir="rtl">
        <section className="w-full max-w-xl rounded-[2.5rem] bg-white p-7 text-center shadow-2xl sm:p-10">
          <div className="mx-auto grid size-28 place-items-center rounded-full bg-amber-100 text-6xl">🦊</div>
          <Sparkles className="mx-auto mt-5 text-amber-500" size={34} />
          <h1 className="mt-2 text-3xl font-black text-teal-800">جوابت ثبت شد!</h1>
          <p className="mt-3 text-lg font-bold leading-8 text-slate-600">آفرین {child.displayName} جان؛ روبی خیلی دوست داشت نظر تو رو بدونه.</p>
          <div className="mt-7 rounded-2xl bg-cyan-50 p-4 font-bold text-cyan-900">مرحله بعد: بگو الان چه احساسی داری.</div>
          <button onClick={() => navigate(`/child/${child.id}/story/${story.id}/final-mood`)} className="mt-5 min-h-14 w-full rounded-2xl bg-amber-300 px-6 font-black text-amber-950 shadow-lg transition hover:-translate-y-1 hover:bg-amber-200">انتخاب احساس پایانی</button>
        </section>
      </main>
    )
  }

  return (
    <main className="response-world min-h-screen px-4 py-5 sm:px-8 sm:py-7" dir="rtl">
      <header className="mx-auto flex max-w-5xl items-center justify-between">
        <button onClick={() => navigate(storyPath(child.id, story.id))} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white/85 px-4 py-2 font-bold text-slate-600 shadow-sm"><ArrowRight size={21} />قصه</button>
        <div className="flex items-center gap-3 rounded-full bg-white/85 px-4 py-2 shadow-sm"><span className="text-3xl">🦊</span><strong className="text-xl text-teal-900">روبی</strong></div>
        <button onClick={() => navigate('/parent')} className="grid size-12 place-items-center rounded-full bg-white/85 text-slate-600 shadow-sm" aria-label="پنل والد"><Home size={21} /></button>
      </header>

      <section className="mx-auto max-w-3xl pb-14 pt-7 sm:pt-10">
        <div className="rounded-[2.25rem] bg-white p-6 text-center shadow-xl sm:p-9">
          <div className="mx-auto grid size-24 place-items-center rounded-[2rem] bg-amber-100 text-6xl">🦊</div>
          <p className="mt-4 font-black text-teal-700">حالا نوبت توئه، {child.displayName} جان!</p>
          <h1 className="mx-auto mt-2 max-w-2xl text-2xl font-black leading-relaxed text-slate-900 sm:text-3xl">{question}</h1>
          <p className="mt-3 font-bold text-slate-500">هر روشی که دوست داری جواب بده؛ حتی می‌تونی چند روش رو با هم امتحان کنی.</p>
        </div>

        <section className="mt-5 rounded-[2.25rem] bg-white/90 p-5 shadow-lg sm:p-7">
          <h2 className="text-center text-xl font-black text-slate-800">یکی رو انتخاب می‌کنم 👇</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {choices.map((choice) => {
              const active = selectedChoice === choice.id
              return (
                <button key={choice.id} onClick={() => setSelectedChoice(active ? '' : choice.id)} aria-pressed={active} className={`response-choice relative min-h-40 rounded-[1.75rem] border-2 p-4 text-center shadow-sm transition hover:-translate-y-1 ${choice.color} ${active ? 'ring-4 ring-teal-500/30' : ''}`}>
                  {active && <span className="absolute left-3 top-3 grid size-8 place-items-center rounded-full bg-teal-600 text-white"><Check size={19} /></span>}
                  <span className="block text-5xl">{choice.emoji}</span>
                  <span className="mt-3 block text-lg font-black leading-7">{choice.label}</span>
                </button>
              )
            })}
          </div>
        </section>

        <section className="mt-5 rounded-[2.25rem] bg-white/90 p-5 text-center shadow-lg sm:p-7">
          <h2 className="flex items-center justify-center gap-2 text-xl font-black text-slate-800"><Mic className="text-rose-500" />جوابم رو می‌گم</h2>
          <button onClick={listening ? stopListening : startListening} className={`mx-auto mt-4 flex min-h-24 min-w-60 items-center justify-center gap-3 rounded-[2rem] px-7 text-xl font-black text-white shadow-xl transition hover:scale-105 ${listening ? 'bg-rose-500' : 'bg-teal-600'}`}>
            {listening ? <Square fill="currentColor" size={29} /> : <Mic size={32} />}
            {listening ? 'تموم شد' : 'روبی، گوش کن'}
          </button>
          {voiceMessage && <p role="status" className="mt-4 font-bold leading-7 text-slate-600">{voiceMessage}</p>}
          {voiceResponse && (
            <div className="mt-4 rounded-2xl bg-teal-50 p-4 text-right">
              <span className="text-sm font-black text-teal-700">روبی شنید:</span>
              <p className="mt-1 text-lg font-bold leading-8 text-slate-700">«{voiceResponse}»</p>
              <button onClick={() => { setVoiceResponse(''); setVoiceMessage('') }} className="mt-2 inline-flex items-center gap-2 rounded-full px-3 py-2 font-bold text-slate-500 hover:bg-white"><RotateCcw size={17} />دوباره می‌گم</button>
            </div>
          )}
        </section>

        <section className="mt-5 rounded-[2.25rem] bg-white/90 p-5 shadow-lg sm:p-7">
          <h2 className="flex items-center justify-center gap-2 text-xl font-black text-slate-800"><Keyboard className="text-violet-600" />خودم چند کلمه می‌نویسم</h2>
          <div className="relative mt-4">
            <textarea value={textResponse} onChange={(event) => setTextResponse(event.target.value.slice(0, 120))} maxLength={120} rows={4} placeholder="اینجا بنویس… ✏️" className="writing-pad min-h-40 w-full resize-none rounded-[1.75rem] border-2 border-violet-200 px-5 py-3 text-xl font-bold text-slate-800 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-200" />
            <span className="absolute bottom-3 left-4 rounded-full bg-white/90 px-2 py-1 text-xs font-bold text-slate-400">{textResponse.length} / ۱۲۰</span>
          </div>
          <p className="mt-2 text-center text-sm font-bold text-violet-700">غلط نوشتن اشکالی نداره؛ مهم اینه که نظر خودت رو بگی 🌟</p>
        </section>

        <button onClick={saveResponse} disabled={!hasResponse} className="mt-6 inline-flex min-h-16 w-full items-center justify-center gap-3 rounded-[2rem] bg-amber-300 px-7 text-xl font-black text-amber-950 shadow-xl transition hover:-translate-y-1 hover:bg-amber-200 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none">
          <Send size={26} />جوابم رو ثبت کن
        </button>
        {!hasResponse && <p className="mt-3 text-center font-bold text-slate-500">اول با یکی از سه راه بالا جواب بده.</p>}
      </section>
    </main>
  )
}
