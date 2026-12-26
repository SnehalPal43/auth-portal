import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const INITIAL_VALUES = {
  email: '',
  password: '',
}

function validateField(field, values) {
  const raw = values[field] ?? ''

  if (field === 'email') {
    const trimmed = raw.trim()
    if (!trimmed) return 'Email address is required.'
    if (!EMAIL_PATTERN.test(trimmed)) return 'Enter a valid email address.'
    return ''
  }

  if (field === 'password') {
    if (!raw) return 'Password is required.'
    return ''
  }

  return ''
}

function validateAll(values) {
  const errors = {}
  for (const field of Object.keys(INITIAL_VALUES)) {
    const message = validateField(field, values)
    if (message) errors[field] = message
  }
  return errors
}

function Login() {
  const { user, loading, login } = useAuth()
  const navigate = useNavigate()

  const [values, setValues] = useState(INITIAL_VALUES)
  const [touched, setTouched] = useState({})
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    const nextValues = { ...values, [name]: value }
    setValues(nextValues)
    setServerError('')

    if (touched[name]) {
      const msg = validateField(name, nextValues)
      setErrors((prev) => {
        const next = { ...prev }
        if (msg) next[name] = msg
        else delete next[name]
        return next
      })
    }
  }

  const handleBlur = (event) => {
    const { name } = event.target
    setTouched((prev) => ({ ...prev, [name]: true }))
    const msg = validateField(name, values)
    setErrors((prev) => {
      const next = { ...prev }
      if (msg) next[name] = msg
      else delete next[name]
      return next
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setServerError('')

    setTouched({ email: true, password: true })
    const validationErrors = validateAll(values)
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) {
      return
    }

    setIsSubmitting(true)
    try {
      await login({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      })
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setServerError(
        err.message || 'Could not log in. Please try again later.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="page">
      <section className="card">
        <header className="header">
          <h1>Welcome Back</h1>
          <p className="subtitle">
            Log in with your email and password to access your dashboard.
          </p>
        </header>

        {serverError && (
          <div className="status-panel status-error" role="alert">
            <p className="status-detail">{serverError}</p>
          </div>
        )}

        <form className="form" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="jane@example.com"
              value={values.email}
              onChange={handleChange}
              onBlur={handleBlur}
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'email-error' : undefined}
              className={errors.email ? 'input-invalid' : undefined}
            />
            {errors.email && (
              <p id="email-error" className="field-error" role="alert">
                {errors.email}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <div className="password-wrapper">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={values.password}
                onChange={handleChange}
                onBlur={handleBlur}
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'password-error' : undefined}
                className={errors.password ? 'input-invalid' : undefined}
              />
              <button
                type="button"
                className="toggle-password"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={isSubmitting}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            {errors.password && (
              <p id="password-error" className="field-error" role="alert">
                {errors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="primary-button"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Logging In…' : 'Log In'}
          </button>
        </form>

        <p className="card-footer">
          Don&apos;t have an account? <Link to="/register">Create one</Link>
        </p>
      </section>
    </main>
  )
}

export default Login
