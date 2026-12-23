import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Bookmark, ChevronDown, ChevronUp, Download, FileText, Search } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useLanguage } from '../contexts/LanguageContext'
import { pick, translations } from '../i18n/translations'
import { STUDY_SUBJECTS } from '../constants/subjects'
import { fetchStudyMaterials, fetchUserBookmarks, toggleBookmark } from '../services/api'
import type { StudyMaterial } from '../types/database'
import { EmptyState, ErrorState, LoadingState, PageHeader, VerifiedBadge } from '../components/ui/States'
import { openOrPrintPdf } from '../lib/pdf'

export function StudyMaterialsPage() {
  const { lang, t } = useLanguage()
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [subjectKey, setSubjectKey] = useState(searchParams.get('subject') || 'all')
  const [query, setQuery] = useState('')
  const [materials, setMaterials] = useState<StudyMaterial[]>([])
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set())
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const loadMaterials = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchStudyMaterials(
        subjectKey === 'all' ? undefined : { subjectKey }
      )
      setMaterials(data)
      if (user) {
        const bms = await fetchUserBookmarks(user.id)
        setBookmarkedIds(
          new Set(bms.filter((b) => b.item_type === 'study_material').map((b) => b.item_id))
        )
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load study materials')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadMaterials()
  }, [subjectKey, user?.id])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return materials
    return materials.filter(
      (m) =>
        m.title_ta.toLowerCase().includes(q) ||
        m.title_en.toLowerCase().includes(q) ||
        m.chapter_ta.toLowerCase().includes(q) ||
        m.chapter_en.toLowerCase().includes(q)
    )
  }, [materials, query])

  const handleSubject = (key: string) => {
    setSubjectKey(key)
    if (key === 'all') setSearchParams({})
    else setSearchParams({ subject: key })
  }

  const handleBookmark = async (m: StudyMaterial) => {
    if (!user) {
      setNotice(pick(translations.common.loginRequired, lang))
      return
    }
    try {
      const added = await toggleBookmark(
        user.id,
        'study_material',
        m.id,
        m.title_ta,
        m.title_en,
        bookmarkedIds.has(m.id)
      )
      setBookmarkedIds((prev) => {
        const next = new Set(prev)
        if (added) next.add(m.id)
        else next.delete(m.id)
        return next
      })
      setNotice(null)
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to update bookmark')
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 print-container">
      <PageHeader
        badge={pick(translations.common.free, lang)}
        title={t('இலவச படிப்பு குறிப்புகள்', 'Free Study Materials')}
        subtitle={t(
          '10 முக்கிய பாடங்களுக்கான அத்தியாய குறிப்புகள், முக்கிய வினாக்கள், பயிற்சி வினாக்கள் மற்றும் PDF பதிவிறக்கம்.',
          'Chapter-wise notes, PDF downloads, important questions, and practice questions across all 10 core subjects.'
        )}
      />

      {/* Subject Pills */}
      <div className="no-print mb-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => handleSubject('all')}
          className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
            subjectKey === 'all'
              ? 'bg-brand-700 text-white'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-brand-50'
          }`}
        >
          {pick(translations.common.all, lang)}
        </button>
        {STUDY_SUBJECTS.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => handleSubject(s.key)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              subjectKey === s.key
                ? 'bg-brand-700 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-brand-50'
            }`}
          >
            {lang === 'ta' ? s.ta : s.en}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="no-print relative mb-6 max-w-xl">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('அத்தியாயம் அல்லது குறிப்புகளைத் தேடு...', 'Search chapters or notes...')}
          className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm focus:border-brand-500 focus:outline-none"
        />
      </div>

      {notice && (
        <div className="mb-4 rounded-xl bg-saffron-50 px-4 py-2.5 text-sm font-medium text-saffron-600">
          {notice}
        </div>
      )}

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={loadMaterials} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title={t('படிப்பு குறிப்புகள் இன்னும் வெளியிடப்படவில்லை', 'No study materials published yet')}
          description={t(
            'தவறான கல்வித் தகவல்களைத் தவிர்ப்பதற்காக, சரிபார்க்கப்பட்ட குறிப்புகள் மற்றும் PDF கோப்புகள் மட்டுமே நிர்வாகப் பலகை வழியாக வெளியிடப்படும்.',
            'To avoid inaccurate educational facts, only verified notes and PDFs published via the Admin CMS appear here.'
          )}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((m) => {
            const isOpen = expandedId === m.id
            const bm = bookmarkedIds.has(m.id)
            return (
              <article
                key={m.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
              >
                <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700">
                        {lang === 'ta' ? m.subject_ta : m.subject_en}
                      </span>
                      {(m.chapter_ta || m.chapter_en) && (
                        <span className="text-xs font-medium text-slate-500">
                          {lang === 'ta' ? m.chapter_ta : m.chapter_en}
                        </span>
                      )}
                      <VerifiedBadge verified={m.is_verified} />
                    </div>
                    <h2 className="text-lg font-bold text-slate-900 tamil-leading">
                      {lang === 'ta' ? m.title_ta : m.title_en}
                    </h2>
                    {m.source_reference && (
                      <p className="text-xs text-slate-500">
                        {t('ஆதாரம்', 'Source')}: {m.source_reference}
                      </p>
                    )}
                  </div>

                  <div className="no-print flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openOrPrintPdf(m.pdf_url)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>{m.pdf_url ? 'PDF' : pick(translations.common.printPdf, lang)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleBookmark(m)}
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        bm
                          ? 'bg-saffron-50 text-saffron-600 ring-1 ring-saffron-200'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      <Bookmark className={`h-3.5 w-3.5 ${bm ? 'fill-current' : ''}`} />
                      <span>{pick(bm ? translations.common.bookmarked : translations.common.bookmark, lang)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : m.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-800"
                    >
                      <span>{isOpen ? t('சுருக்கு', 'Hide') : t('விரிவாகப் படி', 'Read Notes')}</span>
                      {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="space-y-6 border-t border-slate-100 bg-slate-50/60 p-5">
                    <div className="whitespace-pre-line text-sm text-slate-800 tamil-leading">
                      {lang === 'ta' ? m.notes_ta : m.notes_en}
                    </div>

                    {m.important_questions?.length > 0 && (
                      <div>
                        <h3 className="mb-3 text-sm font-bold text-brand-800">
                          {t('முக்கிய வினாக்கள்', 'Important Questions')}
                        </h3>
                        <div className="space-y-2">
                          {m.important_questions.map((iq, idx) => (
                            <div key={idx} className="rounded-xl border border-slate-200 bg-white p-3.5">
                              <p className="text-sm font-semibold text-slate-900 tamil-leading">
                                {idx + 1}. {lang === 'ta' ? iq.question_ta : iq.question_en}
                              </p>
                              <p className="mt-1 text-xs text-slate-600 tamil-leading">
                                <strong>{t('விடை', 'Answer')}:</strong>{' '}
                                {lang === 'ta' ? iq.answer_ta : iq.answer_en}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {m.practice_questions?.length > 0 && (
                      <div>
                        <h3 className="mb-3 text-sm font-bold text-brand-800">
                          {t('பயிற்சி வினாக்கள்', 'Practice Questions')}
                        </h3>
                        <div className="space-y-2">
                          {m.practice_questions.map((pq, idx) => (
                            <details key={idx} className="rounded-xl border border-slate-200 bg-white p-3.5">
                              <summary className="cursor-pointer text-sm font-semibold text-slate-900 tamil-leading">
                                {idx + 1}. {lang === 'ta' ? pq.question_ta : pq.question_en}
                              </summary>
                              <p className="mt-2 border-t border-slate-100 pt-2 text-xs text-emerald-700 tamil-leading">
                                <strong>{t('விடை', 'Answer')}:</strong>{' '}
                                {lang === 'ta' ? pq.answer_ta : pq.answer_en}
                              </p>
                            </details>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
