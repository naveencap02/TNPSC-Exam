import { Database, ExternalLink } from 'lucide-react'
import { isSupabaseConfigured } from '../../lib/supabase'
import { useLanguage } from '../../contexts/LanguageContext'
import { pick, translations } from '../../i18n/translations'

export function SupabaseNotice() {
  const { lang, t } = useLanguage()
  if (isSupabaseConfigured) return null

  return (
    <div className="no-print border-b border-saffron-200 bg-saffron-50">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex items-start gap-2.5">
          <Database className="mt-0.5 h-4 w-4 shrink-0 text-saffron-600" />
          <p className="text-xs text-slate-800 sm:text-sm tamil-leading">
            <strong className="font-semibold text-saffron-600">
              {pick(translations.supabaseNotice.title, lang)}:
            </strong>{' '}
            {pick(translations.supabaseNotice.desc, lang)}
          </p>
        </div>
        <a
          href="https://supabase.com/dashboard"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-brand-700 ring-1 ring-saffron-200 transition hover:bg-brand-50"
        >
          {t('Supabase திற', 'Open Supabase')}
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  )
}
