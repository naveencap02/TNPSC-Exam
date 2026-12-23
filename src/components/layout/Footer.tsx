import { Link } from 'react-router-dom'
import { Award, ExternalLink, ShieldCheck } from 'lucide-react'
import { useLanguage } from '../../contexts/LanguageContext'
import { pick, translations } from '../../i18n/translations'

const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {
  const { lang, t } = useLanguage()

  return (
    <footer className="no-print mt-16 border-t border-slate-200 bg-brand-900 text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                <Award className="h-5 w-5 text-saffron-400" />
              </div>
              <div>
                <p className="text-lg font-extrabold text-white">
                  {pick(translations.brand.title, lang)}
                </p>
                <p className="text-xs text-blue-200">
                  {pick(translations.brand.freeBadge, lang)}
                </p>
              </div>
            </div>
            <p className="text-sm text-blue-100/90 tamil-leading">
              {pick(translations.brand.tagline, lang)}
            </p>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold text-white">
              {t('தேர்வு பிரிவுகள்', 'Exam Categories')}
            </h3>
            <ul className="space-y-2 text-sm text-blue-100/85">
              <li><Link to="/exams/group-1" className="hover:text-saffron-400">TNPSC Group 1</Link></li>
              <li><Link to="/exams/group-2" className="hover:text-saffron-400">TNPSC Group 2</Link></li>
              <li><Link to="/exams/group-2a" className="hover:text-saffron-400">TNPSC Group 2A</Link></li>
              <li><Link to="/exams/group-4" className="hover:text-saffron-400">TNPSC Group 4</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold text-white">
              {t('இலவச வளங்கள்', 'Free Resources')}
            </h3>
            <ul className="space-y-2 text-sm text-blue-100/85">
              <li><Link to="/syllabus" className="hover:text-saffron-400">{pick(translations.nav.syllabus, lang)}</Link></li>
              <li><Link to="/materials" className="hover:text-saffron-400">{pick(translations.nav.materials, lang)}</Link></li>
              <li><Link to="/daily-quiz" className="hover:text-saffron-400">{pick(translations.nav.dailyQuiz, lang)}</Link></li>
              <li><Link to="/mock-tests" className="hover:text-saffron-400">{pick(translations.nav.mockTest, lang)}</Link></li>
              <li><Link to="/current-affairs" className="hover:text-saffron-400">{pick(translations.nav.currentAffairs, lang)}</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white">
              {t('அதிகாரப்பூர்வ ஆதாரம்', 'Official Reference')}
            </h3>
            <p className="text-xs leading-relaxed text-blue-100/80 tamil-leading">
              {t(
                'இந்தத் தளம் TNPSC அதிகாரப்பூர்வ இணையதளம் அல்ல. சமீபத்திய அறிவிப்புகள் மற்றும் பாடத்திட்டத்திற்கு எப்போதும் tnpsc.gov.in தளத்தைப் பார்க்கவும்.',
                'This is an independent free preparation platform, not the official TNPSC website. Always verify latest notifications and syllabus at tnpsc.gov.in.'
              )}
            </p>
            <a
              href="https://www.tnpsc.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <ShieldCheck className="h-4 w-4 text-saffron-400" />
              <span>tnpsc.gov.in</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-6 text-xs text-blue-200 sm:flex-row">
          <p>© {CURRENT_YEAR} TNPSC வெற்றி (TNPSC Vetri). {t('அனைவருக்கும் இலவசம்.', 'Free for everyone.')}</p>
          <p>{t('தமிழ்நாடு மாணவர்களுக்காக அன்புடன் உருவாக்கப்பட்டது.', 'Built to help Tamil Nadu aspirants prepare honestly.')}</p>
        </div>
      </div>
    </footer>
  )
}
