import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Layers,
  Newspaper,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Timer,
  Trash2,
  Upload,
  Users,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useLanguage } from '../contexts/LanguageContext'
import { CURRENT_AFFAIRS_CATEGORIES, STUDY_SUBJECTS } from '../constants/subjects'
import {
  deleteCurrentAffair,
  deleteMockTest,
  deleteMockTestQuestion,
  deleteQuiz,
  deleteQuizQuestion,
  deleteStudyMaterial,
  deleteSyllabusTopic,
  deleteSyllabusUnit,
  fetchAdminStats,
  fetchAllProfiles,
  fetchAllSyllabusUnits,
  fetchCurrentAffairs,
  fetchExamCategories,
  fetchMockTestQuestions,
  fetchMockTests,
  fetchQuizQuestions,
  fetchQuizzes,
  fetchStudyMaterials,
  saveCurrentAffair,
  saveMockTest,
  saveMockTestQuestion,
  saveQuiz,
  saveQuizQuestion,
  saveStudyMaterial,
  saveSyllabusTopic,
  saveSyllabusUnit,
  uploadPdfFile,
  upsertExamCategory,
} from '../services/api'
import type {
  AdminStats,
  CurrentAffair,
  CurrentAffairsCategory,
  ExamCategory,
  MockTest,
  MockTestQuestion,
  Profile,
  Quiz,
  QuizQuestion,
  StudyMaterial,
  SyllabusUnit,
} from '../types/database'
import { EmptyState, ErrorState, LoadingState, PageHeader, VerifiedBadge } from '../components/ui/States'

type AdminTab =
  | 'overview'
  | 'categories'
  | 'syllabus'
  | 'materials'
  | 'quizzes'
  | 'mocks'
  | 'affairs'
  | 'users'

export function AdminPage() {
  const { user, isAdmin, loading: authLoading } = useAuth()
  const { lang, t } = useLanguage()
  const [tab, setTab] = useState<AdminTab>('overview')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const [stats, setStats] = useState<AdminStats | null>(null)
  const [exams, setExams] = useState<ExamCategory[]>([])
  const [units, setUnits] = useState<SyllabusUnit[]>([])
  const [materials, setMaterials] = useState<StudyMaterial[]>([])
  const [quizzes, setQuizzes] = useState<Quiz[]>([])
  const [mocks, setMocks] = useState<MockTest[]>([])
  const [affairs, setAffairs] = useState<CurrentAffair[]>([])
  const [profiles, setProfiles] = useState<Profile[]>([])

  // Selected quiz / mock for question editing
  const [selectedQuizId, setSelectedQuizId] = useState('')
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([])
  const [selectedMockId, setSelectedMockId] = useState('')
  const [mockQuestions, setMockQuestions] = useState<MockTestQuestion[]>([])

  // Forms
  const [unitForm, setUnitForm] = useState({
    exam_category_id: '',
    subject_key: 'general_science',
    unit_number: '',
    title_ta: '',
    title_en: '',
    description_ta: '',
    description_en: '',
    pdf_url: '',
    is_verified: false,
  })
  const [topicForm, setTopicForm] = useState({
    syllabus_id: '',
    title_ta: '',
    title_en: '',
    details_ta: '',
    details_en: '',
    is_verified: false,
  })
  const [matForm, setMatForm] = useState({
    exam_category_id: '',
    subject_key: 'tamil_language',
    chapter_ta: '',
    chapter_en: '',
    title_ta: '',
    title_en: '',
    notes_ta: '',
    notes_en: '',
    pdf_url: '',
    source_reference: '',
    is_verified: false,
    is_published: true,
  })
  const [quizForm, setQuizForm] = useState({
    exam_category_id: '',
    quiz_type: 'daily' as 'daily' | 'topic' | 'current_affairs',
    quiz_date: new Date().toISOString().slice(0, 10),
    subject_key: 'general_studies',
    title_ta: '',
    title_en: '',
    description_ta: '',
    description_en: '',
    duration_minutes: 15,
    question_limit: 10,
    is_published: true,
  })
  const [qqForm, setQqForm] = useState({
    question_ta: '',
    question_en: '',
    options_ta: ['', '', '', ''],
    options_en: ['', '', '', ''],
    correct_option_index: 0,
    explanation_ta: '',
    explanation_en: '',
    source_reference: '',
  })
  const [mockForm, setMockForm] = useState({
    exam_category_id: '',
    test_type: 'full' as 'full' | 'subject' | 'pyq',
    title_ta: '',
    title_en: '',
    description_ta: '',
    description_en: '',
    duration_minutes: 180,
    total_marks: 300,
    marks_per_question: 1.5,
    negative_marks: 0,
    year: '',
    is_published: true,
  })
  const [mqForm, setMqForm] = useState({
    section_ta: 'பொது அறிவு',
    section_en: 'General Studies',
    subject_key: 'general_studies',
    question_ta: '',
    question_en: '',
    options_ta: ['', '', '', ''],
    options_en: ['', '', '', ''],
    correct_option_index: 0,
    explanation_ta: '',
    explanation_en: '',
  })
  const [caForm, setCaForm] = useState({
    category: 'tamil_nadu' as CurrentAffairsCategory,
    published_date: new Date().toISOString().slice(0, 10),
    title_ta: '',
    title_en: '',
    summary_ta: '',
    summary_en: '',
    content_ta: '',
    content_en: '',
    source_name: '',
    source_url: '',
    pdf_url: '',
    is_published: true,
  })
  const [uploadingPdf, setUploadingPdf] = useState(false)

  const notify = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(null), 3500)
  }

  const loadAll = async () => {
    if (!isAdmin) return
    setLoading(true)
    setError(null)
    try {
      const [st, exRes, syl, mat, qz, mk, ca, pr] = await Promise.all([
        fetchAdminStats(),
        fetchExamCategories(true),
        fetchAllSyllabusUnits(),
        fetchStudyMaterials({ includeUnpublished: true }),
        fetchQuizzes({ includeUnpublished: true }),
        fetchMockTests({ includeUnpublished: true }),
        fetchCurrentAffairs({ includeUnpublished: true }),
        fetchAllProfiles(),
      ])
      setStats(st)
      setExams(exRes.data)
      setUnits(syl)
      setMaterials(mat)
      setQuizzes(qz)
      setMocks(mk)
      setAffairs(ca)
      setProfiles(pr)
      if (!unitForm.exam_category_id && exRes.data[0]) {
        setUnitForm((f) => ({ ...f, exam_category_id: exRes.data[0].id }))
      }
      if (!topicForm.syllabus_id && syl[0]) {
        setTopicForm((f) => ({ ...f, syllabus_id: syl[0].id }))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isAdmin) void loadAll()
  }, [isAdmin])

  useEffect(() => {
    if (selectedQuizId) {
      fetchQuizQuestions(selectedQuizId).then(setQuizQuestions).catch(() => setQuizQuestions([]))
    } else {
      setQuizQuestions([])
    }
  }, [selectedQuizId])

  useEffect(() => {
    if (selectedMockId) {
      fetchMockTestQuestions(selectedMockId).then(setMockQuestions).catch(() => setMockQuestions([]))
    } else {
      setMockQuestions([])
    }
  }, [selectedMockId])

  if (authLoading) return <LoadingState />
  if (!user) return <Navigate to="/auth" replace />
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          icon={<ShieldAlert className="h-6 w-6 text-red-600" />}
          title={t('நிர்வாக அனுமதி இல்லை', 'Admin Access Required')}
          description={t(
            'இந்தப் பக்கத்தை அணுக admin_roles அட்டவணையில் உங்கள் கணக்கு அங்கீகரிக்கப்பட்டிருக்க வேண்டும்.',
            'Your account does not have an authorized administrator role in public.admin_roles.'
          )}
          action={
            <Link to="/dashboard" className="rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white">
              {t('மாணவர் பலகைக்கு செல்', 'Go to Dashboard')}
            </Link>
          }
        />
      </div>
    )
  }

  const handlePdfUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    folder: string,
    onDone: (url: string) => void
  ) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingPdf(true)
    try {
      const url = await uploadPdfFile(file, folder)
      onDone(url)
      notify(t('PDF பதிவேற்றம் முடிந்தது!', 'PDF uploaded successfully!'))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF upload failed')
    } finally {
      setUploadingPdf(false)
      e.target.value = ''
    }
  }

  const handleAddUnit = async (e: FormEvent) => {
    e.preventDefault()
    const subj = STUDY_SUBJECTS.find((s) => s.key === unitForm.subject_key)
    try {
      await saveSyllabusUnit({
        ...unitForm,
        subject_ta: subj?.ta || unitForm.subject_key,
        subject_en: subj?.en || unitForm.subject_key,
        pdf_url: unitForm.pdf_url || null,
        is_published: true,
        display_order: units.length + 1,
      })
      setUnitForm((f) => ({ ...f, unit_number: '', title_ta: '', title_en: '', description_ta: '', description_en: '', pdf_url: '' }))
      notify(t('பாடத்திட்ட அலகு சேர்க்கப்பட்டது!', 'Syllabus unit saved!'))
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save unit')
    }
  }

  const handleAddTopic = async (e: FormEvent) => {
    e.preventDefault()
    try {
      await saveSyllabusTopic({
        ...topicForm,
        is_published: true,
        display_order: 1,
      })
      setTopicForm((f) => ({ ...f, title_ta: '', title_en: '', details_ta: '', details_en: '' }))
      notify(t('தலைப்பு சேர்க்கப்பட்டது!', 'Syllabus topic saved!'))
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save topic')
    }
  }

  const handleAddMaterial = async (e: FormEvent) => {
    e.preventDefault()
    const subj = STUDY_SUBJECTS.find((s) => s.key === matForm.subject_key)
    try {
      await saveStudyMaterial({
        ...matForm,
        exam_category_id: matForm.exam_category_id || null,
        subject_ta: subj?.ta || matForm.subject_key,
        subject_en: subj?.en || matForm.subject_key,
        pdf_url: matForm.pdf_url || null,
      })
      setMatForm((f) => ({
        ...f,
        chapter_ta: '',
        chapter_en: '',
        title_ta: '',
        title_en: '',
        notes_ta: '',
        notes_en: '',
        pdf_url: '',
        source_reference: '',
      }))
      notify(t('படிப்பு குறிப்பு சேர்க்கப்பட்டது!', 'Study material saved!'))
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save material')
    }
  }

  const handleAddQuiz = async (e: FormEvent) => {
    e.preventDefault()
    const subj = STUDY_SUBJECTS.find((s) => s.key === quizForm.subject_key)
    try {
      const created = await saveQuiz({
        ...quizForm,
        exam_category_id: quizForm.exam_category_id || null,
        subject_ta: subj?.ta || 'பொது அறிவு',
        subject_en: subj?.en || 'General Studies',
      })
      setSelectedQuizId(created.id)
      setQuizForm((f) => ({ ...f, title_ta: '', title_en: '', description_ta: '', description_en: '' }))
      notify(t('வினாடி வினா உருவாக்கப்பட்டது!', 'Quiz created!'))
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create quiz')
    }
  }

  const handleAddQuizQuestion = async (e: FormEvent) => {
    e.preventDefault()
    if (!selectedQuizId) return
    try {
      await saveQuizQuestion({
        quiz_id: selectedQuizId,
        subject_key: quizzes.find((q) => q.id === selectedQuizId)?.subject_key || 'general_studies',
        ...qqForm,
        display_order: quizQuestions.length + 1,
      })
      setQqForm({
        question_ta: '',
        question_en: '',
        options_ta: ['', '', '', ''],
        options_en: ['', '', '', ''],
        correct_option_index: 0,
        explanation_ta: '',
        explanation_en: '',
        source_reference: '',
      })
      setQuizQuestions(await fetchQuizQuestions(selectedQuizId))
      notify(t('வினா சேர்க்கப்பட்டது!', 'Question added!'))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add question')
    }
  }

  const handleAddMock = async (e: FormEvent) => {
    e.preventDefault()
    try {
      const created = await saveMockTest({
        ...mockForm,
        exam_category_id: mockForm.exam_category_id || null,
        year: mockForm.year ? Number(mockForm.year) : null,
      })
      setSelectedMockId(created.id)
      setMockForm((f) => ({ ...f, title_ta: '', title_en: '', description_ta: '', description_en: '', year: '' }))
      notify(t('மாதிரி தேர்வு உருவாக்கப்பட்டது!', 'Mock test created!'))
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create mock test')
    }
  }

  const handleAddMockQuestion = async (e: FormEvent) => {
    e.preventDefault()
    if (!selectedMockId) return
    try {
      await saveMockTestQuestion({
        mock_test_id: selectedMockId,
        ...mqForm,
        display_order: mockQuestions.length + 1,
      })
      setMqForm((f) => ({
        ...f,
        question_ta: '',
        question_en: '',
        options_ta: ['', '', '', ''],
        options_en: ['', '', '', ''],
        explanation_ta: '',
        explanation_en: '',
      }))
      setMockQuestions(await fetchMockTestQuestions(selectedMockId))
      notify(t('மாதிரி தேர்வு வினா சேர்க்கப்பட்டது!', 'Mock question added!'))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add mock question')
    }
  }

  const handleAddAffair = async (e: FormEvent) => {
    e.preventDefault()
    try {
      await saveCurrentAffair({
        ...caForm,
        pdf_url: caForm.pdf_url || null,
      })
      setCaForm((f) => ({
        ...f,
        title_ta: '',
        title_en: '',
        summary_ta: '',
        summary_en: '',
        content_ta: '',
        content_en: '',
        source_name: '',
        source_url: '',
        pdf_url: '',
      }))
      notify(t('நடப்பு நிகழ்வு சேர்க்கப்பட்டது!', 'Current affair saved!'))
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save current affair')
    }
  }

  const tabs: Array<{ key: AdminTab; label: string; icon: typeof BarChart3 }> = [
    { key: 'overview', label: t('புள்ளிவிவரம்', 'Overview'), icon: BarChart3 },
    { key: 'categories', label: t('தேர்வு பிரிவுகள்', 'Categories'), icon: Layers },
    { key: 'syllabus', label: t('பாடத்திட்டம்', 'Syllabus'), icon: BookOpen },
    { key: 'materials', label: t('குறிப்புகள்', 'Materials'), icon: FileText },
    { key: 'quizzes', label: t('வினாடி வினா', 'Quizzes'), icon: Timer },
    { key: 'mocks', label: t('மாதிரி தேர்வு', 'Mock Tests'), icon: ClipboardCheck },
    { key: 'affairs', label: t('நடப்பு நிகழ்வுகள்', 'Current Affairs'), icon: Newspaper },
    { key: 'users', label: t('பயனர்கள்', 'Users'), icon: Users },
  ]

  const inputCls = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none'

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        badge={t('பாதுகாப்பான நிர்வாகப் பலகை', 'Protected Admin CMS')}
        title={t('TNPSC வெற்றி — நிர்வாக மையம்', 'Admin Dashboard')}
        subtitle={t(
          'அதிகாரப்பூர்வ பாடத்திட்டம், படிப்பு குறிப்புகள், PDF கோப்புகள், வினாடி வினாக்கள், மாதிரி தேர்வுகள் மற்றும் நடப்பு நிகழ்வுகளை நிர்வகிக்கவும்.',
          'Manage verified syllabus, study materials, PDF uploads, daily quizzes, mock tests, current affairs, and user insights.'
        )}
      />

      {toast && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          <span>{toast}</span>
        </div>
      )}
      {error && (
        <div className="mb-4">
          <ErrorState message={error} onRetry={loadAll} />
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                tab === item.key
                  ? 'bg-brand-700 text-white'
                  : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-brand-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          )
        })}
      </div>

      {loading ? (
        <LoadingState />
      ) : tab === 'overview' && stats ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {[
            { label: t('பதிவு பயனர்கள்', 'Registered Users'), val: stats.total_users },
            { label: t('பாடத்திட்ட அலகுகள்', 'Syllabus Units'), val: stats.total_syllabus_units },
            { label: t('பாடத்திட்ட தலைப்புகள்', 'Syllabus Topics'), val: stats.total_syllabus_topics },
            { label: t('படிப்பு குறிப்புகள்', 'Study Materials'), val: stats.total_study_materials },
            { label: t('வினாடி வினாக்கள்', 'Quizzes'), val: stats.total_quizzes },
            { label: t('வினாடி வினா முயற்சிகள்', 'Quiz Attempts'), val: stats.total_quiz_attempts },
            { label: t('மாதிரி தேர்வுகள்', 'Mock Tests'), val: stats.total_mock_tests },
            { label: t('மாதிரி தேர்வு முயற்சிகள்', 'Mock Attempts'), val: stats.total_mock_attempts },
            { label: t('நடப்பு நிகழ்வுகள்', 'Current Affairs'), val: stats.total_current_affairs },
            { label: t('சராசரி வினாடி வினா %', 'Avg Quiz Score'), val: `${stats.avg_quiz_percentage}%` },
            { label: t('சராசரி மாதிரி தேர்வு %', 'Avg Mock Score'), val: `${stats.avg_mock_percentage}%` },
          ].map((card) => (
            <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold text-slate-500">{card.label}</p>
              <p className="mt-1 text-2xl font-extrabold text-brand-800">{card.val}</p>
            </div>
          ))}
        </div>
      ) : tab === 'categories' ? (
        <div className="space-y-4">
          {exams.map((ex) => (
            <div key={ex.id} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">{lang === 'ta' ? ex.name_ta : ex.name_en}</span>
                  <VerifiedBadge verified={ex.is_verified} />
                </div>
                <p className="mt-1 text-xs text-slate-500">{ex.official_source_url}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await upsertExamCategory({
                      ...ex,
                      is_verified: !ex.is_verified,
                      verified_at: !ex.is_verified ? new Date().toISOString() : null,
                    })
                    await loadAll()
                    notify(t('சரிபார்ப்பு நிலை புதுப்பிக்கப்பட்டது', 'Verification status updated'))
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {ex.is_verified ? t('சரிபார்ப்பு நீக்கு', 'Unverify') : t('சரிபார்க்கப்பட்டது என குறி', 'Mark Verified')}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await upsertExamCategory({ ...ex, is_published: !ex.is_published })
                    await loadAll()
                  }}
                  className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"
                >
                  {ex.is_published ? t('மறை', 'Unpublish') : t('வெளியிடு', 'Publish')}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : tab === 'syllabus' ? (
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <form onSubmit={handleAddUnit} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Plus className="h-4 w-4 text-brand-700" /> {t('புதிய பாடத்திட்ட அலகு சேர்', 'Add Syllabus Unit')}
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <select className={inputCls} value={unitForm.exam_category_id} onChange={(e) => setUnitForm({ ...unitForm, exam_category_id: e.target.value })} required>
                  <option value="">{t('தேர்வு குழு', 'Exam Group')}</option>
                  {exams.map((ex) => <option key={ex.id} value={ex.id}>{ex.short_name}</option>)}
                </select>
                <select className={inputCls} value={unitForm.subject_key} onChange={(e) => setUnitForm({ ...unitForm, subject_key: e.target.value })}>
                  {STUDY_SUBJECTS.map((s) => <option key={s.key} value={s.key}>{lang === 'ta' ? s.ta : s.en}</option>)}
                </select>
              </div>
              <input className={inputCls} placeholder="Unit Number (e.g. Unit I)" required value={unitForm.unit_number} onChange={(e) => setUnitForm({ ...unitForm, unit_number: e.target.value })} />
              <input className={inputCls} placeholder="Title (Tamil)" required value={unitForm.title_ta} onChange={(e) => setUnitForm({ ...unitForm, title_ta: e.target.value })} />
              <input className={inputCls} placeholder="Title (English)" required value={unitForm.title_en} onChange={(e) => setUnitForm({ ...unitForm, title_en: e.target.value })} />
              <textarea className={inputCls} rows={2} placeholder="Description (Tamil)" value={unitForm.description_ta} onChange={(e) => setUnitForm({ ...unitForm, description_ta: e.target.value })} />
              <textarea className={inputCls} rows={2} placeholder="Description (English)" value={unitForm.description_en} onChange={(e) => setUnitForm({ ...unitForm, description_en: e.target.value })} />
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input type="checkbox" checked={unitForm.is_verified} onChange={(e) => setUnitForm({ ...unitForm, is_verified: e.target.checked })} />
                {t('tnpsc.gov.in உடன் சரிபார்க்கப்பட்டது', 'Verified against official tnpsc.gov.in PDF')}
              </label>
              <button type="submit" className="w-full rounded-xl bg-brand-700 py-2.5 text-sm font-bold text-white">{t('அலகு சேமி', 'Save Unit')}</button>
            </form>

            <form onSubmit={handleAddTopic} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Plus className="h-4 w-4 text-saffron-500" /> {t('பாடத்திட்ட தலைப்பு சேர்', 'Add Syllabus Topic')}
              </h2>
              <select className={inputCls} value={topicForm.syllabus_id} onChange={(e) => setTopicForm({ ...topicForm, syllabus_id: e.target.value })} required>
                <option value="">{t('அலகு தேர்வு செய்க', 'Select Syllabus Unit')}</option>
                {units.map((u) => <option key={u.id} value={u.id}>{u.unit_number} — {lang === 'ta' ? u.title_ta : u.title_en}</option>)}
              </select>
              <input className={inputCls} placeholder="Topic Title (Tamil)" required value={topicForm.title_ta} onChange={(e) => setTopicForm({ ...topicForm, title_ta: e.target.value })} />
              <input className={inputCls} placeholder="Topic Title (English)" required value={topicForm.title_en} onChange={(e) => setTopicForm({ ...topicForm, title_en: e.target.value })} />
              <textarea className={inputCls} rows={2} placeholder="Details (Tamil)" value={topicForm.details_ta} onChange={(e) => setTopicForm({ ...topicForm, details_ta: e.target.value })} />
              <textarea className={inputCls} rows={2} placeholder="Details (English)" value={topicForm.details_en} onChange={(e) => setTopicForm({ ...topicForm, details_en: e.target.value })} />
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input type="checkbox" checked={topicForm.is_verified} onChange={(e) => setTopicForm({ ...topicForm, is_verified: e.target.checked })} />
                {t('சரிபார்க்கப்பட்டது', 'Verified')}
              </label>
              <button type="submit" className="w-full rounded-xl bg-saffron-500 py-2.5 text-sm font-bold text-white">{t('தலைப்பு சேமி', 'Save Topic')}</button>
            </form>
          </div>

          <div className="space-y-3">
            {units.map((u) => (
              <div key={u.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-brand-700">{u.unit_number}</span>{' '}
                    <span className="font-bold text-slate-900">{lang === 'ta' ? u.title_ta : u.title_en}</span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => { await deleteSyllabusUnit(u.id); await loadAll() }}
                    className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                {(u.syllabus_topics ?? []).length > 0 && (
                  <ul className="mt-2 space-y-1 border-t border-slate-100 pt-2">
                    {(u.syllabus_topics ?? []).map((tp) => (
                      <li key={tp.id} className="flex items-center justify-between text-xs text-slate-700">
                        <span>• {lang === 'ta' ? tp.title_ta : tp.title_en}</span>
                        <button type="button" onClick={async () => { await deleteSyllabusTopic(tp.id); await loadAll() }} className="text-red-500 hover:underline">
                          {t('நீக்கு', 'Delete')}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : tab === 'materials' ? (
        <div className="space-y-6">
          <form onSubmit={handleAddMaterial} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">{t('புதிய படிப்பு குறிப்பு சேர்', 'Add Study Material')}</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <select className={inputCls} value={matForm.subject_key} onChange={(e) => setMatForm({ ...matForm, subject_key: e.target.value })}>
                {STUDY_SUBJECTS.map((s) => <option key={s.key} value={s.key}>{lang === 'ta' ? s.ta : s.en}</option>)}
              </select>
              <select className={inputCls} value={matForm.exam_category_id} onChange={(e) => setMatForm({ ...matForm, exam_category_id: e.target.value })}>
                <option value="">{t('அனைத்து தேர்வுகளுக்கும்', 'All Exam Groups')}</option>
                {exams.map((ex) => <option key={ex.id} value={ex.id}>{ex.short_name}</option>)}
              </select>
              <input className={inputCls} placeholder="Chapter (Tamil)" value={matForm.chapter_ta} onChange={(e) => setMatForm({ ...matForm, chapter_ta: e.target.value })} />
              <input className={inputCls} placeholder="Chapter (English)" value={matForm.chapter_en} onChange={(e) => setMatForm({ ...matForm, chapter_en: e.target.value })} />
              <input className={inputCls} placeholder="Title (Tamil)" required value={matForm.title_ta} onChange={(e) => setMatForm({ ...matForm, title_ta: e.target.value })} />
              <input className={inputCls} placeholder="Title (English)" required value={matForm.title_en} onChange={(e) => setMatForm({ ...matForm, title_en: e.target.value })} />
            </div>
            <textarea className={inputCls} rows={3} placeholder="Notes (Tamil)" value={matForm.notes_ta} onChange={(e) => setMatForm({ ...matForm, notes_ta: e.target.value })} />
            <textarea className={inputCls} rows={3} placeholder="Notes (English)" value={matForm.notes_en} onChange={(e) => setMatForm({ ...matForm, notes_en: e.target.value })} />
            <input className={inputCls} placeholder="Source Reference (e.g., TN Textbook Std 10)" value={matForm.source_reference} onChange={(e) => setMatForm({ ...matForm, source_reference: e.target.value })} />
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100">
                <Upload className="h-4 w-4" />
                <span>{uploadingPdf ? t('பதிவேற்றுகிறது...', 'Uploading...') : t('PDF பதிவேற்று', 'Upload PDF')}</span>
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => void handlePdfUpload(e, 'study-materials', (url) => setMatForm((f) => ({ ...f, pdf_url: url })))}
                />
              </label>
              {matForm.pdf_url && <span className="text-xs font-semibold text-emerald-700">PDF attached ✓</span>}
              <label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={matForm.is_verified} onChange={(e) => setMatForm({ ...matForm, is_verified: e.target.checked })} /> {t('சரிபார்க்கப்பட்டது', 'Verified')}</label>
              <label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={matForm.is_published} onChange={(e) => setMatForm({ ...matForm, is_published: e.target.checked })} /> {t('வெளியிடு', 'Published')}</label>
            </div>
            <button type="submit" className="rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-bold text-white">{t('சேமி', 'Save Material')}</button>
          </form>

          <div className="space-y-2">
            {materials.map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
                <div>
                  <p className="font-bold text-slate-900">{lang === 'ta' ? m.title_ta : m.title_en}</p>
                  <p className="text-xs text-slate-500">{m.subject_en} • {m.is_published ? 'Published' : 'Draft'}</p>
                </div>
                <button type="button" onClick={async () => { await deleteStudyMaterial(m.id); await loadAll() }} className="rounded-lg p-2 text-red-600 hover:bg-red-50">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : tab === 'quizzes' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <form onSubmit={handleAddQuiz} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-bold text-slate-900">{t('புதிய வினாடி வினா உருவாக்கு', 'Create Quiz')}</h2>
              <div className="grid grid-cols-2 gap-3">
                <select className={inputCls} value={quizForm.quiz_type} onChange={(e) => setQuizForm({ ...quizForm, quiz_type: e.target.value as 'daily' | 'topic' | 'current_affairs' })}>
                  <option value="daily">Daily</option>
                  <option value="topic">Topic-wise</option>
                  <option value="current_affairs">Current Affairs</option>
                </select>
                <input type="date" className={inputCls} value={quizForm.quiz_date} onChange={(e) => setQuizForm({ ...quizForm, quiz_date: e.target.value })} />
              </div>
              <select className={inputCls} value={quizForm.subject_key} onChange={(e) => setQuizForm({ ...quizForm, subject_key: e.target.value })}>
                {STUDY_SUBJECTS.map((s) => <option key={s.key} value={s.key}>{lang === 'ta' ? s.ta : s.en}</option>)}
              </select>
              <input className={inputCls} placeholder="Quiz Title (Tamil)" required value={quizForm.title_ta} onChange={(e) => setQuizForm({ ...quizForm, title_ta: e.target.value })} />
              <input className={inputCls} placeholder="Quiz Title (English)" required value={quizForm.title_en} onChange={(e) => setQuizForm({ ...quizForm, title_en: e.target.value })} />
              <div className="grid grid-cols-2 gap-3">
                <input type="number" min={1} className={inputCls} placeholder="Duration (mins)" value={quizForm.duration_minutes} onChange={(e) => setQuizForm({ ...quizForm, duration_minutes: Number(e.target.value) })} />
                <input type="number" min={1} max={50} className={inputCls} placeholder="Question limit" value={quizForm.question_limit} onChange={(e) => setQuizForm({ ...quizForm, question_limit: Number(e.target.value) })} />
              </div>
              <button type="submit" className="w-full rounded-xl bg-brand-700 py-2.5 text-sm font-bold text-white">{t('உருவாக்கு', 'Create Quiz')}</button>
            </form>

            <form onSubmit={handleAddQuizQuestion} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-bold text-slate-900">{t('வினாடி வினா கேள்வி சேர்', 'Add Quiz Question')}</h2>
              <select className={inputCls} required value={selectedQuizId} onChange={(e) => setSelectedQuizId(e.target.value)}>
                <option value="">{t('வினாடி வினா தேர்வு செய்க', 'Select Quiz')}</option>
                {quizzes.map((q) => <option key={q.id} value={q.id}>{lang === 'ta' ? q.title_ta : q.title_en}</option>)}
              </select>
              <input className={inputCls} placeholder="Question (Tamil)" required value={qqForm.question_ta} onChange={(e) => setQqForm({ ...qqForm, question_ta: e.target.value })} />
              <input className={inputCls} placeholder="Question (English)" required value={qqForm.question_en} onChange={(e) => setQqForm({ ...qqForm, question_en: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                {qqForm.options_ta.map((opt, idx) => (
                  <input key={`ta-${idx}`} className={inputCls} required placeholder={`TA Opt ${idx + 1}`} value={opt} onChange={(e) => {
                    const next = [...qqForm.options_ta]; next[idx] = e.target.value; setQqForm({ ...qqForm, options_ta: next })
                  }} />
                ))}
                {qqForm.options_en.map((opt, idx) => (
                  <input key={`en-${idx}`} className={inputCls} required placeholder={`EN Opt ${idx + 1}`} value={opt} onChange={(e) => {
                    const next = [...qqForm.options_en]; next[idx] = e.target.value; setQqForm({ ...qqForm, options_en: next })
                  }} />
                ))}
              </div>
              <select className={inputCls} value={qqForm.correct_option_index} onChange={(e) => setQqForm({ ...qqForm, correct_option_index: Number(e.target.value) })}>
                <option value={0}>Correct Option: A (1)</option>
                <option value={1}>Correct Option: B (2)</option>
                <option value={2}>Correct Option: C (3)</option>
                <option value={3}>Correct Option: D (4)</option>
              </select>
              <input className={inputCls} placeholder="Explanation (Tamil)" value={qqForm.explanation_ta} onChange={(e) => setQqForm({ ...qqForm, explanation_ta: e.target.value })} />
              <input className={inputCls} placeholder="Explanation (English)" value={qqForm.explanation_en} onChange={(e) => setQqForm({ ...qqForm, explanation_en: e.target.value })} />
              <button type="submit" disabled={!selectedQuizId} className="w-full rounded-xl bg-saffron-500 py-2.5 text-sm font-bold text-white disabled:opacity-50">{t('வினா சேர்', 'Add Question')}</button>
            </form>
          </div>

          <div className="space-y-2">
            {quizzes.map((q) => (
              <div key={q.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
                <div>
                  <p className="font-bold text-slate-900">{lang === 'ta' ? q.title_ta : q.title_en}</p>
                  <p className="text-xs text-slate-500">{q.quiz_type} • {q.quiz_date} • {q.question_count ?? 0} Qs</p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setSelectedQuizId(q.id)} className="rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700">{t('வினாக்கள்', 'Manage Qs')}</button>
                  <button type="button" onClick={async () => { await deleteQuiz(q.id); await loadAll() }} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            ))}
          </div>

          {quizQuestions.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="mb-3 text-sm font-bold text-slate-900">{t('தேர்ந்தெடுத்த வினாடி வினாவின் வினாக்கள்', 'Questions in Selected Quiz')} ({quizQuestions.length})</h3>
              <ul className="space-y-2 text-xs">
                {quizQuestions.map((qq, idx) => (
                  <li key={qq.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                    <span>{idx + 1}. {lang === 'ta' ? qq.question_ta : qq.question_en}</span>
                    <button type="button" onClick={async () => { await deleteQuizQuestion(qq.id); setQuizQuestions(await fetchQuizQuestions(selectedQuizId)) }} className="text-red-600">{t('நீக்கு', 'Delete')}</button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : tab === 'mocks' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <form onSubmit={handleAddMock} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-bold text-slate-900">{t('புதிய மாதிரி தேர்வு உருவாக்கு', 'Create Mock Test')}</h2>
              <div className="grid grid-cols-2 gap-3">
                <select className={inputCls} value={mockForm.exam_category_id} onChange={(e) => setMockForm({ ...mockForm, exam_category_id: e.target.value })}>
                  <option value="">{t('தேர்வு குழு', 'Exam Group')}</option>
                  {exams.map((ex) => <option key={ex.id} value={ex.id}>{ex.short_name}</option>)}
                </select>
                <select className={inputCls} value={mockForm.test_type} onChange={(e) => setMockForm({ ...mockForm, test_type: e.target.value as 'full' | 'subject' | 'pyq' })}>
                  <option value="full">Full-Length</option>
                  <option value="subject">Subject-wise</option>
                  <option value="pyq">Previous Year Paper</option>
                </select>
              </div>
              <input className={inputCls} placeholder="Title (Tamil)" required value={mockForm.title_ta} onChange={(e) => setMockForm({ ...mockForm, title_ta: e.target.value })} />
              <input className={inputCls} placeholder="Title (English)" required value={mockForm.title_en} onChange={(e) => setMockForm({ ...mockForm, title_en: e.target.value })} />
              <div className="grid grid-cols-3 gap-2">
                <input type="number" className={inputCls} placeholder="Minutes" value={mockForm.duration_minutes} onChange={(e) => setMockForm({ ...mockForm, duration_minutes: Number(e.target.value) })} />
                <input type="number" step="0.5" className={inputCls} placeholder="Marks/Q" value={mockForm.marks_per_question} onChange={(e) => setMockForm({ ...mockForm, marks_per_question: Number(e.target.value) })} />
                <input type="number" step="0.25" className={inputCls} placeholder="Neg Marks" value={mockForm.negative_marks} onChange={(e) => setMockForm({ ...mockForm, negative_marks: Number(e.target.value) })} />
              </div>
              <button type="submit" className="w-full rounded-xl bg-brand-700 py-2.5 text-sm font-bold text-white">{t('உருவாக்கு', 'Create Mock Test')}</button>
            </form>

            <form onSubmit={handleAddMockQuestion} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-bold text-slate-900">{t('மாதிரி தேர்வு வினா சேர்', 'Add Mock Question')}</h2>
              <select className={inputCls} required value={selectedMockId} onChange={(e) => setSelectedMockId(e.target.value)}>
                <option value="">{t('மாதிரி தேர்வு தேர்வு செய்க', 'Select Mock Test')}</option>
                {mocks.map((m) => <option key={m.id} value={m.id}>{lang === 'ta' ? m.title_ta : m.title_en}</option>)}
              </select>
              <select className={inputCls} value={mqForm.subject_key} onChange={(e) => setMqForm({ ...mqForm, subject_key: e.target.value })}>
                {STUDY_SUBJECTS.map((s) => <option key={s.key} value={s.key}>{lang === 'ta' ? s.ta : s.en}</option>)}
              </select>
              <input className={inputCls} placeholder="Question (Tamil)" required value={mqForm.question_ta} onChange={(e) => setMqForm({ ...mqForm, question_ta: e.target.value })} />
              <input className={inputCls} placeholder="Question (English)" required value={mqForm.question_en} onChange={(e) => setMqForm({ ...mqForm, question_en: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                {mqForm.options_ta.map((opt, idx) => (
                  <input key={`mta-${idx}`} className={inputCls} required placeholder={`TA Opt ${idx + 1}`} value={opt} onChange={(e) => {
                    const next = [...mqForm.options_ta]; next[idx] = e.target.value; setMqForm({ ...mqForm, options_ta: next })
                  }} />
                ))}
                {mqForm.options_en.map((opt, idx) => (
                  <input key={`men-${idx}`} className={inputCls} required placeholder={`EN Opt ${idx + 1}`} value={opt} onChange={(e) => {
                    const next = [...mqForm.options_en]; next[idx] = e.target.value; setMqForm({ ...mqForm, options_en: next })
                  }} />
                ))}
              </div>
              <select className={inputCls} value={mqForm.correct_option_index} onChange={(e) => setMqForm({ ...mqForm, correct_option_index: Number(e.target.value) })}>
                <option value={0}>Correct Option: A (1)</option>
                <option value={1}>Correct Option: B (2)</option>
                <option value={2}>Correct Option: C (3)</option>
                <option value={3}>Correct Option: D (4)</option>
              </select>
              <button type="submit" disabled={!selectedMockId} className="w-full rounded-xl bg-saffron-500 py-2.5 text-sm font-bold text-white disabled:opacity-50">{t('வினா சேர்', 'Add Question')}</button>
            </form>
          </div>

          <div className="space-y-2">
            {mocks.map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
                <div>
                  <p className="font-bold text-slate-900">{lang === 'ta' ? m.title_ta : m.title_en}</p>
                  <p className="text-xs text-slate-500">{m.test_type} • {m.duration_minutes} mins • {m.question_count ?? 0} Qs</p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setSelectedMockId(m.id)} className="rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700">{t('வினாக்கள்', 'Manage Qs')}</button>
                  <button type="button" onClick={async () => { await deleteMockTest(m.id); await loadAll() }} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            ))}
          </div>

          {mockQuestions.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="mb-3 text-sm font-bold">{t('மாதிரி தேர்வு வினாக்கள்', 'Mock Questions')} ({mockQuestions.length})</h3>
              <ul className="space-y-2 text-xs">
                {mockQuestions.map((mq, idx) => (
                  <li key={mq.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                    <span>{idx + 1}. {lang === 'ta' ? mq.question_ta : mq.question_en}</span>
                    <button type="button" onClick={async () => { await deleteMockTestQuestion(mq.id); setMockQuestions(await fetchMockTestQuestions(selectedMockId)) }} className="text-red-600">{t('நீக்கு', 'Delete')}</button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : tab === 'affairs' ? (
        <div className="space-y-6">
          <form onSubmit={handleAddAffair} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">{t('புதிய நடப்பு நிகழ்வு வெளியிடு', 'Publish Current Affair')}</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <select className={inputCls} value={caForm.category} onChange={(e) => setCaForm({ ...caForm, category: e.target.value as CurrentAffairsCategory })}>
                {CURRENT_AFFAIRS_CATEGORIES.map((c) => <option key={c.key} value={c.key}>{lang === 'ta' ? c.ta : c.en}</option>)}
              </select>
              <input type="date" required className={inputCls} value={caForm.published_date} onChange={(e) => setCaForm({ ...caForm, published_date: e.target.value })} />
              <input className={inputCls} placeholder="Title (Tamil)" required value={caForm.title_ta} onChange={(e) => setCaForm({ ...caForm, title_ta: e.target.value })} />
              <input className={inputCls} placeholder="Title (English)" required value={caForm.title_en} onChange={(e) => setCaForm({ ...caForm, title_en: e.target.value })} />
              <input className={inputCls} placeholder="Source Name (Required, e.g., PIB / The Hindu)" required value={caForm.source_name} onChange={(e) => setCaForm({ ...caForm, source_name: e.target.value })} />
              <input type="url" className={inputCls} placeholder="Source URL (https://...)" required value={caForm.source_url} onChange={(e) => setCaForm({ ...caForm, source_url: e.target.value })} />
            </div>
            <textarea className={inputCls} rows={2} placeholder="Summary (Tamil)" value={caForm.summary_ta} onChange={(e) => setCaForm({ ...caForm, summary_ta: e.target.value })} />
            <textarea className={inputCls} rows={2} placeholder="Summary (English)" value={caForm.summary_en} onChange={(e) => setCaForm({ ...caForm, summary_en: e.target.value })} />
            <textarea className={inputCls} rows={3} placeholder="Detailed Explanation (Tamil)" value={caForm.content_ta} onChange={(e) => setCaForm({ ...caForm, content_ta: e.target.value })} />
            <textarea className={inputCls} rows={3} placeholder="Detailed Explanation (English)" value={caForm.content_en} onChange={(e) => setCaForm({ ...caForm, content_en: e.target.value })} />
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100">
                <Upload className="h-4 w-4" />
                <span>{uploadingPdf ? t('பதிவேற்றுகிறது...', 'Uploading...') : t('PDF பதிவேற்று', 'Upload PDF')}</span>
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => void handlePdfUpload(e, 'current-affairs', (url) => setCaForm((f) => ({ ...f, pdf_url: url })))}
                />
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold">
                <input type="checkbox" checked={caForm.is_published} onChange={(e) => setCaForm({ ...caForm, is_published: e.target.checked })} />
                {t('உடனே வெளியிடு', 'Publish immediately')}
              </label>
            </div>
            <button type="submit" className="rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-bold text-white">{t('சேமி', 'Save Article')}</button>
          </form>

          <div className="space-y-2">
            {affairs.map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
                <div>
                  <p className="font-bold text-slate-900">{lang === 'ta' ? a.title_ta : a.title_en}</p>
                  <p className="text-xs text-slate-500">{a.published_date} • {a.source_name} • {a.is_published ? 'Published' : 'Draft'}</p>
                </div>
                <button type="button" onClick={async () => { await deleteCurrentAffair(a.id); await loadAll() }} className="rounded-lg p-2 text-red-600 hover:bg-red-50">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
              <tr>
                <th className="px-4 py-3">{t('பெயர்', 'Name')}</th>
                <th className="px-4 py-3">{t('மின்னஞ்சல்', 'Email')}</th>
                <th className="px-4 py-3">{t('மாவட்டம்', 'District')}</th>
                <th className="px-4 py-3">{t('மொழி', 'Lang')}</th>
                <th className="px-4 py-3">{t('தொடர் படிப்பு', 'Streak')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {profiles.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">{p.full_name || '—'}</td>
                  <td className="px-4 py-3 text-slate-600">{p.email}</td>
                  <td className="px-4 py-3 text-slate-600">{p.district || '—'}</td>
                  <td className="px-4 py-3 uppercase text-slate-600">{p.preferred_language}</td>
                  <td className="px-4 py-3 font-bold text-saffron-600">{p.study_streak}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
