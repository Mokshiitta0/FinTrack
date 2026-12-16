import { useState } from 'react'
import { Leaf, Mail, LockKeyhole, UserRound } from 'lucide-react'
import { FINTRACK_IMAGES } from '../constants/assets'
import { useAuth } from '../context/AuthContext'

export default function AuthPage({ mode, onModeChange }) {
  const { login, register } = useAuth()
  const isRegister = mode === 'register'
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (isRegister && form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      if (isRegister) {
        await register(form)
      } else {
        await login({ email: form.email, password: form.password })
      }
      window.location.assign('/')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main
      className="auth-page"
      style={{ backgroundImage: `url("${FINTRACK_IMAGES.loginBackground}")` }}
    >
      <section className="auth-card" aria-labelledby="auth-heading">
        <div className="auth-brand" aria-label="FinTrack">
          <span className="auth-brand-icon"><Leaf size={22} aria-hidden="true" /></span>
          <span>FinTrack</span>
        </div>

        <h1 id="auth-heading">{isRegister ? 'Create your account' : 'Welcome Back!'}</h1>
        <p className="auth-subtitle">
          {isRegister ? 'Start tracking your money journey' : 'Sign in to continue your journey'}
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          {isRegister && (
            <label className="field-group">
              <span>Name</span>
              <div className="field-control">
                <UserRound size={18} aria-hidden="true" />
                <input
                  name="name"
                  value={form.name}
                  onChange={updateField}
                  placeholder="Full name"
                  autoComplete="name"
                  required
                />
              </div>
            </label>
          )}

          <label className="field-group">
            <span>Email Address</span>
            <div className="field-control">
              <Mail size={18} aria-hidden="true" />
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={updateField}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </div>
          </label>

          <label className="field-group">
            <span>Password</span>
            <div className="field-control">
              <LockKeyhole size={18} aria-hidden="true" />
              <input
                name="password"
                type="password"
                value={form.password}
                onChange={updateField}
                placeholder="Enter password"
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                required
                minLength={isRegister ? 8 : undefined}
              />
            </div>
          </label>

          {isRegister && (
            <label className="field-group">
              <span>Confirm Password</span>
              <div className="field-control">
                <LockKeyhole size={18} aria-hidden="true" />
                <input
                  name="confirmPassword"
                  type="password"
                  value={form.confirmPassword}
                  onChange={updateField}
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                  required
                />
              </div>
            </label>
          )}

          {error && <p className="auth-error" role="alert">{error}</p>}

          <button className="auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Please wait...' : isRegister ? 'Sign Up' : 'Sign In'}
          </button>
        </form>

        <p className="auth-switch">
          {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
          <button type="button" onClick={() => onModeChange(isRegister ? 'login' : 'register')}>
            {isRegister ? 'Sign In' : 'Sign Up'}
          </button>
        </p>
      </section>
    </main>
  )
}
