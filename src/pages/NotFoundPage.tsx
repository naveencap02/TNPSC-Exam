import { Link } from 'react-router-dom'
import { Home } from 'lucide-react'
import { useLanguage } from '../contexts/LanguageContext'
import { pick, translations } from '../i18n/translations'

export function NotFoundPage() {
  const { lang, t } = useLanguage()
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <p className="text-6xl font-extrabold text-brand-700">404</p>
      <h1 className="mt-3 text-xl font-bold text-slate-900">
        {t('பக்கம் கிடைக்கவில்லை', 'Page Not Found')}
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        {t('நீங்கள் தேடும் பக்கம் நகர்த்தப்பட்டிருக்கலாம் அல்லது இல்லை.', 'The page you are looking for does not exist or has been moved.')}
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
      >
        <Home className="h-4 w-4" />
        <span>{pick(translations.nav.home, lang)}</span>
      </Link>
    </div>
  )
}
