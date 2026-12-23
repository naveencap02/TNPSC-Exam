import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import {
  Award,
  Bookmark as BookmarkIcon,
  BookOpen,
  ClipboardCheck,
  Flame,
  Save,
  Sparkles,
  Timer,
  TrendingUp,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useLanguage } from '../contexts/LanguageContext'
import { TN_DISTRICTS } from '../constants/subjects'
import {
  fetchExamCategories,
  fetchSyllabusByExam,
  fetchUserBookmarks,
  fetchUserMockTestAttempts,
  fetchUserProgress,
  fetchUserQuizAttempts,
} from '../services/api'
import type {
  Bookmark,
  ExamCategory,
  MockTestAttempt,
  QuizAttempt,
  SyllabusTopic,
  SyllabusUnit,
} from '../types/database'
import { ErrorState, LoadingState, PageHeader } from '../components/ui/States'

export function DashboardPage() {
  const { user, profile, loading: authLoading, updateProfile } = useAuth()
  const { lang, t, setLang } = useLanguage()
  const [exams, setExams] = useState<ExamCategory[]>([])
  const [units, setUnits] = useState<SyllabusUnit[]>([])
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set())
  const [quizzes, setQuizzes] = useState<QuizAttempt[]>([])
  const [mocks, setMocks] = useState<MockTestAttempt[]>([])
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Profile editor state
  const [fullName, setFullName] = useState('')
  const [selectedExamId, setSelectedExamId] = useState('')
  const [district, setDistrict] = useState('')
  const [saveMsg, setSaveMsg] = useState<string | null>(null)

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '')
      setSelectedExamId(profile.selected_exam_id || '')
      setDistrict(profile.district || '')
    }
  }, [profile])

  const loadData = async () => {
    if (!user) return
    setLoading(true)
    setError(null)
    try {
      const [{ data: examList }, qa, ma, bms, prog] = await Promise.all([
        fetchExamCategories(),
        fetchUserQuizAttempts(user.id),
        fetchUserMockTestAttempts(user.id),
        fetchUserBookmarks(user.id),
        fetchUserProgress(user.id),
      ])
      setExams(examList)
      setQuizzes(qa)
      setMocks(ma)
      setBookmarks(bms)
      setCompletedIds(new Set(prog.filter((p) => p.completed).map((p) => p.syllabus_topic_id)))

      const targetId = profile?.selected_exam_id || examList[0]?.id
      if (targetId) {
        const { data: syl } = await fetchSyllabusByExam(targetId)
        setUnits(syl)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user) void loadData()
  }, [user?.id, profile?.selected_exam_id])

  const selectedExam = exams.find((e) => e.id === profile?.selected_exam_id) ?? exams[0] ?? null

  const allTopics = useMemo<SyllabusTopic[]>(
    () => units.flatMap((u) => u.syllabus_topics ?? []),
    [units]
  )
  const doneTopics = allTopics.filter((tp) => completedIds.has(tp.id)).length
  const syllabusPct = allTopics.length > 0 ? Math.round((doneTopics / allTopics.length) * 100) : 0
  const nextTopics = allTopics.filter((tp) => !completedIds.has(tp.id)).slice(0, 5)

  const avgScore = useMemo(() => {
    const scores = [
      ...quizzes.map((q) => Number(q.percentage)),
      ...mocks.map((m) => Number(m.percentage)),
    ]
    if (scores.length === 0) return 0
    return Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
  }, [quizzes, mocks])

  const recentResults = useMemo(() => {
    const combined = [
      ...quizzes.map((q) => ({
        id: `q-${q.id}`,
        kind: lang === 'ta' ? 'வினாடி வினா' : 'Quiz',
        title: q.quizzes ? (lang === 'ta' ? q.quizzes.title_ta : q.quizzes.title_en) : 'Quiz',
        pct: Number(q.percentage),
        date: q.completed_at,
      })),
      ...mocks.map((m) => ({
        id: `m-${m.id}`,
        kind: lang === 'ta' ? 'மாதிரி தேர்வு' : 'Mock Test',
        title: m.mock_tests ? (lang === 'ta' ? m.mock_tests.title_ta : m.mock_tests.title_en) : 'Mock Test',
        pct: Number(m.percentage),
        date: m.completed_at,
      })),
    ]
    return combined.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 6)
  }, [quizzes, mocks, lang])

  if (authLoading) return <LoadingState />
  if (!user) return <Navigate to="/auth" replace />

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault()
    setSaveMsg(null)
    const realExamId = selectedExamId && !selectedExamId.startsWith('baseline-') ? selectedExamId : null
    const res = await updateProfile({
      full_name: fullName.trim(),
      selected_exam_id: realExamId,
      district: district || null,
      preferred_language: lang,
    })
    if (res.error) setSaveMsg(res.error)
    else setSaveMsg(t('சுயவிவரம் புதுப்பிக்கப்பட்டது!', 'Profile saved!'))
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        badge={t('மாணவர் பலகை', 'Student Dashboard')}
        title={`${t('வணக்கம்', 'Welcome')}, ${profile?.full_name || user.email?.split('@')[0]}!`}
        subtitle={
          selectedExam
            ? `${t('தேர்ந்தெடுத்த தேர்வு', 'Target Exam')}: ${lang === 'ta' ? selectedExam.name_ta : selectedExam.name_en}`
            : t('உங்கள் இலக்கு TNPSC குழுவைக் கீழே தேர்ந்தெடுக்கவும்.', 'Select your target TNPSC exam group below.')
        }
        actions={
          <div className="flex items-center gap-2 rounded-xl bg-saffron-50 px-3.5 py-2 text-sm font-bold text-saffron-600 ring-1 ring-saffron-200">
            <Flame className="h-4 w-4" />
            <span>
              {profile?.study_streak ?? 0} {t('நாள் தொடர் படிப்பு', 'day streak')}
            </span>
          </div>
        }
      />

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : (
        <div className="space-y-6">
          {/* Stat Cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <BookOpen className="h-5 w-5 text-brand-700" />
              <p className="mt-2 text-xs font-semibold text-slate-500">{t('பாடத்திட்டம்', 'Syllabus Progress')}</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">{syllabusPct}%</p>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-brand-700" style={{ width: `${syllabusPct}%` }} />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <Timer className="h-5 w-5 text-emerald-600" />
              <p className="mt-2 text-xs font-semibold text-slate-500">{t('வினாடி வினாக்கள்', 'Quizzes Attended')}</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">{quizzes.length}</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <ClipboardCheck className="h-5 w-5 text-indigo-600" />
              <p className="mt-2 text-xs font-semibold text-slate-500">{t('மாதிரி தேர்வுகள்', 'Mock Tests Completed')}</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">{mocks.length}</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <Award className="h-5 w-5 text-saffron-500" />
              <p className="mt-2 text-xs font-semibold text-slate-500">{t('சராசரி மதிப்பெண்', 'Average Score')}</p>
              <p className="mt-1 text-2xl font-extrabold text-brand-700">{avgScore}%</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Recent Results & Recommendations */}
            <div className="space-y-6 lg:col-span-7">
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <TrendingUp className="h-5 w-5 text-brand-700" />
                    {t('சமீபத்திய தேர்வு முடிவுகள்', 'Recent Test Results')}
                  </h2>
                  <Link to="/performance" className="text-xs font-semibold text-brand-700 hover:underline">
                    {t('விரிவான பகுப்பாய்வு', 'Full Analytics')} →
                  </Link>
                </div>
                {recentResults.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    {t('இன்னும் தேர்வு முடிவுகள் இல்லை. தினசரி வினாடி வினாவிலிருந்து தொடங்குங்கள்!', 'No test attempts yet. Start with a daily quiz!')}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {recentResults.map((r) => (
                      <div key={r.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5 text-sm">
                        <div>
                          <p className="font-semibold text-slate-900">{r.title}</p>
                          <p className="text-xs text-slate-500">
                            {r.kind} • {new Date(r.date).toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN')}
                          </p>
                        </div>
                        <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-brand-700 ring-1 ring-slate-200">
                          {r.pct.toFixed(1)}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900">
                  <Sparkles className="h-5 w-5 text-saffron-500" />
                  {t('அடுத்து படிக்கப் பரிந்துரைக்கப்படும் தலைப்புகள்', 'Recommended Next Topics')}
                </h2>
                {nextTopics.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    {t(
                      'பாடத்திட்டத்தில் தலைப்புகள் சேர்க்கப்பட்டதும், முடிக்கப்படாத அடுத்த தலைப்புகள் இங்கே பரிந்துரைக்கப்படும்.',
                      'Uncompleted topics from your target exam syllabus will be recommended here.'
                    )}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {nextTopics.map((tp) => (
                      <li key={tp.id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-sm">
                        <span className="font-medium text-slate-800">{lang === 'ta' ? tp.title_ta : tp.title_en}</span>
                        <Link
                          to={`/syllabus?exam=${selectedExam?.slug || 'group-4'}`}
                          className="shrink-0 text-xs font-semibold text-brand-700 hover:underline"
                        >
                          {t('தொடங்கு', 'Study')}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900">
                  <BookmarkIcon className="h-5 w-5 text-brand-700" />
                  {t('குறித்து வைத்தவை (Bookmarks)', 'Bookmarked Materials')}
                </h2>
                {bookmarks.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    {t('இன்னும் எதுவும் குறித்து வைக்கப்படவில்லை.', 'No bookmarks saved yet.')}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {bookmarks.slice(0, 8).map((b) => (
                      <li key={b.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2 text-sm">
                        <span className="font-medium text-slate-800">
                          {lang === 'ta' ? b.title_ta : b.title_en}
                        </span>
                        <span className="rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-500 ring-1 ring-slate-200">
                          {b.item_type.replace('_', ' ')}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            {/* Profile Editor */}
            <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
              <h2 className="mb-4 text-base font-bold text-slate-900">
                {t('எனது சுயவிவரம்', 'My Profile Settings')}
              </h2>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">{t('மின்னஞ்சல்', 'Email')}</label>
                  <input
                    type="email"
                    disabled
                    value={user.email ?? ''}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">{t('முழு பெயர்', 'Full Name')}</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    {t('இலக்கு TNPSC தேர்வு', 'Selected TNPSC Group')}
                  </label>
                  <select
                    value={selectedExamId}
                    onChange={(e) => setSelectedExamId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  >
                    <option value="">{t('-- தேர்வு செய்க --', '-- Select Exam --')}</option>
                    {exams.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {lang === 'ta' ? ex.name_ta : ex.name_en}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">{t('மாவட்டம்', 'District')}</label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  >
                    <option value="">{t('-- மாவட்டம் --', '-- Select District --')}</option>
                    {TN_DISTRICTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">{t('மொழி விருப்பம்', 'Preferred Language')}</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setLang('ta')}
                      className={`rounded-xl py-2 text-xs font-bold ${lang === 'ta' ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-700'}`}
                    >
                      தமிழ்
                    </button>
                    <button
                      type="button"
                      onClick={() => setLang('en')}
                      className={`rounded-xl py-2 text-xs font-bold ${lang === 'en' ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-700'}`}
                    >
                      English
                    </button>
                  </div>
                </div>
                {saveMsg && <p className="text-xs font-semibold text-emerald-700">{saveMsg}</p>}
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-800"
                >
                  <Save className="h-4 w-4" />
                  <span>{t('சுயவிவரத்தை சேமி', 'Save Profile')}</span>
                </button>
              </form>
            </aside>
          </div>
        </div>
      )}
    </div>
  )
}
