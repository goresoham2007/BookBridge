import { Link } from 'react-router-dom';
import { Eye, GraduationCap, Cpu, Award } from 'lucide-react';
import { useI18n } from '../../i18n/index.jsx';

function BookStackIllustration() {
  return (
    <svg
      viewBox="0 0 150 180"
      className="w-32 sm:w-36 h-auto shrink-0 drop-shadow-sm"
      aria-hidden="true"
    >
      {/* Bottom green book */}
      <rect x="18" y="148" width="114" height="22" rx="6" fill="#4BA87D" />
      <rect x="26" y="153" width="98" height="12" rx="3" fill="#63BE94" />
      {/* Purple book */}
      <rect x="12" y="124" width="116" height="22" rx="6" fill="#877CE0" />
      <rect x="22" y="129" width="96" height="12" rx="3" fill="#A197EC" />
      {/* Coral open-page book */}
      <rect x="14" y="100" width="112" height="22" rx="6" fill="#EE5D6C" />
      <rect x="22" y="105" width="96" height="12" rx="4" fill="#FFFDF9" />
      <path d="M40 117 v13 l5 -4 l5 4 v-13 z" fill="#F6AD55" />
      {/* Olive green book */}
      <rect x="8" y="77" width="118" height="21" rx="6" fill="#6CBF84" />
      <rect x="18" y="82" width="98" height="11" rx="3" fill="#88D29E" />
      {/* Thick slate-purple book */}
      <rect x="20" y="49" width="116" height="26" rx="7" fill="#7D76B8" />
      <rect x="30" y="56" width="96" height="12" rx="3" fill="#9A93D2" />
      {/* Cream-pages navy book */}
      <rect x="14" y="25" width="114" height="22" rx="6" fill="#5A6382" />
      <rect x="22" y="30" width="98" height="12" rx="4" fill="#FFFDF9" />
      <path d="M98 42 v13 l5 -4 l5 4 v-13 z" fill="#F6AD55" />
      {/* Top coral book */}
      <rect x="10" y="4" width="112" height="19" rx="6" fill="#EE5D6C" />
      <rect x="20" y="9" width="92" height="9" rx="3" fill="#F47E8B" />
    </svg>
  );
}

const CURATED_LISTS = [
  {
    title: 'Top books for Class 10',
    desc: 'NCERT textbooks, sample papers & revision guides',
    query: '/explore?q=Class+10',
    badgeBg: 'bg-[#FDE6D8] text-[#D96B27]',
    icon: GraduationCap,
  },
  {
    title: 'Engineering Sem 3 essentials',
    desc: 'DSA, operating systems, circuits & lab manuals',
    query: '/explore?category=engineering',
    badgeBg: 'bg-[#ECE9FA] text-[#7165D4]',
    icon: Cpu,
  },
  {
    title: 'Competitive exam prep',
    desc: 'JEE, NEET, UPSC & GATE top-requested guides',
    query: '/explore?category=competitive-exams',
    badgeBg: 'bg-[#E2F5EB] text-[#2F855A]',
    icon: Award,
  },
];

export default function FeatureBanner({ impact = { booksDonated: 0, studentsHelped: 0, cities: 0 } }) {
  const { t } = useI18n();

  return (
    <section
      aria-labelledby="featured-banner-heading"
      className="rounded-[24px] bg-brand-shell dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] p-5 sm:p-6 grid lg:grid-cols-12 gap-6 items-center"
    >
      <div className="lg:col-span-7 flex flex-col sm:flex-row items-center gap-5">
        <BookStackIllustration />

        <div className="text-center sm:text-left">
          <h2
            id="featured-banner-heading"
            className="text-xl sm:text-2xl font-extrabold text-brand-ink dark:text-[#F5EFE7] leading-snug"
          >
            {t('bannerHeadline')}
          </h2>
          <p className="mt-2 text-xs sm:text-sm font-semibold text-brand-muted leading-relaxed">
            {t('bannerSub')}
          </p>

          <div className="mt-3 flex flex-wrap justify-center sm:justify-start gap-3 text-[11px] font-extrabold text-brand-ink dark:text-[#F5EFE7]">
            <span className="rounded-full bg-white dark:bg-[#211E2B] px-3 py-1 border border-brand-border dark:border-[#3A3548]">
              {impact.booksDonated || 0}+ {t('booksDonated')}
            </span>
            <span className="rounded-full bg-white dark:bg-[#211E2B] px-3 py-1 border border-brand-border dark:border-[#3A3548]">
              {impact.studentsHelped || 0}+ {t('studentsHelped')}
            </span>
            <span className="rounded-full bg-white dark:bg-[#211E2B] px-3 py-1 border border-brand-border dark:border-[#3A3548]">
              {impact.cities || 10} {t('cities')}
            </span>
          </div>

          <Link
            to="/explore?sort=popular"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-coral hover:bg-brand-coral-hover text-white font-extrabold text-xs px-5 py-2.5 shadow-card transition"
          >
            <Eye className="h-4 w-4" />
            {t('viewList')}
          </Link>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-3">
        {CURATED_LISTS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.title}
              to={item.query}
              className="flex items-center gap-3.5 rounded-2xl bg-white dark:bg-[#211E2B] border border-brand-border dark:border-[#3A3548] p-3 shadow-card hover:border-brand-coral transition group"
            >
              <div
                className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${item.badgeBg}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-extrabold text-brand-ink dark:text-[#F5EFE7] group-hover:text-brand-coral transition truncate">
                  {item.title}
                </p>
                <p className="text-[11px] font-semibold text-brand-muted line-clamp-1">
                  {item.desc}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
