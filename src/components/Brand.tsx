import { HeartHandshake, Sparkles } from 'lucide-react'

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span className="relative grid size-12 place-items-center rounded-2xl bg-teal-600 text-white shadow-lg shadow-teal-900/15">
        <HeartHandshake size={26} strokeWidth={1.8} />
        <Sparkles className="absolute -left-1 -top-1 text-amber-300" size={16} />
      </span>
      <div>
        <p className="text-2xl font-black text-slate-900">روبی</p>
        {!compact && <p className="mt-0.5 text-xs leading-6 text-slate-500">قصه‌های تعاملی برای کودکان، راهنمایی هوشمند برای والدین</p>}
      </div>
    </div>
  )
}
