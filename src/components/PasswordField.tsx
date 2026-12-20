import { useState } from 'react'
import { estimatePasswordStrength } from '../utils/passwordStrength.ts'

interface PasswordFieldProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete: string
  required?: boolean
  minLength?: number
  maxLength?: number
  showStrength?: boolean
}

export function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  required = false,
  minLength,
  maxLength = 128,
  showStrength = false,
}: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false)
  const strength = estimatePasswordStrength(value)

  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className="password-input-wrap">
        <input
          autoComplete={autoComplete}
          className="password-input"
          id={id}
          maxLength={maxLength}
          minLength={minLength}
          onChange={(event) => onChange(event.currentTarget.value)}
          required={required}
          type={isVisible ? 'text' : 'password'}
          value={value}
        />
        <button
          aria-label={isVisible ? 'Hide password' : 'Show password'}
          aria-pressed={isVisible}
          className="password-visibility-toggle"
          onClick={() => setIsVisible((visible) => !visible)}
          type="button"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            {isVisible ? (
              <>
                <path d="M3 3l18 18" />
                <path d="M10.6 10.6a2 2 0 002.8 2.8" />
                <path d="M9.9 5.2A10.7 10.7 0 0112 5c5.5 0 9 7 9 7a15.7 15.7 0 01-3 3.8" />
                <path d="M6.2 6.2C3.9 7.7 2 12 2 12s3.5 7 10 7a10 10 0 004.1-.9" />
              </>
            ) : (
              <>
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                <circle cx="12" cy="12" r="3" />
              </>
            )}
          </svg>
        </button>
      </div>
      {showStrength && (
        <div className="password-strength">
          <div
            aria-label={`Password strength: ${strength.label}`}
            aria-valuemax={4}
            aria-valuemin={0}
            aria-valuenow={strength.score}
            className={`password-strength-meter password-strength-${strength.score}`}
            role="meter"
          >
            <span style={{ width: `${(strength.score / 4) * 100}%` }} />
          </div>
          <span className="password-strength-label">{strength.label}</span>
          <p className="auth-hint">
            Rough estimate only. A longer, unique passphrase is easier to remember and safer to reuse nowhere else.
          </p>
        </div>
      )}
    </div>
  )
}
