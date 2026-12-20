import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import './Auth.css'

interface AuthLayoutProps {
  eyebrow: string
  title: string
  description: string
  children: ReactNode
}

export function AuthLayout({ eyebrow, title, description, children }: AuthLayoutProps) {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="brand auth-brand" to="/" aria-label="Sangam home">
          <span className="brand-mark" aria-hidden="true">s</span>
          <span>Sangam</span>
        </Link>
        <p className="auth-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="auth-description">{description}</p>
        {children}
        <Link className="auth-back-link" to="/">← Back to Sangam</Link>
      </section>
    </main>
  )
}
