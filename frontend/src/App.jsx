import { useEffect, useState } from 'react'
import { checkHealth } from './services/api'
import './App.css'

async function fetchHealthState() {
  try {
    const data = await checkHealth()
    return {
      status: 'connected',
      detail: `API: ${data.status} · Database: ${data.database}`,
    }
  } catch (err) {
    if (err.data?.database === 'disconnected') {
      return {
        status: 'degraded',
        detail:
          err.message ||
          'Backend is running, but PostgreSQL is not connected yet.',
      }
    }
    return {
      status: 'error',
      detail:
        err.message ||
        'Could not reach the backend API. Make sure FastAPI is running on port 8000.',
    }
  }
}

function App() {
  const [health, setHealth] = useState({
    status: 'loading',
    detail: 'Checking backend and database status…',
  })

  useEffect(() => {
    let active = true
    fetchHealthState().then((next) => {
      if (active) setHealth(next)
    })
    return () => {
      active = false
    }
  }, [])

  const handleRetry = async () => {
    setHealth({
      status: 'loading',
      detail: 'Checking backend and database status…',
    })
    const next = await fetchHealthState()
    setHealth(next)
  }

  const { status, detail } = health

  const statusHeading = {
    loading: 'Connecting…',
    connected: 'Backend & Database Connected',
    degraded: 'Database Disconnected',
    error: 'Backend Unreachable',
  }[status]

  return (
    <main className="page">
      <section className="card" aria-live="polite">
        <header className="header">
          <h1>Auth Portal</h1>
          <p className="subtitle">
            Initial setup complete. Authentication will be added next.
          </p>
        </header>

        <div className={`status-panel status-${status}`} role="status">
          <p className="status-title">{statusHeading}</p>
          <p className="status-detail">{detail}</p>
        </div>

        <button
          type="button"
          className="retry-button"
          onClick={handleRetry}
          disabled={status === 'loading'}
        >
          {status === 'loading' ? 'Checking…' : 'Check Connection'}
        </button>
      </section>
    </main>
  )
}

export default App
