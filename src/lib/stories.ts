export type StoryId = 'fear-of-darkness' | 'mixed-colors' | 'friendship-kite'

export type StoryChoice = {
  id: string
  emoji: string
  label: string
  color: string
}

export type StoryDefinition = {
  id: StoryId
  title: string
  topic: string
  description: string
  duration: string
  textOnly: boolean
  questionId: string
  question: string
  choices: StoryChoice[]
}

export const stories: StoryDefinition[] = [
  {
    id: 'fear-of-darkness',
    title: 'چراغ کوچولوی شب',
    topic: 'ترس از تاریکی',
    description: 'قصه‌ی یک روباه کوچولو که یاد می‌گیره در تاریکی هم احساس امنیت کنه.',
    duration: '۳ بخش کوتاه · صوتی و متنی',
    textOnly: false,
    questionId: 'fear-darkness-action',
    question: 'اگر روبی دوباره از تاریکی بترسه، به نظرت چه کاری می‌تونه انجام بده؟',
    choices: [
      { id: 'look', emoji: '🔦', label: 'با چراغ‌قوه نگاه کنه', color: 'border-amber-300 bg-amber-50 text-amber-950' },
      { id: 'breathe', emoji: '🌬️', label: 'چند نفس آروم بکشه', color: 'border-cyan-300 bg-cyan-50 text-cyan-950' },
      { id: 'ask-adult', emoji: '🤗', label: 'از یک بزرگ‌تر کمک بخواد', color: 'border-violet-300 bg-violet-50 text-violet-950' },
    ],
  },
  {
    id: 'mixed-colors',
    title: 'روبی و رنگ‌های قاطی‌پاطی',
    topic: 'شناخت و بیان احساسات',
    description: 'روبی یاد می‌گیره احساس‌های قاطی‌شده‌اش رو بشناسه، اسم ببره و درباره‌شون حرف بزنه.',
    duration: '۳ بخش کوتاه · متنی',
    textOnly: true,
    questionId: 'mixed-colors-expression',
    question: 'اگر چند تا احساس با هم قاطی بشن، روبی چطور می‌تونه حالش رو بهتر بفهمه؟',
    choices: [
      { id: 'name-feeling', emoji: '🎨', label: 'اسم احساسش رو پیدا کنه', color: 'border-fuchsia-300 bg-fuchsia-50 text-fuchsia-950' },
      { id: 'talk-feeling', emoji: '💬', label: 'درباره احساسش حرف بزنه', color: 'border-cyan-300 bg-cyan-50 text-cyan-950' },
      { id: 'draw-feeling', emoji: '🖍️', label: 'احساسش رو نقاشی کنه', color: 'border-amber-300 bg-amber-50 text-amber-950' },
    ],
  },
  {
    id: 'friendship-kite',
    title: 'روبی و بادبادک دوستی',
    topic: 'دوستی و حل اختلاف',
    description: 'روبی و دوست‌هاش یاد می‌گیرن خواسته‌شون رو بگن، به هم گوش بدن و با همکاری راه‌حل پیدا کنن.',
    duration: '۸ بخش تعاملی · متنی',
    textOnly: true,
    questionId: 'friendship-kind-solution',
    question: 'اگر تو و دوستت یک چیز متفاوت بخواهید، کدام کار می‌تواند به پیدا کردن یک راه‌حل کمک کند؟',
    choices: [
      { id: 'kind-talk', emoji: '💬', label: 'آروم بگیم چی می‌خواهیم', color: 'border-sky-300 bg-sky-50 text-sky-950' },
      { id: 'listen', emoji: '👂', label: 'به حرف هم گوش بدیم', color: 'border-emerald-300 bg-emerald-50 text-emerald-950' },
      { id: 'safe-help', emoji: '🤝', label: 'اگر لازم بود از یک بزرگ‌تر کمک بگیریم', color: 'border-amber-300 bg-amber-50 text-amber-950' },
    ],
  },
]

export const getStory = (storyId?: string | null) =>
  stories.find((story) => story.id === storyId) ?? stories[0]

export const storyPath = (childId: string, storyId: string) =>
  `/child/${childId}/story/${storyId}`
