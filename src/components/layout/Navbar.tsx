import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  Award,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  FileText,
  Globe,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Newspaper,
  ShieldCheck,
  Timer,
  X,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { pick, translations } from '../../i18n/translations'

export function Navbar() {
  const { lang, toggleLang } = useLanguage()
  const { user, profile, isAdmin, signOut } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const navItems = [
    { to: '/', label: pick(translations.nav.home, lang), icon: Home, end: true },
    { to: '/syllabus', label: pick(translations.nav.syllabus, lang), icon: BookOpen },
    { to: '/materials', label: pick(translations.nav.materials, lang), icon: FileText },
    { to: '/daily-quiz', label: pick(translations.nav.dailyQuiz, lang), icon: Timer },
    { to: '/mock-tests', label: pick(translations.nav.mockTest, lang), icon: ClipboardCheck },
    { to: '/current-affairs', label: pick(translations.nav.currentAffairs, lang), icon: Newspaper },
    { to: '/performance', label: pick(translations.nav.performance, lang), icon: BarChart3 },
  ]

  const handleSignOut = async () => {
    await signOut()
    setMenuOpen(false)
    navigate('/')
  }

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="saffron-accent-bar h-1 w-full" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Row: Brand, Language Toggle & Auth */}
        <div className="flex h-16 items-center justify-between gap-3">
          {/* Brand */}
          <Link to="/" className="flex shrink-0 items-center gap-2.5" onClick={() => setMenuOpen(false)}>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm">
              <Award className="h-5 w-5 text-saffron-400" />
            </div>
            <div className="leading-tight">
              <span className="block text-base font-extrabold text-brand-800 sm:text-lg">
                {pick(translations.brand.title, lang)}
              </span>
              <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
                {pick(translations.brand.tagline, lang)}
              </span>
            </div>
          </Link>

          {/* Right actions */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
              aria-label="Toggle language"
            >
              <Globe className="h-3.5 w-3.5 text-brand-700" />
              <span>{lang === 'ta' ? 'EN' : 'தமிழ்'}</span>
            </button>

            {user ? (
              <div className="hidden items-center gap-1.5 md:flex">
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700 transition hover:bg-brand-100"
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  <span className="max-w-[140px] truncate">
                    {profile?.full_name || pick(translations.nav.dashboard, lang)}
                  </span>
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1 rounded-lg bg-saffron-50 px-2.5 py-2 text-xs font-semibold text-saffron-600 ring-1 ring-saffron-200 transition hover:bg-saffron-100"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {pick(translations.nav.admin, lang)}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                  title={pick(translations.nav.logout, lang)}
                  aria-label={pick(translations.nav.logout, lang)}
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/auth"
                className="hidden items-center gap-1.5 rounded-lg bg-brand-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-800 md:inline-flex"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span className="whitespace-nowrap">{pick(translations.nav.auth, lang)}</span>
              </Link>
            )}

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="inline-flex items-center justify-center rounded-lg p-2 text-slate-700 transition hover:bg-slate-100 lg:hidden"
              aria-expanded={menuOpen}
              aria-label="Toggle navigation menu"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Sub-Navigation Row (Zero clipping for Tamil & English at >= 1024px) */}
      <div className="hidden border-t border-slate-100 bg-slate-50/80 lg:block">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-1 overflow-x-auto py-1.5" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap transition xl:text-[13px] ${
                      isActive
                        ? 'bg-brand-700 text-white shadow-xs'
                        : 'text-slate-700 hover:bg-white hover:text-brand-700'
                    }`
                  }
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </nav>
        </div>
      </div>

      {/* Mobile / Tablet Drawer */}
      {menuOpen && (
        <div className="border-t border-slate-200 bg-white lg:hidden">
          <nav className="mx-auto max-w-7xl space-y-1 px-4 py-3 sm:px-6" aria-label="Mobile navigation">
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                      isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-700 hover:bg-slate-100'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}

            <div className="my-2 border-t border-slate-100 pt-2">
              {user ? (
                <div className="space-y-1">
                  <Link
                    to="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 rounded-xl bg-brand-50 px-3.5 py-2.5 text-sm font-semibold text-brand-700"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    <span>{pick(translations.nav.dashboard, lang)}</span>
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 rounded-xl bg-saffron-50 px-3.5 py-2.5 text-sm font-semibold text-saffron-600"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      <span>{pick(translations.nav.admin, lang)}</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>{pick(translations.nav.logout, lang)}</span>
                  </button>
                </div>
              ) : (
                <Link
                  to="/auth"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white"
                >
                  <LogIn className="h-4 w-4" />
                  <span>{pick(translations.nav.auth, lang)}</span>
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
