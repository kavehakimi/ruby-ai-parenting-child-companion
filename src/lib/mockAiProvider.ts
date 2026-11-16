type SessionRecord = Record<string, unknown>

const moodLabels: Record<string, string> = {
  happy: 'خیلی خوب',
  calm: 'آرام',
  okay: 'معمولی',
  sad: 'ناراحت',
  worried: 'نگران',
}

const positiveMoods = new Set(['happy', 'calm'])

const textValue = (value: unknown) => typeof value === 'string' ? value.trim() : ''

const getResponse = (session: SessionRecord) => {
  const response = session.childResponse && typeof session.childResponse === 'object' && !Array.isArray(session.childResponse)
    ? session.childResponse as Record<string, unknown>
    : {}
  const choice = textValue(response.choiceLabel)
  const voice = textValue(response.voiceTranscript)
  const written = textValue(response.writtenText)
  const methods = Array.isArray(response.methods) ? response.methods.filter((item): item is string => typeof item === 'string') : []

  return { choice, voice, written, methods }
}

const responseMethodLabel = (methods: string[]) => {
  const labels = [
    methods.includes('choice') && 'انتخاب تصویری',
    methods.includes('voice') && 'پاسخ صوتی',
    methods.includes('text') && 'پاسخ متنی',
  ].filter(Boolean)
  return labels.length ? labels.join('، ') : 'انتخاب کودک'
}

export type MockSessionSummary = {
  provider: 'mock-ai-provider'
  version: '1.0'
  generatedAt: string
  title: string
  overview: string
  emotionalShift: {
    from: string
    to: string
    direction: 'positive' | 'stable' | 'needs-attention'
    description: string
  }
  childParticipation: string
  childResponse: string
  observations: string[]
  parentGuidance: string
  disclaimer: string
}

export type MockMemorySuggestion = {
  category: 'coping_strategy' | 'emotional_pattern'
  title: string
  content: string
  rationale: string
  status: 'pending'
  provider: 'mock-ai-provider'
  generatedAt: string
}

export type ParentAdviceContext = {
  childName: string
  storyTitle: string
  initialMood: string
  finalMood: string
  childResponse: string
  summaryOverview: string
  parentGuidance: string
}

const includesAny = (text: string, words: string[]) => words.some((word) => text.includes(word))

const generateParentAdvice = (question: string, context: ParentAdviceContext) => {
  const initial = moodLabels[context.initialMood] ?? context.initialMood
  const final = moodLabels[context.finalMood] ?? context.finalMood
  const improved = positiveMoods.has(context.finalMood) && !positiveMoods.has(context.initialMood)
  const needsAttention = context.finalMood === 'sad' || context.finalMood === 'worried'
  const sessionEvidence = `${context.childName} در جلسه «${context.storyTitle}» احساسش را از «${initial}» به «${final}» رساند و پاسخ داد: «${context.childResponse}».`

  let practical = 'امشب فقط یک سؤال باز بپرس و بعد بیشتر گوش بده: «دوست داری بگی کدوم بخش قصه بیشتر یادت مونده؟» جوابش را اصلاح نکن و تلاشش برای حرف‌زدن را تحسین کن.'
  if (includesAny(question, ['تاریک', 'ترس', 'شب'])) {
    practical = 'برای چند شب یک برنامه ثابت و کوتاه بساز: بررسی اتاق با هم، روشن گذاشتن چراغ خواب کم‌نور و سه نفس آرام. کودک یکی از این راه‌ها را خودش انتخاب کند؛ مجبورش نکن یک‌باره در تاریکی کامل بماند.'
  } else if (includesAny(question, ['چی بگم', 'صحبت', 'گفتگو', 'بپرسم'])) {
    practical = `می‌تونی بگی: «دیدم آخر قصه گفتی حالت ${final} بود. دوست داری بگی چی کمکت کرد یا هنوز چی اذیتت می‌کنه؟» بعد مکث کن و بدون بازجویی گوش بده.`
  } else if (includesAny(question, ['تغییر', 'احساس', 'برداشت', 'معنی'])) {
    practical = improved
      ? 'این تغییر می‌تواند نشانه‌ای باشد که داستان یا بیان احساس در همان لحظه به آرام‌ترشدن کمک کرده؛ اما از یک جلسه نتیجه‌گیری قطعی نکن. همین الگو را در چند موقعیت دیگر هم با آرامش مشاهده کن.'
      : needsAttention
        ? 'احساس پایانی می‌گوید موضوع هنوز برای کودک حل نشده است. در زمان آرام دوباره سراغش برو، فشار برای توضیح نگذار و شدت یا تکرار نگرانی را در روزهای بعد مشاهده کن.'
        : 'ثابت ماندن احساس نه خوب است نه بد؛ فقط یک مشاهده از همین جلسه است. مهم‌تر از تغییر فوری، احساس امنیت کودک برای بیان تجربه‌اش است.'
  } else if (includesAny(question, ['خواب', 'بخواب', 'تخت'])) {
    practical = 'نزدیک خواب، روال قابل‌پیش‌بینی ۱۵ تا ۲۰ دقیقه‌ای داشته باش: جمع‌کردن وسایل، قصه کوتاه، چراغ خواب و خداحافظی ثابت. اگر ترسید، احساسش را تأیید کن اما روال را طولانی و متغیر نکن.'
  }

  const followUp = needsAttention
    ? 'چون احساس پایانی هنوز ناراحتی یا نگرانی بوده، اگر ترس شدید، تکرارشونده یا مختل‌کننده خواب و فعالیت روزانه شد، بهتره با روان‌شناس کودک مشورت کنی.'
    : 'در جلسه‌های بعد ببین این راهکار باز هم به کودک کمک می‌کند یا نه؛ یک جلسه برای نتیجه‌گیری روان‌شناختی کافی نیست.'

  return `برداشت از همین جلسه:\n${sessionEvidence}\n\nپیشنهاد عملی:\n${practical}\n\nپیگیری:\n${followUp}`
}

const generateGeneralParentAdvice = (question: string) => {
  const text = question.trim()
  let title = 'برای شروع'
  let advice = 'یک موقعیت مشخص و نزدیک را انتخاب کن، احساس کودک را نام ببر و با یک سؤال باز از او دعوت کن حرف بزند. هدفت در گفت‌وگوی اول حل کامل مسئله نباشد؛ اول شنیدن و فهمیدن تجربه کودک مهم‌تر است.'
  let phrase = '«می‌خوام بفهمم چه حسی داشتی؛ اگر دوست داری برام تعریف کن.»'

  if (includesAny(text, ['خواب', 'شب', 'تخت', 'بیدار'])) {
    title = 'برای ساختن روال خواب آرام‌تر'
    advice = 'یک برنامه کوتاه و ثابت ۱۵ تا ۲۰ دقیقه‌ای بساز: کم‌کردن نور و صفحه‌نمایش، آماده‌شدن، یک قصه کوتاه و خداحافظی ثابت. ساعت و ترتیب را تا حد ممکن یکسان نگه دار و تغییرات را تدریجی انجام بده.'
    phrase = '«وقت آماده‌شدن برای خوابه؛ دوست داری اول مسواک بزنیم یا لباس خواب بپوشیم؟»'
  } else if (includesAny(text, ['موبایل', 'گوشی', 'تبلت', 'بازی', 'صفحه'])) {
    title = 'برای مدیریت زمان صفحه‌نمایش'
    advice = 'قانون را قبل از شروع روشن و قابل پیش‌بینی کن، پایان زمان را پنج دقیقه زودتر یادآوری کن و یک فعالیت جایگزین مشخص پیشنهاد بده. بهتر است بزرگ‌ترها هم در همان زمان الگوی قانون باشند.'
    phrase = '«پنج دقیقه دیگه زمان گوشی تموم می‌شه؛ بعدش دوست داری نقاشی کنیم یا بازی حرکتی؟»'
  } else if (includesAny(text, ['لجباز', 'قشقرق', 'عصبانی', 'خشم', 'داد', 'گریه'])) {
    title = 'برای لحظه‌های خشم و قشقرق'
    advice = 'وسط اوج هیجان توضیح طولانی یا بحث نکن. اول ایمنی و آرام‌ماندن خودت را حفظ کن، احساس را کوتاه نام ببر و حد را ثابت نگه دار. گفت‌وگوی آموزشی را به بعد از آرام‌شدن موکول کن.'
    phrase = '«می‌بینم خیلی عصبانی هستی. من کنارت هستم، ولی اجازه نمی‌دم کسی آسیب ببینه.»'
  } else if (includesAny(text, ['ترس', 'می‌ترسه', 'نگران', 'اضطراب'])) {
    title = 'برای روبه‌روشدن با ترس'
    advice = 'ترس را کوچک یا مسخره نکن. از کودک بخواه شدت آن را با عدد یا شکل نشان بدهد، بعد یک قدم خیلی کوچک و قابل‌کنترل انتخاب کنید. فشار برای مواجهه ناگهانی معمولاً کمک‌کننده نیست.'
    phrase = '«می‌فهمم ترسناکه؛ بیا با هم فقط یک قدم کوچیک انتخاب کنیم.»'
  } else if (includesAny(text, ['مدرسه', 'درس', 'مشق', 'تکلیف', 'معلم'])) {
    title = 'برای مسائل مدرسه و تکلیف'
    advice = 'مسئله را به بخش‌های کوچک تقسیم کن، زمان کوتاه و قابل‌پیش‌بینی برای شروع بگذار و تلاش را بیشتر از نتیجه تحسین کن. اگر مشکل تکرار می‌شود، الگو را ثبت و بدون سرزنش با معلم بررسی کن.'
    phrase = '«فقط ده دقیقه با هم شروع می‌کنیم؛ اول کدوم بخش برات آسون‌تره؟»'
  } else if (includesAny(text, ['اعتماد', 'خجالتی', 'خودباوری', 'نمی‌تونم'])) {
    title = 'برای تقویت اعتمادبه‌نفس'
    advice = 'به‌جای تعریف کلی، تلاش یا رفتار مشخص را توصیف کن و فرصت انتخاب‌های کوچک بده. مسئله را فوراً به جای کودک حل نکن؛ کمک را به اندازه‌ای بده که خودش قدم بعدی را بردارد.'
    phrase = '«دیدم با اینکه سخت بود دوباره امتحان کردی؛ خودت از کدوم بخش کارت راضی هستی؟»'
  } else if (includesAny(text, ['خواهر', 'برادر', 'دعوا', 'همدیگه'])) {
    title = 'برای تعارض بین بچه‌ها'
    advice = 'اول بچه‌ها را از موقعیت پرتنش جدا و آرام کن، سپس بدون پیدا‌کردن مقصر روایت هرکدام را بشنو. برای جبران یا حل مسئله از خودشان دو پیشنهاد بخواه و روی یک قانون رفتاری مشترک توافق کنید.'
    phrase = '«اول هرکدوم بدون قطع‌کردن می‌گه چه اتفاقی افتاد؛ بعد با هم یک راه پیدا می‌کنیم.»'
  } else if (includesAny(text, ['غذا', 'نمی‌خوره', 'بدغذا', 'خوراک'])) {
    title = 'برای چالش‌های غذاخوردن'
    advice = 'زمان و چارچوب غذا را والد تعیین کند و انتخاب مقدار خوردن را تا حد ممکن به کودک بسپارد. غذای جدید را کنار یک گزینه آشنا و بدون اجبار چندبار ارائه کن. نگرانی درباره رشد، وزن یا محدودیت شدید غذایی نیاز به بررسی پزشک کودک دارد.'
    phrase = '«لازم نیست بخوریش؛ می‌تونی نگاهش کنی، لمسش کنی یا یک تکه کوچیک امتحان کنی.»'
  }

  return `${title}:\n${advice}\n\nجمله پیشنهادی:\n${phrase}\n\nیادت باشه:\nاین یک راهنمای عمومی بر اساس قواعد MVP است. برای پیشنهاد دقیق‌تر، سن کودک، موقعیت و اینکه این رفتار از چه زمانی و چندبار رخ می‌دهد را بنویس. اگر موضوع شدید، مداوم یا مختل‌کننده زندگی روزمره است، با روان‌شناس یا پزشک کودک مشورت کن.`
}

export const mockAiProvider = {
  async adviseParentGenerally(question: string): Promise<string> {
    await new Promise((resolve) => window.setTimeout(resolve, 550))
    return generateGeneralParentAdvice(question)
  },

  async adviseParent(question: string, context: ParentAdviceContext): Promise<string> {
    await new Promise((resolve) => window.setTimeout(resolve, 550))
    return generateParentAdvice(question.trim(), context)
  },

  async generate(session: SessionRecord): Promise<MockSessionSummary> {
    await new Promise((resolve) => window.setTimeout(resolve, 650))

    const initialMood = textValue(session.initialMood)
    const finalMood = textValue(session.finalMood)
    const initialLabel = moodLabels[initialMood] ?? (textValue(session.initialMoodLabel) || 'ثبت‌نشده')
    const finalLabel = moodLabels[finalMood] ?? (textValue(session.finalMoodLabel) || 'ثبت‌نشده')
    const response = getResponse(session)
    const responseText = response.voice || response.written || response.choice || 'کودک از گزینه‌های موجود استفاده کرده است.'
    const storyId = textValue(session.storyId)
    const isMixedColors = storyId === 'mixed-colors'
    const isFriendship = storyId === 'friendship-kite'
    const storyTitle = textValue(session.storyTitle) || (isMixedColors ? 'روبی و رنگ‌های قاطی‌پاطی' : isFriendship ? 'روبی و بادبادک دوستی' : 'چراغ کوچولوی شب')
    const direction = initialMood === finalMood
      ? 'stable'
      : positiveMoods.has(finalMood)
        ? 'positive'
        : 'needs-attention'

    const shiftDescription = direction === 'positive'
      ? `احساس کودک از «${initialLabel}» به «${finalLabel}» تغییر کرده و در پایان آرام‌تر یا مثبت‌تر گزارش شده است.`
      : direction === 'stable'
        ? `کودک در شروع و پایان جلسه احساس «${finalLabel}» را انتخاب کرده است.`
        : `احساس پایانی کودک «${finalLabel}» بوده است؛ بهتر است والد بدون قضاوت درباره تجربه او گفت‌وگو کند.`

    const guidance = isFriendship
      ? direction === 'needs-attention'
        ? 'در یک زمان آرام بپرسید کدام بخش اختلاف یا همکاری برای کودک سخت بود. پاسخ او را قضاوت نکنید و یادآوری کنید که می‌تواند خواسته‌اش را محترمانه بگوید، «نه» بشنود یا بگوید و در موقعیت ناامن از بزرگ‌تر کمک بگیرد.'
        : 'در یک موقعیت روزمره از کودک بخواهید یک جمله برای گفتن خواسته‌اش و یک جمله برای شنیدن نظر دوستش تمرین کند؛ بدون اینکه مجبور باشد وسیله شخصی‌اش را ببخشد.'
      : isMixedColors
      ? direction === 'needs-attention'
        ? 'در یک زمان آرام از کودک بپرسید اگر احساسش یک رنگ بود چه رنگی می‌شد و چه اتفاقی آن رنگ را به دلش آورده است. فقط گوش بدهید و احساس او را رد یا اصلاح نکنید.'
        : 'در موقعیت‌های روزمره از زبان رنگ‌ها استفاده کنید؛ مثلاً بپرسید «الان رنگ دلت چیه؟» و تلاش کودک برای نام‌گذاری احساسش را تحسین کنید.'
      : direction === 'needs-attention'
        ? 'در یک زمان آرام از کودک بپرسید کدام بخش تاریکی هنوز برایش نگران‌کننده است. پاسخ او را اصلاح یا قضاوت نکنید و اگر نگرانی شدید یا تکرارشونده بود، از متخصص کودک کمک بگیرید.'
        : 'در فرصت مناسب از کودک بخواهید راهی را که روبی برای روبه‌رو شدن با تاریکی یاد گرفت دوباره تعریف کند و تلاش او برای بیان احساسش را تحسین کنید.'

    return {
      provider: 'mock-ai-provider',
      version: '1.0',
      generatedAt: new Date().toISOString(),
      title: `خلاصه جلسه «${storyTitle}»`,
      overview: isFriendship
        ? 'کودک داستان هشت‌بخشی دوستی و حل اختلاف را تا پایان دنبال کرد، در انتخاب‌های تعاملی شرکت کرد، به سؤال پایانی پاسخ داد و احساس پایانی خود را ثبت کرد.'
        : isMixedColors
          ? 'کودک داستان سه‌بخشی شناخت و بیان احساسات را تا پایان خواند، به سؤال تعاملی پاسخ داد و احساس پایانی خود را ثبت کرد.'
          : 'کودک داستان سه‌بخشی ترس از تاریکی را تا پایان دنبال کرد، به سؤال تعاملی پاسخ داد و احساس پایانی خود را ثبت کرد.',
      emotionalShift: {
        from: initialLabel,
        to: finalLabel,
        direction,
        description: shiftDescription,
      },
      childParticipation: `روش پاسخ‌گویی کودک: ${responseMethodLabel(response.methods)}.`,
      childResponse: responseText,
      observations: [
        `کودک ${isFriendship ? 'هر هشت بخش' : 'هر سه بخش'} داستان «${storyTitle}» را به پایان رساند.`,
        `احساس اولیه «${initialLabel}» و احساس پایانی «${finalLabel}» ثبت شد.`,
        response.choice ? `کودک گزینه «${response.choice}» را انتخاب کرد.` : 'کودک پاسخ خود را با روش آزاد بیان کرد.',
      ],
      parentGuidance: guidance,
      disclaimer: 'این متن توسط Mock AI Provider و بر اساس قواعد ثابت MVP تولید شده است؛ تشخیص روان‌شناختی یا جایگزین نظر متخصص نیست.',
    }
  },

  async generateMemorySuggestion(session: SessionRecord, summary: MockSessionSummary): Promise<MockMemorySuggestion> {
    await new Promise((resolve) => window.setTimeout(resolve, 450))

    const finalMood = textValue(session.finalMood)
    const finalLabel = moodLabels[finalMood] ?? (textValue(session.finalMoodLabel) || 'ثبت‌نشده')
    const response = getResponse(session)
    const needsFollowUp = finalMood === 'sad' || finalMood === 'worried'
    const isMixedColors = textValue(session.storyId) === 'mixed-colors'
    const isFriendship = textValue(session.storyId) === 'friendship-kite'

    if (needsFollowUp) {
      return {
        category: 'emotional_pattern',
        title: isFriendship ? 'پیگیری احساس کودک درباره دوستی' : isMixedColors ? 'پیگیری رنگ احساس کودک' : 'پیگیری احساس کودک درباره تاریکی',
        content: isFriendship
          ? `کودک در پایان قصه احساس «${finalLabel}» را گزارش کرده است. در گفت‌وگوی بعدی، بدون قضاوت پرسیده شود کدام بخش همکاری یا اختلاف برایش سخت‌تر بود.`
          : isMixedColors
          ? `کودک در پایان قصه احساس «${finalLabel}» را گزارش کرده است. در گفت‌وگوی بعدی، از او پرسیده شود این احساس چه رنگی دارد و چه چیزی باعث آن شده است.`
          : `کودک در پایان قصه احساس «${finalLabel}» را گزارش کرده است. در جلسه بعد، موضوع تاریکی با یک سؤال باز و بدون قضاوت دوباره بررسی شود.`,
        rationale: `این پیشنهاد از احساس پایانی ثبت‌شده و خلاصه جلسه به دست آمده است: ${summary.emotionalShift.description}`,
        status: 'pending',
        provider: 'mock-ai-provider',
        generatedAt: new Date().toISOString(),
      }
    }

    const strategy = response.choice
      ? isFriendship
        ? `کودک راهکار «${response.choice}» را برای حل اختلاف دوستانه انتخاب کرده است.`
        : isMixedColors
          ? `کودک راهکار «${response.choice}» را برای شناخت و بیان احساس‌هایش انتخاب کرده است.`
          : `کودک راهکار «${response.choice}» را برای روبه‌رو شدن با تاریکی انتخاب کرده است.`
      : isFriendship
        ? 'کودک می‌تواند خواسته‌اش را محترمانه بگوید، به دوستش گوش بدهد و در صورت نیاز از یک بزرگ‌تر کمک بگیرد.'
        : isMixedColors
          ? 'کودک می‌تواند برای شناخت احساسش از نام‌گذاری، گفت‌وگو یا نقاشی رنگ احساس استفاده کند.'
          : 'کودک می‌تواند هنگام نگرانی از تاریکی، محیط را بررسی کند، چند نفس آرام بکشد یا از یک بزرگ‌تر کمک بخواهد.'

    return {
      category: 'coping_strategy',
      title: isFriendship ? 'راه‌حل دوستانه برای اختلاف' : isMixedColors ? 'زبان رنگ‌های احساس' : 'راه آرام شدن در تاریکی',
      content: strategy,
      rationale: isFriendship
        ? 'این پیشنهاد از پاسخ کودک در داستان «روبی و بادبادک دوستی» ساخته شده تا پس از تأیید والد، در موقعیت‌های بعدی دوستی و حل اختلاف استفاده شود.'
        : isMixedColors
          ? 'این پیشنهاد از پاسخ کودک در داستان «روبی و رنگ‌های قاطی‌پاطی» ساخته شده تا پس از تأیید والد، در گفت‌وگوهای بعدی برای بیان احساسات استفاده شود.'
          : 'این پیشنهاد از پاسخ کودک در داستان «چراغ کوچولوی شب» ساخته شده تا در گفت‌وگوها و قصه‌های بعدی، پس از تأیید والد، قابل استفاده باشد.',
      status: 'pending',
      provider: 'mock-ai-provider',
      generatedAt: new Date().toISOString(),
    }
  },
}
