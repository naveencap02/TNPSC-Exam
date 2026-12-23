import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileText,
  GraduationCap,
  Newspaper,
  ShieldCheck,
  Sparkles,
  Timer,
} from 'lucide-react'
import { useLanguage } from '../contexts/LanguageContext'
import { pick, translations } from '../i18n/translations'
import { STUDY_SUBJECTS } from '../constants/subjects'
import { fetchExamCategories } from '../services/api'
import type { ExamCategory } from '../types/database'
import { VerifiedBadge } from '../components/ui/States'

export function HomePage() {
  const { lang, t } = useLanguage()
  const [exams, setExams] = useState<ExamCategory[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    fetchExamCategories()
      .then(({ data }) => {
        if (mounted) setExams(data)
      })
      .catch(() => {
        if (mounted) setExams([])
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  const features = [
    {
      icon: BookOpen,
      to: '/syllabus',
      title: t('இலவச பாடத்திட்டம்', 'Free Syllabus Tracker'),
      desc: t(
        'Group 1, 2, 2A, 4 பாடத்திட்டத்தைத் தலைப்பு வாரியாகப் பார்த்து முன்னேற்றத்தைப் பதிவு செய்யலாம்.',
        'Browse Group 1, 2, 2A, and 4 syllabus by unit and topic with completion tracking and PDF export.'
      ),
    },
    {
      icon: FileText,
      to: '/materials',
      title: t('படிப்பு குறிப்புகள்', 'Study Materials'),
      desc: t(
        '10 முக்கிய பாடங்களுக்கான அத்தியாயக் குறிப்புகள், PDF பதிவிறக்கம் மற்றும் முக்கிய வினாக்கள்.',
        'Chapter-wise notes, PDF downloads, bookmarks, and practice questions across all 10 subjects.'
      ),
    },
    {
      icon: Timer,
      to: '/daily-quiz',
      title: t('தினசரி வினாடி வினா', 'Daily Quiz'),
      desc: t(
        'நேரக் கட்டுப்பாட்டுடன் 10/20 வினாக்கள், உடனடி பதில் விளக்கம் மற்றும் உண்மையான தரவரிசை.',
        'Timed 10/20-question quizzes with instant validation, explanations, and real leaderboard.'
      ),
    },
    {
      icon: ClipboardCheck,
      to: '/mock-tests',
      title: t('மாதிரி தேர்வுகள்', 'Mock Test Engine'),
      desc: t(
        'அதிகாரப்பூர்வ தேர்வு அமைப்பின்படி முழுநீள மாதிரி தேர்வு மற்றும் விரிவான முடிவு பகுப்பாய்வு.',
        'Full-length, subject-wise, and PYQ mock tests with exam timer, review flag, and analysis.'
      ),
    },
    {
      icon: Newspaper,
      to: '/current-affairs',
      title: t('நடப்பு நிகழ்வுகள்', 'Current Affairs'),
      desc: t(
        'ஆதார இணைப்புகளுடன் தினசரி மற்றும் மாதாந்திர தமிழ் / ஆங்கில நடப்பு நிகழ்வுகள்.',
        'Source-referenced daily and monthly current affairs in Tamil and English across 8 categories.'
      ),
    },
    {
      icon: BarChart3,
      to: '/performance',
      title: t('முன்னேற்றப் பகுப்பாய்வு', 'Performance Analysis'),
      desc: t(
        'பாட வாரியான பலம், பலவீனம், வாராந்திர/மாதாந்திர வரைபடங்கள் மற்றும் முன்னேற்றப் பரிந்துரைகள்.',
        'Visual charts highlighting strong/weak subjects, history, and actionable study suggestions.'
      ),
    },
  ]

  return (
    <div className="space-y-16 pb-8">
      {/* Hero Section */}
      <section className="gradient-hero relative overflow-hidden text-white">
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-saffron-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-blue-400/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-saffron-100 ring-1 ring-white/20 backdrop-blur-xs">
                <Sparkles className="h-3.5 w-3.5 text-saffron-400" />
                <span>{pick(translations.brand.freeBadge, lang)}</span>
              </div>

              <div className="space-y-3">
                <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl tamil-leading">
                  {pick(translations.brand.title, lang)}
                </h1>
                <p className="text-xl font-bold text-saffron-400 sm:text-2xl tamil-leading">
                  {pick(translations.brand.tagline, lang)}
                </p>
              </div>

              <p className="max-w-2xl text-sm text-blue-100 sm:text-base tamil-leading">
                {pick(translations.home.heroDesc, lang)}
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/syllabus"
                  className="inline-flex items-center gap-2 rounded-xl bg-saffron-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-saffron-500/20 transition hover:bg-saffron-600"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>{pick(translations.home.exploreSyllabus, lang)}</span>
                </Link>
                <Link
                  to="/daily-quiz"
                  className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-3 text-sm font-bold text-white ring-1 ring-white/25 transition hover:bg-white/20"
                >
                  <Timer className="h-4 w-4" />
                  <span>{pick(translations.home.startQuiz, lang)}</span>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs font-medium text-blue-100/90">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  {t('கட்டணம் இல்லை', 'No Fees or Subscriptions')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  {t('தமிழ் & ஆங்கிலம்', 'Tamil & English Support')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  {t('விருந்தினர் அணுகல் உண்டு', 'Guest Access Available')}
                </span>
              </div>
            </div>

            {/* Right Quick Access Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-md">
                <div className="mb-4 flex items-center gap-2.5">
                  <GraduationCap className="h-6 w-6 text-saffron-400" />
                  <h2 className="text-lg font-bold text-white">
                    {t('உங்கள் இலக்கைத் தேர்ந்தெடுக்கவும்', 'Choose Your Target Exam')}
                  </h2>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                  {exams.map((exam) => (
                    <Link
                      key={exam.id}
                      to={`/exams/${exam.slug}`}
                      className="group flex items-center justify-between rounded-xl bg-white/95 px-4 py-3 text-slate-900 shadow-xs transition hover:bg-white hover:shadow-md"
                    >
                      <div>
                        <p className="text-sm font-bold text-brand-800">
                          {lang === 'ta' ? exam.name_ta : exam.name_en}
                        </p>
                        <p className="text-xs text-slate-500">
                          {exam.subjects.length} {t('பாடங்கள்', 'Subjects')} •{' '}
                          {exam.exam_pattern.length} {t('நிலைகள்', 'Stages')}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-brand-700 transition group-hover:translate-x-1" />
                    </Link>
                  ))}
                  {loading && (
                    <div className="py-6 text-center text-sm text-blue-100">
                      {t('தேர்வு விவரங்கள் ஏற்றுகின்றன...', 'Loading exam categories...')}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Exam Categories Grid */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {pick(translations.home.examCategories, lang)}
            </h2>
            <p className="mt-1 text-sm text-slate-600 tamil-leading">
              {pick(translations.home.examCategoriesSub, lang)}
            </p>
          </div>
          <Link
            to="/syllabus"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
          >
            {pick(translations.common.viewAll, lang)}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {exams.map((exam) => (
            <div
              key={exam.id}
              className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="rounded-lg bg-brand-700 px-2.5 py-1 text-xs font-bold text-white">
                  {exam.short_name}
                </span>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                  {pick(translations.common.free, lang)}
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900 tamil-leading">
                {lang === 'ta' ? exam.name_ta : exam.name_en}
              </h3>
              <p className="mt-2 line-clamp-3 flex-1 text-xs text-slate-600 tamil-leading">
                {lang === 'ta' ? exam.overview_ta : exam.overview_en}
              </p>
              <div className="mt-3">
                <VerifiedBadge verified={exam.is_verified} />
              </div>
              <Link
                to={`/exams/${exam.slug}`}
                className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-50 px-3 py-2 text-xs font-bold text-brand-700 transition group-hover:bg-brand-700 group-hover:text-white"
              >
                <span>{pick(translations.home.viewExam, lang)}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Free Features Grid */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {pick(translations.home.featuresTitle, lang)}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feat) => {
            const Icon = feat.icon
            return (
              <Link
                key={feat.to}
                to={feat.to}
                className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-brand-300 hover:shadow-md"
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700 transition group-hover:bg-brand-700 group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">{feat.title}</h3>
                <p className="mt-2 text-sm text-slate-600 tamil-leading">{feat.desc}</p>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Core Subjects Grid */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">
              {pick(translations.home.subjectsTitle, lang)}
            </h2>
            <p className="mt-1 text-sm text-slate-600">{pick(translations.home.subjectsSub, lang)}</p>
          </div>
          <Link
            to="/materials"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
          >
            {pick(translations.nav.materials, lang)}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {STUDY_SUBJECTS.map((subj) => (
            <Link
              key={subj.key}
              to={`/materials?subject=${subj.key}`}
              className="flex flex-col items-start gap-2 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-brand-300 hover:shadow-sm"
            >
              <span className={`rounded-lg px-2 py-1 text-xs font-bold ${subj.bg} ${subj.color}`}>
                {lang === 'ta' ? subj.ta : subj.en}
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                {lang === 'ta' ? subj.en : subj.ta}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Official Transparency Callout */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-brand-200 bg-brand-50 p-6 sm:p-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-700 text-white">
                <ShieldCheck className="h-6 w-6 text-saffron-400" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-brand-900">
                  {pick(translations.home.transparencyTitle, lang)}
                </h2>
                <p className="mt-1 max-w-3xl text-sm text-slate-700 tamil-leading">
                  {pick(translations.home.transparencyBody, lang)}
                </p>
              </div>
            </div>
            <a
              href="https://www.tnpsc.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800"
            >
              <span>tnpsc.gov.in</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}
