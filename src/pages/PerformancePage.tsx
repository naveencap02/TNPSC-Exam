import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AlertTriangle, BarChart3, CheckCircle2, TrendingUp } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useLanguage } from '../contexts/LanguageContext'
import { pick, translations } from '../i18n/translations'
import { getSubjectLabel } from '../constants/subjects'
import {
  fetchAllSyllabusUnits,
  fetchUserMockTestAttempts,
  fetchUserProgress,
  fetchUserQuizAttempts,
} from '../services/api'
import type { MockTestAttempt, QuizAttempt } from '../types/database'
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui/States'

export function PerformancePage() {
  const { lang, t } = useLanguage()
  const { user } = useAuth()
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([])
  const [mockAttempts, setMockAttempts] = useState<MockTestAttempt[]>([])
  const [syllabusTotal, setSyllabusTotal] = useState(0)
  const [syllabusDone, setSyllabusDone] = useState(0)
  const [trendMode, setTrendMode] = useState<'weekly' | 'monthly'>('weekly')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadData = async () => {
    if (!user) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const [qa, ma, units, prog] = await Promise.all([
        fetchUserQuizAttempts(user.id),
        fetchUserMockTestAttempts(user.id),
        fetchAllSyllabusUnits(),
        fetchUserProgress(user.id),
      ])
      setQuizAttempts(qa)
      setMockAttempts(ma)
      const totalTopics = units.reduce((acc, u) => acc + (u.syllabus_topics?.length ?? 0), 0)
      setSyllabusTotal(totalTopics)
      setSyllabusDone(prog.filter((p) => p.completed).length)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load analytics')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [user?.id])

  const analytics = useMemo(() => {
    const allPct = [
      ...quizAttempts.map((q) => Number(q.percentage)),
      ...mockAttempts.map((m) => Number(m.percentage)),
    ]
    const overallScore =
      allPct.length > 0 ? Math.round((allPct.reduce((a, b) => a + b, 0) / allPct.length) * 10) / 10 : 0

    // Aggregate subject breakdown
    const subjMap = new Map<string, { correct: number; total: number }>()
    const ingest = (bd: Record<string, { correct: number; total: number }> | undefined) => {
      if (!bd) return
      for (const [k, v] of Object.entries(bd)) {
        const cur = subjMap.get(k) ?? { correct: 0, total: 0 }
        subjMap.set(k, { correct: cur.correct + (v.correct || 0), total: cur.total + (v.total || 0) })
      }
    }
    quizAttempts.forEach((q) => ingest(q.subject_breakdown))
    mockAttempts.forEach((m) => ingest(m.subject_breakdown))

    const subjectData = Array.from(subjMap.entries()).map(([key, v]) => ({
      key,
      subject: getSubjectLabel(key, lang),
      accuracy: v.total > 0 ? Math.round((v.correct / v.total) * 100) : 0,
      attempts: v.total,
    }))
    subjectData.sort((a, b) => b.accuracy - a.accuracy)

    const strongSubjects = subjectData.filter((s) => s.accuracy >= 70)
    const weakSubjects = [...subjectData].filter((s) => s.accuracy < 60).sort((a, b) => a.accuracy - b.accuracy)

    // Weekly / Monthly trend
    const combined = [
      ...quizAttempts.map((q) => ({ date: new Date(q.completed_at), pct: Number(q.percentage) })),
      ...mockAttempts.map((m) => ({ date: new Date(m.completed_at), pct: Number(m.percentage) })),
    ].sort((a, b) => a.date.getTime() - b.date.getTime())

    const bucketMap = new Map<string, number[]>()
    for (const row of combined) {
      const key =
        trendMode === 'monthly'
          ? `${row.date.getFullYear()}-${String(row.date.getMonth() + 1).padStart(2, '0')}`
          : row.date.toISOString().slice(0, 10)
      const list = bucketMap.get(key) ?? []
      list.push(row.pct)
      bucketMap.set(key, list)
    }

    const trendData = Array.from(bucketMap.entries())
      .slice(-10)
      .map(([label, vals]) => ({
        label,
        score: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length),
      }))

    return { overallScore, subjectData, strongSubjects, weakSubjects, trendData }
  }, [quizAttempts, mockAttempts, lang, trendMode])

  if (!user) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          icon={<BarChart3 className="h-6 w-6" />}
          title={t('முன்னேற்றப் பகுப்பாய்வுக்கு உள்நுழையவும்', 'Sign in to view Performance Analysis')}
          description={t(
            'உங்கள் உண்மையான வினாடி வினா மற்றும் மாதிரி தேர்வு முடிவுகளின் அடிப்படையில் வரைபடங்களும் பரிந்துரைகளும் காண்பிக்கப்படும்.',
            'Charts and improvement suggestions are generated strictly from your actual saved quiz and mock test results.'
          )}
          action={
            <Link to="/auth" className="rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white">
              {pick(translations.nav.auth, lang)}
            </Link>
          }
        />
      </div>
    )
  }

  const syllabusPct = syllabusTotal > 0 ? Math.round((syllabusDone / syllabusTotal) * 100) : 0
  const hasAttempts = quizAttempts.length > 0 || mockAttempts.length > 0

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title={t('எனது முன்னேற்றப் பகுப்பாய்வு', 'Performance Analysis')}
        subtitle={t(
          'உங்கள் உண்மையான தேர்வு முடிவுகளின் அடிப்படையில் பாட வாரியான துல்லியம், பலம், பலவீனம் மற்றும் முன்னேற்றப் பரிந்துரைகள்.',
          'Real-time visual analytics computed solely from your actual quiz attempts, mock tests, and syllabus progress.'
        )}
      />

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : !hasAttempts ? (
        <EmptyState
          icon={<TrendingUp className="h-6 w-6" />}
          title={t('இன்னும் தேர்வு முடிவுகள் இல்லை', 'No test results yet')}
          description={t(
            'போலி வரைபடத் தரவு காட்டப்பட மாட்டாது. முதல் தினசரி வினாடி வினா அல்லது மாதிரி தேர்வை எழுதியதும் உங்கள் பகுப்பாய்வு இங்கே தோன்றும்.',
            'No placeholder chart numbers are shown. Complete your first daily quiz or mock test to unlock real analytics.'
          )}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link to="/daily-quiz" className="rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white">
                {pick(translations.nav.dailyQuiz, lang)}
              </Link>
              <Link to="/mock-tests" className="rounded-xl bg-saffron-500 px-4 py-2 text-sm font-semibold text-white">
                {pick(translations.nav.mockTest, lang)}
              </Link>
            </div>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Summary cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold text-slate-500">{t('மொத்த சராசரி', 'Overall Score')}</p>
              <p className="mt-1 text-3xl font-extrabold text-brand-700">{analytics.overallScore}%</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold text-slate-500">{t('வினாடி வினாக்கள்', 'Quizzes Attended')}</p>
              <p className="mt-1 text-3xl font-extrabold text-slate-900">{quizAttempts.length}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold text-slate-500">{t('மாதிரி தேர்வுகள்', 'Mock Tests Completed')}</p>
              <p className="mt-1 text-3xl font-extrabold text-slate-900">{mockAttempts.length}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold text-slate-500">{t('பாடத்திட்டம்', 'Syllabus Completed')}</p>
              <p className="mt-1 text-3xl font-extrabold text-saffron-600">{syllabusPct}%</p>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="mb-4 text-base font-bold text-slate-900">
                {t('பாட வாரியான செயல்திறன் (%)', 'Subject-wise Performance (%)')}
              </h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.subjectData} margin={{ top: 8, right: 8, left: -16, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="subject" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="accuracy" fill="#0b3b8c" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  {trendMode === 'weekly'
                    ? t('வாராந்திர / நாள் வாரியான போக்கு', 'Recent Score Trend')
                    : t('மாதாந்திர செயல்திறன் போக்கு', 'Monthly Performance Trend')}
                </h2>
                <div className="flex gap-1 rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setTrendMode('weekly')}
                    className={`rounded-md px-2.5 py-1 ${trendMode === 'weekly' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'}`}
                  >
                    {t('வாராந்திரம்', 'Weekly')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTrendMode('monthly')}
                    className={`rounded-md px-2.5 py-1 ${trendMode === 'monthly' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'}`}
                  >
                    {t('மாதாந்திரம்', 'Monthly')}
                  </button>
                </div>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.trendData} margin={{ top: 8, right: 16, left: -16, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="score" stroke="#f07d1a" strokeWidth={3} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Strong & Weak Subjects + Improvement Suggestions */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6">
              <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-emerald-900">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                {t('பலமான பாடங்கள் (≥ 70%)', 'Strong Subjects (≥ 70%)')}
              </h2>
              {analytics.strongSubjects.length === 0 ? (
                <p className="text-sm text-emerald-800/80">
                  {t('இன்னும் 70% அல்லது அதற்கு மேல் மதிப்பெண் பெற்ற பாடம் இல்லை. தொடர்ந்து பயிற்சி செய்யுங்கள்!', 'Keep practicing — subjects at or above 70% accuracy will appear here.')}
                </p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {analytics.strongSubjects.map((s) => (
                    <li key={s.key} className="flex justify-between rounded-lg bg-white px-3.5 py-2 font-medium text-emerald-900">
                      <span>{s.subject}</span>
                      <span className="font-bold">{s.accuracy}%</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl border border-saffron-200 bg-saffron-50/70 p-6">
              <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900">
                <AlertTriangle className="h-5 w-5 text-saffron-600" />
                {t('மேம்படுத்த வேண்டிய பாடங்கள் (< 60%)', 'Weak Subjects & Suggestions (< 60%)')}
              </h2>
              {analytics.weakSubjects.length === 0 ? (
                <p className="text-sm text-slate-700">
                  {t('அனைத்து முயற்சி செய்த பாடங்களிலும் 60%-க்கு மேல் உள்ளீர்கள். சிறப்பான பணி!', 'Great work — none of your attempted subjects are currently below 60%.')}
                </p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {analytics.weakSubjects.map((s) => (
                    <li key={s.key} className="rounded-lg bg-white px-3.5 py-2.5">
                      <div className="flex justify-between font-semibold text-slate-900">
                        <span>{s.subject}</span>
                        <span className="text-saffron-600">{s.accuracy}%</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {t(
                          `பரிந்துரை: ${s.subject} குறிப்புகளை மீள்பார்வை செய்து தலைப்பு வாரியான வினாடி வினாவை முயற்சிக்கவும்.`,
                          `Suggestion: Revise ${s.subject} notes and take a topic-wise quiz to improve accuracy.`
                        )}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Histories */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="mb-3 text-base font-bold text-slate-900">{t('வினாடி வினா வரலாறு', 'Quiz History')}</h2>
              <div className="space-y-2">
                {quizAttempts.slice(0, 8).map((q) => (
                  <div key={q.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
                    <span className="truncate font-medium text-slate-800">
                      {q.quizzes ? (lang === 'ta' ? q.quizzes.title_ta : q.quizzes.title_en) : 'Quiz'}
                    </span>
                    <span className="shrink-0 font-bold text-brand-700">{Number(q.percentage).toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="mb-3 text-base font-bold text-slate-900">{t('மாதிரி தேர்வு வரலாறு', 'Mock Test History')}</h2>
              {mockAttempts.length === 0 ? (
                <p className="text-sm text-slate-500">{t('இன்னும் மாதிரி தேர்வு எழுதவில்லை.', 'No mock tests completed yet.')}</p>
              ) : (
                <div className="space-y-2">
                  {mockAttempts.slice(0, 8).map((m) => (
                    <div key={m.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
                      <span className="truncate font-medium text-slate-800">
                        {m.mock_tests ? (lang === 'ta' ? m.mock_tests.title_ta : m.mock_tests.title_en) : 'Mock Test'}
                      </span>
                      <span className="shrink-0 font-bold text-saffron-600">{Number(m.percentage).toFixed(1)}%</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
