import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BookOpen,
  ClipboardCheck,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Layers,
  Timer,
} from 'lucide-react'
import { useLanguage } from '../contexts/LanguageContext'
import { pick, translations } from '../i18n/translations'
import {
  fetchExamCategoryBySlug,
  fetchMockTests,
  fetchQuizzes,
  fetchStudyMaterials,
  fetchSyllabusByExam,
} from '../services/api'
import type { ExamCategory, MockTest, Quiz, StudyMaterial, SyllabusUnit } from '../types/database'
import { EmptyState, ErrorState, LoadingState, VerifiedBadge } from '../components/ui/States'
import { openOrPrintPdf } from '../lib/pdf'

export function ExamDetailPage() {
  const { slug = 'group-4' } = useParams()
  const { lang, t } = useLanguage()
  const [exam, setExam] = useState<ExamCategory | null>(null)
  const [syllabus, setSyllabus] = useState<SyllabusUnit[]>([])
  const [materials, setMaterials] = useState<StudyMaterial[]>([])
  const [mockTests, setMockTests] = useState<MockTest[]>([])
  const [quizzes, setQuizzes] = useState<Quiz[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadData = async () => {
    setLoading(true)
    setError(null)
    try {
      const { data: examData } = await fetchExamCategoryBySlug(slug)
      setExam(examData)
      if (examData) {
        const isRealId = !examData.id.startsWith('baseline-')
        const [sylRes, matRes, mockRes, quizRes] = await Promise.all([
          fetchSyllabusByExam(examData.id),
          isRealId ? fetchStudyMaterials({ examCategoryId: examData.id }) : Promise.resolve([]),
          isRealId ? fetchMockTests({ examCategoryId: examData.id }) : Promise.resolve([]),
          isRealId ? fetchQuizzes({ examCategoryId: examData.id }) : Promise.resolve([]),
        ])
        setSyllabus(sylRes.data)
        setMaterials(matRes)
        setMockTests(mockRes)
        setQuizzes(quizRes)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load exam details')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [slug])

  if (loading) return <LoadingState />
  if (error) return <div className="mx-auto max-w-7xl px-4 py-12"><ErrorState message={error} onRetry={loadData} /></div>
  if (!exam) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          title={t('தேர்வு பிரிவு கிடைக்கவில்லை', 'Exam category not found')}
          description={t('முதன்மை பக்கத்திற்கு திரும்பி சரியான தேர்வு பிரிவைத் தேர்ந்தெடுக்கவும்.', 'Return home to select a valid TNPSC exam group.')}
          action={
            <Link to="/" className="rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white">
              {pick(translations.nav.home, lang)}
            </Link>
          }
        />
      </div>
    )
  }

  const pyqMocks = mockTests.filter((m) => m.test_type === 'pyq')

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 print-container">
      <Link
        to="/"
        className="no-print mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{pick(translations.common.back, lang)}</span>
      </Link>

      {/* Header */}
      <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-brand-700 px-3 py-1 text-xs font-bold text-white">
            {exam.short_name}
          </span>
          <VerifiedBadge verified={exam.is_verified} />
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
            {pick(translations.common.free, lang)}
          </span>
        </div>

        <h1 className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl tamil-leading">
          {lang === 'ta' ? exam.name_ta : exam.name_en}
        </h1>
        <p className="mt-3 text-sm text-slate-700 sm:text-base tamil-leading">
          {lang === 'ta' ? exam.overview_ta : exam.overview_en}
        </p>

        <div className="no-print mt-6 flex flex-wrap gap-3">
          <Link
            to={`/syllabus?exam=${exam.slug}`}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
          >
            <BookOpen className="h-4 w-4" />
            <span>{pick(translations.nav.syllabus, lang)}</span>
          </Link>
          <button
            type="button"
            onClick={() => openOrPrintPdf()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            <span>{pick(translations.common.printPdf, lang)}</span>
          </button>
          <a
            href={exam.official_source_url || 'https://www.tnpsc.gov.in'}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm font-semibold text-brand-700 hover:bg-brand-100"
          >
            <span>{pick(translations.common.officialPortal, lang)}</span>
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>

      {/* Eligibility & Exam Pattern */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-3 flex items-center gap-2 text-brand-700">
            <GraduationCap className="h-5 w-5" />
            <h2 className="text-lg font-bold text-slate-900">
              {t('கல்வித் தகுதி', 'Eligibility Information')}
            </h2>
          </div>
          <p className="text-sm text-slate-700 tamil-leading">
            {lang === 'ta' ? exam.eligibility_ta : exam.eligibility_en}
          </p>
          <p className="mt-4 rounded-xl bg-saffron-50 p-3 text-xs text-slate-700 tamil-leading">
            {t(
              'குறிப்பு: வயது வரம்பு, இடஒதுக்கீடு மற்றும் பதவி வாரியான சிறப்புத் தகுதிகளுக்கு எப்போதும் சமீபத்திய TNPSC அறிவிப்பைப் பார்க்கவும்.',
              'Note: Always check exact age limits, reservations, and post-specific qualifications in the latest official TNPSC notification.'
            )}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center gap-2 text-brand-700">
            <Layers className="h-5 w-5" />
            <h2 className="text-lg font-bold text-slate-900">
              {t('தேர்வு அமைப்பு', 'Exam Pattern')}
            </h2>
          </div>
          <div className="space-y-3">
            {exam.exam_pattern.map((stage, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-brand-800">
                    {lang === 'ta' ? stage.stage_ta : stage.stage_en}
                  </h3>
                  <div className="flex flex-wrap gap-2 text-xs font-semibold">
                    {stage.questions != null && (
                      <span className="rounded-md bg-white px-2 py-0.5 text-slate-700 ring-1 ring-slate-200">
                        {stage.questions} {t('வினாக்கள்', 'Qs')}
                      </span>
                    )}
                    {stage.marks != null && (
                      <span className="rounded-md bg-white px-2 py-0.5 text-brand-700 ring-1 ring-brand-200">
                        {stage.marks} {t('மதிப்பெண்கள்', 'Marks')}
                      </span>
                    )}
                    {stage.duration_minutes != null && (
                      <span className="rounded-md bg-white px-2 py-0.5 text-slate-700 ring-1 ring-slate-200">
                        {stage.duration_minutes} {t('நிமிடங்கள்', 'Mins')}
                      </span>
                    )}
                  </div>
                </div>
                <p className="mt-2 text-xs text-slate-600 tamil-leading">
                  {lang === 'ta' ? stage.details_ta : stage.details_en}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Subjects */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="mb-4 text-lg font-bold text-slate-900">
          {t('முக்கிய பாடங்கள்', 'Subjects')}
        </h2>
        <div className="flex flex-wrap gap-2">
          {exam.subjects.map((subj) => (
            <Link
              key={subj.key}
              to={`/materials?subject=${subj.key}`}
              className="rounded-xl bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-800 transition hover:bg-brand-100"
            >
              {lang === 'ta' ? subj.ta : subj.en}
            </Link>
          ))}
        </div>
      </section>

      {/* Syllabus Units Preview */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">
            {t('பாடத்திட்ட அலகுகள்', 'Syllabus Units')}
          </h2>
          <Link to={`/syllabus?exam=${exam.slug}`} className="text-sm font-semibold text-brand-700 hover:underline">
            {t('முழு பாடத்திட்டம்', 'Open Full Syllabus')} →
          </Link>
        </div>
        {syllabus.length === 0 ? (
          <EmptyState
            title={t('பாடத்திட்டம் இன்னும் சேர்க்கப்படவில்லை', 'No syllabus units yet')}
            description={t('நிர்வாகப் பலகை வழியாக சமீபத்திய அதிகாரப்பூர்வ பாடத்திட்ட அலகுகளைச் சேர்க்கவும்.', 'Add verified syllabus units from the Admin Dashboard.')}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {syllabus.map((unit) => (
              <div key={unit.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-saffron-600">{unit.unit_number}</span>
                  <VerifiedBadge verified={unit.is_verified} />
                </div>
                <h3 className="mt-1.5 text-sm font-bold text-slate-900">
                  {lang === 'ta' ? unit.title_ta : unit.title_en}
                </h3>
                <p className="mt-1 text-xs text-slate-600 tamil-leading">
                  {lang === 'ta' ? unit.description_ta : unit.description_en}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Materials, Mock Tests, PYQs & Quizzes */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <FileText className="h-5 w-5 text-brand-700" />
              {t('படிப்பு குறிப்புகள்', 'Topic-wise Study Materials')}
            </h2>
            <Link to="/materials" className="text-xs font-semibold text-brand-700 hover:underline">
              {pick(translations.common.viewAll, lang)}
            </Link>
          </div>
          {materials.length === 0 ? (
            <p className="text-sm text-slate-500">
              {t(
                'இந்தத் தேர்வுக்கு படிப்பு குறிப்புகள் நிர்வாகியால் வெளியிடப்பட்டதும் இங்கே தோன்றும்.',
                'Published study materials for this group will appear here once added by an admin.'
              )}
            </p>
          ) : (
            <ul className="space-y-2">
              {materials.slice(0, 6).map((m) => (
                <li key={m.id} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm">
                  <span className="font-medium text-slate-800">{lang === 'ta' ? m.title_ta : m.title_en}</span>
                  <Link to={`/materials?subject=${m.subject_key}`} className="text-xs font-semibold text-brand-700">
                    {t('படி', 'Open')}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <ClipboardCheck className="h-5 w-5 text-brand-700" />
              {t('மாதிரி தேர்வுகள் & முந்தைய வினாத்தாள்கள்', 'Mock Tests & Previous Year Papers')}
            </h2>
            <Link to="/mock-tests" className="text-xs font-semibold text-brand-700 hover:underline">
              {pick(translations.common.viewAll, lang)}
            </Link>
          </div>
          {exam.previous_year_papers.length === 0 && mockTests.length === 0 && pyqMocks.length === 0 ? (
            <p className="text-sm text-slate-500">
              {t(
                'இந்தத் தேர்வுக்கான மாதிரி தேர்வுகள் மற்றும் முந்தைய ஆண்டு வினாத்தாள்கள் நிர்வாகியால் சேர்க்கப்பட்டதும் இங்கே தோன்றும்.',
                'Mock tests and previous year question papers for this group will appear here once added by an admin.'
              )}
            </p>
          ) : (
            <ul className="space-y-2">
              {mockTests.slice(0, 5).map((m) => (
                <li key={m.id} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm">
                  <span className="font-medium text-slate-800">{lang === 'ta' ? m.title_ta : m.title_en}</span>
                  <Link to="/mock-tests" className="text-xs font-semibold text-brand-700">
                    {t('தொடங்கு', 'Start')}
                  </Link>
                </li>
              ))}
              {exam.previous_year_papers.map((p, i) => (
                <li key={i} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm">
                  <span className="font-medium text-slate-800">{lang === 'ta' ? p.title_ta : p.title_en} ({p.year})</span>
                  <button type="button" onClick={() => openOrPrintPdf(p.pdf_url)} className="text-xs font-semibold text-brand-700">
                    PDF
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Daily Quizzes */}
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Timer className="h-5 w-5 text-brand-700" />
            {t('தினசரி வினாடி வினா', 'Daily Quizzes')}
          </h2>
          <Link to="/daily-quiz" className="text-xs font-semibold text-brand-700 hover:underline">
            {pick(translations.common.viewAll, lang)}
          </Link>
        </div>
        {quizzes.length === 0 ? (
          <p className="text-sm text-slate-500">
            {t(
              'இந்தத் தேர்வுக்கான தினசரி வினாடி வினாக்கள் இன்னும் வெளியிடப்படவில்லை.',
              'No daily quizzes published for this exam category yet.'
            )}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {quizzes.slice(0, 6).map((q) => (
              <Link
                key={q.id}
                to="/daily-quiz"
                className="rounded-xl border border-slate-200 p-4 transition hover:border-brand-300"
              >
                <p className="text-sm font-bold text-slate-900">{lang === 'ta' ? q.title_ta : q.title_en}</p>
                <p className="mt-1 text-xs text-slate-500">{q.quiz_date} • {q.duration_minutes} min</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
