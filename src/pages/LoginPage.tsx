import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { loginAccount } from '../api/account.ts'
import { AuthLayout } from '../components/AuthLayout.tsx'
import { PasswordField } from '../components/PasswordField.tsx'

export function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const account = await loginAccount({ email, password })
      navigate(account.onboardingComplete ? '/member' : '/onboarding', { replace: true })
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'We could not sign you in. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="Welcome back"
      title="Sign in to Sangam"
      description="Your profile is private by default. Sign in to continue editing it."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-field">
          <label htmlFor="login-email">Email address</label>
          <input
            id="login-email"
            autoComplete="email"
            maxLength={254}
            onChange={(event) => setEmail(event.currentTarget.value)}
            required
            type="email"
            value={email}
          />
        </div>
        <PasswordField
          autoComplete="current-password"
          id="login-password"
          label="Password"
          maxLength={128}
          onChange={setPassword}
          required
          value={password}
        />
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="button button-primary auth-submit" disabled={isSubmitting} type="submit">
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      <p className="auth-switch">
        New to Sangam? <Link to="/join">Create an account</Link>
      </p>
    </AuthLayout>
  )
}
