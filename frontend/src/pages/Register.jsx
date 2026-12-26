import { useState } from 'react'
import { Link } from 'react-router-dom'
import { registerUser } from '../services/api'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_PASSWORD_BYTES = 72
const encoder = new TextEncoder()

const INITIAL_VALUES = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
}

function validateField(field, values) {
  const raw = values[field] ?? ''

  switch (field) {
    case 'name': {
      const trimmed = raw.trim()
      if (!trimmed) return 'Full name is required.'
      if (trimmed.length < 2) return 'Name must be at least 2 characters long.'
      if (trimmed.length > 100) return 'Name must be 100 characters or fewer.'
      return ''
    }
    case 'email': {
      const trimmed = raw.trim()
      if (!trimmed) return 'Email address is required.'
      if (!EMAIL_PATTERN.test(trimmed)) return 'Enter a valid email address.'
      return ''
    }
    case 'password': {
      if (!raw) return 'Password is required.'
      if (raw.length < 8) return 'Password must be at least 8 characters long.'
      if (encoder.encode(raw).length > MAX_PASSWORD_BYTES) {
        return 'Password must be 72 bytes or fewer.'
      }
      return ''
    }
    case 'confirmPassword': {
      if (!raw) return 'Please confirm your password.'
      if (raw !== values.password) return 'Passwords do not match.'
      return ''
    }
    default:
      return ''
  }
}

function validateAll(values) {
  const errors = {}
  for (const field of Object.keys(INITIAL_VALUES)) {
    const message = validateField(field, values)
    if (message) errors[field] = message
  }
  return errors
}

function Register() {
  const [values, setValues] = useState(INITIAL_VALUES)
  const [touched, setTouched] = useState({})
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [createdUser, setCreatedUser] = useState(null)

  const handleChange = (event) => {
    const { name, value } = event.target
    const nextValues = { ...values, [name]: value }
    setValues(nextValues)
    setServerError('')

    setErrors((prev) => {
      const next = { ...prev }
      if (touched[name]) {
        const msg = validateField(name, nextValues)
        if (msg) next[name] = msg
        else delete next[name]
      }
      if (name === 'password' && touched.confirmPassword) {
        const confirmMsg = validateField('confirmPassword', nextValues)
        if (confirmMsg) next.confirmPassword = confirmMsg
        else delete next.confirmPassword
      }
      return next
    })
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

    const allTouched = {
      name: true,
      email: true,
      password: true,
      confirmPassword: true,
    }
    setTouched(allTouched)

    const validationErrors = validateAll(values)
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) {
      return
    }

    setIsSubmitting(true)
    try {
      const user = await registerUser({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
      })
      setCreatedUser(user)
      setValues(INITIAL_VALUES)
      setTouched({})
      setErrors({})
      setShowPassword(false)
      setShowConfirmPassword(false)
    } catch (err) {
      if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
        setErrors((prev) => ({ ...prev, ...err.fieldErrors }))
      }
      setServerError(
        err.message || 'Registration failed. Please try again later.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleReset = () => {
    setCreatedUser(null)
    setServerError('')
    setErrors({})
    setTouched({})
    setValues(INITIAL_VALUES)
  }

  if (createdUser) {
    return (
      <main className="page">
        <section className="card" aria-live="polite">
          <header className="header">
            <h1>Account Created</h1>
            <p className="subtitle">
              Your registration succeeded. You can now log in to your account.
            </p>
          </header>

          <div className="status-panel status-connected" role="status">
            <p className="status-title">Welcome, {createdUser.name}</p>
            <p className="status-detail">
              Registered with <strong>{createdUser.email}</strong>
            </p>
          </div>

          <Link to="/login" className="primary-button button-link">
            Go to Log In
          </Link>
          <button
            type="button"
            className="secondary-button full-width"
            onClick={handleReset}
          >
            Register Another Account
          </button>
        </section>
      </main>
    )
  }

  return (
    <main className="page">
      <section className="card">
        <header className="header">
          <h1>Create an Account</h1>
          <p className="subtitle">
            Register for Auth Portal with your name, email, and password.
          </p>
        </header>

        {serverError && (
          <div className="status-panel status-error" role="alert">
            <p className="status-detail">{serverError}</p>
          </div>
        )}

        <form className="form" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="name">Full Name</label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="Jane Doe"
              value={values.name}
              onChange={handleChange}
              onBlur={handleBlur}
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'name-error' : undefined}
              className={errors.name ? 'input-invalid' : undefined}
            />
            {errors.name && (
              <p id="name-error" className="field-error" role="alert">
                {errors.name}
              </p>
            )}
          </div>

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
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={values.password}
                onChange={handleChange}
                onBlur={handleBlur}
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'password-error' : 'password-hint'}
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
            {errors.password ? (
              <p id="password-error" className="field-error" role="alert">
                {errors.password}
              </p>
            ) : (
              <p id="password-hint" className="field-hint">
                Must be at least 8 characters (max 72 bytes).
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <div className="password-wrapper">
              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Re-enter your password"
                value={values.confirmPassword}
                onChange={handleChange}
                onBlur={handleBlur}
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.confirmPassword)}
                aria-describedby={
                  errors.confirmPassword ? 'confirmPassword-error' : undefined
                }
                className={errors.confirmPassword ? 'input-invalid' : undefined}
              />
              <button
                type="button"
                className="toggle-password"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                disabled={isSubmitting}
                aria-label={
                  showConfirmPassword
                    ? 'Hide confirm password'
                    : 'Show confirm password'
                }
                aria-pressed={showConfirmPassword}
              >
                {showConfirmPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            {errors.confirmPassword && (
              <p id="confirmPassword-error" className="field-error" role="alert">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="primary-button"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Creating Account…' : 'Create Account'}
          </button>
        </form>

        <p className="card-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </section>
    </main>
  )
}

export default Register
