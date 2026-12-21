import { useCallback, useEffect, useState } from 'react'
import { apiRequest } from './api.js'
import './Dashboard.css'

const readingSlots = [
  { value: 'before_breakfast', label: 'Before breakfast', time: 'Morning' },
  { value: 'after_breakfast', label: 'After breakfast', time: 'Morning' },
  { value: 'before_dinner', label: 'Before dinner', time: 'Evening' },
  { value: 'after_dinner', label: 'After dinner', time: 'Evening' },
]

function getTodayDate() {
  return new Date().toISOString().slice(0, 10)
}

function readingKey(reading) {
  return `${reading.reading_date}|${reading.reading_slot}|${reading.glucose_value}`
}

function createEmptyForm() {
  return {
    glucose_value: '',
    reading_date: getTodayDate(),
    reading_slot: 'before_breakfast',
  }
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }

  const parsedDate = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === value
}

async function fetchDashboardData(token) {
  const today = getTodayDate()
  const [readingsResponse, reportResponse] = await Promise.all([
    apiRequest('/glucose', { token }),
    apiRequest(`/reports/daily?date=${today}`, { token }),
  ])

  if (!Array.isArray(readingsResponse.readings)) {
    throw new Error('The server returned an invalid readings response.')
  }
  if (!Array.isArray(reportResponse.readings)) {
    throw new Error('The server returned an invalid daily report response.')
  }

  const todayReadingKeys = new Set(reportResponse.readings.map(readingKey))
  return {
    readings: readingsResponse.readings.filter((reading) => todayReadingKeys.has(readingKey(reading))),
    statistics: reportResponse,
  }
}

function Dashboard({ user, token, onNavigateReports, onUnauthorized }) {
  const [dashboardData, setDashboardData] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [editingReading, setEditingReading] = useState(null)
  const [form, setForm] = useState(createEmptyForm)
  const today = getTodayDate()

  const loadDashboard = useCallback(async () => {
    setIsLoading(true)
    setError('')

    try {
      setDashboardData(await fetchDashboardData(token))
    } catch (requestError) {
      if (requestError.status === 401) {
        onUnauthorized('Your session has expired. Please sign in again.')
        return
      }

      setError(requestError.message || 'Unable to load your readings.')
    } finally {
      setIsLoading(false)
    }
  }, [onUnauthorized, token])

  useEffect(() => {
    let isCurrent = true

    fetchDashboardData(token)
      .then((data) => {
        if (isCurrent) {
          setDashboardData(data)
        }
      })
      .catch((requestError) => {
        if (!isCurrent) {
          return
        }

        if (requestError.status === 401) {
          onUnauthorized('Your session has expired. Please sign in again.')
          return
        }
        setError(requestError.message || 'Unable to load your readings.')
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoading(false)
        }
      })

    return () => {
      isCurrent = false
    }
  }, [onUnauthorized, token])

  function updateForm(event) {
    const { name, value } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: value }))
  }

  function startEditing(reading) {
    setEditingReading(reading)
    setForm({
      glucose_value: String(reading.glucose_value),
      reading_date: getTodayDate(),
      reading_slot: reading.reading_slot,
    })
    setError('')
    setNotice('')
  }

  function cancelEditing() {
    setEditingReading(null)
    setForm(createEmptyForm())
    setError('')
    setNotice('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setNotice('')

    const glucoseValue = Number(form.glucose_value)
    if (!Number.isInteger(glucoseValue) || glucoseValue < 40 || glucoseValue > 600) {
      setError('Enter a whole glucose value between 40 and 600.')
      return
    }

    if (!validDate(form.reading_date)) {
      setError('Choose a valid reading date.')
      return
    }

    if (form.reading_date > today) {
      setError('Reading dates cannot be in the future.')
      return
    }

    setIsSaving(true)

    try {
      const isEditing = Boolean(editingReading)
      const response = await apiRequest(
        isEditing ? `/glucose/${editingReading.id}` : '/glucose',
        {
          method: isEditing ? 'PUT' : 'POST',
          token,
          body: {
            glucose_value: glucoseValue,
            reading_date: form.reading_date,
            reading_slot: form.reading_slot,
          },
        }
      )

      setNotice(response.message)
      setEditingReading(null)
      setForm(createEmptyForm())
      await loadDashboard()
    } catch (requestError) {
      if (requestError.status === 401) {
        onUnauthorized('Your session has expired. Please sign in again.')
        return
      }
      setError(requestError.message || 'Unable to save this reading.')
    } finally {
      setIsSaving(false)
    }
  }

  async function deleteReading(reading) {
    const slot = readingSlots.find((item) => item.value === reading.reading_slot)
    const slotName = slot ? slot.label.toLowerCase() : 'this'

    if (!window.confirm(`Delete your ${slotName} reading?`)) {
      return
    }

    setError('')
    setNotice('')
    setDeletingId(reading.id)

    try {
      const response = await apiRequest(`/glucose/${reading.id}`, {
        method: 'DELETE',
        token,
      })
      if (editingReading?.id === reading.id) {
        setEditingReading(null)
        setForm(createEmptyForm())
      }
      setNotice(response.message)
      await loadDashboard()
    } catch (requestError) {
      if (requestError.status === 401) {
        onUnauthorized('Your session has expired. Please sign in again.')
        return
      }
      setError(requestError.message || 'Unable to delete this reading.')
    } finally {
      setDeletingId(null)
    }
  }

  if (!dashboardData) {
    return (
      <main className="dashboard-page">
        <section className="dashboard-status-card" aria-live="polite">
          {isLoading ? (
            <>
              <span className="dashboard-spinner" aria-hidden="true" />
              <p>Verifying your session and loading today&apos;s readings...</p>
            </>
          ) : (
            <>
              <h1>We couldn&apos;t load your dashboard</h1>
              <p className="dashboard-error">{error}</p>
              <div className="status-actions">
                <button className="dashboard-button" type="button" onClick={loadDashboard}>
                  Try again
                </button>
                <button className="dashboard-button secondary-button" type="button" onClick={() => onUnauthorized()}>
                  Sign out
                </button>
              </div>
            </>
          )}
        </section>
      </main>
    )
  }

  const { readings, statistics } = dashboardData

  return (
    <main className="dashboard-page">
      <div className="dashboard-container">
        <header className="dashboard-header">
          <div className="dashboard-brand">
            <span className="brand-mark" aria-hidden="true">s</span>
            <span>Sweety</span>
          </div>
          <nav className="dashboard-nav" aria-label="Main navigation">
            <span className="nav-current">Dashboard</span>
            <button className="nav-link" type="button" onClick={onNavigateReports}>
              Reports
            </button>
            <button className="logout-button" type="button" onClick={() => onUnauthorized()}>
              Log out
            </button>
          </nav>
        </header>

        <section className="dashboard-intro">
          <div>
            <p className="dashboard-eyebrow">YOUR DAILY OVERVIEW</p>
            <h1>Good day, {user.name}</h1>
            <p className="intro-description">Here&apos;s how your glucose is looking today.</p>
          </div>
          <div className="today-date">
            <span className="date-dot" aria-hidden="true" />
            {new Date(`${today}T00:00:00.000Z`).toLocaleDateString(undefined, {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
              timeZone: 'UTC',
            })}
          </div>
        </section>

        {error && <div className="dashboard-message dashboard-error" role="alert">{error}</div>}
        {notice && <div className="dashboard-message dashboard-success" role="status">{notice}</div>}

        <section className="statistics-grid" aria-label="Today's glucose statistics">
          <article className="stat-card">
            <span className="stat-label">Minimum</span>
            <strong>{statistics.minimum ?? '—'}</strong>
            <span className="stat-unit">mg/dL</span>
          </article>
          <article className="stat-card">
            <span className="stat-label">Maximum</span>
            <strong>{statistics.maximum ?? '—'}</strong>
            <span className="stat-unit">mg/dL</span>
          </article>
          <article className="stat-card">
            <span className="stat-label">Average</span>
            <strong>{statistics.average === null ? '—' : Number(statistics.average).toFixed(1)}</strong>
            <span className="stat-unit">mg/dL</span>
          </article>
          <article className="stat-card count-stat">
            <span className="stat-label">Readings today</span>
            <strong>{statistics.count}</strong>
            <span className="stat-unit">of 4 slots</span>
          </article>
        </section>

        {isLoading && <p className="refreshing-note">Refreshing today&apos;s readings...</p>}

        <div className="dashboard-content-grid">
          <section className="readings-panel">
            <div className="section-heading">
              <div>
                <p className="dashboard-eyebrow">TODAY</p>
                <h2>Your readings</h2>
              </div>
              <span className="reading-count">{statistics.count} recorded</span>
            </div>

            {readings.length === 0 && (
              <div className="empty-state">
                <h3>No readings yet today</h3>
                <p>Add your first reading to start building today&apos;s overview.</p>
              </div>
            )}

            <div className="slot-grid">
              {readingSlots.map((slot) => {
                const reading = readings.find((item) => item.reading_slot === slot.value)

                return (
                  <article className={`slot-card ${reading ? 'has-reading' : ''}`} key={slot.value}>
                    <div className="slot-card-heading">
                      <div>
                        <span className="slot-time">{slot.time}</span>
                        <h3>{slot.label}</h3>
                      </div>
                      <span className={`slot-indicator ${reading ? 'recorded' : ''}`} aria-hidden="true" />
                    </div>

                    {reading ? (
                      <>
                        <p className="reading-value">
                          {reading.glucose_value}
                          <span>mg/dL</span>
                        </p>
                        <div className="reading-actions">
                          <button type="button" onClick={() => startEditing(reading)}>Edit</button>
                          <button
                            type="button"
                            className="delete-action"
                            disabled={deletingId === reading.id}
                            onClick={() => deleteReading(reading)}
                          >
                            {deletingId === reading.id ? 'Deleting...' : 'Delete'}
                          </button>
                        </div>
                      </>
                    ) : (
                      <p className="slot-empty">No reading recorded</p>
                    )}
                  </article>
                )
              })}
            </div>
          </section>

          <section className="reading-form-panel">
            <div className="section-heading">
              <div>
                <p className="dashboard-eyebrow">{editingReading ? 'UPDATE' : 'QUICK ENTRY'}</p>
                <h2>{editingReading ? 'Edit reading' : 'Add a reading'}</h2>
              </div>
            </div>

            <form className="reading-form" onSubmit={handleSubmit}>
              <label className="dashboard-field">
                <span>Glucose value</span>
                <div className="value-input-wrap">
                  <input
                    type="number"
                    name="glucose_value"
                    min="40"
                    max="600"
                    step="1"
                    placeholder="e.g. 110"
                    value={form.glucose_value}
                    onChange={updateForm}
                    required
                  />
                  <span>mg/dL</span>
                </div>
              </label>

              <label className="dashboard-field">
                <span>Reading date</span>
                <input
                  type="date"
                  name="reading_date"
                  max={today}
                  value={form.reading_date}
                  onChange={updateForm}
                  required
                />
              </label>

              <label className="dashboard-field">
                <span>Reading slot</span>
                <select
                  name="reading_slot"
                  value={form.reading_slot}
                  onChange={updateForm}
                  required
                >
                  {readingSlots.map((slot) => (
                    <option value={slot.value} key={slot.value}>{slot.label}</option>
                  ))}
                </select>
              </label>

              <button className="dashboard-button submit-reading" type="submit" disabled={isSaving}>
                {isSaving
                  ? (editingReading ? 'Saving changes...' : 'Saving reading...')
                  : (editingReading ? 'Save changes' : 'Save reading')}
              </button>

              {editingReading && (
                <button className="cancel-edit-button" type="button" onClick={cancelEditing}>
                  Cancel editing
                </button>
              )}
            </form>

            <p className="form-helper">Valid values are whole numbers from 40 to 600 mg/dL.</p>
          </section>
        </div>

        <footer className="dashboard-footer">
          <span>Small steps. Steadier days.</span>
          <button type="button" onClick={loadDashboard}>Refresh readings</button>
        </footer>
      </div>
    </main>
  )
}

export default Dashboard
