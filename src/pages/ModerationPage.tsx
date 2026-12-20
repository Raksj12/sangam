import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError, getModerationReports, updateModerationReport } from '../api/account.ts'
import type { ModerationReport, ModerationReportStatus } from '../../shared/api.ts'

type ReportFilter = ModerationReportStatus | 'all'

const reportReasons: Record<ModerationReport['reason'], string> = {
  harassment: 'Harassment or abusive behavior',
  scam: 'Scam or request for money',
  inappropriate: 'Inappropriate content',
  fake_profile: 'Fake or misleading profile',
  other: 'Other safety concern',
}

const reportStatuses: Record<ModerationReportStatus, string> = {
  pending: 'Pending review',
  reviewed: 'Reviewed',
  action_taken: 'Action recorded',
  dismissed: 'Dismissed',
}

function isFinalStatus(
  status: ModerationReportStatus,
): status is 'action_taken' | 'dismissed' {
  return status === 'action_taken' || status === 'dismissed'
}

export function ModerationPage() {
  const navigate = useNavigate()
  const [filter, setFilter] = useState<ReportFilter>('pending')
  const [reports, setReports] = useState<ModerationReport[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [activeReportId, setActiveReportId] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    const request = filter === 'all' ? getModerationReports() : getModerationReports(filter)

    request
      .then(({ reports: foundReports }) => {
        if (active) {
          setReports(foundReports)
          setIsLoading(false)
        }
      })
      .catch((requestError: unknown) => {
        if (!active) {
          return
        }
        if (requestError instanceof ApiError && requestError.status === 401) {
          navigate('/login', { replace: true })
          return
        }
        const message =
          requestError instanceof ApiError && requestError.status === 403
            ? 'Moderator access is not configured for this account. Set SANGAM_MODERATOR_EMAILS on the API server and sign in with an allowed account.'
            : 'We could not load reports. Please try again.'
        console.error('Unable to load moderation reports', requestError)
        setError(message)
        setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [filter, loadAttempt, navigate])

  async function handleStatusChange(
    report: ModerationReport,
    status: Exclude<ModerationReportStatus, 'pending'>,
  ) {
    setActiveReportId(report.id)
    setError('')
    setNotice('')
    try {
      const { report: updatedReport } = await updateModerationReport(report.id, status)
      setReports((currentReports) =>
        currentReports.map((currentReport) =>
          currentReport.id === updatedReport.id
            ? { ...currentReport, status: updatedReport.status }
            : currentReport,
        ),
      )
      setNotice(`Report marked: ${reportStatuses[updatedReport.status]}.`)
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'We could not update this report. Please try again.',
      )
    } finally {
      setActiveReportId('')
    }
  }

  function changeFilter(value: ReportFilter) {
    setFilter(value)
    setIsLoading(true)
    setError('')
    setNotice('')
  }

  return (
    <main className="member-page">
      <header className="member-header">
        <Link className="brand" to="/" aria-label="Sangam home">
          <span className="brand-mark" aria-hidden="true">s</span>
          <span>Sangam</span>
        </Link>
        <Link className="button button-outline button-small" to="/member">My profile</Link>
      </header>

      <section className="member-content moderation-content">
        <p className="auth-eyebrow">Staff tools</p>
        <h1>Moderation queue</h1>
        <div className="private-banner" role="note">
          <span aria-hidden="true">!</span>
          <div>
            <strong>Handle reports with care</strong>
            <p>
              Reports contain sensitive member-submitted information. Reviewing here records the workflow status only;
              action outside this local prototype is not performed automatically.
            </p>
          </div>
        </div>

        <div className="moderation-filter">
          <label htmlFor="moderation-status">Show reports</label>
          <select
            id="moderation-status"
            onChange={(event) => changeFilter(event.currentTarget.value as ReportFilter)}
            value={filter}
          >
            <option value="pending">Pending review</option>
            <option value="reviewed">Reviewed</option>
            <option value="action_taken">Action recorded</option>
            <option value="dismissed">Dismissed</option>
            <option value="all">All reports</option>
          </select>
        </div>

        {error && (
          <div className="discover-error" role="alert">
            <p className="auth-error">{error}</p>
            <button
              className="button button-outline"
              onClick={() => {
                setIsLoading(true)
                setError('')
                setLoadAttempt((attempt) => attempt + 1)
              }}
              type="button"
            >
              Try again
            </button>
          </div>
        )}
        {notice && <p className="auth-notice" role="status">{notice}</p>}
        {isLoading && <p className="profile-loading" role="status">Loading reports…</p>}
        {!isLoading && !error && reports.length === 0 && (
          <p className="discover-empty" role="status">No reports in this view.</p>
        )}
        {!isLoading && !error && reports.length > 0 && (
          <div className="moderation-report-list">
            {reports.map((report) => (
              <article className="moderation-report-card" key={report.id}>
                <div className="moderation-report-header">
                  <h2>{report.reportedName}</h2>
                  <span className={`moderation-status moderation-status-${report.status}`}>
                    {reportStatuses[report.status]}
                  </span>
                </div>
                <dl>
                  <div>
                    <dt>Reason</dt>
                    <dd>{reportReasons[report.reason]}</dd>
                  </div>
                  <div>
                    <dt>Received</dt>
                    <dd>{new Date(report.createdAt).toLocaleString()}</dd>
                  </div>
                </dl>
                {report.details && <p className="moderation-report-details">{report.details}</p>}
                {!isFinalStatus(report.status) && (
                  <div className="moderation-actions">
                    {report.status === 'pending' && (
                      <button
                        className="button button-outline"
                        disabled={activeReportId !== ''}
                        onClick={() => handleStatusChange(report, 'reviewed')}
                        type="button"
                      >
                        Mark reviewed
                      </button>
                    )}
                    <button
                      className="button button-primary"
                      disabled={activeReportId !== ''}
                      onClick={() => handleStatusChange(report, 'action_taken')}
                      type="button"
                    >
                      Record action taken
                    </button>
                    <button
                      className="button button-outline"
                      disabled={activeReportId !== ''}
                      onClick={() => handleStatusChange(report, 'dismissed')}
                      type="button"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
