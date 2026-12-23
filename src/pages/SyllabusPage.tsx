import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Bookmark,
  CheckCircle2,
  Circle,
  Download,
  ExternalLink,
  Search,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useLanguage } from '../contexts/LanguageContext'
import { pick, translations } from '../i18n/translations'
import {
  fetchExamCategories,
  fetchSyllabusByExam,
  fetchUserBookmarks,
  fetchUserProgress,
  toggleBookmark,
  toggleTopicProgress,
} from '../services/api'
import type { ExamCategory, SyllabusUnit } from '../types/database'
import { EmptyState, ErrorState, LoadingState, PageHeader, VerifiedBadge } from '../components/ui/States'
import { openOrPrintPdf } from '../lib/pdf'

export function SyllabusPage() {
  const { lang, t } = useLanguage()
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [exams, setExams] = useState<ExamCategory[]>([])
  const [selectedSlug, setSelectedSlug] = useState(searchParams.get('exam') || 'group-4')
  const [units, setUnits] = useState<SyllabusUnit[]>([])
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set())
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set())
  const [subjectFilter, setSubjectFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionMsg, setActionMsg] = useState<string | null>(null)

  const selectedExam = useMemo(
    () => exams.find((e) => e.slug === selectedSlug) ?? exams[0] ?? null,
    [exams, selectedSlug]
  )

  useEffect(() => {
    fetchExamCategories()
      .then(({ data }) => {
        setExams(data)
        if (!data.some((e) => e.slug === selectedSlug) && data[0]) {
          setSelectedSlug(data[0].slug)
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load exams'))
  }, [])

  const loadSyllabus = async (examId: string) => {
    setLoading(true)
    setError(null)
    try {
      const { data } = await fetchSyllabusByExam(examId)
      setUnits(data)
      if (user) {
        const [prog, bms] = await Promise.all([
          fetchUserProgress(user.id),
          fetchUserBookmarks(user.id),
        ])
        setCompletedIds(new Set(prog.filter((p) => p.completed).map((p) => p.syllabus_topic_id)))
        setBookmarkedIds(
          new Set(bms.filter((b) => b.item_type === 'syllabus_topic').map((b) => b.item_id))
        )
      } else {
        setCompletedIds(new Set())
        setBookmarkedIds(new Set())
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load syllabus')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (selectedExam) void loadSyllabus(selectedExam.id)
  }, [selectedExam?.id, user?.id])

  const handleExamSelect = (slug: string) => {
    setSelectedSlug(slug)
    setSearchParams({ exam: slug })
    setSubjectFilter('all')
  }

  const allTopics = useMemo(
    () => units.flatMap((u) => u.syllabus_topics ?? []),
    [units]
  )
  const completedCount = useMemo(
    () => allTopics.filter((tp) => completedIds.has(tp.id)).length,
    [allTopics, completedIds]
  )
  const completionPct =
    allTopics.length > 0 ? Math.round((completedCount / allTopics.length) * 100) : 0

  const filteredUnits = useMemo(() => {
    const q = query.trim().toLowerCase()
    return units.filter((u) => {
      if (subjectFilter !== 'all' && u.subject_key !== subjectFilter) return false
      if (!q) return true
      const unitMatch =
        u.title_ta.toLowerCase().includes(q) ||
        u.title_en.toLowerCase().includes(q) ||
        u.unit_number.toLowerCase().includes(q)
      const topicMatch = (u.syllabus_topics ?? []).some(
        (tp) => tp.title_ta.toLowerCase().includes(q) || tp.title_en.toLowerCase().includes(q)
      )
      return unitMatch || topicMatch
    })
  }, [units, subjectFilter, query])

  const handleToggleTopic = async (topicId: string) => {
    if (!user) {
      setActionMsg(pick(translations.common.loginRequired, lang))
      return
    }
    const nextCompleted = !completedIds.has(topicId)
    try {
      await toggleTopicProgress(user.id, topicId, nextCompleted)
      setCompletedIds((prev) => {
        const next = new Set(prev)
        if (nextCompleted) next.add(topicId)
        else next.delete(topicId)
        return next
      })
      setActionMsg(null)
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Unable to save progress')
    }
  }

  const handleBookmarkTopic = async (topicId: string, titleTa: string, titleEn: string) => {
    if (!user) {
      setActionMsg(pick(translations.common.loginRequired, lang))
      return
    }
    try {
      const nowBookmarked = await toggleBookmark(
        user.id,
        'syllabus_topic',
        topicId,
        titleTa,
        titleEn,
        bookmarkedIds.has(topicId)
      )
      setBookmarkedIds((prev) => {
        const next = new Set(prev)
        if (nowBookmarked) next.add(topicId)
        else next.delete(topicId)
        return next
      })
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Unable to update bookmark')
    }
  }

  const uniqueSubjects = useMemo(() => {
    const map = new Map<string, { ta: string; en: string }>()
    for (const u of units) {
      if (!map.has(u.subject_key)) map.set(u.subject_key, { ta: u.subject_ta, en: u.subject_en })
    }
    return Array.from(map.entries())
  }, [units])

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 print-container">
      <PageHeader
        badge={pick(translations.common.free, lang)}
        title={t('இலவச TNPSC பாடத்திட்டம்', 'Free TNPSC Syllabus')}
        subtitle={t(
          'தொகுதி வாரியாகவும், பாட வாரியாகவும், தலைப்பு வாரியாகவும் பாடத்திட்டத்தைப் பார்த்து உங்கள் முன்னேற்றத்தைப் பதிவு செய்யவும்.',
          'Browse group-wise, subject-wise, and topic-wise syllabus and track your completion progress.'
        )}
        actions={
          <>
            <button
              type="button"
              onClick={() => openOrPrintPdf()}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
            >
              <Download className="h-4 w-4" />
              <span>{pick(translations.common.printPdf, lang)}</span>
            </button>
            <a
              href="https://www.tnpsc.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <span>tnpsc.gov.in</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          </>
        }
      />

      {/* Exam Group Selector */}
      <div className="no-print mb-6 flex flex-wrap gap-2">
        {exams.map((exam) => (
          <button
            key={exam.id}
            type="button"
            onClick={() => handleExamSelect(exam.slug)}
            className={`rounded-xl px-4 py-2.5 text-sm font-bold transition ${
              selectedExam?.slug === exam.slug
                ? 'bg-brand-700 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-brand-300 hover:bg-brand-50'
            }`}
          >
            {exam.short_name}
          </button>
        ))}
      </div>

      {/* Progress Card */}
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold text-slate-900">
              {selectedExam ? (lang === 'ta' ? selectedExam.name_ta : selectedExam.name_en) : ''} —{' '}
              {t('பாடத்திட்ட முன்னேற்றம்', 'Completion Progress')}
            </p>
            <p className="text-xs text-slate-500">
              {allTopics.length > 0
                ? `${completedCount} / ${allTopics.length} ${t('தலைப்புகள் முடிக்கப்பட்டன', 'topics completed')}`
                : t(
                    'விரிவான துணைத் தலைப்புகள் நிர்வாகியால் சேர்க்கப்பட்டதும் இங்கே முன்னேற்றக் கண்காணிப்பு இயங்கும்.',
                    'Topic checkboxes activate once detailed topics are added via the Admin Dashboard.'
                  )}
            </p>
          </div>
          <span className="text-2xl font-extrabold text-brand-700">{completionPct}%</span>
        </div>
        <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-linear-to-r from-brand-700 to-saffron-500 transition-all duration-300"
            style={{ width: `${completionPct}%` }}
          />
        </div>
        {!user && (
          <p className="no-print mt-3 text-xs text-slate-600">
            {pick(translations.common.loginRequired, lang)}{' '}
            <Link to="/auth" className="font-semibold text-brand-700 underline">
              {pick(translations.nav.auth, lang)}
            </Link>
          </p>
        )}
        {actionMsg && (
          <p className="mt-2 text-xs font-semibold text-saffron-600">{actionMsg}</p>
        )}
      </div>

      {/* Filters */}
      <div className="no-print mb-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={pick(translations.common.search, lang)}
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 focus:border-brand-500 focus:outline-none"
        >
          <option value="all">{t('அனைத்து பாடங்களும்', 'All Subjects')}</option>
          {uniqueSubjects.map(([key, label]) => (
            <option key={key} value={key}>
              {lang === 'ta' ? label.ta : label.en}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={() => selectedExam && void loadSyllabus(selectedExam.id)} />
      ) : filteredUnits.length === 0 ? (
        <EmptyState
          title={t('பாடத்திட்டம் கிடைக்கவில்லை', 'No syllabus units found')}
          description={t('தேடல் அல்லது வடிப்பானை மாற்றி மீண்டும் முயற்சிக்கவும்.', 'Try changing your search or subject filter.')}
        />
      ) : (
        <div className="space-y-4">
          {filteredUnits.map((unit) => {
            const topics = unit.syllabus_topics ?? []
            const unitDone = topics.filter((tp) => completedIds.has(tp.id)).length
            return (
              <div
                key={unit.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
              >
                <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-brand-700 px-2.5 py-0.5 text-xs font-bold text-white">
                        {unit.unit_number}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        {lang === 'ta' ? unit.subject_ta : unit.subject_en}
                      </span>
                      <VerifiedBadge verified={unit.is_verified} />
                    </div>
                    <h2 className="mt-2 text-lg font-bold text-slate-900 tamil-leading">
                      {lang === 'ta' ? unit.title_ta : unit.title_en}
                    </h2>
                    <p className="mt-1 text-xs text-slate-600 tamil-leading">
                      {lang === 'ta' ? unit.description_ta : unit.description_en}
                    </p>
                  </div>
                  <div className="no-print flex shrink-0 items-center gap-2">
                    {topics.length > 0 && (
                      <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-brand-700 ring-1 ring-slate-200">
                        {unitDone}/{topics.length}
                      </span>
                    )}
                    {unit.pdf_url && (
                      <button
                        type="button"
                        onClick={() => openOrPrintPdf(unit.pdf_url)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100"
                      >
                        <Download className="h-3.5 w-3.5" />
                        PDF
                      </button>
                    )}
                  </div>
                </div>

                {topics.length > 0 ? (
                  <ul className="divide-y divide-slate-100">
                    {topics.map((topic) => {
                      const done = completedIds.has(topic.id)
                      const bm = bookmarkedIds.has(topic.id)
                      return (
                        <li
                          key={topic.id}
                          className="flex items-start justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50"
                        >
                          <button
                            type="button"
                            onClick={() => void handleToggleTopic(topic.id)}
                            className="flex flex-1 items-start gap-3 text-left"
                          >
                            {done ? (
                              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                            ) : (
                              <Circle className="mt-0.5 h-5 w-5 shrink-0 text-slate-300" />
                            )}
                            <div>
                              <p
                                className={`text-sm font-semibold tamil-leading ${
                                  done ? 'text-emerald-800 line-through' : 'text-slate-900'
                                }`}
                              >
                                {lang === 'ta' ? topic.title_ta : topic.title_en}
                              </p>
                              {(topic.details_ta || topic.details_en) && (
                                <p className="mt-0.5 text-xs text-slate-600 tamil-leading">
                                  {lang === 'ta' ? topic.details_ta : topic.details_en}
                                </p>
                              )}
                            </div>
                          </button>
                          <div className="no-print flex shrink-0 items-center gap-1">
                            {topic.pdf_url && (
                              <button
                                type="button"
                                onClick={() => openOrPrintPdf(topic.pdf_url)}
                                className="rounded-lg p-1.5 text-brand-700 hover:bg-brand-50"
                                title={pick(translations.common.downloadPdf, lang)}
                              >
                                <Download className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                void handleBookmarkTopic(topic.id, topic.title_ta, topic.title_en)
                              }
                              className={`rounded-lg p-1.5 transition ${
                                bm ? 'text-saffron-500 bg-saffron-50' : 'text-slate-400 hover:bg-slate-100'
                              }`}
                              title={pick(bm ? translations.common.bookmarked : translations.common.bookmark, lang)}
                            >
                              <Bookmark className={`h-4 w-4 ${bm ? 'fill-current' : ''}`} />
                            </button>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <div className="px-5 py-4 text-xs text-slate-500">
                    {t(
                      'இந்த அலகிற்கான விரிவான துணைத் தலைப்புகள் இன்னும் சேர்க்கப்படவில்லை. நிர்வாகப் பலகை வழியாக சேர்க்கலாம்.',
                      'Detailed sub-topics for this unit have not been added yet. Administrators can add and verify them from the Admin Dashboard.'
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
