import type { ReactNode } from 'react'
import { AlertCircle, CheckCircle2, Inbox, Loader2, ShieldAlert } from 'lucide-react'
import { useLanguage } from '../../contexts/LanguageContext'
import { pick, translations } from '../../i18n/translations'

export function LoadingState({ label }: { label?: string }) {
  const { lang } = useLanguage()
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-slate-600" role="status">
      <Loader2 className="h-8 w-8 animate-spin text-brand-700" />
      <p className="text-sm font-medium">{label ?? pick(translations.common.loading, lang)}</p>
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { lang } = useLanguage()
  return (
    <div
      className="mx-auto flex max-w-lg flex-col items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-6 text-center"
      role="alert"
    >
      <AlertCircle className="h-8 w-8 text-red-600" />
      <p className="text-sm font-semibold text-red-800">{pick(translations.common.error, lang)}</p>
      <p className="text-sm text-red-700">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-1 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700"
        >
          {pick(translations.common.retry, lang)}
        </button>
      )}
    </div>
  )
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string
  description: string
  action?: ReactNode
  icon?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
        {icon ?? <Inbox className="h-6 w-6" />}
      </div>
      <h3 className="text-base font-bold text-slate-900">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-600 tamil-leading">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function VerifiedBadge({ verified }: { verified: boolean }) {
  const { lang } = useLanguage()
  if (verified) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
        <CheckCircle2 className="h-3.5 w-3.5" />
        {pick(translations.common.verified, lang)}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-saffron-50 px-2.5 py-0.5 text-xs font-medium text-saffron-600 ring-1 ring-saffron-200">
      <ShieldAlert className="h-3.5 w-3.5" />
      {pick(translations.common.verifyAtOfficial, lang)}
    </span>
  )
}

export function PageHeader({
  title,
  subtitle,
  badge,
  actions,
}: {
  title: string
  subtitle?: string
  badge?: string
  actions?: ReactNode
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end md:justify-between">
      <div>
        {badge && (
          <span className="mb-2 inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
            {badge}
          </span>
        )}
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl tamil-leading">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 max-w-3xl text-sm text-slate-600 sm:text-base tamil-leading">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 no-print">{actions}</div>}
    </div>
  )
}
