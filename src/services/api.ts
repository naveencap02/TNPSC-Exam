import { BASELINE_EXAM_CATEGORIES, getBaselineSyllabusUnits } from '../constants/baselineExams'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type {
  AdminStats,
  Bookmark,
  BookmarkItemType,
  CurrentAffair,
  ExamCategory,
  LeaderboardEntry,
  MockTest,
  MockTestAttempt,
  MockTestQuestion,
  Profile,
  Quiz,
  QuizAttempt,
  QuizQuestion,
  StudyMaterial,
  SyllabusTopic,
  SyllabusUnit,
  UserProgress,
} from '../types/database'

function ensureClient() {
  if (!supabase || !isSupabaseConfigured) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.')
  }
  return supabase
}

// ----------------------------------------------------------------------------
// Exam Categories
// ----------------------------------------------------------------------------
export async function fetchExamCategories(includeUnpublished = false): Promise<{
  data: ExamCategory[]
  fromFallback: boolean
}> {
  if (!supabase || !isSupabaseConfigured) {
    return { data: BASELINE_EXAM_CATEGORIES, fromFallback: true }
  }
  let query = supabase.from('exam_categories').select('*').order('display_order', { ascending: true })
  if (!includeUnpublished) query = query.eq('is_published', true)
  const { data, error } = await query
  if (error) throw error
  if (!data || data.length === 0) {
    return { data: includeUnpublished ? [] : BASELINE_EXAM_CATEGORIES, fromFallback: !includeUnpublished }
  }
  return { data: data as ExamCategory[], fromFallback: false }
}

export async function fetchExamCategoryBySlug(slug: string): Promise<{
  data: ExamCategory | null
  fromFallback: boolean
}> {
  if (!supabase || !isSupabaseConfigured) {
    const found = BASELINE_EXAM_CATEGORIES.find((e) => e.slug === slug) ?? null
    return { data: found, fromFallback: true }
  }
  const { data, error } = await supabase
    .from('exam_categories')
    .select('*')
    .eq('slug', slug)
    .maybeSingle()
  if (error) throw error
  if (!data) {
    const found = BASELINE_EXAM_CATEGORIES.find((e) => e.slug === slug) ?? null
    return { data: found, fromFallback: Boolean(found) }
  }
  return { data: data as ExamCategory, fromFallback: false }
}

export async function upsertExamCategory(payload: Partial<ExamCategory>) {
  const client = ensureClient()
  const { data, error } = await client.from('exam_categories').upsert(payload).select().single()
  if (error) throw error
  return data as ExamCategory
}

// ----------------------------------------------------------------------------
// Syllabus & Topics
// ----------------------------------------------------------------------------
export async function fetchSyllabusByExam(
  examCategoryId: string,
  includeUnpublished = false
): Promise<{ data: SyllabusUnit[]; fromFallback: boolean }> {
  if (!supabase || !isSupabaseConfigured || examCategoryId.startsWith('baseline-')) {
    return { data: getBaselineSyllabusUnits(examCategoryId), fromFallback: true }
  }
  let query = supabase
    .from('syllabus')
    .select('*, syllabus_topics(*)')
    .eq('exam_category_id', examCategoryId)
    .order('display_order', { ascending: true })
  if (!includeUnpublished) query = query.eq('is_published', true)
  const { data, error } = await query
  if (error) throw error
  const units = (data as SyllabusUnit[]).map((u) => ({
    ...u,
    syllabus_topics: (u.syllabus_topics ?? [])
      .filter((t) => includeUnpublished || t.is_published)
      .sort((a, b) => a.display_order - b.display_order),
  }))
  return { data: units, fromFallback: false }
}

export async function fetchAllSyllabusUnits(): Promise<SyllabusUnit[]> {
  if (!supabase || !isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('syllabus')
    .select('*, syllabus_topics(*)')
    .order('display_order', { ascending: true })
  if (error) throw error
  return (data ?? []) as SyllabusUnit[]
}

export async function saveSyllabusUnit(payload: Partial<SyllabusUnit>) {
  const client = ensureClient()
  const { syllabus_topics: _ignored, ...clean } = payload
  const { data, error } = await client.from('syllabus').upsert(clean).select().single()
  if (error) throw error
  return data as SyllabusUnit
}

export async function deleteSyllabusUnit(id: string) {
  const client = ensureClient()
  const { error } = await client.from('syllabus').delete().eq('id', id)
  if (error) throw error
}

export async function saveSyllabusTopic(payload: Partial<SyllabusTopic>) {
  const client = ensureClient()
  const { data, error } = await client.from('syllabus_topics').upsert(payload).select().single()
  if (error) throw error
  return data as SyllabusTopic
}

export async function deleteSyllabusTopic(id: string) {
  const client = ensureClient()
  const { error } = await client.from('syllabus_topics').delete().eq('id', id)
  if (error) throw error
}

// ----------------------------------------------------------------------------
// User Progress (Syllabus completion)
// ----------------------------------------------------------------------------
export async function fetchUserProgress(userId: string): Promise<UserProgress[]> {
  if (!supabase || !isSupabaseConfigured) return []
  const { data, error } = await supabase.from('user_progress').select('*').eq('user_id', userId)
  if (error) throw error
  return (data ?? []) as UserProgress[]
}

export async function toggleTopicProgress(
  userId: string,
  syllabusTopicId: string,
  completed: boolean
): Promise<void> {
  const client = ensureClient()
  const { error } = await client.from('user_progress').upsert(
    {
      user_id: userId,
      syllabus_topic_id: syllabusTopicId,
      completed,
      completed_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,syllabus_topic_id' }
  )
  if (error) throw error
}

// ----------------------------------------------------------------------------
// Study Materials
// ----------------------------------------------------------------------------
export async function fetchStudyMaterials(opts?: {
  subjectKey?: string
  examCategoryId?: string
  includeUnpublished?: boolean
}): Promise<StudyMaterial[]> {
  if (!supabase || !isSupabaseConfigured) return []
  let query = supabase.from('study_materials').select('*').order('created_at', { ascending: false })
  if (!opts?.includeUnpublished) query = query.eq('is_published', true)
  if (opts?.subjectKey) query = query.eq('subject_key', opts.subjectKey)
  if (opts?.examCategoryId) query = query.eq('exam_category_id', opts.examCategoryId)
  const { data, error } = await query
  if (error) throw error
  return (data ?? []) as StudyMaterial[]
}

export async function saveStudyMaterial(payload: Partial<StudyMaterial>) {
  const client = ensureClient()
  const { data, error } = await client.from('study_materials').upsert(payload).select().single()
  if (error) throw error
  return data as StudyMaterial
}

export async function deleteStudyMaterial(id: string) {
  const client = ensureClient()
  const { error } = await client.from('study_materials').delete().eq('id', id)
  if (error) throw error
}

// ----------------------------------------------------------------------------
// Quizzes & Questions & Attempts & Leaderboard
// ----------------------------------------------------------------------------
export async function fetchQuizzes(opts?: {
  quizType?: 'daily' | 'topic' | 'current_affairs'
  subjectKey?: string
  examCategoryId?: string
  includeUnpublished?: boolean
}): Promise<Quiz[]> {
  if (!supabase || !isSupabaseConfigured) return []
  let query = supabase
    .from('quizzes')
    .select('*, quiz_questions(count)')
    .order('quiz_date', { ascending: false })
  if (!opts?.includeUnpublished) query = query.eq('is_published', true)
  if (opts?.quizType) query = query.eq('quiz_type', opts.quizType)
  if (opts?.subjectKey) query = query.eq('subject_key', opts.subjectKey)
  if (opts?.examCategoryId) query = query.eq('exam_category_id', opts.examCategoryId)
  const { data, error } = await query
  if (error) throw error
  return (data ?? []).map((q: Record<string, unknown>) => {
    const qc = q.quiz_questions as Array<{ count: number }> | undefined
    return {
      ...(q as unknown as Quiz),
      question_count: qc?.[0]?.count ?? 0,
    }
  })
}

export async function fetchQuizQuestions(quizId: string): Promise<QuizQuestion[]> {
  if (!supabase || !isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('quiz_questions')
    .select('*')
    .eq('quiz_id', quizId)
    .order('display_order', { ascending: true })
  if (error) throw error
  return (data ?? []) as QuizQuestion[]
}

export async function saveQuiz(payload: Partial<Quiz>) {
  const client = ensureClient()
  const { question_count: _ignored, ...clean } = payload
  const { data, error } = await client.from('quizzes').upsert(clean).select().single()
  if (error) throw error
  return data as Quiz
}

export async function deleteQuiz(id: string) {
  const client = ensureClient()
  const { error } = await client.from('quizzes').delete().eq('id', id)
  if (error) throw error
}

export async function saveQuizQuestion(payload: Partial<QuizQuestion>) {
  const client = ensureClient()
  const { data, error } = await client.from('quiz_questions').upsert(payload).select().single()
  if (error) throw error
  return data as QuizQuestion
}

export async function deleteQuizQuestion(id: string) {
  const client = ensureClient()
  const { error } = await client.from('quiz_questions').delete().eq('id', id)
  if (error) throw error
}

export async function saveQuizAttempt(payload: Omit<QuizAttempt, 'id' | 'completed_at' | 'quizzes'>) {
  const client = ensureClient()
  const { data, error } = await client.from('quiz_attempts').insert(payload).select().single()
  if (error) throw error
  return data as QuizAttempt
}

export async function fetchUserQuizAttempts(userId: string): Promise<QuizAttempt[]> {
  if (!supabase || !isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('quiz_attempts')
    .select('*, quizzes(title_ta, title_en, subject_key, subject_ta, subject_en, quiz_type)')
    .eq('user_id', userId)
    .order('completed_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as QuizAttempt[]
}

export async function fetchDailyLeaderboard(dateStr?: string): Promise<LeaderboardEntry[]> {
  if (!supabase || !isSupabaseConfigured) return []
  const today = dateStr || new Date().toISOString().slice(0, 10)
  const { data, error } = await supabase.rpc('get_daily_leaderboard', {
    p_date: today,
    p_limit: 20,
  })
  if (error) throw error
  return (data ?? []) as LeaderboardEntry[]
}

// ----------------------------------------------------------------------------
// Mock Tests & Questions & Attempts
// ----------------------------------------------------------------------------
export async function fetchMockTests(opts?: {
  testType?: 'full' | 'subject' | 'pyq'
  examCategoryId?: string
  includeUnpublished?: boolean
}): Promise<MockTest[]> {
  if (!supabase || !isSupabaseConfigured) return []
  let query = supabase
    .from('mock_tests')
    .select('*, mock_test_questions(count)')
    .order('created_at', { ascending: false })
  if (!opts?.includeUnpublished) query = query.eq('is_published', true)
  if (opts?.testType) query = query.eq('test_type', opts.testType)
  if (opts?.examCategoryId) query = query.eq('exam_category_id', opts.examCategoryId)
  const { data, error } = await query
  if (error) throw error
  return (data ?? []).map((m: Record<string, unknown>) => {
    const qc = m.mock_test_questions as Array<{ count: number }> | undefined
    return {
      ...(m as unknown as MockTest),
      question_count: qc?.[0]?.count ?? 0,
    }
  })
}

export async function fetchMockTestQuestions(mockTestId: string): Promise<MockTestQuestion[]> {
  if (!supabase || !isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('mock_test_questions')
    .select('*')
    .eq('mock_test_id', mockTestId)
    .order('display_order', { ascending: true })
  if (error) throw error
  return (data ?? []) as MockTestQuestion[]
}

export async function saveMockTest(payload: Partial<MockTest>) {
  const client = ensureClient()
  const { question_count: _ignored, ...clean } = payload
  const { data, error } = await client.from('mock_tests').upsert(clean).select().single()
  if (error) throw error
  return data as MockTest
}

export async function deleteMockTest(id: string) {
  const client = ensureClient()
  const { error } = await client.from('mock_tests').delete().eq('id', id)
  if (error) throw error
}

export async function saveMockTestQuestion(payload: Partial<MockTestQuestion>) {
  const client = ensureClient()
  const { data, error } = await client.from('mock_test_questions').upsert(payload).select().single()
  if (error) throw error
  return data as MockTestQuestion
}

export async function deleteMockTestQuestion(id: string) {
  const client = ensureClient()
  const { error } = await client.from('mock_test_questions').delete().eq('id', id)
  if (error) throw error
}

export async function saveMockTestAttempt(
  payload: Omit<MockTestAttempt, 'id' | 'completed_at' | 'mock_tests'>
) {
  const client = ensureClient()
  const { data, error } = await client.from('mock_test_attempts').insert(payload).select().single()
  if (error) throw error
  return data as MockTestAttempt
}

export async function fetchUserMockTestAttempts(userId: string): Promise<MockTestAttempt[]> {
  if (!supabase || !isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('mock_test_attempts')
    .select('*, mock_tests(title_ta, title_en, test_type, total_marks, exam_category_id)')
    .eq('user_id', userId)
    .order('completed_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as MockTestAttempt[]
}

// ----------------------------------------------------------------------------
// Current Affairs
// ----------------------------------------------------------------------------
export async function fetchCurrentAffairs(opts?: {
  category?: string
  monthKey?: string
  includeUnpublished?: boolean
}): Promise<CurrentAffair[]> {
  if (!supabase || !isSupabaseConfigured) return []
  let query = supabase
    .from('current_affairs')
    .select('*')
    .order('published_date', { ascending: false })
  if (!opts?.includeUnpublished) query = query.eq('is_published', true)
  if (opts?.category && opts.category !== 'all') query = query.eq('category', opts.category)
  if (opts?.monthKey && opts.monthKey !== 'all') query = query.eq('month_key', opts.monthKey)
  const { data, error } = await query
  if (error) throw error
  return (data ?? []) as CurrentAffair[]
}

export async function saveCurrentAffair(payload: Partial<CurrentAffair>) {
  const client = ensureClient()
  const { month_key: _ignored, ...clean } = payload
  const { data, error } = await client.from('current_affairs').upsert(clean).select().single()
  if (error) throw error
  return data as CurrentAffair
}

export async function deleteCurrentAffair(id: string) {
  const client = ensureClient()
  const { error } = await client.from('current_affairs').delete().eq('id', id)
  if (error) throw error
}

// ----------------------------------------------------------------------------
// Bookmarks
// ----------------------------------------------------------------------------
export async function fetchUserBookmarks(userId: string): Promise<Bookmark[]> {
  if (!supabase || !isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('bookmarks')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as Bookmark[]
}

export async function toggleBookmark(
  userId: string,
  itemType: BookmarkItemType,
  itemId: string,
  titleTa: string,
  titleEn: string,
  isCurrentlyBookmarked: boolean
): Promise<boolean> {
  const client = ensureClient()
  if (isCurrentlyBookmarked) {
    const { error } = await client
      .from('bookmarks')
      .delete()
      .eq('user_id', userId)
      .eq('item_type', itemType)
      .eq('item_id', itemId)
    if (error) throw error
    return false
  }
  const { error } = await client.from('bookmarks').insert({
    user_id: userId,
    item_type: itemType,
    item_id: itemId,
    title_ta: titleTa,
    title_en: titleEn,
  })
  if (error) throw error
  return true
}

// ----------------------------------------------------------------------------
// Admin Helpers & PDF Storage Upload
// ----------------------------------------------------------------------------
export async function fetchAdminStats(): Promise<AdminStats> {
  const client = ensureClient()
  const { data, error } = await client.rpc('get_admin_stats')
  if (error) throw error
  return data as AdminStats
}

export async function fetchAllProfiles(): Promise<Profile[]> {
  const client = ensureClient()
  const { data, error } = await client
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as Profile[]
}

export async function uploadPdfFile(file: File, folder = 'materials'): Promise<string> {
  const client = ensureClient()
  if (file.type !== 'application/pdf') {
    throw new Error('Only PDF files are allowed.')
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('PDF file must be under 15 MB.')
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const path = `${folder}/${Date.now()}_${safeName}`
  const { error } = await client.storage.from('tnpsc-pdfs').upload(path, file, {
    contentType: 'application/pdf',
    upsert: false,
  })
  if (error) throw error
  const { data } = client.storage.from('tnpsc-pdfs').getPublicUrl(path)
  return data.publicUrl
}
