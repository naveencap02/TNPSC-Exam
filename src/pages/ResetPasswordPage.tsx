import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { KeyRound } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useLanguage } from '../contexts/LanguageContext'

export function ResetPasswordPage() {
  const { updatePassword } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password.length < 6) {
      setError(t('கடவுச்சொல் குறைந்தது 6 எழுத்துகள் இருக்க வேண்டும்.', 'Password must be at least 6 characters.'))
      return
    }
    if (password !== confirm) {
      setError(t('இரண்டு கடவுச்சொற்களும் பொருந்தவில்லை.', 'Passwords do not match.'))
      return
    }
    setSaving(true)
    const res = await updatePassword(password)
    setSaving(false)
    if (res.error) setError(res.error)
    else {
      setSuccess(true)
      window.setTimeout(() => navigate('/dashboard'), 1500)
    }
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-2.5 text-brand-700">
          <KeyRound className="h-5 w-5" />
          <h1 className="text-lg font-bold text-slate-900">
            {t('புதிய கடவுச்சொல் அமைக்கவும்', 'Set New Password')}
          </h1>
        </div>
        {error && <p className="mb-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</p>}
        {success && (
          <p className="mb-3 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">
            {t('கடவுச்சொல் புதுப்பிக்கப்பட்டது! பலகைக்கு அழைத்துச் செல்கிறோம்...', 'Password updated! Redirecting to dashboard...')}
          </p>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t('புதிய கடவுச்சொல்', 'New password')}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder={t('கடவுச்சொல்லை உறுதிப்படுத்து', 'Confirm new password')}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-50"
          >
            {saving ? t('சேமிக்கிறது...', 'Updating...') : t('புதுப்பி', 'Update Password')}
          </button>
        </form>
      </div>
    </div>
  )
}
