import { useCallback, useState } from 'react'
import Dashboard from './Dashboard.jsx'
import Reports from './Reports.jsx'
import { apiRequest } from './api.js'
import './App.css'

const emptyForm = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
}

function readSavedAuth() {
  try {
    const token = localStorage.getItem('sweetyToken')
    const user = JSON.parse(localStorage.getItem('sweetyUser') || 'null')

    if (token && user && user.id !== undefined && typeof user.name === 'string') {
      return { token, user }
    }
  } catch {
    return null
  }

  return null
}

function App() {
  const [page, setPage] = useState('login')
  const [authenticatedPage, setAuthenticatedPage] = useState('dashboard')
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [auth, setAuth] = useState(readSavedAuth)
  const isRegistering = page === 'register'

  const handleLogout = useCallback((message = 'You have been signed out.') => {
    try {
      localStorage.removeItem('sweetyToken')
      localStorage.removeItem('sweetyUser')
    } catch {
      // The in-memory session still ends if browser storage is unavailable.
    }

    setAuth(null)
    setPage('login')
    setAuthenticatedPage('dashboard')
    setForm(emptyForm)
    setError(message)
    setSuccess('')
  }, [])

  function updateForm(event) {
    const { name, value } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: value }))
  }

  function switchPage(nextPage) {
    setPage(nextPage)
    setError('')
    setSuccess('')
    setForm((currentForm) => ({
      ...currentForm,
      password: '',
      confirmPassword: '',
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (isRegistering && form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setIsLoading(true)

    try {
      if (isRegistering) {
        const data = await apiRequest('/auth/register', {
          method: 'POST',
          body: {
            name: form.name,
            email: form.email,
            password: form.password,
          },
        })

        setForm({ ...emptyForm, email: form.email })
        setPage('login')
        setSuccess(`${data.message} You can now sign in.`)
        return
      }

      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: {
          email: form.email,
          password: form.password,
        },
      })

      if (typeof data.token !== 'string' || !data.user) {
        throw new Error('The server returned an incomplete login response.')
      }

      try {
        localStorage.setItem('sweetyToken', data.token)
        localStorage.setItem('sweetyUser', JSON.stringify(data.user))
      } catch {
        try {
          localStorage.removeItem('sweetyToken')
          localStorage.removeItem('sweetyUser')
        } catch {
          // Keep the storage error message below.
        }
        throw new Error('Your browser could not save the sign-in session.')
      }

      setAuth({ token: data.token, user: data.user })
      setAuthenticatedPage('dashboard')
    } catch (requestError) {
      setError(requestError.message || 'Something went wrong. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  if (auth) {
    if (authenticatedPage === 'reports') {
      return (
        <Reports
          token={auth.token}
          user={auth.user}
          onNavigateDashboard={() => setAuthenticatedPage('dashboard')}
          onLogout={handleLogout}
        />
      )
    }

    return (
      <Dashboard
        token={auth.token}
        user={auth.user}
        onNavigateReports={() => setAuthenticatedPage('reports')}
        onUnauthorized={handleLogout}
      />
    )
  }

  return (
    <main className="auth-page">
      <div className="auth-shell">
        <aside className="brand-panel">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">s</span>
            <span>Sweety</span>
          </div>

          <div className="brand-copy">
            <p className="brand-eyebrow">YOUR HEALTH, ONE DAY AT A TIME</p>
            <h1>Small steps.<br />Steadier days.</h1>
            <p className="brand-description">
              A clearer picture of your glucose, one reading at a time.
            </p>
          </div>

          <p className="brand-note">
            <span className="status-dot" aria-hidden="true" />
            A little more insight, every day.
          </p>
          <div className="brand-decoration" aria-hidden="true" />
        </aside>

        <section className="form-panel" aria-labelledby="form-title">
          <div className="form-content">
            <div className="mobile-brand">
              <span className="brand-mark" aria-hidden="true">s</span>
              <span>Sweety</span>
            </div>

            <p className="form-eyebrow">
              {isRegistering ? 'GET STARTED' : 'WELCOME BACK'}
            </p>
            <h2 id="form-title">
              {isRegistering ? 'Create your account' : 'Sign in to Sweety'}
            </h2>
            <p className="form-description">
              {isRegistering
                ? 'Start keeping track of your glucose readings.'
                : 'Your daily health journey is right where you left it.'}
            </p>

            {error && <div className="form-message error-message" role="alert">{error}</div>}
            {success && <div className="form-message success-message" role="status">{success}</div>}

            <form className="auth-form" onSubmit={handleSubmit}>
              {isRegistering && (
                <label className="form-field">
                  <span>Name</span>
                  <input
                    type="text"
                    name="name"
                    autoComplete="name"
                    placeholder="Your name"
                    value={form.name}
                    onChange={updateForm}
                    maxLength={100}
                    required
                  />
                </label>
              )}

              <label className="form-field">
                <span>Email address</span>
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={updateForm}
                  maxLength={255}
                  required
                />
              </label>

              <label className="form-field">
                <span>Password</span>
                <input
                  type="password"
                  name="password"
                  autoComplete={isRegistering ? 'new-password' : 'current-password'}
                  placeholder={isRegistering ? 'Create a password' : 'Enter your password'}
                  value={form.password}
                  onChange={updateForm}
                  required
                />
              </label>

              {isRegistering && (
                <label className="form-field">
                  <span>Confirm password</span>
                  <input
                    type="password"
                    name="confirmPassword"
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    value={form.confirmPassword}
                    onChange={updateForm}
                    required
                  />
                </label>
              )}

              <button className="submit-button" type="submit" disabled={isLoading}>
                {isLoading && <span className="loading-spinner" aria-hidden="true" />}
                {isLoading
                  ? (isRegistering ? 'Creating account...' : 'Signing in...')
                  : (isRegistering ? 'Create account' : 'Sign in')}
              </button>
            </form>

            <p className="form-switch">
              {isRegistering ? 'Already have an account?' : 'New to Sweety?'}
              <button
                type="button"
                className="text-button"
                onClick={() => switchPage(isRegistering ? 'login' : 'register')}
              >
                {isRegistering ? 'Sign in' : 'Create an account'}
              </button>
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}

export default App
