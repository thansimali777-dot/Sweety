import { useEffect, useState } from 'react'
import { apiRequest } from './api.js'
import './Reports.css'

const reportViews = [
  { id: 'daily', label: 'Daily report' },
  { id: 'current-month', label: 'Current month' },
  { id: 'previous-month', label: 'Previous month' },
]

const readingSlotLabels = {
  before_breakfast: 'Before breakfast',
  after_breakfast: 'After breakfast',
  before_dinner: 'Before dinner',
  after_dinner: 'After dinner',
}

function getTodayDate() {
  return new Date().toISOString().slice(0, 10)
}

function getReportEndpoint(view, date) {
  if (view === 'daily') {
    return `/reports/daily?date=${encodeURIComponent(date)}`
  }

  return `/reports/${view}`
}

function formatReadingDate(value) {
  const dateText = typeof value === 'string' ? value : ''
  const dateOnly = dateText.match(/^\d{4}-\d{2}-\d{2}/)?.[0]

  if (!dateOnly) {
    return 'Date unavailable'
  }

  const [year, month, day] = dateOnly.split('-').map(Number)
  const date = dateText.length > 10
    ? new Date(dateText)
    : new Date(year, month - 1, day)

  if (Number.isNaN(date.getTime())) {
    return 'Date unavailable'
  }

  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function Reports({ token, user, onNavigateDashboard, onLogout }) {
  const [activeView, setActiveView] = useState('daily')
  const [selectedDate, setSelectedDate] = useState(getTodayDate)
  const [report, setReport] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let isCurrent = true

    apiRequest(getReportEndpoint(activeView, selectedDate), { token })
      .then((data) => {
        if (!Array.isArray(data.readings) || !Number.isInteger(data.count)) {
          throw new Error('The server returned an invalid report response.')
        }

        if (isCurrent) {
          setReport(data)
        }
      })
      .catch((requestError) => {
        if (!isCurrent) {
          return
        }

        if (requestError.status === 401) {
          onLogout('Your session has expired. Please sign in again.')
          return
        }

        setError(requestError.message || 'Unable to load this report.')
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoading(false)
        }
      })

    return () => {
      isCurrent = false
    }
  }, [activeView, onLogout, retryCount, selectedDate, token])

  function chooseView(view) {
    setActiveView(view)
    setReport(null)
    setError('')
    setIsLoading(true)
  }

  function changeDate(event) {
    setSelectedDate(event.target.value)
    setReport(null)
    setError('')
    setIsLoading(true)
  }

  function retryLoading() {
    setReport(null)
    setError('')
    setIsLoading(true)
    setRetryCount((count) => count + 1)
  }

  const reportTitle = reportViews.find((view) => view.id === activeView)?.label

  return (
    <main className="dashboard-page reports-page">
      <div className="dashboard-container">
        <header className="dashboard-header">
          <div className="dashboard-brand">
            <span className="brand-mark" aria-hidden="true">s</span>
            <span>Sweety</span>
          </div>
          <nav className="dashboard-nav" aria-label="Main navigation">
            <button className="nav-link" type="button" onClick={onNavigateDashboard}>
              Dashboard
            </button>
            <span className="nav-current" aria-current="page">Reports</span>
            <button className="logout-button" type="button" onClick={() => onLogout()}>
              Log out
            </button>
          </nav>
        </header>

        <section className="dashboard-intro reports-intro">
          <div>
            <p className="dashboard-eyebrow">YOUR GLUCOSE HISTORY</p>
            <h1>Reports</h1>
            <p className="intro-description">
              Review your readings and see how they change over time, {user.name}.
            </p>
          </div>
        </section>

        <section className="report-controls" aria-label="Choose a report">
          <div className="report-tabs" role="group" aria-label="Report period">
            {reportViews.map((view) => (
              <button
                type="button"
                className={`report-tab ${activeView === view.id ? 'active' : ''}`}
                aria-pressed={activeView === view.id}
                onClick={() => chooseView(view.id)}
                key={view.id}
              >
                {view.label}
              </button>
            ))}
          </div>

          {activeView === 'daily' && (
            <label className="report-date-field">
              <span>Select date</span>
              <input
                type="date"
                value={selectedDate}
                onChange={changeDate}
                required
              />
            </label>
          )}
        </section>

        {error && (
          <div className="dashboard-message dashboard-error report-error-message" role="alert">
            <span>{error}</span>
            <button className="report-retry-button" type="button" onClick={retryLoading}>
              Try again
            </button>
          </div>
        )}

        {isLoading ? (
          <section className="report-status-card" aria-live="polite">
            <span className="dashboard-spinner" aria-hidden="true" />
            <p>Loading {reportTitle?.toLowerCase()}...</p>
          </section>
        ) : report ? (
          <>
            <section className="statistics-grid" aria-label={`${reportTitle} glucose statistics`}>
              <article className="stat-card">
                <span className="stat-label">Minimum</span>
                <strong>{report.minimum ?? '—'}</strong>
                <span className="stat-unit">mg/dL</span>
              </article>
              <article className="stat-card">
                <span className="stat-label">Maximum</span>
                <strong>{report.maximum ?? '—'}</strong>
                <span className="stat-unit">mg/dL</span>
              </article>
              <article className="stat-card">
                <span className="stat-label">Average</span>
                <strong>{report.average === null ? '—' : Number(report.average).toFixed(1)}</strong>
                <span className="stat-unit">mg/dL</span>
              </article>
              <article className="stat-card count-stat">
                <span className="stat-label">Total readings</span>
                <strong>{report.count}</strong>
                <span className="stat-unit">in this period</span>
              </article>
            </section>

            <section className="report-readings-panel">
              <div className="section-heading">
                <div>
                  <p className="dashboard-eyebrow">READING HISTORY</p>
                  <h2>{reportTitle}</h2>
                </div>
                <span className="reading-count">
                  {report.count} {report.count === 1 ? 'reading' : 'readings'}
                </span>
              </div>

              {report.readings.length === 0 ? (
                <div className="empty-state report-empty-state">
                  {activeView === 'previous-month' ? (
                    <h3>No glucose readings found for the previous month.</h3>
                  ) : (
                    <>
                      <h3>No readings for this period</h3>
                      <p>Readings you record during this period will appear here.</p>
                    </>
                  )}
                </div>
              ) : (
                <div className="report-reading-list">
                  {report.readings.map((reading, index) => (
                    <article
                      className="report-reading-row"
                      key={`${reading.reading_date}-${reading.reading_slot}-${index}`}
                    >
                      <time
                        className="report-reading-date"
                        dateTime={activeView === 'daily' ? selectedDate : reading.reading_date}
                      >
                        {activeView === 'daily'
                          ? formatReadingDate(selectedDate)
                          : formatReadingDate(reading.reading_date)}
                      </time>
                      <span className="report-reading-slot">
                        {readingSlotLabels[reading.reading_slot] || reading.reading_slot}
                      </span>
                      <strong className="report-reading-value">
                        {reading.glucose_value}
                        <span>mg/dL</span>
                      </strong>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        ) : (
          !error && (
            <section className="report-status-card" role="status">
              <p>There is no report to display.</p>
            </section>
          )
        )}

        <footer className="dashboard-footer">
          <span>Small steps. Steadier days.</span>
        </footer>
      </div>
    </main>
  )
}

export default Reports
