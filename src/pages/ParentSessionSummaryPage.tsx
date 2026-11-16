import { ArrowLeft, ArrowRight, Baby, BookOpen, Brain, CalendarDays, Check, CheckCircle2, Info, Lightbulb, LoaderCircle, MessageCircle, Save, ShieldCheck, Sparkles, ThumbsDown, ThumbsUp, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Brand } from '../components/Brand'
import { authService } from '../lib/auth'
import { childrenService, type ChildProfile } from '../lib/children'
import { storySessionsService, type StorySession } from '../lib/storySessions'
import { memorySuggestionsService, type MemorySuggestion, type MemorySuggestionStatus } from '../lib/memorySuggestions'
import { mockAiProvider, type MockSessionSummary } from '../lib/mockAiProvider'
import { parentFeedbackService, type FeedbackRating, type ParentFeedback } from '../lib/parentFeedback'

const moodMeta = {
  happy: { emoji: '😄', label: 'خیلی خوب', color: 'bg-amber-50 text-amber-800 border-amber-200' },
  calm: { emoji: '🙂', label: 'آروم', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  okay: { emoji: '😐', label: 'معمولی', color: 'bg-sky-50 text-sky-800 border-sky-200' },
  sad: { emoji: '😔', label: 'ناراحت', color: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  worried: { emoji: '😟', label: 'نگران', color: 'bg-rose-50 text-rose-800 border-rose-200' },
}

const formatDate = (value: string) => new Intl.DateTimeFormat('fa-IR', {
  dateStyle: 'long',
  timeStyle: 'short',
}).format(new Date(value))

export function ParentSessionSummaryPage() {
  const { sessionId = '' } = useParams()
  const navigate = useNavigate()
  const [session, setSession] = useState<StorySession | null>(null)
  const [child, setChild] = useState<ChildProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [memorySuggestion, setMemorySuggestion] = useState<MemorySuggestion | null>(null)
  const [reviewing, setReviewing] = useState<MemorySuggestionStatus | null>(null)
  const [reviewError, setReviewError] = useState('')
  const [feedback, setFeedback] = useState<ParentFeedback | null>(null)
  const [feedbackRating, setFeedbackRating] = useState<FeedbackRating | null>(null)
  const [feedbackComment, setFeedbackComment] = useState('')
  const [savingFeedback, setSavingFeedback] = useState(false)
  const [feedbackError, setFeedbackError] = useState('')
  const [feedbackSaved, setFeedbackSaved] = useState(false)

  useEffect(() => {
    let active = true
    const load = async () => {
      const user = await authService.getCurrentUser()
      if (!user) return navigate('/', { replace: true })
      const sessionResult = await storySessionsService.getById(sessionId)
      if (!active) return
      if (!sessionResult.data) {
        setError(sessionResult.error ?? 'جلسه پیدا نشد.')
        setLoading(false)
        return
      }
      const childResult = await childrenService.getById(sessionResult.data.childId)
      let memoryResult = await memorySuggestionsService.getBySessionId(sessionResult.data.id)
      const feedbackResult = await parentFeedbackService.getBySessionId(sessionResult.data.id)
      if (!memoryResult.data && !memoryResult.error && sessionResult.data.mockSummary.overview) {
        const generated = await mockAiProvider.generateMemorySuggestion({
          childId: sessionResult.data.childId,
          initialMood: sessionResult.data.initialMood,
          finalMood: sessionResult.data.finalMood,
          childResponse: sessionResult.data.childResponse,
        }, sessionResult.data.mockSummary as MockSessionSummary)
        const saved = await memorySuggestionsService.save({
          childId: sessionResult.data.childId,
          sessionId: sessionResult.data.id,
          suggestion: generated,
        })
        memoryResult = saved.data
          ? await memorySuggestionsService.getBySessionId(sessionResult.data.id)
          : { error: saved.error }
      }
      if (!active) return
      if (!childResult.data) setError(childResult.error ?? 'پروفایل کودک پیدا نشد.')
      else {
        setSession(sessionResult.data)
        setChild(childResult.data)
        setMemorySuggestion(memoryResult.data ?? null)
        if (memoryResult.error) setReviewError(memoryResult.error)
        if (feedbackResult.data) {
          setFeedback(feedbackResult.data)
          setFeedbackRating(feedbackResult.data.rating)
          setFeedbackComment(feedbackResult.data.comment)
        }
        if (feedbackResult.error) setFeedbackError(feedbackResult.error)
      }
      setLoading(false)
    }
    load()
    return () => { active = false }
  }, [navigate, sessionId])

  if (loading) return <main className="grid min-h-screen place-items-center bg-slate-50 font-bold text-teal-800">در حال آماده‌کردن خلاصه جلسه…</main>

  if (error || !session || !child) {
    return <main className="grid min-h-screen place-items-center bg-slate-50 px-5" dir="rtl"><div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-xl"><p className="font-bold leading-8 text-rose-700">{error}</p><button onClick={() => navigate('/parent')} className="mt-5 rounded-2xl bg-teal-700 px-6 py-3 font-black text-white">بازگشت به پنل والد</button></div></main>
  }

  const summary = session.mockSummary
  const initial = moodMeta[session.initialMood]
  const final = moodMeta[session.finalMood]
  const observations = Array.isArray(summary.observations) ? summary.observations.filter((item): item is string => typeof item === 'string') : []
  const hasSummary = Boolean(summary.overview)

  const reviewMemory = async (status: 'approved' | 'rejected') => {
    if (!memorySuggestion || reviewing) return
    setReviewing(status)
    setReviewError('')
    const result = await memorySuggestionsService.review(memorySuggestion.id, status)
    if (result.data) setMemorySuggestion(result.data)
    else setReviewError(result.error ?? 'ثبت تصمیم ممکن نشد.')
    setReviewing(null)
  }

  const saveFeedback = async () => {
    if (!feedbackRating || savingFeedback) {
      if (!feedbackRating) setFeedbackError('اول میزان مفید بودن جلسه را انتخاب کن.')
      return
    }
    setSavingFeedback(true)
    setFeedbackError('')
    setFeedbackSaved(false)
    const result = await parentFeedbackService.save({
      childId: session.childId,
      sessionId: session.id,
      rating: feedbackRating,
      comment: feedbackComment,
    })
    if (result.data) {
      setFeedback(result.data)
      setFeedbackComment(result.data.comment)
      setFeedbackSaved(true)
    } else setFeedbackError(result.error ?? 'ثبت بازخورد ممکن نشد.')
    setSavingFeedback(false)
  }

  return (
    <main className="min-h-screen bg-slate-50" dir="rtl">
      <header className="border-b border-slate-200 bg-white px-4 py-4 sm:px-8"><div className="mx-auto flex max-w-5xl items-center justify-between"><Brand compact /><button onClick={() => navigate('/parent')} className="inline-flex items-center gap-2 rounded-xl px-4 py-2 font-bold text-slate-600 hover:bg-slate-100"><ArrowRight size={19} />پنل والد</button></div></header>

      <section className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-10">
        <div className="overflow-hidden rounded-[2rem] bg-gradient-to-l from-teal-800 via-teal-700 to-cyan-600 p-7 text-white shadow-xl sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4"><span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-black"><Sparkles size={17} />خلاصه Mock</span><span className="inline-flex items-center gap-2 text-sm font-bold text-teal-50"><CalendarDays size={18} />{formatDate(session.completedAt)}</span></div>
          <h1 className="mt-5 text-3xl font-black sm:text-4xl">{summary.title ?? `خلاصه جلسه «${session.storyTitle}»`}</h1>
          <div className="mt-4 flex flex-wrap gap-4 text-teal-50"><span className="inline-flex items-center gap-2"><Baby size={19} />{child.displayName}، {child.age} ساله</span><span className="inline-flex items-center gap-2"><BookOpen size={19} />{session.storyTitle}</span></div>
        </div>

        {!hasSummary ? <div className="mt-6 rounded-3xl border border-amber-200 bg-amber-50 p-6 font-bold leading-8 text-amber-800">این جلسه قبل از فعال‌شدن خلاصه Mock ثبت شده و خلاصه ساختاریافته ندارد.</div> : <>
          <section className="mt-6 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-black text-slate-900">تغییر احساس کودک</h2>
            <div className="mt-5 grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
              <div className={`rounded-2xl border p-5 text-center ${initial.color}`}><span className="text-5xl">{initial.emoji}</span><p className="mt-2 text-sm font-bold opacity-70">شروع جلسه</p><strong className="text-xl">{initial.label}</strong></div>
              <ArrowRight className="mx-auto rotate-90 text-teal-600 sm:rotate-180" size={30} />
              <div className={`rounded-2xl border p-5 text-center ${final.color}`}><span className="text-5xl">{final.emoji}</span><p className="mt-2 text-sm font-bold opacity-70">پایان جلسه</p><strong className="text-xl">{final.label}</strong></div>
            </div>
            <p className="mt-5 rounded-2xl bg-slate-50 p-4 font-medium leading-8 text-slate-700">{summary.emotionalShift?.description}</p>
          </section>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><h2 className="flex items-center gap-2 text-xl font-black text-slate-900"><Info className="text-cyan-600" />خلاصه جلسه</h2><p className="mt-4 font-medium leading-8 text-slate-700">{summary.overview}</p><p className="mt-4 rounded-2xl bg-cyan-50 p-4 font-bold leading-7 text-cyan-900">{summary.childParticipation}</p></section>
            <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><h2 className="flex items-center gap-2 text-xl font-black text-slate-900"><MessageCircle className="text-violet-600" />پاسخ کودک</h2><blockquote className="mt-4 rounded-2xl border-r-4 border-violet-400 bg-violet-50 p-5 text-lg font-bold leading-9 text-slate-700">«{summary.childResponse}»</blockquote></section>
          </div>

          <section className="mt-6 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><h2 className="flex items-center gap-2 text-xl font-black text-slate-900"><CheckCircle2 className="text-emerald-600" />مشاهدات این جلسه</h2><ul className="mt-4 space-y-3">{observations.map((item) => <li key={item} className="flex items-start gap-3 rounded-2xl bg-emerald-50/70 p-4 font-medium leading-7 text-slate-700"><CheckCircle2 className="mt-1 shrink-0 text-emerald-600" size={19} />{item}</li>)}</ul></section>

          <section className="mt-6 rounded-[2rem] border border-amber-200 bg-amber-50 p-6 shadow-sm sm:p-8"><h2 className="flex items-center gap-2 text-xl font-black text-amber-950"><Lightbulb className="text-amber-600" />پیشنهاد برای گفت‌وگوی والد</h2><p className="mt-4 font-bold leading-8 text-amber-900">{summary.parentGuidance}</p></section>

          <section className="mt-6 rounded-[2rem] border border-teal-200 bg-gradient-to-l from-teal-800 to-cyan-700 p-6 text-white shadow-lg sm:p-8">
            <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
              <div><h2 className="flex items-center gap-2 text-xl font-black"><MessageCircle />درباره همین جلسه با روبی حرف بزن</h2><p className="mt-2 max-w-2xl font-medium leading-7 text-teal-50">سؤالت رو بپرس تا روبی با توجه به احساس‌ها، پاسخ کودک و خلاصه همین جلسه پیشنهاد عملی بده.</p></div>
              <button onClick={() => navigate(`/parent/sessions/${session.id}/chat`)} className="inline-flex min-h-14 shrink-0 items-center gap-2 rounded-2xl bg-white px-5 font-black text-teal-800 shadow-sm transition hover:bg-teal-50">شروع گفت‌وگو<ArrowLeft size={20} /></button>
            </div>
          </section>

          <section className="mt-6 rounded-[2rem] border border-violet-200 bg-gradient-to-br from-white to-violet-50 p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-xl font-black text-slate-900"><Brain className="text-violet-600" />حافظه پیشنهادی روبی</h2>
              {memorySuggestion && <span className={`rounded-full px-3 py-1.5 text-xs font-black ${memorySuggestion.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : memorySuggestion.status === 'rejected' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'}`}>{memorySuggestion.status === 'approved' ? 'تأییدشده' : memorySuggestion.status === 'rejected' ? 'ردشده' : 'در انتظار بررسی'}</span>}
            </div>

            {!memorySuggestion ? <p className="mt-5 rounded-2xl bg-white p-5 font-bold leading-8 text-slate-500">برای این جلسه پیشنهاد حافظه‌ای پیدا نشد.</p> : <>
              <div className="mt-5 rounded-2xl border border-violet-100 bg-white p-5">
                <h3 className="text-lg font-black text-violet-900">{memorySuggestion.title}</h3>
                <p className="mt-3 font-bold leading-8 text-slate-700">{memorySuggestion.content}</p>
                <div className="mt-4 rounded-xl bg-violet-50 p-4 text-sm font-medium leading-7 text-violet-900"><strong>چرا پیشنهاد شده؟</strong> {memorySuggestion.rationale}</div>
              </div>

              {memorySuggestion.status === 'pending' ? <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <button disabled={Boolean(reviewing)} onClick={() => reviewMemory('approved')} className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 font-black text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60">{reviewing === 'approved' ? <LoaderCircle className="animate-spin" size={21} /> : <Check size={22} />}تأیید و افزودن به حافظه</button>
                <button disabled={Boolean(reviewing)} onClick={() => reviewMemory('rejected')} className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl border-2 border-rose-200 bg-white px-5 font-black text-rose-700 transition hover:bg-rose-50 disabled:cursor-wait disabled:opacity-60">{reviewing === 'rejected' ? <LoaderCircle className="animate-spin" size={21} /> : <X size={22} />}رد پیشنهاد</button>
              </div> : <div className={`mt-5 flex items-center gap-3 rounded-2xl p-4 font-black ${memorySuggestion.status === 'approved' ? 'bg-emerald-100 text-emerald-900' : 'bg-rose-100 text-rose-900'}`}>{memorySuggestion.status === 'approved' ? <CheckCircle2 size={23} /> : <X size={23} />}{memorySuggestion.status === 'approved' ? 'این مورد با تأیید تو به حافظه کودک اضافه شد.' : 'این پیشنهاد رد شد و در حافظه کودک استفاده نمی‌شود.'}</div>}
            </>}
            {reviewError && <p className="mt-4 rounded-xl bg-rose-100 p-3 text-sm font-bold text-rose-800">{reviewError}</p>}
            <p className="mt-4 text-sm font-medium leading-7 text-slate-500">فقط حافظه‌هایی که والد تأیید می‌کند در تجربه‌های بعدی کودک قابل استفاده خواهند بود.</p>
          </section>

          <section className="mt-6 rounded-[2rem] border border-cyan-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-xl font-black text-slate-900"><MessageCircle className="text-cyan-600" />بازخورد تو درباره این جلسه</h2>
              {feedback && <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-black text-emerald-800">قبلاً ثبت شده</span>}
            </div>
            <p className="mt-3 font-medium leading-7 text-slate-600">این بازخورد کمک می‌کند تجربه‌های بعدی روبی بهتر و کاربردی‌تر شوند.</p>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {([
                { value: 3 as FeedbackRating, label: 'مفید بود', icon: ThumbsUp, active: 'border-emerald-500 bg-emerald-50 text-emerald-800' },
                { value: 2 as FeedbackRating, label: 'تا حدی مفید بود', icon: MessageCircle, active: 'border-amber-500 bg-amber-50 text-amber-800' },
                { value: 1 as FeedbackRating, label: 'مفید نبود', icon: ThumbsDown, active: 'border-rose-500 bg-rose-50 text-rose-800' },
              ]).map((option) => <button key={option.value} type="button" onClick={() => { setFeedbackRating(option.value); setFeedbackSaved(false); setFeedbackError('') }} className={`flex min-h-16 items-center justify-center gap-2 rounded-2xl border-2 px-4 font-black transition ${feedbackRating === option.value ? option.active : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-cyan-300'}`}><option.icon size={21} />{option.label}</button>)}
            </div>

            <label className="mt-5 block font-black text-slate-800" htmlFor="parent-feedback-comment">اگر دوست داری، بیشتر توضیح بده <span className="font-medium text-slate-400">(اختیاری)</span></label>
            <textarea id="parent-feedback-comment" maxLength={1000} rows={4} value={feedbackComment} onChange={(event) => { setFeedbackComment(event.target.value); setFeedbackSaved(false) }} placeholder="مثلاً کدام بخش برای کودک جذاب‌تر بود یا چه چیزی بهتر شود؟" className="mt-2 w-full resize-y rounded-2xl border-2 border-slate-200 bg-slate-50 p-4 font-medium leading-7 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:bg-white" />
            <div className="mt-2 flex justify-between text-xs font-bold text-slate-400"><span>اطلاعات شخصی یا حساس ننویس.</span><span>{feedbackComment.length.toLocaleString('fa-IR')} / ۱۰۰۰</span></div>

            {feedbackError && <p className="mt-4 rounded-xl bg-rose-100 p-3 text-sm font-bold text-rose-800">{feedbackError}</p>}
            {feedbackSaved && <p className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-100 p-3 text-sm font-bold text-emerald-900"><CheckCircle2 size={19} />بازخوردت با موفقیت ذخیره شد.</p>}
            <button type="button" disabled={savingFeedback} onClick={saveFeedback} className="mt-5 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-cyan-700 px-6 font-black text-white shadow-sm transition hover:bg-cyan-800 disabled:cursor-wait disabled:opacity-60">{savingFeedback ? <LoaderCircle className="animate-spin" size={21} /> : <Save size={21} />}{feedback ? 'ذخیره تغییرات بازخورد' : 'ثبت بازخورد'}</button>
          </section>

          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-sm font-medium leading-7 text-slate-500"><ShieldCheck className="mt-1 shrink-0 text-slate-400" size={20} /><p>{summary.disclaimer}</p></div>
        </>}
      </section>
    </main>
  )
}
