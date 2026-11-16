import { ArrowRight, Check, Heart, Mic2, ShieldCheck, Sparkles } from 'lucide-react'
import { FormEvent, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Brand } from '../components/Brand'
import { authService } from '../lib/auth'
import { childrenService, type VoiceStyle } from '../lib/children'

const interests = ['حیوانات', 'فضا', 'نقاشی', 'موسیقی', 'ساختنی‌ها', 'قصه‌ها']
const topics = ['ترس از تاریکی', 'اعتمادبه‌نفس', 'دوستی', 'مدیریت خشم', 'جدایی کوتاه از والد']
const voices: { value: VoiceStyle; title: string; detail: string }[] = [
  { value: 'calm', title: 'آرام', detail: 'آهسته و اطمینان‌بخش' },
  { value: 'cheerful', title: 'شاد', detail: 'پرانرژی و صمیمی' },
  { value: 'storyteller', title: 'قصه‌گو', detail: 'نمایشی و خیال‌انگیز' },
]

const toggleItem = (items: string[], item: string) =>
  items.includes(item) ? items.filter((value) => value !== item) : [...items, item]

export function CreateChildProfilePage() {
  const navigate = useNavigate()
  const [displayName, setDisplayName] = useState('')
  const [age, setAge] = useState<6 | 7 | 8>(6)
  const [selectedInterests, setSelectedInterests] = useState<string[]>([])
  const [selectedTopics, setSelectedTopics] = useState<string[]>(['ترس از تاریکی'])
  const [voiceStyle, setVoiceStyle] = useState<VoiceStyle>('calm')
  const [consent, setConsent] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    authService.getCurrentUser().then((user) => {
      if (!user) navigate('/', { replace: true })
    })
  }, [navigate])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (!displayName.trim()) return setError('نام یا نام مستعار کودک را وارد کنید.')
    if (!consent) return setError('برای ساخت پروفایل، تأیید والد لازم است.')

    setSaving(true)
    const result = await childrenService.create({
      displayName,
      age,
      interests: selectedInterests,
      parentTopics: selectedTopics,
      voiceStyle,
      isActive: true,
    })
    setSaving(false)
    if (result.error) return setError(result.error)
    navigate('/parent', { replace: true, state: { childCreated: true } })
  }

  return (
    <main className="min-h-screen bg-slate-50" dir="rtl">
      <header className="border-b border-slate-200 bg-white px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Brand compact />
          <button onClick={() => navigate('/parent')} className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100">
            <ArrowRight size={18} /> بازگشت
          </button>
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-4 py-8 sm:px-8 sm:py-12">
        <div className="mb-7 flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-teal-100 text-teal-700"><Sparkles /></span>
          <div><p className="text-sm font-bold text-teal-700">مرحله ۲ از مسیر اصلی</p><h1 className="mt-1 text-2xl font-black text-slate-900 sm:text-3xl">پروفایل کودک را بسازید</h1><p className="mt-2 leading-7 text-slate-500">فقط اطلاعات لازم برای شخصی‌سازی تجربه کودک را وارد کنید.</p></div>
        </div>

        <form onSubmit={submit} className="space-y-6 rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <fieldset>
            <label htmlFor="child-name" className="mb-2 block font-bold text-slate-800">نام یا نام مستعار کودک</label>
            <input id="child-name" className="field !pr-4" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={40} placeholder="مثلاً آوا" autoComplete="off" />
            <p className="mt-2 text-sm text-slate-500">برای حریم خصوصی می‌توانید فقط نام مستعار وارد کنید.</p>
          </fieldset>

          <fieldset>
            <legend className="mb-3 font-bold text-slate-800">سن کودک</legend>
            <div className="grid grid-cols-3 gap-3">{([6, 7, 8] as const).map((value) => <button key={value} type="button" onClick={() => setAge(value)} className={`rounded-2xl border-2 px-4 py-4 text-lg font-black transition ${age === value ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-slate-200 text-slate-600 hover:border-teal-200'}`}>{value} سال</button>)}</div>
          </fieldset>

          <fieldset>
            <legend className="mb-1 flex items-center gap-2 font-bold text-slate-800"><Heart size={19} className="text-rose-500" /> علایق کودک <span className="text-sm font-normal text-slate-400">(اختیاری)</span></legend>
            <p className="mb-3 text-sm text-slate-500">برای جذاب‌تر شدن قصه‌ها استفاده می‌شود.</p>
            <div className="flex flex-wrap gap-2">{interests.map((item) => <button key={item} type="button" onClick={() => setSelectedInterests(toggleItem(selectedInterests, item))} className={`choice-chip ${selectedInterests.includes(item) ? 'choice-chip-active' : ''}`}>{selectedInterests.includes(item) && <Check size={15} />}{item}</button>)}</div>
          </fieldset>

          <fieldset>
            <legend className="mb-1 font-bold text-slate-800">موضوعاتی که والد انتخاب می‌کند <span className="text-sm font-normal text-slate-400">(اختیاری)</span></legend>
            <p className="mb-3 text-sm text-slate-500">در MVP، داستان ترس از تاریکی مسیر اصلی است.</p>
            <div className="flex flex-wrap gap-2">{topics.map((item) => <button key={item} type="button" onClick={() => setSelectedTopics(toggleItem(selectedTopics, item))} className={`choice-chip ${selectedTopics.includes(item) ? 'choice-chip-active' : ''}`}>{selectedTopics.includes(item) && <Check size={15} />}{item}</button>)}</div>
          </fieldset>

          <fieldset>
            <legend className="mb-3 flex items-center gap-2 font-bold text-slate-800"><Mic2 size={19} className="text-cyan-600" /> سبک صدای همراه</legend>
            <div className="grid gap-3 sm:grid-cols-3">{voices.map((voice) => <button key={voice.value} type="button" onClick={() => setVoiceStyle(voice.value)} className={`rounded-2xl border-2 p-4 text-right transition ${voiceStyle === voice.value ? 'border-cyan-600 bg-cyan-50' : 'border-slate-200 hover:border-cyan-200'}`}><strong className="block text-slate-900">{voice.title}</strong><span className="mt-1 block text-sm leading-6 text-slate-500">{voice.detail}</span></button>)}</div>
          </fieldset>

          <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-slate-50 p-4">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 size-5 accent-teal-600" />
            <span className="text-sm leading-7 text-slate-600"><strong className="block text-slate-800">تأیید والد</strong>با ساخت این پروفایل و ذخیره اطلاعات بالا برای شخصی‌سازی تجربه کودک موافقم.</span>
          </label>

          {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">{error}</p>}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => navigate('/parent')} className="rounded-xl px-6 py-3 font-bold text-slate-600 hover:bg-slate-100">انصراف</button>
            <button disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-7 py-3 font-black text-white shadow-lg shadow-teal-900/10 hover:bg-teal-800 disabled:opacity-60"><ShieldCheck size={19} />{saving ? 'در حال ذخیره…' : 'ساخت پروفایل کودک'}</button>
          </div>
        </form>
      </section>
    </main>
  )
}
