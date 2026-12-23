import type { CurrentAffairsCategory } from '../types/database'

export interface SubjectMeta {
  key: string
  ta: string
  en: string
  color: string
  bg: string
}

export const STUDY_SUBJECTS: SubjectMeta[] = [
  { key: 'tamil_language', ta: 'தமிழ் மொழி', en: 'Tamil Language', color: 'text-orange-700', bg: 'bg-orange-50' },
  { key: 'general_studies', ta: 'பொது அறிவு', en: 'General Studies', color: 'text-blue-700', bg: 'bg-blue-50' },
  { key: 'general_science', ta: 'பொது அறிவியல்', en: 'General Science', color: 'text-emerald-700', bg: 'bg-emerald-50' },
  { key: 'indian_history', ta: 'இந்திய வரலாறு', en: 'Indian History', color: 'text-amber-700', bg: 'bg-amber-50' },
  { key: 'indian_polity', ta: 'இந்திய ஆட்சியியல்', en: 'Indian Polity', color: 'text-indigo-700', bg: 'bg-indigo-50' },
  { key: 'indian_geography', ta: 'இந்திய புவியியல்', en: 'Indian Geography', color: 'text-cyan-700', bg: 'bg-cyan-50' },
  { key: 'indian_economy', ta: 'இந்தியப் பொருளாதாரம்', en: 'Indian Economy', color: 'text-teal-700', bg: 'bg-teal-50' },
  { key: 'aptitude', ta: 'திறனறிவும் மனக்கணக்கு நுண்ணறிவும்', en: 'Aptitude and Mental Ability', color: 'text-purple-700', bg: 'bg-purple-50' },
  { key: 'tn_history_culture', ta: 'தமிழ்நாடு வரலாறு மற்றும் பண்பாடு', en: 'Tamil Nadu History and Culture', color: 'text-rose-700', bg: 'bg-rose-50' },
  { key: 'current_affairs', ta: 'நடப்பு நிகழ்வுகள்', en: 'Current Affairs', color: 'text-sky-700', bg: 'bg-sky-50' },
]

export const SUBJECT_MAP = new Map(STUDY_SUBJECTS.map((s) => [s.key, s]))

export function getSubjectLabel(key: string, lang: 'ta' | 'en'): string {
  const item = SUBJECT_MAP.get(key)
  if (!item) return key
  return lang === 'ta' ? item.ta : item.en
}

export interface CategoryMeta {
  key: CurrentAffairsCategory
  ta: string
  en: string
}

export const CURRENT_AFFAIRS_CATEGORIES: CategoryMeta[] = [
  { key: 'tamil_nadu', ta: 'தமிழ்நாடு', en: 'Tamil Nadu' },
  { key: 'india', ta: 'இந்தியா', en: 'India' },
  { key: 'world', ta: 'உலகம்', en: 'World' },
  { key: 'science_tech', ta: 'அறிவியல் மற்றும் தொழில்நுட்பம்', en: 'Science and Technology' },
  { key: 'economy', ta: 'பொருளாதாரம்', en: 'Economy' },
  { key: 'govt_schemes', ta: 'அரசுத் திட்டங்கள்', en: 'Government Schemes' },
  { key: 'sports', ta: 'விளையாட்டு', en: 'Sports' },
  { key: 'awards_events', ta: 'விருதுகள் & முக்கிய நிகழ்வுகள்', en: 'Awards and Important Events' },
]

export const CA_CATEGORY_MAP = new Map(CURRENT_AFFAIRS_CATEGORIES.map((c) => [c.key, c]))

export function getCACategoryLabel(key: CurrentAffairsCategory, lang: 'ta' | 'en'): string {
  const item = CA_CATEGORY_MAP.get(key)
  if (!item) return key
  return lang === 'ta' ? item.ta : item.en
}

export const TN_DISTRICTS = [
  'Ariyalur', 'Chengalpattu', 'Chennai', 'Coimbatore', 'Cuddalore', 'Dharmapuri',
  'Dindigul', 'Erode', 'Kallakurichi', 'Kanchipuram', 'Kanyakumari', 'Karur',
  'Krishnagiri', 'Madurai', 'Mayiladuthurai', 'Nagapattinam', 'Namakkal', 'Nilgiris',
  'Perambalur', 'Pudukkottai', 'Ramanathapuram', 'Ranipet', 'Salem', 'Sivaganga',
  'Tenkasi', 'Thanjavur', 'Theni', 'Thoothukudi', 'Tiruchirappalli', 'Tirunelveli',
  'Tirupattur', 'Tiruppur', 'Tiruvallur', 'Tiruvannamalai', 'Tiruvarur', 'Vellore',
  'Viluppuram', 'Virudhunagar',
]
