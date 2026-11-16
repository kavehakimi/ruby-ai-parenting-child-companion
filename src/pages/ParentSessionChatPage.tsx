import { ArrowRight, Bot, LoaderCircle, MessageCircle, Send, ShieldCheck, Sparkles, UserRound } from 'lucide-react'
import { FormEvent, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Brand } from '../components/Brand'
import { authService } from '../lib/auth'
import { childrenService, type ChildProfile } from '../lib/children'
import { mockAiProvider, type ParentAdviceContext } from '../lib/mockAiProvider'
import { parentSessionChatService, type ParentSessionMessage } from '../lib/parentSessionChat'
import { storySessionsService, type StorySession } from '../lib/storySessions'

const moodLabels: Record<string, string> = { happy: 'خیلی خوب', calm: 'آروم', okay: 'معمولی', sad: 'ناراحت', worried: 'نگران' }
const suggestions = [
  'چطور درباره این جلسه با کودکم صحبت کنم؟',
  'تغییر احساسش چه برداشتی داره؟',
  'برای ترس از تاریکی چه تمرینی پیشنهاد می‌کنی؟',
]

const childResponseText = (session: StorySession) => {
  const response = session.childResponse
  return [response.voiceTranscript, response.writtenText, response.choiceLabel].find((item) => typeof item === 'string' && item.trim()) as string | undefined
    ?? 'کودک پاسخ خودش را در جلسه ثبت کرده است.'
}

export function ParentSessionChatPage() {
  const { sessionId = '' } = useParams()
  const navigate = useNavigate()
  const [session, setSession] = useState<StorySession | null>(null)
  const [child, setChild] = useState<ChildProfile | null>(null)
  const [messages, setMessages] = useState<ParentSessionMessage[]>([])
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let active = true
    const load = async () => {
      const user = await authService.getCurrentUser()
      if (!user) return navigate('/', { replace: true })
      const sessionResult = await storySessionsService.getById(sessionId)
      if (!active) return
      if (!sessionResult.data) { setError(sessionResult.error ?? 'جلسه پیدا نشد.'); setLoading(false); return }
      const [childResult, messagesResult] = await Promise.all([
        childrenService.getById(sessionResult.data.childId),
        parentSessionChatService.list(sessionResult.data.id),
      ])
      if (!active) return
      if (!childResult.data) setError(childResult.error ?? 'پروفایل کودک پیدا نشد.')
      else {
        setSession(sessionResult.data)
        setChild(childResult.data)
        setMessages(messagesResult.data)
        if (messagesResult.error) setError(messagesResult.error)
      }
      setLoading(false)
    }
    load()
    return () => { active = false }
  }, [navigate, sessionId])

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, sending])

  const send = async (event: FormEvent) => {
    event.preventDefault()
    const text = question.trim()
    if (!text || !session || !child || sending) return
    setSending(true)
    setError('')
    const optimistic: ParentSessionMessage = { id: `pending-${Date.now()}`, role: 'parent', content: text, provider: 'parent', createdAt: new Date().toISOString() }
    setMessages((current) => [...current, optimistic])
    setQuestion('')

    const context: ParentAdviceContext = {
      childName: child.displayName,
      storyTitle: session.storyTitle,
      initialMood: session.initialMood,
      finalMood: session.finalMood,
      childResponse: childResponseText(session),
      summaryOverview: session.mockSummary.overview ?? '',
      parentGuidance: session.mockSummary.parentGuidance ?? '',
    }
    const answer = await mockAiProvider.adviseParent(text, context)
    const saved = await parentSessionChatService.saveExchange({ sessionId: session.id, childId: session.childId, parentText: text, assistantText: answer })
    if (saved.data) setMessages((current) => [...current.filter((item) => item.id !== optimistic.id), ...saved.data!])
    else {
      setMessages((current) => current.filter((item) => item.id !== optimistic.id))
      setQuestion(text)
      setError(saved.error ?? 'ارسال پیام ممکن نشد.')
    }
    setSending(false)
  }

  if (loading) return <main className="grid min-h-screen place-items-center bg-slate-50 font-bold text-teal-800">در حال آماده‌کردن گفت‌وگو…</main>
  if (!session || !child) return <main className="grid min-h-screen place-items-center bg-slate-50 px-5" dir="rtl"><div className="max-w-md rounded-3xl bg-white p-8 text-center shadow-xl"><p className="font-bold text-rose-700">{error || 'جلسه پیدا نشد.'}</p><button onClick={() => navigate('/parent')} className="mt-5 rounded-2xl bg-teal-700 px-6 py-3 font-black text-white">برگشت به پنل والد</button></div></main>

  return <main className="min-h-screen bg-slate-50" dir="rtl">
    <header className="border-b border-slate-200 bg-white px-4 py-4 sm:px-8"><div className="mx-auto flex max-w-5xl items-center justify-between"><Brand compact /><button onClick={() => navigate(`/parent/sessions/${session.id}`)} className="inline-flex items-center gap-2 rounded-xl px-4 py-2 font-bold text-slate-600 hover:bg-slate-100"><ArrowRight size={19} />خلاصه جلسه</button></div></header>
    <section className="mx-auto max-w-4xl px-4 py-6 sm:px-8 sm:py-10">
      <div className="rounded-[2rem] bg-gradient-to-l from-teal-800 to-cyan-600 p-6 text-white shadow-xl sm:p-8">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-sm font-black"><Sparkles size={16} />مشاور جلسه با Mock AI</span>
        <h1 className="mt-4 text-2xl font-black sm:text-3xl">گفت‌وگو درباره جلسه {child.displayName}</h1>
        <p className="mt-3 leading-7 text-teal-50">قصه «{session.storyTitle}» · احساس {moodLabels[session.initialMood]} ← {moodLabels[session.finalMood]}</p>
      </div>

      <div className="mt-5 rounded-[2rem] border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="space-y-4" aria-live="polite">
          {messages.length === 0 && <div className="flex gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-teal-100 text-teal-700"><Bot size={21} /></span><div className="max-w-[86%] rounded-3xl rounded-tr-md bg-teal-50 p-4 font-medium leading-8 text-slate-700">سلام! من اطلاعات همین جلسه رو می‌بینم و می‌تونم برای گفت‌وگو و پیگیری در خانه پیشنهادهای ساده بدم. درباره این جلسه چی می‌خوای بدونی؟</div></div>}
          {messages.map((message) => <div key={message.id} className={`flex gap-3 ${message.role === 'parent' ? 'flex-row-reverse' : ''}`}>
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${message.role === 'parent' ? 'bg-violet-100 text-violet-700' : 'bg-teal-100 text-teal-700'}`}>{message.role === 'parent' ? <UserRound size={20} /> : <Bot size={21} />}</span>
            <div className={`max-w-[86%] whitespace-pre-line rounded-3xl p-4 font-medium leading-8 ${message.role === 'parent' ? 'rounded-tl-md bg-violet-600 text-white' : 'rounded-tr-md bg-teal-50 text-slate-700'}`}>{message.content}</div>
          </div>)}
          {sending && <div className="flex items-center gap-3 text-sm font-bold text-teal-700"><LoaderCircle className="animate-spin" size={21} />روبی داره پاسخ رو بر اساس همین جلسه آماده می‌کنه…</div>}
          <div ref={endRef} />
        </div>

        <div className="mt-6 flex flex-wrap gap-2">{suggestions.map((item) => <button key={item} type="button" disabled={sending} onClick={() => setQuestion(item)} className="rounded-full border border-cyan-200 bg-cyan-50 px-3 py-2 text-sm font-bold text-cyan-900 transition hover:border-cyan-400 disabled:opacity-50">{item}</button>)}</div>
        {error && <p className="mt-4 rounded-xl bg-rose-100 p-3 text-sm font-bold text-rose-800">{error}</p>}
        <form onSubmit={send} className="mt-4">
          <label htmlFor="session-chat-question" className="font-black text-slate-800">سؤالت درباره همین جلسه</label>
          <textarea id="session-chat-question" value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={1000} rows={3} placeholder="مثلاً چطور درباره ترس از تاریکی باهاش حرف بزنم؟" className="mt-2 w-full resize-y rounded-2xl border-2 border-slate-200 bg-slate-50 p-4 font-medium leading-7 outline-none transition focus:border-cyan-500 focus:bg-white" />
          <div className="mt-2 flex items-center justify-between gap-3"><span className="text-xs font-bold text-slate-400">{question.length.toLocaleString('fa-IR')} / ۱۰۰۰</span><button type="submit" disabled={!question.trim() || sending} className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-teal-700 px-6 font-black text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"><Send size={19} />ارسال</button></div>
        </form>
      </div>

      <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium leading-7 text-amber-900"><ShieldCheck className="mt-1 shrink-0" size={19} /><p>پاسخ‌ها توسط Mock AI Provider و قواعد ثابت MVP ساخته می‌شن؛ تشخیص روان‌شناختی نیستن و جای روان‌شناس کودک رو نمی‌گیرن. اگر نگرانی شدید یا مداومه، از متخصص کمک بگیر.</p></div>
    </section>
  </main>
}
