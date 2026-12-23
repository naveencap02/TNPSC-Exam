import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Award, KeyRound, LogIn, Mail, UserPlus } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useLanguage } from '../contexts/LanguageContext'
import { isSupabaseConfigured } from '../lib/supabase'

type Mode = 'login' | 'register' | 'forgot'

export function AuthPage() {
  const { user, signIn, signUp, resetPassword } = useAuth()
  const { lang, t } = useLanguage()
  const navigate = useNavigate()
  const [mode, setMode] = useState<Mode>('login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  if (user) {
    return <Navigate to="/dashboard" replace />
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setSubmitting(true)
    try {
      if (mode === 'login') {
        const res = await signIn(email, password)
        if (res.error) setError(res.error)
        else navigate('/dashboard')
      } else if (mode === 'register') {
        if (password.length < 6) {
          setError(t('கடவுச்சொல் குறைந்தது 6 எழுத்துகள் இருக்க வேண்டும்.', 'Password must be at least 6 characters.'))
          return
        }
        const res = await signUp(email, password, fullName, lang)
        if (res.error) setError(res.error)
        else if (res.needsConfirmation) {
          setSuccess(
            t(
              'உங்கள் மின்னஞ்சலுக்கு உறுதிப்படுத்தல் இணைப்பு அனுப்பப்பட்டுள்ளது. அதைச் சொடுக்கி உள்நுழையவும்.',
              'A confirmation link has been sent to your email. Please verify your email before logging in.'
            )
          )
        } else {
          navigate('/dashboard')
        }
      } else {
        const res = await resetPassword(email)
        if (res.error) setError(res.error)
        else {
          setSuccess(
            t(
              'கடவுச்சொல் மீட்டமைப்பு இணைப்பு உங்கள் மின்னஞ்சலுக்கு அனுப்பப்பட்டுள்ளது.',
              'Password reset link has been sent to your email address.'
            )
          )
        }
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-700 text-white">
            <Award className="h-6 w-6 text-saffron-400" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900">
            {mode === 'login'
              ? t('உள்நுழைவு', 'Sign In to TNPSC Vetri')
              : mode === 'register'
                ? t('இலவச கணக்கு உருவாக்கு', 'Create Free Student Account')
                : t('கடவுச்சொல் மீட்டமைப்பு', 'Reset Your Password')}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {t('உங்கள் முன்னேற்றம் மற்றும் தேர்வு முடிவுகளைப் பாதுகாப்பாகச் சேமிக்கவும்.', 'Save your syllabus progress, bookmarks, and test results securely.')}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="mb-5 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(null); setSuccess(null) }}
            className={`rounded-lg py-2 transition ${mode === 'login' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'}`}
          >
            {t('உள்நுழைவு', 'Login')}
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(null); setSuccess(null) }}
            className={`rounded-lg py-2 transition ${mode === 'register' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'}`}
          >
            {t('பதிவு', 'Register')}
          </button>
          <button
            type="button"
            onClick={() => { setMode('forgot'); setError(null); setSuccess(null) }}
            className={`rounded-lg py-2 transition ${mode === 'forgot' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'}`}
          >
            {t('மறந்தீர்களா?', 'Forgot?')}
          </button>
        </div>

        {!isSupabaseConfigured && (
          <div className="mb-4 rounded-xl border border-saffron-200 bg-saffron-50 p-3 text-xs text-slate-800 tamil-leading">
            {t(
              'உள்நுழைவு செயல்பட .env கோப்பில் VITE_SUPABASE_URL மற்றும் VITE_SUPABASE_ANON_KEY மதிப்புகளை அமைக்கவும்.',
              'Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file to enable authentication.'
            )}
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-700">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {t('முழு பெயர்', 'Full Name')}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t('உங்கள் பெயர்', 'Enter your name')}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              {t('மின்னஞ்சல்', 'Email Address')}
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-xl border border-slate-300 py-2.5 pr-3.5 pl-10 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>
          </div>

          {mode !== 'forgot' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {t('கடவுச்சொல்', 'Password')}
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-300 py-2.5 pr-3.5 pl-10 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !isSupabaseConfigured}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-800 disabled:opacity-50"
          >
            {mode === 'login' && <LogIn className="h-4 w-4" />}
            {mode === 'register' && <UserPlus className="h-4 w-4" />}
            {mode === 'forgot' && <Mail className="h-4 w-4" />}
            <span>
              {submitting
                ? t('செயல்படுகிறது...', 'Please wait...')
                : mode === 'login'
                  ? t('உள்நுழை', 'Sign In')
                  : mode === 'register'
                    ? t('கணக்கு தொடங்கு', 'Create Account')
                    : t('மீட்டமைப்பு இணைப்பை அனுப்பு', 'Send Reset Link')}
            </span>
          </button>
        </form>
      </div>
    </div>
  )
}
