import {
  Layers,
  Tablet,
  BookOpen,
  Library,
  Award,
  Sparkles,
  Smile,
  Cpu,
  HeartPulse,
  BookMarked,
} from 'lucide-react';

const CATEGORY_PRESETS = [
  { slug: 'all', name: 'All', color: 'from-[#EE5D6C] to-[#F6AD55]', icon: Layers },
  { slug: 'ebooks-notes', name: 'eBooks/Notes', color: 'from-[#877CE0] to-[#65B7E8]', icon: Tablet },
  { slug: 'textbooks', name: 'Textbooks', color: 'from-[#EE5D6C] to-[#E2485B]', icon: BookOpen },
  { slug: 'reference', name: 'Reference', color: 'from-[#4E7AD1] to-[#6B97E8]', icon: Library },
  { slug: 'competitive-exams', name: 'Competitive Exams', color: 'from-[#56B870] to-[#3FA87B]', icon: Award },
  { slug: 'fiction', name: 'Fiction', color: 'from-[#9A7CE0] to-[#7165D4]', icon: Sparkles },
  { slug: 'kids', name: 'Kids', color: 'from-[#F6AD55] to-[#ED8936]', icon: Smile },
  { slug: 'engineering', name: 'Engineering', color: 'from-[#4299E1] to-[#3182CE]', icon: Cpu },
  { slug: 'medical', name: 'Medical', color: 'from-[#48BB78] to-[#2F855A]', icon: HeartPulse },
  { slug: 'other', name: 'Other', color: 'from-[#A084CA] to-[#7B61FF]', icon: BookMarked },
];

export default function CategoryChips({ activeSlug = 'all', onSelect }) {
  return (
    <div
      role="tablist"
      aria-label="Book categories"
      className="flex items-start gap-3 sm:gap-4 overflow-x-auto no-scrollbar py-2"
    >
      {CATEGORY_PRESETS.map((cat) => {
        const Icon = cat.icon;
        const isActive = activeSlug === cat.slug;
        return (
          <button
            key={cat.slug}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelect(cat.slug)}
            className="group flex flex-col items-center gap-1.5 min-w-[66px] shrink-0 focus:outline-none"
          >
            <div
              className={`h-12 w-10 rounded-xl bg-gradient-to-br ${cat.color} text-white flex items-center justify-center shadow-card relative overflow-hidden transition-transform group-hover:-translate-y-0.5 ${
                isActive ? 'ring-2 ring-brand-coral ring-offset-2 dark:ring-offset-[#211E2B]' : 'opacity-90'
              }`}
            >
              <span className="absolute inset-y-0 left-0 w-1.5 bg-black/15" />
              <Icon className="h-4 w-4 ml-0.5" />
            </div>
            <span
              className={`text-[11px] font-bold text-center leading-tight transition ${
                isActive
                  ? 'text-brand-ink dark:text-white underline decoration-brand-coral decoration-2 underline-offset-4'
                  : 'text-brand-muted group-hover:text-brand-ink dark:group-hover:text-white'
              }`}
            >
              {cat.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}
