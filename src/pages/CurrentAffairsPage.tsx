import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bookmark,
  Calendar,
  Download,
  ExternalLink,
  Newspaper,
  Timer,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useLanguage } from '../contexts/LanguageContext'
import { pick, translations } from '../i18n/translations'
import { CURRENT_AFFAIRS_CATEGORIES, getCACategoryLabel } from '../constants/subjects'
import { fetchCurrentAffairs, fetchUserBookmarks, toggleBookmark } from '../services/api'
import type { CurrentAffair } from '../types/database'
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui/States'
import { openOrPrintPdf } from '../lib/pdf'

export function CurrentAffairsPage() {
  const { lang, t } = useLanguage()
  const { user } = useAuth()
  const [items, setItems] = useState<CurrentAffair[]>([])
  const [category, setCategory] = useState('all')
  const [monthKey, setMonthKey] = useState('all')
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const loadData = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchCurrentAffairs({ category, monthKey })
      setItems(data)
      if (user) {
        const bms = await fetchUserBookmarks(user.id)
        setBookmarkedIds(
          new Set(bms.filter((b) => b.item_type === 'current_affair').map((b) => b.item_id))
        )
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load current affairs')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [category, monthKey, user?.id])

  const months = useMemo(() => {
    const set = new Set<string>()
    for (const item of items) {
      if (item.month_key) set.add(item.month_key)
    }
    return Array.from(set).sort().reverse()
  }, [items])

  const handleBookmark = async (item: CurrentAffair) => {
    if (!user) {
      setNotice(pick(translations.common.loginRequired, lang))
      return
    }
    try {
      const added = await toggleBookmark(
        user.id,
        'current_affair',
        item.id,
        item.title_ta,
        item.title_en,
        bookmarkedIds.has(item.id)
      )
      setBookmarkedIds((prev) => {
        const next = new Set(prev)
        if (added) next.add(item.id)
        else next.delete(item.id)
        return next
      })
      setNotice(null)
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to bookmark')
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 print-container">
      <PageHeader
        badge={pick(translations.common.free, lang)}
        title={t('நடப்பு நிகழ்வுகள்', 'Current Affairs')}
        subtitle={t(
          'தமிழ்நாடு, இந்தியா, உலகம், அறிவியல், பொருளாதாரம் மற்றும் அரசுத் திட்டங்கள் குறித்த ஆதாரத்துடன் கூடிய தினசரி & மாதாந்திர நிகழ்வுகள்.',
          'Verified, source-referenced daily and monthly current affairs across Tamil Nadu, India, World, Science, Economy, and Schemes.'
        )}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              to="/daily-quiz?type=current_affairs"
              className="inline-flex items-center gap-1.5 rounded-xl bg-saffron-500 px-4 py-2 text-sm font-semibold text-white hover:bg-saffron-600"
            >
              <Timer className="h-4 w-4" />
              <span>{t('நடப்பு நிகழ்வு வினாடி வினா', 'Current Affairs Quiz')}</span>
            </Link>
            <button
              type="button"
              onClick={() => openOrPrintPdf()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              <span>{pick(translations.common.printPdf, lang)}</span>
            </button>
          </div>
        }
      />

      {/* Category Filters */}
      <div className="no-print mb-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCategory('all')}
          className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
            category === 'all'
              ? 'bg-brand-700 text-white'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-brand-50'
          }`}
        >
          {pick(translations.common.all, lang)}
        </button>
        {CURRENT_AFFAIRS_CATEGORIES.map((cat) => (
          <button
            key={cat.key}
            type="button"
            onClick={() => setCategory(cat.key)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              category === cat.key
                ? 'bg-brand-700 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-brand-50'
            }`}
          >
            {lang === 'ta' ? cat.ta : cat.en}
          </button>
        ))}
      </div>

      {/* Month Filter */}
      {months.length > 0 && (
        <div className="no-print mb-6 flex items-center gap-2">
          <Calendar className="h-4 w-4 text-slate-500" />
          <select
            value={monthKey}
            onChange={(e) => setMonthKey(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700"
          >
            <option value="all">{t('அனைத்து மாதங்களும்', 'All Months')}</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      )}

      {notice && (
        <div className="mb-4 rounded-xl bg-saffron-50 px-4 py-2.5 text-sm font-medium text-saffron-600">
          {notice}
        </div>
      )}

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Newspaper className="h-6 w-6" />}
          title={t('நடப்பு நிகழ்வுகள் இன்னும் வெளியிடப்படவில்லை', 'No current affairs published yet')}
          description={t(
            'போலி செய்திகள் அல்லது தேதிகள் எதுவும் காட்டப்பட மாட்டாது. நிர்வாகி அதிகாரப்பூர்வ ஆதார இணைப்புடன் வெளியிடும் கட்டுரைகள் மட்டுமே இங்கே தோன்றும்.',
            'No fabricated news or dates are ever displayed. Only articles published by an admin with verified source references appear here.'
          )}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {items.map((item) => {
            const bm = bookmarkedIds.has(item.id)
            return (
              <article
                key={item.id}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-md bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700">
                    {getCACategoryLabel(item.category, lang)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                    <Calendar className="h-3.5 w-3.5" />
                    {item.published_date}
                  </span>
                </div>

                <h2 className="text-lg font-bold text-slate-900 tamil-leading">
                  {lang === 'ta' ? item.title_ta : item.title_en}
                </h2>
                <p className="mt-2 text-sm font-medium text-slate-700 tamil-leading">
                  {lang === 'ta' ? item.summary_ta : item.summary_en}
                </p>
                <div className="mt-3 flex-1 whitespace-pre-line text-sm text-slate-600 tamil-leading">
                  {lang === 'ta' ? item.content_ta : item.content_en}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <a
                    href={item.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
                  >
                    <span>{t('ஆதாரம்', 'Source')}: {item.source_name}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <div className="no-print flex items-center gap-2">
                    {item.pdf_url && (
                      <button
                        type="button"
                        onClick={() => openOrPrintPdf(item.pdf_url)}
                        className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                      >
                        PDF
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleBookmark(item)}
                      className={`rounded-lg p-1.5 ${
                        bm ? 'bg-saffron-50 text-saffron-500' : 'text-slate-400 hover:bg-slate-100'
                      }`}
                    >
                      <Bookmark className={`h-4 w-4 ${bm ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
