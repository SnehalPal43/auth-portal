import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { getDashboard } from '../services/api'

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('')
}

function formatDate(isoString) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function Dashboard() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {
    let active = true

    getDashboard()
      .then((dashboardData) => {
        if (active) setData(dashboardData)
      })
      .catch((err) => {
        if (!active) return
        if (err.status === 401) {
          logout().finally(() => navigate('/login', { replace: true }))
          return
        }
        setError(err.message || 'Failed to load dashboard data.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [logout, navigate])

  const handleRetry = async () => {
    setLoading(true)
    setError('')
    try {
      const dashboardData = await getDashboard()
      setData(dashboardData)
    } catch (err) {
      if (err.status === 401) {
        await logout()
        navigate('/login', { replace: true })
        return
      }
      setError(err.message || 'Failed to load dashboard data.')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    setLoggingOut(true)
    try {
      await logout()
      navigate('/login', { replace: true })
    } finally {
      setLoggingOut(false)
    }
  }

  if (loading) {
    return (
      <main className="page">
        <section className="card card-wide" aria-live="polite">
          <div className="status-panel status-loading" role="status">
            <p className="status-title">Loading dashboard…</p>
            <p className="status-detail">Fetching your protected account data.</p>
          </div>
        </section>
      </main>
    )
  }

  if (error) {
    return (
      <main className="page">
        <section className="card card-wide" aria-live="polite">
          <header className="header">
            <h1>Dashboard</h1>
          </header>
          <div className="status-panel status-error" role="alert">
            <p className="status-title">Unable to load dashboard</p>
            <p className="status-detail">{error}</p>
          </div>
          <button
            type="button"
            className="primary-button"
            onClick={handleRetry}
          >
            Try Again
          </button>
        </section>
      </main>
    )
  }

  const { message, user, summary } = data

  return (
    <main className="page">
      <section className="card card-wide">
        <header className="dashboard-header">
          <div className="profile-block">
            <div className="avatar" aria-hidden="true">
              {getInitials(user.name)}
            </div>
            <div>
              <h1>{message}</h1>
              <p className="subtitle">{user.email}</p>
            </div>
          </div>

          <button
            type="button"
            className="secondary-button"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            {loggingOut ? 'Logging Out…' : 'Log Out'}
          </button>
        </header>

        <div className="info-grid">
          <div className="info-item">
            <span className="info-label">Account Status</span>
            <span className="info-value">{summary.account_status}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Authentication</span>
            <span className="info-value">{summary.auth_method}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Profile Image</span>
            <span className="info-value">{summary.profile_image_status}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Member Since</span>
            <span className="info-value">{formatDate(user.created_at)}</span>
          </div>
        </div>
      </section>
    </main>
  )
}

export default Dashboard
