import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <main className="page">
        <section className="card" aria-live="polite">
          <div className="status-panel status-loading" role="status">
            <p className="status-title">Checking session…</p>
            <p className="status-detail">
              Verifying your authentication status.
            </p>
          </div>
        </section>
      </main>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return children
}

export default ProtectedRoute
