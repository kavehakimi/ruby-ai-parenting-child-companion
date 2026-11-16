import { ArrowRight, Bot, HeartHandshake, LoaderCircle, MessageCircleQuestion, Send, ShieldCheck, Sparkles, UserRound } from 'lucide-react'
import { FormEvent, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Brand } from '../components/Brand'
import { authService } from '../lib/auth'
import { mockAiProvider } from '../lib/mockAiProvider'
import { parentGeneralChatService, type ParentGeneralMessage } from '../lib/parentGeneralChat'

const suggestions = [
  'چطور زمان استفاده از موبایل رو مدیریت کنم؟',
  'وقتی کودکم عصبانی می‌شه چطور رفتار کنم؟',
  'برای داشتن برنامه خواب منظم چی کار کنم؟',
  'چطور اعتمادبه‌نفس کودکم رو بیشتر کنم؟',
  'برای ترس و نگرانی کودک چه کارهایی مناسبه؟',
  'چطور کودک رو به انجام تکالیف مدرسه تشویق کنم؟',
]

export function ParentGeneralChatPage() {
  const navigate = useNavigate()
  const [messages, setMessages] = useState<ParentGeneralMessage[]>([])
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
      const result = await parentGeneralChatService.list()
      if (!active) return
      setMessages(result.data)
      setError(result.error ?? '')
      setLoading(false)
    }
    load()
    return () => { active = false }
  }, [navigate])

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, sending])

  const send = async (event: FormEvent) => {
    event.preventDefault()
    const text = question.trim()
    if (!text || sending) return
    setSending(true)
    setError('')
    const optimistic: ParentGeneralMessage = { id: `pending-${Date.now()}`, role: 'parent', content: text, provider: 'parent', createdAt: new Date().toISOString() }
    setMessages((current) => [...current, optimistic])
    setQuestion('')
    const answer = await mockAiProvider.adviseParentGenerally(text)
    const saved = await parentGeneralChatService.saveExchange(text, answer)
    if (saved.data) setMessages((current) => [...current.filter((item) => item.id !== optimistic.id), ...saved.data!])
    else {
      setMessages((current) => current.filter((item) => item.id !== optimistic.id))
      setQuestion(text)
      setError(saved.error ?? 'ارسال پیام ممکن نشد.')
    }
    setSending(false)
  }

  if (loading) return <main className="grid min-h-screen place-items-center bg-slate-50 font-bold text-teal-800">در حال آماده‌کردن مشاور والدین…</main>

  return <main className="min-h-screen bg-slate-50" dir="rtl">
    <header className="border-b border-slate-200 bg-white px-4 py-4 sm:px-8"><div className="mx-auto flex max-w-5xl items-center justify-between"><Brand compact /><button onClick={() => navigate('/parent')} className="inline-flex items-center gap-2 rounded-xl px-4 py-2 font-bold text-slate-600 hover:bg-slate-100"><ArrowRight size={19} />پنل والد</button></div></header>
    <section className="mx-auto max-w-4xl px-4 py-6 sm:px-8 sm:py-10">
      <div className="rounded-[2rem] bg-gradient-to-l from-violet-800 via-violet-700 to-fuchsia-600 p-6 text-white shadow-xl sm:p-8">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-sm font-black"><Sparkles size={16} />مشاور عمومی با Mock AI</span>
        <h1 className="mt-4 flex items-center gap-3 text-2xl font-black sm:text-3xl"><HeartHandshake />گفت‌وگوی والد با روبی</h1>
        <p className="mt-3 max-w-2xl leading-8 text-violet-50">اینجا می‌تونی مستقل از پروفایل‌ها و جلسه‌های کودک، درباره چالش‌های روزمره فرزندپروری سؤال بپرسی.</p>
      </div>

      <div className="mt-5 rounded-[2rem] border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="space-y-4" aria-live="polite">
          {messages.length === 0 && <div className="flex gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-violet-100 text-violet-700"><Bot size={21} /></span><div className="max-w-[86%] rounded-3xl rounded-tr-md bg-violet-50 p-4 font-medium leading-8 text-slate-700">سلام! درباره خواب، احساسات، رفتار، مدرسه، بازی یا هر مسئله روزمره‌ای که در فرزندپروری ذهنت رو مشغول کرده بپرس. اگر سن کودک و یک مثال کوتاه هم بگی، راهنمایی کاربردی‌تری می‌دم.</div></div>}
          {messages.map((message) => <div key={message.id} className={`flex gap-3 ${message.role === 'parent' ? 'flex-row-reverse' : ''}`}>
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${message.role === 'parent' ? 'bg-cyan-100 text-cyan-700' : 'bg-violet-100 text-violet-700'}`}>{message.role === 'parent' ? <UserRound size={20} /> : <Bot size={21} />}</span>
            <div className={`max-w-[86%] whitespace-pre-line rounded-3xl p-4 font-medium leading-8 ${message.role === 'parent' ? 'rounded-tl-md bg-cyan-700 text-white' : 'rounded-tr-md bg-violet-50 text-slate-700'}`}>{message.content}</div>
          </div>)}
          {sending && <div className="flex items-center gap-3 text-sm font-bold text-violet-700"><LoaderCircle className="animate-spin" size={21} />روبی داره یک پیشنهاد عمومی آماده می‌کنه…</div>}
          <div ref={endRef} />
        </div>

        <div className="mt-6"><p className="mb-3 flex items-center gap-2 text-sm font-black text-slate-600"><MessageCircleQuestion size={18} />سؤال‌های پیشنهادی</p><div className="flex flex-wrap gap-2">{suggestions.map((item) => <button key={item} type="button" disabled={sending} onClick={() => setQuestion(item)} className="rounded-full border border-violet-200 bg-violet-50 px-3 py-2 text-sm font-bold text-violet-900 transition hover:border-violet-400 disabled:opacity-50">{item}</button>)}</div></div>
        {error && <p className="mt-4 rounded-xl bg-rose-100 p-3 text-sm font-bold text-rose-800">{error}</p>}
        <form onSubmit={send} className="mt-5">
          <label htmlFor="general-parent-question" className="font-black text-slate-800">سؤال خودت رو بنویس</label>
          <textarea id="general-parent-question" value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={1000} rows={3} placeholder="مثلاً کودک ۷ ساله‌ام موقع کنارگذاشتن موبایل عصبانی می‌شه؛ چی کار کنم؟" className="mt-2 w-full resize-y rounded-2xl border-2 border-slate-200 bg-slate-50 p-4 font-medium leading-7 outline-none transition focus:border-violet-500 focus:bg-white" />
          <div className="mt-2 flex items-center justify-between gap-3"><span className="text-xs font-bold text-slate-400">{question.length.toLocaleString('fa-IR')} / ۱۰۰۰</span><button type="submit" disabled={!question.trim() || sending} className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-violet-700 px-6 font-black text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"><Send size={19} />ارسال</button></div>
        </form>
      </div>

      <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium leading-7 text-amber-900"><ShieldCheck className="mt-1 shrink-0" size={19} /><p>پاسخ‌ها توسط Mock AI Provider و قواعد ثابت MVP ساخته می‌شن؛ تشخیص روان‌شناختی یا پزشکی نیستن و جای متخصص رو نمی‌گیرن. اطلاعات هویتی یا خیلی حساس وارد نکن.</p></div>
    </section>
  </main>
}
