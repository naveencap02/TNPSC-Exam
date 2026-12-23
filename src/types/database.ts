export type Language = 'ta' | 'en'

export interface ExamPatternStage {
  stage_ta: string
  stage_en: string
  questions: number | null
  marks: number | null
  duration_minutes: number | null
  details_ta: string
  details_en: string
}

export interface ExamSubjectRef {
  key: string
  ta: string
  en: string
}

export interface PreviousYearPaper {
  year: number
  title_ta: string
  title_en: string
  pdf_url: string
}

export interface ExamCategory {
  id: string
  slug: string
  name_ta: string
  name_en: string
  short_name: string
  overview_ta: string
  overview_en: string
  eligibility_ta: string
  eligibility_en: string
  exam_pattern: ExamPatternStage[]
  subjects: ExamSubjectRef[]
  previous_year_papers: PreviousYearPaper[]
  official_source_url: string
  is_verified: boolean
  verified_at: string | null
  display_order: number
  is_published: boolean
  created_at?: string
  updated_at?: string
}

export interface Profile {
  id: string
  full_name: string
  email: string
  preferred_language: Language
  selected_exam_id: string | null
  phone: string | null
  district: string | null
  study_streak: number
  last_study_date: string | null
  created_at: string
  updated_at: string
}

export interface AdminRole {
  id: string
  user_id: string
  role: 'super_admin' | 'admin' | 'editor'
  granted_by: string | null
  created_at: string
}

export interface SyllabusUnit {
  id: string
  exam_category_id: string
  subject_key: string
  subject_ta: string
  subject_en: string
  unit_number: string
  title_ta: string
  title_en: string
  description_ta: string
  description_en: string
  pdf_url: string | null
  official_source_url: string | null
  is_verified: boolean
  is_published: boolean
  display_order: number
  syllabus_topics?: SyllabusTopic[]
}

export interface SyllabusTopic {
  id: string
  syllabus_id: string
  title_ta: string
  title_en: string
  details_ta: string
  details_en: string
  pdf_url: string | null
  is_verified: boolean
  is_published: boolean
  display_order: number
}

export interface EmbeddedQuestion {
  question_ta: string
  question_en: string
  answer_ta: string
  answer_en: string
}

export interface StudyMaterial {
  id: string
  exam_category_id: string | null
  subject_key: string
  subject_ta: string
  subject_en: string
  chapter_ta: string
  chapter_en: string
  title_ta: string
  title_en: string
  notes_ta: string
  notes_en: string
  important_questions: EmbeddedQuestion[]
  practice_questions: EmbeddedQuestion[]
  pdf_url: string | null
  source_reference: string | null
  is_verified: boolean
  is_published: boolean
  created_at: string
  updated_at: string
}

export interface Quiz {
  id: string
  exam_category_id: string | null
  quiz_type: 'daily' | 'topic' | 'current_affairs'
  quiz_date: string
  subject_key: string
  subject_ta: string
  subject_en: string
  title_ta: string
  title_en: string
  description_ta: string
  description_en: string
  duration_minutes: number
  question_limit: number
  is_published: boolean
  created_at: string
  question_count?: number
}

export interface QuizQuestion {
  id: string
  quiz_id: string
  subject_key: string
  question_ta: string
  question_en: string
  options_ta: string[]
  options_en: string[]
  correct_option_index: number
  explanation_ta: string
  explanation_en: string
  source_reference: string | null
  display_order: number
}

export interface QuizAttempt {
  id: string
  user_id: string
  quiz_id: string
  score: number
  total_questions: number
  percentage: number
  time_taken_seconds: number
  answers: Record<string, number>
  subject_breakdown: Record<string, { correct: number; total: number }>
  completed_at: string
  quizzes?: Pick<Quiz, 'title_ta' | 'title_en' | 'subject_key' | 'subject_ta' | 'subject_en' | 'quiz_type'>
}

export interface MockTest {
  id: string
  exam_category_id: string | null
  test_type: 'full' | 'subject' | 'pyq'
  subject_key: string | null
  title_ta: string
  title_en: string
  description_ta: string
  description_en: string
  duration_minutes: number
  total_marks: number
  marks_per_question: number
  negative_marks: number
  pattern_config: Record<string, unknown>
  year: number | null
  is_published: boolean
  created_at: string
  question_count?: number
}

export interface MockTestQuestion {
  id: string
  mock_test_id: string
  section_ta: string
  section_en: string
  subject_key: string
  question_ta: string
  question_en: string
  options_ta: string[]
  options_en: string[]
  correct_option_index: number
  explanation_ta: string
  explanation_en: string
  source_reference: string | null
  display_order: number
}

export interface MockTestAttempt {
  id: string
  user_id: string
  mock_test_id: string
  score: number
  max_score: number
  correct_count: number
  incorrect_count: number
  unanswered_count: number
  percentage: number
  time_taken_seconds: number
  answers: Record<string, number>
  marked_for_review: string[]
  subject_breakdown: Record<string, { correct: number; total: number }>
  completed_at: string
  mock_tests?: Pick<MockTest, 'title_ta' | 'title_en' | 'test_type' | 'total_marks' | 'exam_category_id'>
}

export type CurrentAffairsCategory =
  | 'tamil_nadu'
  | 'india'
  | 'world'
  | 'science_tech'
  | 'economy'
  | 'govt_schemes'
  | 'sports'
  | 'awards_events'

export interface CurrentAffair {
  id: string
  category: CurrentAffairsCategory
  published_date: string
  month_key: string
  title_ta: string
  title_en: string
  summary_ta: string
  summary_en: string
  content_ta: string
  content_en: string
  source_name: string
  source_url: string
  pdf_url: string | null
  related_quiz_id: string | null
  is_published: boolean
  created_at: string
}

export type BookmarkItemType =
  | 'study_material'
  | 'syllabus_topic'
  | 'current_affair'
  | 'quiz'
  | 'mock_test'

export interface Bookmark {
  id: string
  user_id: string
  item_type: BookmarkItemType
  item_id: string
  title_ta: string
  title_en: string
  created_at: string
}

export interface UserProgress {
  id: string
  user_id: string
  syllabus_topic_id: string
  completed: boolean
  completed_at: string
}

export interface LeaderboardEntry {
  rank: number
  student_name: string
  best_score: number
  total_questions: number
  percentage: number
  time_taken_seconds: number
  completed_at: string
}

export interface AdminStats {
  total_users: number
  total_syllabus_units: number
  total_syllabus_topics: number
  total_study_materials: number
  total_quizzes: number
  total_quiz_attempts: number
  total_mock_tests: number
  total_mock_attempts: number
  total_current_affairs: number
  avg_quiz_percentage: number
  avg_mock_percentage: number
}
