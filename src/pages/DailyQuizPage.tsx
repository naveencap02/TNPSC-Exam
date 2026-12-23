import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  CheckCircle2,
  Clock,
  History,
  Play,
  RotateCcw,
  Timer,
  Trophy,
  XCircle,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useLanguage } from '../contexts/LanguageContext'
import { pick, translations } from '../i18n/translations'
import {
  fetchDailyLeaderboard,
  fetchQuizQuestions,
  fetchQuizzes,
  fetchUserQuizAttempts,
  saveQuizAttempt,
} from '../services/api'
import type { LeaderboardEntry, Quiz, QuizAttempt, QuizQuestion } from '../types/database'
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui/States'

function formatClock(sec: number): string {
  const s = Math.max(0, sec)
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
}

export function DailyQuizPage() {
  const { lang, t } = useLanguage()
  const { user, refreshProfile } = useAuth()
  const [searchParams] = useSearchParams()
  const [tab, setTab] = useState<'quizzes' | 'history' | 'leaderboard'>('quizzes')
  const [typeFilter, setTypeFilter] = useState<'all' | 'daily' | 'topic' | 'current_affairs'>(
    (searchParams.get('type') as 'daily' | 'topic' | 'current_affairs') || 'all'
  )
  const [quizzes, setQuizzes] = useState<Quiz[]>([])
  const [history, setHistory] = useState<QuizAttempt[]>([])
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Active quiz session state
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null)
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [submitted, setSubmitted] = useState(false)
  const [saveMessage, setSaveMessage] = useState<string | null>(null)
  const startedAtRef = useRef<number>(0)

  const loadData = async () => {
    setLoading(true)
    setError(null)
    try {
      const [quizList, lb] = await Promise.all([
        fetchQuizzes(typeFilter === 'all' ? undefined : { quizType: typeFilter }),
        fetchDailyLeaderboard(),
      ])
      setQuizzes(quizList)
      setLeaderboard(lb)
      if (user) {
        const hist = await fetchUserQuizAttempts(user.id)
        setHistory(hist)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load quizzes')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [typeFilter, user?.id])

  // Countdown timer
  useEffect(() => {
    if (!activeQuiz || submitted || questions.length === 0) return
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer)
          void finishQuiz(answers)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [activeQuiz, submitted, questions.length])

  const startQuiz = async (quiz: Quiz) => {
    setLoading(true)
    setError(null)
    try {
      const qs = await fetchQuizQuestions(quiz.id)
      const limited = qs.slice(0, quiz.question_limit || qs.length)
      if (limited.length === 0) {
        setError(
          t(
            'இந்த வினாடி வினாவில் இன்னும் வினாக்கள் சேர்க்கப்படவில்லை.',
            'No questions have been added to this quiz yet.'
          )
        )
        return
      }
      setActiveQuiz(quiz)
      setQuestions(limited)
      setCurrentIdx(0)
      setAnswers({})
      setSubmitted(false)
      setSaveMessage(null)
      setSecondsLeft((quiz.duration_minutes || 15) * 60)
      startedAtRef.current = Date.now()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start quiz')
    } finally {
      setLoading(false)
    }
  }

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    if (submitted) return
    if (answers[questionId] !== undefined) return // Instant validation lock
    setAnswers((prev) => ({ ...prev, [questionId]: optionIdx }))
  }

  const finishQuiz = async (finalAnswers: Record<string, number>) => {
    if (!activeQuiz || submitted) return
    setSubmitted(true)
    const timeTaken = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000))

    let score = 0
    const breakdown: Record<string, { correct: number; total: number }> = {}
    for (const q of questions) {
      const sk = q.subject_key || activeQuiz.subject_key || 'general_studies'
      if (!breakdown[sk]) breakdown[sk] = { correct: 0, total: 0 }
      breakdown[sk].total += 1
      if (finalAnswers[q.id] === q.correct_option_index) {
        score += 1
        breakdown[sk].correct += 1
      }
    }
    const percentage = Math.round((score / questions.length) * 10000) / 100

    if (user) {
      try {
        await saveQuizAttempt({
          user_id: user.id,
          quiz_id: activeQuiz.id,
          score,
          total_questions: questions.length,
          percentage,
          time_taken_seconds: timeTaken,
          answers: finalAnswers,
          subject_breakdown: breakdown,
        })
        setSaveMessage(t('முடிவு உங்கள் கணக்கில் சேமிக்கப்பட்டது!', 'Result saved to your account!'))
        await refreshProfile()
        const [hist, lb] = await Promise.all([
          fetchUserQuizAttempts(user.id),
          fetchDailyLeaderboard(),
        ])
        setHistory(hist)
        setLeaderboard(lb)
      } catch (err) {
        setSaveMessage(err instanceof Error ? err.message : 'Could not save result.')
      }
    } else {
      setSaveMessage(pick(translations.common.loginRequired, lang))
    }
  }

  const scoreSummary = useMemo(() => {
    let correct = 0
    for (const q of questions) {
      if (answers[q.id] === q.correct_option_index) correct += 1
    }
    const total = questions.length
    const pct = total > 0 ? Math.round((correct / total) * 100) : 0
    return { correct, total, pct }
  }, [questions, answers])

  // Render active quiz runner
  if (activeQuiz && questions.length > 0) {
    const q = questions[currentIdx]
    const options = lang === 'ta' ? q.options_ta : q.options_en
    const selected = answers[q.id]
    const answered = selected !== undefined

    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              {lang === 'ta' ? activeQuiz.title_ta : activeQuiz.title_en}
            </h1>
            <p className="text-xs text-slate-500">
              {t('வினா', 'Question')} {currentIdx + 1} / {questions.length}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {!submitted && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold ${
                  secondsLeft < 60
                    ? 'bg-red-50 text-red-700 ring-1 ring-red-200'
                    : 'bg-brand-50 text-brand-700'
                }`}
              >
                <Clock className="h-4 w-4" />
                {formatClock(secondsLeft)}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setActiveQuiz(null)
                setQuestions([])
              }}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {pick(translations.common.back, lang)}
            </button>
          </div>
        </div>

        {submitted ? (
          <div className="space-y-6">
            <div className="rounded-2xl border border-brand-200 bg-white p-6 text-center shadow-sm">
              <Trophy className="mx-auto h-10 w-10 text-saffron-500" />
              <h2 className="mt-3 text-2xl font-extrabold text-slate-900">
                {scoreSummary.correct} / {scoreSummary.total} ({scoreSummary.pct}%)
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {t('தினசரி வினாடி வினா முடிந்தது!', 'Daily quiz completed!')}
              </p>
              {saveMessage && (
                <p className="mt-3 inline-block rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700">
                  {saveMessage}
                </p>
              )}
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => void startQuiz(activeQuiz)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{t('மீண்டும் முயற்சி', 'Retry Quiz')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveQuiz(null)
                    setQuestions([])
                  }}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {t('வினாடி வினா பட்டியல்', 'Back to Quizzes')}
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {questions.map((item, idx) => {
                const userAns = answers[item.id]
                const isCorrect = userAns === item.correct_option_index
                const opts = lang === 'ta' ? item.options_ta : item.options_en
                return (
                  <div key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="flex items-start gap-2.5">
                      {isCorrect ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                      ) : (
                        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
                      )}
                      <div className="flex-1">
                        <p className="text-sm font-bold text-slate-900 tamil-leading">
                          {idx + 1}. {lang === 'ta' ? item.question_ta : item.question_en}
                        </p>
                        <p className="mt-2 text-xs text-slate-600">
                          <strong>{t('உங்கள் பதில்', 'Your Answer')}:</strong>{' '}
                          {userAns !== undefined ? opts[userAns] : t('விடையளிக்கவில்லை', 'Unanswered')}
                        </p>
                        <p className="mt-1 text-xs font-semibold text-emerald-700">
                          {t('சரியான பதில்', 'Correct Answer')}: {opts[item.correct_option_index]}
                        </p>
                        {(item.explanation_ta || item.explanation_en) && (
                          <p className="mt-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-700 tamil-leading">
                            <strong>{t('விளக்கம்', 'Explanation')}:</strong>{' '}
                            {lang === 'ta' ? item.explanation_ta : item.explanation_en}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <p className="text-base font-bold text-slate-900 sm:text-lg tamil-leading">
              {currentIdx + 1}. {lang === 'ta' ? q.question_ta : q.question_en}
            </p>

            <div className="mt-5 space-y-3">
              {options.map((opt, idx) => {
                let style = 'border-slate-200 bg-white text-slate-800 hover:border-brand-400 hover:bg-brand-50'
                if (answered) {
                  if (idx === q.correct_option_index) {
                    style = 'border-emerald-500 bg-emerald-50 text-emerald-900'
                  } else if (idx === selected) {
                    style = 'border-red-500 bg-red-50 text-red-900'
                  } else {
                    style = 'border-slate-200 bg-slate-50 text-slate-400'
                  }
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={answered}
                    onClick={() => handleSelectOption(q.id, idx)}
                    className={`flex w-full items-center gap-3 rounded-xl border-2 px-4 py-3 text-left text-sm font-medium transition tamil-leading ${style}`}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="flex-1">{opt}</span>
                    {answered && idx === q.correct_option_index && (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                    )}
                    {answered && idx === selected && idx !== q.correct_option_index && (
                      <XCircle className="h-5 w-5 shrink-0 text-red-500" />
                    )}
                  </button>
                )
              })}
            </div>

            {answered && (q.explanation_ta || q.explanation_en) && (
              <div className="mt-5 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm text-slate-800 tamil-leading">
                <strong className="text-brand-800">{t('விளக்கம்', 'Explanation')}: </strong>
                {lang === 'ta' ? q.explanation_ta : q.explanation_en}
              </div>
            )}

            <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40"
              >
                {t('முந்தையது', 'Previous')}
              </button>
              {currentIdx < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => i + 1)}
                  className="rounded-xl bg-brand-700 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-800"
                >
                  {t('அடுத்தது', 'Next')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void finishQuiz(answers)}
                  className="rounded-xl bg-saffron-500 px-5 py-2 text-sm font-bold text-white hover:bg-saffron-600"
                >
                  {t('சமர்ப்பி', 'Submit Quiz')}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        badge={pick(translations.common.free, lang)}
        title={t('தினசரி வினாடி வினா', 'Daily Quiz')}
        subtitle={t(
          'நேரக் கட்டுப்பாட்டுடன் கூடிய 10/20 வினாக்கள், உடனடி பதில் சரிபார்ப்பு, விளக்கங்கள், வரலாறு மற்றும் உண்மையான தரவரிசைப் பட்டியல்.',
          'Timed 10/20-question quizzes with instant validation, explanations, attempt history, and real leaderboard.'
        )}
      />

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: 'quizzes' as const, label: t('வினாடி வினாக்கள்', 'Quizzes'), icon: Timer },
          { key: 'history' as const, label: t('முந்தைய முயற்சிகள்', 'Quiz History'), icon: History },
          { key: 'leaderboard' as const, label: t('தினசரி தரவரிசை', 'Daily Leaderboard'), icon: Trophy },
        ].map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                tab === item.key
                  ? 'bg-brand-700 text-white'
                  : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-brand-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          )
        })}
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : tab === 'quizzes' ? (
        <>
          <div className="mb-5 flex flex-wrap gap-2">
            {[
              { key: 'all' as const, label: pick(translations.common.all, lang) },
              { key: 'daily' as const, label: t('தினசரி', 'Daily') },
              { key: 'topic' as const, label: t('தலைப்பு வாரியாக', 'Topic-wise') },
              { key: 'current_affairs' as const, label: t('நடப்பு நிகழ்வுகள்', 'Current Affairs') },
            ].map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setTypeFilter(f.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  typeFilter === f.key
                    ? 'bg-saffron-500 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {quizzes.length === 0 ? (
            <EmptyState
              icon={<Timer className="h-6 w-6" />}
              title={t('வினாடி வினாக்கள் இன்னும் வெளியிடப்படவில்லை', 'No quizzes published yet')}
              description={t(
                'சரிபார்க்கப்பட்ட TNPSC வினாக்களை நிர்வாகப் பலகை வழியாகச் சேர்த்ததும் இங்கே தினசரி & தலைப்பு வாரியான வினாடி வினாக்கள் தோன்றும்.',
                'Daily and topic-wise quizzes will appear here once verified questions are published via the Admin Dashboard.'
              )}
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {quizzes.map((q) => (
                <div
                  key={q.id}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="rounded-md bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700">
                      {lang === 'ta' ? q.subject_ta : q.subject_en}
                    </span>
                    <span className="text-xs font-medium text-slate-500">{q.quiz_date}</span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900 tamil-leading">
                    {lang === 'ta' ? q.title_ta : q.title_en}
                  </h2>
                  <p className="mt-1.5 flex-1 text-xs text-slate-600 tamil-leading">
                    {lang === 'ta' ? q.description_ta : q.description_en}
                  </p>
                  <div className="mt-4 flex items-center justify-between text-xs font-semibold text-slate-600">
                    <span>{q.question_count ?? 0} {t('வினாக்கள்', 'Qs')}</span>
                    <span>{q.duration_minutes} {t('நிமிடங்கள்', 'Mins')}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void startQuiz(q)}
                    className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
                  >
                    <Play className="h-4 w-4" />
                    <span>{t('தொடங்கு', 'Start Quiz')}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      ) : tab === 'history' ? (
        !user ? (
          <EmptyState
            title={pick(translations.common.loginRequired, lang)}
            description={t('உங்கள் முந்தைய வினாடி வினா முடிவுகளைப் பார்க்க உள்நுழையவும்.', 'Sign in to view your previous quiz attempts.')}
            action={
              <Link to="/auth" className="rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white">
                {pick(translations.nav.auth, lang)}
              </Link>
            }
          />
        ) : history.length === 0 ? (
          <EmptyState
            title={t('முயற்சி வரலாறு இல்லை', 'No quiz attempts yet')}
            description={t('முதல் வினாடி வினாவை எழுதி உங்கள் முன்னேற்றத்தைத் தொடங்குங்கள்.', 'Take your first quiz to build your attempt history.')}
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                <tr>
                  <th className="px-4 py-3">{t('வினாடி வினா', 'Quiz')}</th>
                  <th className="px-4 py-3">{t('மதிப்பெண்', 'Score')}</th>
                  <th className="px-4 py-3">%</th>
                  <th className="px-4 py-3">{t('நேரம்', 'Time')}</th>
                  <th className="px-4 py-3">{t('தேதி', 'Date')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {h.quizzes ? (lang === 'ta' ? h.quizzes.title_ta : h.quizzes.title_en) : 'Quiz'}
                    </td>
                    <td className="px-4 py-3">{h.score} / {h.total_questions}</td>
                    <td className="px-4 py-3 font-bold text-brand-700">{Number(h.percentage).toFixed(1)}%</td>
                    <td className="px-4 py-3 text-slate-600">{formatClock(h.time_taken_seconds)}</td>
                    <td className="px-4 py-3 text-slate-500">
                      {new Date(h.completed_at).toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : leaderboard.length === 0 ? (
        <EmptyState
          icon={<Trophy className="h-6 w-6" />}
          title={t('இன்றைய தரவரிசைப் பட்டியல் இன்னும் காலியாக உள்ளது', 'Today’s leaderboard has no entries yet')}
          description={t(
            'போலி தரவரிசைத் தரவு எதுவும் காட்டப்பட மாட்டாது. மாணவர்கள் இன்றைய வினாடி வினாவை முடித்ததும் உண்மையான மதிப்பெண்கள் இங்கே தோன்றும்.',
            'No fake leaderboard data is ever displayed. Real scores appear here as students complete today’s quiz.'
          )}
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">{t('மாணவர் பெயர்', 'Student')}</th>
                <th className="px-4 py-3">{t('மதிப்பெண்', 'Best Score')}</th>
                <th className="px-4 py-3">%</th>
                <th className="px-4 py-3">{t('நேரம்', 'Time')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leaderboard.map((row) => (
                <tr key={`${row.rank}-${row.student_name}`}>
                  <td className="px-4 py-3 font-extrabold text-saffron-600">{row.rank}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">{row.student_name}</td>
                  <td className="px-4 py-3">{row.best_score} / {row.total_questions}</td>
                  <td className="px-4 py-3 font-bold text-brand-700">{Number(row.percentage).toFixed(1)}%</td>
                  <td className="px-4 py-3 text-slate-600">{formatClock(row.time_taken_seconds)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
