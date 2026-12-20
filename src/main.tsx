import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { DiscoverPage } from './pages/DiscoverPage.tsx'
import { JoinPage } from './pages/JoinPage.tsx'
import { LoginPage } from './pages/LoginPage.tsx'
import { MemberPage } from './pages/MemberPage.tsx'
import { ModerationPage } from './pages/ModerationPage.tsx'
import { AdminPage } from './pages/AdminPage.tsx'
import { OnboardingPage } from './pages/OnboardingPage.tsx'

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error: unknown) => {
      console.error('Unable to register the Sangam offline app shell', error)
    })
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/join" element={<JoinPage />} />
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/member" element={<MemberPage />} />
        <Route path="/discover" element={<DiscoverPage />} />
        <Route path="/moderation" element={<ModerationPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route
          path="*"
          element={
            <main className="auth-page">
              <section className="auth-card">
                <h1>Page not found</h1>
                <Link className="auth-back-link" to="/">Back to Sangam</Link>
              </section>
            </main>
          }
        />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
