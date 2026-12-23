import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Flag,
  Play,
  XCircle,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useLanguage } from '../contexts/LanguageContext'
import { pick, translations } from '../i18n/translations'
import { getSubjectLabel } from '../constants/subjects'
import {
  fetchExamCategories,
  fetchMockTestQuestions,
  fetchMockTests,
  fetchUserMockTestAttempts,
  saveMockTestAttempt,
} from '../services/api'
import type { ExamCategory, MockTest, MockTestAttempt, MockTestQuestion } from '../types/database'
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui/States'
import { Modal } from '../components/ui/Modal'

function formatTimer(sec: number): string {
  const s = Math.max(0, sec)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  return h > 0
    ? `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
    : `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
}

export function MockTestPage() {
  const { lang, t } = useLanguage()
  const { user, refreshProfile } = useAuth()
  const [exams, setExams] = useState<ExamCategory[]>([])
  const [examFilter, setExamFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState<'all' | 'full' | 'subject' | 'pyq'>('all')
  const [tests, setTests] = useState<MockTest[]>([])
  const [pastAttempts, setPastAttempts] = useState<MockTestAttempt[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Active exam engine state
  const [activeTest, setActiveTest] = useState<MockTest | null>(null)
  const [questions, setQuestions] = useState<MockTestQuestion[]>([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [marked, setMarked] = useState<Set<string>>(new Set())
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [result, setResult] = useState<MockTestAttempt | null>(null)
  const [saveNote, setSaveNote] = useState<string | null>(null)
  const startedAtRef = useRef<number>(0)

  const loadData = async () => {
    setLoading(true)
    setError(null)
    try {
      const [{ data: examList }, testList] = await Promise.all([
        fetchExamCategories(),
        fetchMockTests(),
      ])
      setExams(examList)
      setTests(testList)
      if (user) {
        setPastAttempts(await fetchUserMockTestAttempts(user.id))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load mock tests')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [user?.id])

  const filteredTests = useMemo(() => {
    return tests.filter((m) => {
      if (examFilter !== 'all' && m.exam_category_id !== examFilter) return false
      if (typeFilter !== 'all' && m.test_type !== typeFilter) return false
      return true
    })
  }, [tests, examFilter, typeFilter])

  useEffect(() => {
    if (!activeTest || result || questions.length === 0) return
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id)
          void handleSubmit()
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [activeTest, result, questions.length])

  const startTest = async (test: MockTest) => {
    setLoading(true)
    setError(null)
    try {
      const qs = await fetchMockTestQuestions(test.id)
      if (qs.length === 0) {
        setError(
          t(
            'இந்த மாதிரி தேர்வில் இன்னும் வினாக்கள் சேர்க்கப்படவில்லை.',
            'No questions have been added to this mock test yet.'
          )
        )
        return
      }
      setActiveTest(test)
      setQuestions(qs)
      setCurrentIdx(0)
      setAnswers({})
      setMarked(new Set())
      setResult(null)
      setSaveNote(null)
      setSecondsLeft((test.duration_minutes || 180) * 60)
      startedAtRef.current = Date.now()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load mock test')
    } finally {
      setLoading(false)
    }
  }

  const toggleReview = (qId: string) => {
    setMarked((prev) => {
      const next = new Set(prev)
      if (next.has(qId)) next.delete(qId)
      else next.add(qId)
      return next
    })
  }

  const handleSubmit = async () => {
    if (!activeTest || result) return
    setConfirmOpen(false)
    const timeTaken = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000))
    const mpq = Number(activeTest.marks_per_question) || 1.5
    const neg = Number(activeTest.negative_marks) || 0

    let correct = 0
    let incorrect = 0
    let unanswered = 0
    const breakdown: Record<string, { correct: number; total: number }> = {}

    for (const q of questions) {
      const sk = q.subject_key || 'general_studies'
      if (!breakdown[sk]) breakdown[sk] = { correct: 0, total: 0 }
      breakdown[sk].total += 1
      const ans = answers[q.id]
      if (ans === undefined) unanswered += 1
      else if (ans === q.correct_option_index) {
        correct += 1
        breakdown[sk].correct += 1
      } else {
        incorrect += 1
      }
    }

    const maxScore = Math.round(questions.length * mpq * 100) / 100
    const rawScore = Math.max(0, correct * mpq - incorrect * neg)
    const score = Math.round(rawScore * 100) / 100
    const percentage = maxScore > 0 ? Math.round((score / maxScore) * 10000) / 100 : 0

    const localAttempt: MockTestAttempt = {
      id: 'local',
      user_id: user?.id ?? 'guest',
      mock_test_id: activeTest.id,
      score,
      max_score: maxScore,
      correct_count: correct,
      incorrect_count: incorrect,
      unanswered_count: unanswered,
      percentage,
      time_taken_seconds: timeTaken,
      answers,
      marked_for_review: Array.from(marked),
      subject_breakdown: breakdown,
      completed_at: new Date().toISOString(),
    }
    setResult(localAttempt)

    if (user) {
      try {
        await saveMockTestAttempt({
          user_id: user.id,
          mock_test_id: activeTest.id,
          score,
          max_score: maxScore,
          correct_count: correct,
          incorrect_count: incorrect,
          unanswered_count: unanswered,
          percentage,
          time_taken_seconds: timeTaken,
          answers,
          marked_for_review: Array.from(marked),
          subject_breakdown: breakdown,
        })
        setSaveNote(t('தேர்வு முடிவு சேமிக்கப்பட்டது!', 'Mock test result saved to your profile!'))
        await refreshProfile()
        setPastAttempts(await fetchUserMockTestAttempts(user.id))
      } catch (err) {
        setSaveNote(err instanceof Error ? err.message : 'Unable to save result.')
      }
    } else {
      setSaveNote(pick(translations.common.loginRequired, lang))
    }
  }

  // Detailed Result Page
  if (activeTest && result) {
    const previousSameTest = pastAttempts.filter((a) => a.mock_test_id === activeTest.id)
    const avgPrevious =
      previousSameTest.length > 0
        ? Math.round(
            previousSameTest.reduce((acc, a) => acc + Number(a.percentage), 0) / previousSameTest.length
          )
        : null

    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div className="rounded-2xl border border-brand-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="rounded-md bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700">
                {t('தேர்வு முடிவு பகுப்பாய்வு', 'Mock Test Result Analysis')}
              </span>
              <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
                {lang === 'ta' ? activeTest.title_ta : activeTest.title_en}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveTest(null)
                setResult(null)
                setQuestions([])
              }}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {t('பட்டியலுக்கு திரும்பு', 'Back to Tests')}
            </button>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-5">
            <div className="rounded-xl bg-brand-50 p-4 text-center">
              <p className="text-xs font-semibold text-brand-700">{t('மதிப்பெண்', 'Score')}</p>
              <p className="mt-1 text-xl font-extrabold text-brand-900">{result.score}/{result.max_score}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 text-center">
              <p className="text-xs font-semibold text-slate-600">{t('சதவீதம்', 'Percentage')}</p>
              <p className="mt-1 text-xl font-extrabold text-slate-900">{result.percentage}%</p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-4 text-center">
              <p className="text-xs font-semibold text-emerald-700">{t('சரி', 'Correct')}</p>
              <p className="mt-1 text-xl font-extrabold text-emerald-800">{result.correct_count}</p>
            </div>
            <div className="rounded-xl bg-red-50 p-4 text-center">
              <p className="text-xs font-semibold text-red-700">{t('தவறு', 'Incorrect')}</p>
              <p className="mt-1 text-xl font-extrabold text-red-800">{result.incorrect_count}</p>
            </div>
            <div className="rounded-xl bg-amber-50 p-4 text-center">
              <p className="text-xs font-semibold text-amber-700">{t('விடுபட்டவை', 'Unanswered')}</p>
              <p className="mt-1 text-xl font-extrabold text-amber-800">{result.unanswered_count}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>{t('எடுத்துக்கொண்ட நேரம்', 'Time Taken')}: {formatTimer(result.time_taken_seconds)}</span>
            {avgPrevious !== null && (
              <span>
                {t('முந்தைய சராசரி', 'Your average on this test')}: <strong>{avgPrevious}%</strong>
              </span>
            )}
          </div>
          {saveNote && (
            <p className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700">
              {saveNote}
            </p>
          )}
        </div>

        {/* Subject Breakdown */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="mb-4 text-lg font-bold text-slate-900">
            {t('பாட வாரியான பகுப்பாய்வு', 'Subject-wise Breakdown')}
          </h2>
          <div className="space-y-3">
            {Object.entries(result.subject_breakdown).map(([sk, stat]) => {
              const pct = stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0
              return (
                <div key={sk}>
                  <div className="mb-1 flex justify-between text-xs font-semibold">
                    <span>{getSubjectLabel(sk, lang)}</span>
                    <span>{stat.correct}/{stat.total} ({pct}%)</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-brand-700" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Question-by-question review */}
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">
            {t('வினா வாரியான விளக்கம்', 'Answer Review')}
          </h2>
          {questions.map((q, idx) => {
            const ans = result.answers[q.id]
            const isCorrect = ans === q.correct_option_index
            const opts = lang === 'ta' ? q.options_ta : q.options_en
            return (
              <div key={q.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-start gap-2.5">
                  {ans === undefined ? (
                    <span className="mt-0.5 h-5 w-5 shrink-0 rounded-full bg-amber-100 text-center text-xs font-bold leading-5 text-amber-700">?</span>
                  ) : isCorrect ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  ) : (
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
                  )}
                  <div className="flex-1">
                    <p className="text-sm font-bold text-slate-900 tamil-leading">
                      {idx + 1}. {lang === 'ta' ? q.question_ta : q.question_en}
                    </p>
                    <p className="mt-1.5 text-xs text-slate-600">
                      {t('உங்கள் பதில்', 'Your Answer')}:{' '}
                      <strong>{ans !== undefined ? opts[ans] : t('விடுபட்டது', 'Unanswered')}</strong>
                    </p>
                    <p className="mt-1 text-xs font-semibold text-emerald-700">
                      {t('சரியான பதில்', 'Correct Answer')}: {opts[q.correct_option_index]}
                    </p>
                    {(q.explanation_ta || q.explanation_en) && (
                      <p className="mt-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-700 tamil-leading">
                        {lang === 'ta' ? q.explanation_ta : q.explanation_en}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  // Active Exam Engine
  if (activeTest && questions.length > 0) {
    const q = questions[currentIdx]
    const opts = lang === 'ta' ? q.options_ta : q.options_en
    const answeredCount = Object.keys(answers).length
    const isMarked = marked.has(q.id)

    return (
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Top bar */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div>
            <h1 className="text-base font-bold text-slate-900 sm:text-lg">
              {lang === 'ta' ? activeTest.title_ta : activeTest.title_en}
            </h1>
            <p className="text-xs text-slate-500">
              {lang === 'ta' ? q.section_ta : q.section_en} • {t('வினா', 'Q')} {currentIdx + 1}/{questions.length}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold ${
                secondsLeft < 300 ? 'bg-red-50 text-red-700 ring-1 ring-red-200' : 'bg-brand-50 text-brand-700'
              }`}
            >
              <Clock className="h-4 w-4" />
              {formatTimer(secondsLeft)}
            </span>
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="rounded-xl bg-saffron-500 px-4 py-2 text-sm font-bold text-white hover:bg-saffron-600"
            >
              {t('தேர்வை சமர்ப்பி', 'Submit Test')}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Question Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-8">
            <div className="mb-4 flex items-center justify-between">
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                {t('வினா', 'Question')} {currentIdx + 1}
              </span>
              <button
                type="button"
                onClick={() => toggleReview(q.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  isMarked
                    ? 'bg-saffron-100 text-saffron-700'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                <span>{isMarked ? t('மறுபரிசீலனைக்கு குறிக்கப்பட்டது', 'Marked for Review') : t('மறுபரிசீலனைக்கு குறி', 'Mark for Review')}</span>
              </button>
            </div>

            <p className="text-base font-bold text-slate-900 sm:text-lg tamil-leading">
              {lang === 'ta' ? q.question_ta : q.question_en}
            </p>

            <div className="mt-5 space-y-3">
              {opts.map((opt, idx) => {
                const selected = answers[q.id] === idx
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                    className={`flex w-full items-center gap-3 rounded-xl border-2 px-4 py-3 text-left text-sm font-medium transition tamil-leading ${
                      selected
                        ? 'border-brand-700 bg-brand-50 text-brand-900'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-brand-300'
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                        selected ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span>{opt}</span>
                  </button>
                )
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-5">
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40"
                >
                  {t('முந்தையது', 'Previous')}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAnswers((prev) => {
                      const next = { ...prev }
                      delete next[q.id]
                      return next
                    })
                  }
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50"
                >
                  {t('பதில் நீக்கு', 'Clear')}
                </button>
              </div>
              <button
                type="button"
                disabled={currentIdx === questions.length - 1}
                onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                className="rounded-xl bg-brand-700 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-40"
              >
                {t('அடுத்தது', 'Next')}
              </button>
            </div>
          </div>

          {/* Question Navigation Palette */}
          <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4">
            <h2 className="mb-3 text-sm font-bold text-slate-900">
              {t('வினாக்கள் பட்டியல்', 'Question Navigator')}
            </h2>
            <div className="mb-4 flex flex-wrap gap-3 text-[11px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1"><span className="h-3 w-3 rounded bg-emerald-500" /> {t('பதில்', 'Answered')} ({answeredCount})</span>
              <span className="inline-flex items-center gap-1"><span className="h-3 w-3 rounded bg-saffron-500" /> {t('குறித்தவை', 'Review')} ({marked.size})</span>
              <span className="inline-flex items-center gap-1"><span className="h-3 w-3 rounded bg-slate-200" /> {t('மீதம்', 'Unanswered')} ({questions.length - answeredCount})</span>
            </div>
            <div className="grid grid-cols-6 gap-2 sm:grid-cols-8 lg:grid-cols-5">
              {questions.map((item, idx) => {
                const isAns = answers[item.id] !== undefined
                const isRev = marked.has(item.id)
                const isCur = idx === currentIdx
                let cls = 'bg-slate-100 text-slate-700'
                if (isRev) cls = 'bg-saffron-500 text-white'
                else if (isAns) cls = 'bg-emerald-500 text-white'
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-9 rounded-lg text-xs font-bold transition ${cls} ${
                      isCur ? 'ring-2 ring-brand-700 ring-offset-1' : ''
                    }`}
                  >
                    {idx + 1}
                  </button>
                )
              })}
            </div>
          </aside>
        </div>

        <Modal
          open={confirmOpen}
          title={t('தேர்வை சமர்ப்பிக்கவா?', 'Submit Mock Test?')}
          onClose={() => setConfirmOpen(false)}
        >
          <p className="text-sm text-slate-700 tamil-leading">
            {t(
              `மொத்தம் ${questions.length} வினாக்களில் ${answeredCount} வினாக்களுக்கு பதிலளித்துள்ளீர்கள். ${marked.size} வினாக்கள் மறுபரிசீலனைக்கு குறிக்கப்பட்டுள்ளன. சமர்ப்பிக்க விரும்புகிறீர்களா?`,
              `You have answered ${answeredCount} of ${questions.length} questions (${marked.size} marked for review). Are you sure you want to submit?`
            )}
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
            >
              {pick(translations.common.cancel, lang)}
            </button>
            <button
              type="button"
              onClick={() => void handleSubmit()}
              className="rounded-xl bg-saffron-500 px-4 py-2 text-sm font-bold text-white hover:bg-saffron-600"
            >
              {t('ஆம், சமர்ப்பி', 'Yes, Submit')}
            </button>
          </div>
        </Modal>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        badge={pick(translations.common.free, lang)}
        title={t('மாதிரி தேர்வுகள்', 'TNPSC Mock Tests')}
        subtitle={t(
          'குழு வாரியான, முழுநீள, பாட வாரியான மாதிரி தேர்வுகள் மற்றும் முந்தைய ஆண்டு வினாத்தாள் பயிற்சி — நேரக் கட்டுப்பாடு மற்றும் விரிவான பகுப்பாய்வுடன்.',
          'Group-wise, full-length, subject-wise, and PYQ mock tests configured according to official TNPSC patterns.'
        )}
      />

      <div className="mb-6 flex flex-wrap gap-3">
        <select
          value={examFilter}
          onChange={(e) => setExamFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
        >
          <option value="all">{t('அனைத்து தேர்வு பிரிவுகளும்', 'All Exam Groups')}</option>
          {exams.map((e) => (
            <option key={e.id} value={e.id}>
              {e.short_name}
            </option>
          ))}
        </select>
        {[
          { key: 'all' as const, label: pick(translations.common.all, lang) },
          { key: 'full' as const, label: t('முழுநீள தேர்வு', 'Full-Length') },
          { key: 'subject' as const, label: t('பாட வாரியானது', 'Subject-wise') },
          { key: 'pyq' as const, label: t('முந்தைய ஆண்டு வினாத்தாள்', 'Previous Year Paper') },
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setTypeFilter(f.key)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              typeFilter === f.key
                ? 'bg-brand-700 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-brand-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : filteredTests.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="h-6 w-6" />}
          title={t('மாதிரி தேர்வுகள் இன்னும் வெளியிடப்படவில்லை', 'No mock tests published yet')}
          description={t(
            'நிர்வாகப் பலகை வழியாக அதிகாரப்பூர்வ தேர்வு அமைப்பின்படி மாதிரி தேர்வுகள் மற்றும் வினாக்கள் சேர்க்கப்பட்டதும் இங்கே தோன்றும்.',
            'Mock tests configured per official TNPSC exam patterns will appear here once published from the Admin Dashboard.'
          )}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredTests.map((m) => (
            <div key={m.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="rounded-md bg-brand-50 px-2.5 py-0.5 text-xs font-bold uppercase text-brand-700">
                  {m.test_type}
                </span>
                {m.year && <span className="text-xs font-semibold text-slate-500">{m.year}</span>}
              </div>
              <h2 className="text-base font-bold text-slate-900 tamil-leading">
                {lang === 'ta' ? m.title_ta : m.title_en}
              </h2>
              <p className="mt-1.5 flex-1 text-xs text-slate-600 tamil-leading">
                {lang === 'ta' ? m.description_ta : m.description_en}
              </p>
              <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center text-xs">
                <div>
                  <p className="font-bold text-slate-900">{m.question_count ?? 0}</p>
                  <p className="text-[11px] text-slate-500">{t('வினாக்கள்', 'Qs')}</p>
                </div>
                <div>
                  <p className="font-bold text-slate-900">{m.total_marks}</p>
                  <p className="text-[11px] text-slate-500">{t('மதிப்பெண்', 'Marks')}</p>
                </div>
                <div>
                  <p className="font-bold text-slate-900">{m.duration_minutes}m</p>
                  <p className="text-[11px] text-slate-500">{t('நேரம்', 'Time')}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void startTest(m)}
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
              >
                <Play className="h-4 w-4" />
                <span>{t('தேர்வு தொடங்கு', 'Start Mock Test')}</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
