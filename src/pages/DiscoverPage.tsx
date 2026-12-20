import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ApiError,
  blockMember,
  getBlockedMembers,
  getDiscoverableMembers,
  reportMember,
  unblockMember,
} from '../api/account.ts'
import type {
  BlockedMember,
  DiscoverableMember,
  MemberReportReason,
} from '../../shared/api.ts'

function memberLocation(member: DiscoverableMember): string {
  return [member.city, member.state].filter(Boolean).join(', ')
}

export function DiscoverPage() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [members, setMembers] = useState<DiscoverableMember[]>([])
  const [blockedMembers, setBlockedMembers] = useState<BlockedMember[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [blockActionId, setBlockActionId] = useState('')
  const [blockError, setBlockError] = useState('')
  const [blockNotice, setBlockNotice] = useState('')
  const [reportingMemberId, setReportingMemberId] = useState('')
  const [reportReason, setReportReason] = useState<MemberReportReason>('other')
  const [reportDetails, setReportDetails] = useState('')
  const [isSubmittingReport, setIsSubmittingReport] = useState(false)
  const [reportError, setReportError] = useState('')
  const [reportNotice, setReportNotice] = useState('')

  useEffect(() => {
    let active = true

    Promise.all([getDiscoverableMembers(searchTerm), getBlockedMembers()])
      .then(([{ members: foundMembers }, { members: foundBlockedMembers }]) => {
        if (active) {
          setMembers(foundMembers)
          setBlockedMembers(foundBlockedMembers)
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
        if (requestError instanceof ApiError && requestError.status === 403) {
          navigate('/onboarding', { replace: true })
          return
        }
        console.error('Unable to load discoverable members', requestError)
        setError('We could not load member profiles. Please try again.')
        setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [loadAttempt, navigate, searchTerm])

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSearchTerm(query.trim())
    setIsLoading(true)
    setError('')
    setLoadAttempt((attempt) => attempt + 1)
  }

  function handleRetry() {
    setIsLoading(true)
    setError('')
    setLoadAttempt((attempt) => attempt + 1)
  }

  async function handleBlock(member: DiscoverableMember) {
    const confirmed = window.confirm(
      `Block ${member.displayName}? They will no longer appear in discovery, and neither of you will see the other's discoverable profile. They will not be notified.`,
    )
    if (!confirmed) {
      return
    }

    setBlockActionId(member.id)
    setBlockError('')
    setBlockNotice('')
    try {
      await blockMember(member.id)
      setMembers((currentMembers) => currentMembers.filter(({ id }) => id !== member.id))
      setBlockedMembers((currentMembers) => [
        { id: member.id, displayName: member.displayName },
        ...currentMembers.filter(({ id }) => id !== member.id),
      ])
      setBlockNotice(`${member.displayName} has been blocked.`)
    } catch (requestError) {
      setBlockError(
        requestError instanceof Error
          ? requestError.message
          : 'We could not block this member. Please try again.',
      )
    } finally {
      setBlockActionId('')
    }
  }

  async function handleUnblock(member: BlockedMember) {
    setBlockActionId(member.id)
    setBlockError('')
    setBlockNotice('')
    try {
      await unblockMember(member.id)
      setBlockedMembers((currentMembers) => currentMembers.filter(({ id }) => id !== member.id))
      setBlockNotice(`${member.displayName} has been unblocked.`)
      setIsLoading(true)
      setLoadAttempt((attempt) => attempt + 1)
    } catch (requestError) {
      setBlockError(
        requestError instanceof Error
          ? requestError.message
          : 'We could not unblock this member. Please try again.',
      )
    } finally {
      setBlockActionId('')
    }
  }

  async function handleReport(event: FormEvent<HTMLFormElement>, member: DiscoverableMember) {
    event.preventDefault()
    setIsSubmittingReport(true)
    setReportError('')
    setReportNotice('')

    try {
      await reportMember(member.id, reportReason, reportDetails)
      setReportingMemberId('')
      setReportDetails('')
      setReportReason('other')
      setReportNotice('Your report was recorded. Reports are not actively monitored yet.')
    } catch (requestError) {
      setReportError(
        requestError instanceof Error
          ? requestError.message
          : 'We could not submit your report. Please try again.',
      )
    } finally {
      setIsSubmittingReport(false)
    }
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

      <section className="member-content discover-content">
        <p className="auth-eyebrow">Member discovery</p>
        <h1>Meet the community.</h1>
        <p className="member-intro">
          Browse profiles shared by members who opted in. Only signed-in members can see these profiles.
        </p>
        <div className="private-banner" role="note">
          <span aria-hidden="true">✦</span>
          <div>
            <strong>Respectful, member-only discovery</strong>
            <p>
              Contact details and partner preferences are never listed. You will only see information members chose to share.
            </p>
          </div>
        </div>

        <form className="discover-search-form" onSubmit={handleSearch} role="search">
          <input
            aria-label="Search member profiles"
            id="discover-query"
            maxLength={100}
            onChange={(event) => setQuery(event.currentTarget.value)}
            placeholder="Search by name, location, interests, or education"
            type="search"
            value={query}
          />
          <button className="button button-primary" type="submit">Search</button>
          {searchTerm && (
            <button
              className="button button-outline"
              onClick={() => {
                setQuery('')
                setSearchTerm('')
              }}
              type="button"
            >
              Clear
            </button>
          )}
        </form>

        {isLoading && <p className="profile-loading" role="status">Loading member profiles…</p>}
        {error && (
          <div className="discover-error" role="alert">
            <p className="auth-error">{error}</p>
            <button
              className="button button-outline"
              onClick={handleRetry}
              type="button"
            >
              Try again
            </button>
          </div>
        )}
        {blockError && <p className="auth-error" role="alert">{blockError}</p>}
        {blockNotice && <p className="auth-notice" role="status">{blockNotice}</p>}
        {reportError && <p className="auth-error" role="alert">{reportError}</p>}
        {reportNotice && <p className="auth-notice" role="status">{reportNotice}</p>}
        {!isLoading && !error && members.length === 0 && (
          <p className="discover-empty" role="status">
            {searchTerm
              ? 'No opted-in profiles matched that search. Try another term.'
              : 'No other members have chosen to share their profiles yet.'}
          </p>
        )}
        {!isLoading && !error && members.length > 0 && (
          <div className="discover-grid">
            {members.map((member) => {
              const location = memberLocation(member)
              return (
                <article className="discover-card" key={member.id}>
                  <div className="discover-card-heading">
                    <span className="discover-avatar" aria-hidden="true">
                      {member.displayName.slice(0, 1).toUpperCase()}
                    </span>
                    <div>
                      <h2>{member.displayName}</h2>
                      {member.age !== null && <p>{member.age} years old</p>}
                      {location && <p>{location}</p>}
                    </div>
                  </div>
                  {member.bio && <p className="discover-bio">{member.bio}</p>}
                  <dl className="discover-details">
                    {member.education && (
                      <div><dt>Education</dt><dd>{member.education}</dd></div>
                    )}
                    {member.profession && (
                      <div><dt>Profession</dt><dd>{member.profession}</dd></div>
                    )}
                    {member.languages && (
                      <div><dt>Languages</dt><dd>{member.languages}</dd></div>
                    )}
                    {member.interests && (
                      <div><dt>Interests</dt><dd>{member.interests}</dd></div>
                    )}
                  </dl>
                  <button
                    className="button button-outline discover-block-button"
                    disabled={blockActionId !== ''}
                    onClick={() => handleBlock(member)}
                    type="button"
                  >
                    {blockActionId === member.id ? 'Blocking…' : 'Block member'}
                  </button>
                  {reportingMemberId === member.id ? (
                    <form className="member-report-form" onSubmit={(event) => handleReport(event, member)}>
                      <label htmlFor={`report-reason-${member.id}`}>Why are you reporting this profile?</label>
                      <select
                        id={`report-reason-${member.id}`}
                        onChange={(event) => setReportReason(event.currentTarget.value as MemberReportReason)}
                        required
                        value={reportReason}
                      >
                        <option value="harassment">Harassment or abusive behavior</option>
                        <option value="scam">Scam or request for money</option>
                        <option value="inappropriate">Inappropriate content</option>
                        <option value="fake_profile">Fake or misleading profile</option>
                        <option value="other">Other safety concern</option>
                      </select>
                      <label htmlFor={`report-details-${member.id}`}>Additional details (optional)</label>
                      <textarea
                        id={`report-details-${member.id}`}
                        maxLength={1000}
                        onChange={(event) => setReportDetails(event.currentTarget.value)}
                        placeholder="Share only the information needed to explain your concern."
                        value={reportDetails}
                      />
                      <p role="note">Do not include passwords, financial details, or unrelated sensitive information. Reports are stored locally and are not actively monitored.</p>
                      <div className="member-report-actions">
                        <button className="button button-primary" disabled={isSubmittingReport} type="submit">
                          {isSubmittingReport ? 'Submitting…' : 'Submit report'}
                        </button>
                        <button
                          className="button button-outline"
                          disabled={isSubmittingReport}
                          onClick={() => {
                            setReportingMemberId('')
                            setReportError('')
                          }}
                          type="button"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      className="text-link discover-report-trigger"
                      onClick={() => {
                        setReportingMemberId(member.id)
                        setReportError('')
                        setReportNotice('')
                      }}
                      type="button"
                    >
                      Report profile
                    </button>
                  )}
                </article>
              )
            })}
          </div>
        )}

        {blockedMembers.length > 0 && (
          <section className="blocked-members-section">
            <h2>Blocked members</h2>
            <p>Blocked members are hidden from discovery in both directions. They are not notified.</p>
            <ul>
              {blockedMembers.map((member) => (
                <li key={member.id}>
                  <span>{member.displayName}</span>
                  <button
                    className="button button-outline button-small"
                    disabled={blockActionId !== ''}
                    onClick={() => handleUnblock(member)}
                    type="button"
                  >
                    {blockActionId === member.id ? 'Updating…' : 'Unblock'}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </section>
    </main>
  )
}
