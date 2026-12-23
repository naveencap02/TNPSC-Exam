import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type { Profile } from '../types/database'

interface AuthContextValue {
  user: User | null
  session: Session | null
  profile: Profile | null
  isAdmin: boolean
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signUp: (
    email: string,
    password: string,
    fullName: string,
    preferredLanguage: 'ta' | 'en'
  ) => Promise<{ error: string | null; needsConfirmation: boolean }>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<{ error: string | null }>
  updatePassword: (newPassword: string) => Promise<{ error: string | null }>
  updateProfile: (
    patch: Partial<Pick<Profile, 'full_name' | 'preferred_language' | 'selected_exam_id' | 'phone' | 'district'>>
  ) => Promise<{ error: string | null }>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)

  const loadUserMeta = useCallback(async (activeUser: User | null) => {
    if (!supabase || !activeUser) {
      setProfile(null)
      setIsAdmin(false)
      return
    }
    try {
      const [{ data: profileData }, { data: roleData }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', activeUser.id).maybeSingle(),
        supabase.from('admin_roles').select('role').eq('user_id', activeUser.id).maybeSingle(),
      ])

      if (profileData) {
        setProfile(profileData as Profile)
      } else {
        setProfile({
          id: activeUser.id,
          full_name: (activeUser.user_metadata?.full_name as string) || activeUser.email?.split('@')[0] || '',
          email: activeUser.email || '',
          preferred_language: (activeUser.user_metadata?.preferred_language as 'ta' | 'en') || 'ta',
          selected_exam_id: null,
          phone: null,
          district: null,
          study_streak: 0,
          last_study_date: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
      }
      setIsAdmin(Boolean(roleData && ['super_admin', 'admin', 'editor'].includes(roleData.role)))
    } catch {
      setIsAdmin(false)
    }
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false)
      return
    }

    let mounted = true
    supabase.auth.getSession().then(async ({ data: { session: initialSession } }) => {
      if (!mounted) return
      setSession(initialSession)
      setUser(initialSession?.user ?? null)
      await loadUserMeta(initialSession?.user ?? null)
      if (mounted) setLoading(false)
    })

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setUser(nextSession?.user ?? null)
      void loadUserMeta(nextSession?.user ?? null)
    })

    return () => {
      mounted = false
      subscription.subscription.unsubscribe()
    }
  }, [loadUserMeta])

  const signIn = async (email: string, password: string) => {
    if (!supabase) return { error: 'Supabase is not configured. Check your .env settings.' }
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    return { error: error ? error.message : null }
  }

  const signUp = async (
    email: string,
    password: string,
    fullName: string,
    preferredLanguage: 'ta' | 'en'
  ) => {
    if (!supabase) {
      return {
        error: 'Supabase is not configured. Check your .env settings.',
        needsConfirmation: false,
      }
    }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          preferred_language: preferredLanguage,
        },
        emailRedirectTo: `${window.location.origin}/dashboard`,
      },
    })
    return {
      error: error ? error.message : null,
      needsConfirmation: Boolean(!error && data.user && !data.session),
    }
  }

  const signOut = async () => {
    if (!supabase) return
    await supabase.auth.signOut()
    setProfile(null)
    setIsAdmin(false)
  }

  const resetPassword = async (email: string) => {
    if (!supabase) return { error: 'Supabase is not configured.' }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    return { error: error ? error.message : null }
  }

  const updatePassword = async (newPassword: string) => {
    if (!supabase) return { error: 'Supabase is not configured.' }
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    return { error: error ? error.message : null }
  }

  const updateProfile = async (
    patch: Partial<Pick<Profile, 'full_name' | 'preferred_language' | 'selected_exam_id' | 'phone' | 'district'>>
  ) => {
    if (!supabase || !user) return { error: 'Not authenticated.' }
    const { data, error } = await supabase
      .from('profiles')
      .upsert({
        id: user.id,
        email: user.email ?? '',
        ...patch,
      })
      .select()
      .single()
    if (!error && data) {
      setProfile(data as Profile)
    }
    return { error: error ? error.message : null }
  }

  const refreshProfile = useCallback(async () => {
    await loadUserMeta(user)
  }, [loadUserMeta, user])

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        isAdmin,
        loading,
        signIn,
        signUp,
        signOut,
        resetPassword,
        updatePassword,
        updateProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
