import { useState, useEffect } from 'react'
import {
  AlertCircle,
  Eye,
  EyeOff,
  Flame,
  Lock,
  LogIn,
  Mail,
  Sparkles,
} from 'lucide-react'
import type { AdminUser } from '../../types/admin'
import { BACKEND_SERVER_URL } from '../../services/endpoints'
import { clearAdminSession, storeAdminSession } from '../../services/admin-session'
import { adminRequest } from '../../services/api-client'
import { AdminApiError } from '../../services/api-error'
import { firebaseAdminLogin, firebaseAdminLogout, getFirebaseAdminIdToken } from '../../services/firebase-auth'

function loginErrorMessage(error: unknown): string {
  if (error instanceof AdminApiError) {
    if (error.status === 0) return 'Cannot connect to the restaurant backend. Check the connection and retry sign in.'
    return error.fieldErrors.detail?.[0] || error.fieldErrors.non_field_errors?.[0] || error.message
  }
  const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-email':
      return 'Invalid email or password. Please verify your credentials.'
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact an administrator.'
    case 'auth/too-many-requests':
      return 'Too many sign-in attempts. Please try again later.'
    case 'auth/network-request-failed':
      return 'Cannot connect to Firebase. Check your internet connection and try again.'
    default:
      return 'Could not sign in. Please try again or contact an administrator.'
  }
}

interface AdminLoginViewProps {
  onLoginSuccess: (user: AdminUser) => void
}

/** Raw shape returned by `/auth/firebase/sync/` before mapping to `AdminUser`. */
interface FirebaseSyncResponse {
  id: number
  uuid: string
  username: string
  email: string
  fullName?: string | null
  role: string
  roleDisplay?: string | null
  avatar?: string | null
  phone?: string | null
  isStaff?: boolean
  isSuperAdmin?: boolean
  permissions?: string[]
}

export function AdminLoginView({ onLoginSuccess }: AdminLoginViewProps) {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [apiStatus, setApiStatus] = useState<'checking' | 'connected' | 'offline'>('checking')

  // Check backend connectivity on mount
  useEffect(() => {
    let isMounted = true
    async function checkApi() {
      try {
        const res = await fetch(`${BACKEND_SERVER_URL}/api/schema/?format=json`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        })
        if (isMounted) {
          if (res.ok) {
            setApiStatus('connected')
          } else {
            setApiStatus('offline')
          }
        }
      } catch {
        if (isMounted) {
          setApiStatus('offline')
        }
      }
    }
    checkApi()
    return () => {
      isMounted = false
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    const trimmedIdentifier = identifier.trim()
    const trimmedPassword = password

    if (!trimmedIdentifier || !trimmedPassword) {
      setErrorMessage('Please provide both your email and password.')
      return
    }

    setIsLoading(true)

    let signedIn = false
    let loginComplete = false
    try {
      await firebaseAdminLogin(trimmedIdentifier, trimmedPassword)
      signedIn = true
      const idToken = await getFirebaseAdminIdToken(true)
      if (!idToken) throw new Error('Firebase sign-in succeeded but no session token was returned.')

      const data = await adminRequest<FirebaseSyncResponse>('auth/firebase/sync/', {
          method: 'POST',
          useSession: false,
          headers: { Authorization: `Bearer ${idToken}` },
          body: JSON.stringify({}),
      })

      if (data.role === 'customer') {
        setErrorMessage('Use a restaurant staff account for this portal.')
        return
      }
      const userObj: AdminUser = {
        id: data.id,
        uuid: data.uuid,
        username: data.username,
        email: data.email,
        fullName: data.fullName || data.username,
        role: data.role,
        roleDisplay: data.roleDisplay || (data.role === 'super_admin' ? 'Super Admin' : 'Admin'),
        avatar: data.avatar,
        phone: data.phone,
        isStaff: data.isStaff ?? true,
        isSuperAdmin: data.role === 'super_admin' || data.isSuperAdmin,
        permissions: data.permissions || [],
      }

      storeAdminSession(idToken, '', userObj, rememberMe)

      onLoginSuccess(userObj)
      loginComplete = true
      return
    } catch (error) {
      setErrorMessage(loginErrorMessage(error))
    } finally {
      if (signedIn && !loginComplete) {
        clearAdminSession()
        try {
          await firebaseAdminLogout()
        } catch {
          // Preserve the original sign-in error if Firebase sign-out also fails.
        }
      }
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#140E0A] flex flex-col justify-center items-center p-4 sm:p-6 lg:p-8 font-sans selection:bg-[#B84A22] selection:text-white relative overflow-hidden">
      {/* Background Decorative Ambience */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-[#B84A22]/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-[#FBA138]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-900/10 via-[#140E0A] to-[#100C0A] pointer-events-none" />

      {/* Main Glassmorphic Login Card */}
      <div className="w-full max-w-[460px] relative z-10 bg-[#1C1613]/90 border border-stone-800/80 rounded-3xl p-7 sm:p-9 shadow-2xl backdrop-blur-xl">
        {/* Brand Header */}
        <div className="text-center space-y-2 mb-7">
          <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-gradient-to-tr from-[#B84A22] to-[#FBA138] p-0.5 shadow-lg shadow-[#B84A22]/20 mb-2">
            <div className="h-full w-full bg-[#1C1613] rounded-[14px] flex items-center justify-center">
              <Flame className="h-7 w-7 text-[#FBA138]" />
            </div>
          </div>

          <h1 className="text-2xl font-black tracking-tight text-white flex items-center justify-center gap-2">
            <span>AMBER SPICE</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#B84A22]/20 text-[#FBA138] border border-[#B84A22]/30">
              PORTAL
            </span>
          </h1>
          <p className="text-xs uppercase tracking-widest text-stone-400 font-semibold">
            The Art of Taste &amp; Tradition
          </p>
          <div className="pt-1">
            <span className="inline-flex items-center gap-1.5 text-xs text-amber-200/90 font-medium bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/20">
              <Sparkles className="h-3 w-3 text-amber-400" />
              Super Admin &amp; Management Login
            </span>
          </div>
        </div>

        {/* Backend API Live Status Indicator */}
        <div className="mb-5 flex items-center justify-between px-3 py-1.5 rounded-xl bg-black/40 border border-stone-800/70 text-[11px]">
          <span className="text-stone-400 font-medium">Backend API (Port 8000):</span>
          <span className="flex items-center gap-1.5 font-semibold">
            {apiStatus === 'connected' ? (
              <>
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-emerald-400">Live &amp; Connected</span>
              </>
            ) : apiStatus === 'offline' ? (
              <>
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                <span className="text-amber-400">Backend unavailable</span>
              </>
            ) : (
              <>
                <span className="h-2 w-2 rounded-full bg-stone-400 animate-ping" />
                <span className="text-stone-400">Verifying...</span>
              </>
            )}
          </span>
        </div>

        {/* Error Banner */}
        {errorMessage && (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">{errorMessage}</p>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email / Username Field */}
          <div>
            <label className="block text-xs font-semibold text-stone-300 mb-1.5">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-500" />
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="superadmin@amberspice.com"
                className="w-full h-11 bg-black/50 border border-stone-700/80 rounded-xl pl-10 pr-3.5 text-xs text-white placeholder-stone-500 focus:outline-none focus:border-[#B84A22] focus:ring-1 focus:ring-[#B84A22] transition"
                required
              />
            </div>
          </div>

          {/* Password Field */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-stone-300">
                Password
              </label>
              <span className="text-[11px] text-stone-400">Protected</span>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-500" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full h-11 bg-black/50 border border-stone-700/80 rounded-xl pl-10 pr-10 text-xs text-white placeholder-stone-500 focus:outline-none focus:border-[#B84A22] focus:ring-1 focus:ring-[#B84A22] transition font-mono"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-200 transition"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Remember Me Checkbox */}
          <div className="flex items-center justify-between text-xs pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-stone-300 select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-stone-700 text-[#B84A22] focus:ring-[#B84A22] bg-black/50"
              />
              <span>Keep workstation authenticated</span>
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-11 rounded-xl bg-gradient-to-r from-[#B84A22] to-[#FBA138] hover:from-[#a03f1b] hover:to-[#e5922e] text-white text-xs font-bold shadow-lg shadow-[#B84A22]/25 flex items-center justify-center gap-2 active:scale-[0.99] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed mt-2"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Authenticating Super Admin...
              </span>
            ) : (
              <>
                <LogIn className="h-4 w-4" />
                <span>Enter Admin Dashboard</span>
              </>
            )}
          </button>
        </form>


      </div>
    </div>
  )
}

