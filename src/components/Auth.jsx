import React, { useState } from 'react'
import { auth, isMockMode } from '../lib/supabase'

export default function Auth({ onAuthSuccess }) {
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg('')
    setSuccessMsg('')

    try {
      if (isSignUp) {
        const { data, error } = await auth.signUp({
          email,
          password,
          options: {
            data: { username }
          }
        })
        if (error) throw error
        setSuccessMsg(isMockMode 
          ? 'Demo account registered successfully!' 
          : 'Registration successful! Check email or try logging in.'
        )
        if (isMockMode) {
          setTimeout(() => {
            onAuthSuccess(data.user)
          }, 1500)
        }
      } else {
        const { data, error } = await auth.signInWithPassword({
          email,
          password
        })
        if (error) throw error
        if (data?.user) {
          onAuthSuccess(data.user)
        }
      }
    } catch (err) {
      setErrorMsg(err.message || 'An error occurred during authentication.')
    } finally {
      setLoading(false)
    }
  }

  const handleGuestMode = () => {
    const guestUser = { id: 'mock-user-id', email: 'guest@projectapex.dev', user_metadata: { username: 'GuestDeveloper' } }
    localStorage.setItem('apex_mock_user', JSON.stringify(guestUser))
    onAuthSuccess(guestUser)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-tr from-orange-50 via-white to-orange-100 dark:from-darkbg dark:via-darkbg-200 dark:to-orange-950/20 px-4">
      <div className="w-full max-w-md p-8 glass-card border border-white/60 dark:border-white/5 shadow-2xl relative overflow-hidden">
        {/* Decorative subtle background glows */}
        <div className="absolute -top-20 -left-20 w-48 h-48 rounded-full bg-brand-200/40 dark:bg-brand-500/10 blur-3xl" />
        <div className="absolute -bottom-20 -right-20 w-48 h-48 rounded-full bg-orange-300/30 dark:bg-orange-500/10 blur-3xl" />

        <div className="relative z-10">
          <div className="flex justify-center mb-6">
            <div className="p-3 bg-brand-100 dark:bg-brand-950/40 rounded-2xl glow-orange">
              <svg className="w-8 h-8 text-brand-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
          </div>

          <h2 className="text-3xl font-bold text-center text-slate-800 dark:text-white font-sans tracking-tight mb-1">
            Project Apex
          </h2>
          <p className="text-sm text-center text-slate-500 dark:text-slate-400 mb-8">
            Developer API Testing Dashboard
          </p>

          {isMockMode && (
            <div className="mb-6 p-3 bg-brand-50 dark:bg-brand-950/30 border border-brand-200/50 dark:border-brand-500/20 rounded-xl text-xs text-brand-700 dark:text-brand-300 flex items-center gap-2">
              <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              <span>Running in <strong>Demo Guest Mode</strong>. Direct database features are simulated.</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Username
                </label>
                <input
                  type="text"
                  required
                  placeholder="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="app-input"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                placeholder="dev@projectapex.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="app-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">
                Password
              </label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="app-input"
              />
            </div>

            {errorMsg && (
              <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200/50 dark:border-red-500/20 text-red-600 dark:text-red-400 text-xs rounded-xl">
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="p-3 bg-green-50 dark:bg-green-950/30 border border-green-200/50 dark:border-green-500/20 text-green-600 dark:text-green-400 text-xs rounded-xl">
                {successMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full app-btn-primary py-3 font-semibold text-base mt-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : isSignUp ? (
                'Create Account'
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            {isSignUp ? 'Already have an account? ' : "New to Apex? "}
            <button
              onClick={() => setIsSignUp(!isSignUp)}
              className="text-brand-500 font-semibold hover:underline"
            >
              {isSignUp ? 'Sign In' : 'Create an Account'}
            </button>
          </div>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-slate-200 dark:border-slate-800" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="px-2 bg-white/70 dark:bg-darkbg-50/70 backdrop-blur-md text-slate-400 dark:text-slate-500">
                Or explore
              </span>
            </div>
          </div>

          <button
            onClick={handleGuestMode}
            className="w-full app-btn-secondary py-3 text-base flex justify-center items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>Enter as Guest (Simulated)</span>
          </button>
        </div>
      </div>
    </div>
  )
}
