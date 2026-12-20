import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { registerAccount } from '../api/account.ts'
import { AuthLayout } from '../components/AuthLayout.tsx'

export function JoinPage() {
  const navigate = useNavigate()
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isAdult, setIsAdult] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      await registerAccount({ displayName, email, password, isAdult })
      navigate('/member', { replace: true })
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'We could not create your account. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="A thoughtful first step"
      title="Create your account"
      description="Start with the basics. Your profile will remain private while the service is in development."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-field">
          <label htmlFor="display-name">Name</label>
          <input
            id="display-name"
            autoComplete="name"
            maxLength={50}
            minLength={2}
            name="displayName"
            onChange={(event) => setDisplayName(event.currentTarget.value)}
            required
            value={displayName}
          />
        </div>
        <div className="auth-field">
          <label htmlFor="join-email">Email address</label>
          <input
            id="join-email"
            autoComplete="email"
            maxLength={254}
            name="email"
            onChange={(event) => setEmail(event.currentTarget.value)}
            required
            type="email"
            value={email}
          />
        </div>
        <div className="auth-field">
          <label htmlFor="join-password">Password</label>
          <input
            id="join-password"
            autoComplete="new-password"
            maxLength={128}
            minLength={12}
            name="password"
            onChange={(event) => setPassword(event.currentTarget.value)}
            required
            type="password"
            value={password}
          />
          <p className="auth-hint">Use at least 12 characters. Avoid reusing a password from another site.</p>
        </div>
        <label className="adult-confirmation" htmlFor="adult-confirmation">
          <input
            id="adult-confirmation"
            checked={isAdult}
            onChange={(event) => setIsAdult(event.currentTarget.checked)}
            required
            type="checkbox"
          />
          <span>I confirm that I am 18 or older.</span>
        </label>
        <p className="auth-hint">
          This is an age self-attestation, not identity or age verification. Email verification is not configured yet.
        </p>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="button button-primary auth-submit" disabled={isSubmitting} type="submit">
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthLayout>
  )
}
