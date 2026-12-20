import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError, completeOnboarding, getCurrentAccount, saveMemberProfile } from '../api/account.ts'
import { LanguageField } from '../components/LanguageField.tsx'
import { LocationFields } from '../components/LocationFields.tsx'
import { educationOptions, professionOptions } from '../data/profileOptions.ts'
import type { MemberProfile } from '../../shared/api.ts'
import { onboardingQuestions } from '../../shared/onboarding.ts'

type OnboardingProfile = Omit<MemberProfile, 'visibility'>

const emptyProfile: OnboardingProfile = {
  age: null,
  city: '',
  state: '',
  education: '',
  profession: '',
  languages: '',
  interests: '',
  bio: '',
}

function chooseQuestions() {
  const remaining = [...onboardingQuestions]
  const selected: typeof onboardingQuestions[number][] = []
  while (selected.length < 3 && remaining.length > 0) {
    const index = Math.floor(Math.random() * remaining.length)
    const [question] = remaining.splice(index, 1)
    if (question) {
      selected.push(question)
    }
  }
  return selected
}

function profileDraft(profile: MemberProfile): OnboardingProfile {
  return {
    age: profile.age,
    city: profile.city,
    state: profile.state,
    education: profile.education,
    profession: profile.profession,
    languages: profile.languages,
    interests: profile.interests,
    bio: profile.bio,
  }
}

export function OnboardingPage() {
  const navigate = useNavigate()
  const [profile, setProfile] = useState<OnboardingProfile>(emptyProfile)
  const [displayName, setDisplayName] = useState('')
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [questions] = useState(chooseQuestions)
  const [step, setStep] = useState<'profile' | 'questions'>('profile')
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    getCurrentAccount()
      .then((account) => {
        if (!active) {
          return
        }
        if (account.onboardingComplete) {
          navigate('/discover', { replace: true })
          return
        }
        setDisplayName(account.displayName)
        setProfile(profileDraft(account.profile))
        setIsLoading(false)
      })
      .catch((requestError: unknown) => {
        if (!active) {
          return
        }
        if (requestError instanceof ApiError && requestError.status === 401) {
          navigate('/login', { replace: true })
          return
        }
        console.error('Unable to load onboarding profile', requestError)
        setError('We could not load your profile. Please refresh and try again.')
        setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [navigate])

  function updateTextField(
    field: Exclude<keyof OnboardingProfile, 'age'>,
    value: string,
  ) {
    setProfile((currentProfile) => ({ ...currentProfile, [field]: value }))
  }

  function updateAge(value: string) {
    const age = value === '' ? null : Number(value)
    if (age === null || (Number.isInteger(age) && age >= 18 && age <= 100)) {
      setProfile((currentProfile) => ({ ...currentProfile, age }))
    }
  }

  async function handleProfileNext(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    const missingFields = [
      profile.age === null ? 'age' : '',
      profile.city.trim() ? '' : 'city',
      profile.state.trim() ? '' : 'state',
      profile.education.trim() ? '' : 'education',
      profile.profession.trim() ? '' : 'profession',
      profile.languages.trim() ? '' : 'languages',
    ].filter(Boolean)

    if (missingFields.length > 0) {
      setError(`Complete these required fields: ${missingFields.join(', ')}.`)
      return
    }

    setIsSubmitting(true)
    try {
      const savedProfile = await saveMemberProfile(profile)
      setProfile(profileDraft({ ...savedProfile, visibility: 'private' }))
      setStep('questions')
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'We could not save your profile. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleFinish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      await completeOnboarding(
        questions.map(({ id }) => ({
          questionId: id,
          answer: answers[id] ?? '',
        })),
      )
      navigate('/discover', { replace: true })
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'We could not finish onboarding. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return <main className="member-content"><p className="profile-loading" role="status">Loading your profile…</p></main>
  }

  if (error && !displayName) {
    return (
      <main className="member-content">
        <p className="auth-error" role="alert">{error}</p>
        <Link className="auth-back-link" to="/login">Return to sign in</Link>
      </main>
    )
  }

  return (
    <main className="member-page">
      <header className="member-header">
        <Link className="brand" to="/" aria-label="Sangam home">
          <span className="brand-mark" aria-hidden="true">s</span>
          <span>Sangam</span>
        </Link>
        <span className="member-email">Your profile is private by default</span>
      </header>

      <section className="member-content onboarding-content">
        <p className="auth-eyebrow">A thoughtful first step</p>
        <h1>{displayName ? `Let’s get to know you, ${displayName}.` : 'Let’s get to know you.'}</h1>
        <p className="member-intro">
          Your answers stay private unless you later choose to share profile details. Nothing is saved while you type; use Continue to save this step.
        </p>

        <ol className="onboarding-progress" aria-label="Onboarding progress">
          <li className={step === 'profile' ? 'is-current' : 'is-complete'}>Your profile</li>
          <li className={step === 'questions' ? 'is-current' : ''}>Getting to know you</li>
        </ol>

        {step === 'profile' ? (
          <form className="profile-form onboarding-form" noValidate onSubmit={handleProfileNext}>
            <div className="profile-field">
              <label htmlFor="onboarding-age">Age <span aria-hidden="true">*</span></label>
              <div className="age-range-controls">
                <input
                  aria-label="Age slider"
                  max={100}
                  min={18}
                  onChange={(event) => updateAge(event.currentTarget.value)}
                  type="range"
                  value={profile.age ?? 18}
                />
                <input
                  id="onboarding-age"
                  max={100}
                  min={18}
                  onChange={(event) => updateAge(event.currentTarget.value)}
                  required
                  type="number"
                  value={profile.age ?? ''}
                />
              </div>
              <p className="auth-hint">Enter your age, not your date of birth. Age verification is not active yet.</p>
            </div>

            <LocationFields
              city={profile.city}
              onCityChange={(value) => updateTextField('city', value)}
              onStateChange={(value) => updateTextField('state', value)}
              required
              state={profile.state}
            />

            <div className="profile-field">
              <label htmlFor="onboarding-education">Education <span aria-hidden="true">*</span></label>
              <input
                id="onboarding-education"
                list="onboarding-education-options"
                maxLength={120}
                onChange={(event) => updateTextField('education', event.currentTarget.value)}
                placeholder="Choose a suggestion or enter your own"
                required
                value={profile.education}
              />
              <datalist id="onboarding-education-options">
                {educationOptions.map((option) => <option key={option} value={option} />)}
              </datalist>
            </div>
            <div className="profile-field">
              <label htmlFor="onboarding-profession">Profession <span aria-hidden="true">*</span></label>
              <input
                id="onboarding-profession"
                list="onboarding-profession-options"
                maxLength={120}
                onChange={(event) => updateTextField('profession', event.currentTarget.value)}
                placeholder="Choose a category or enter your own title"
                required
                value={profile.profession}
              />
              <datalist id="onboarding-profession-options">
                {professionOptions.map((option) => <option key={option} value={option} />)}
              </datalist>
            </div>
            <LanguageField
              onChange={(value) => updateTextField('languages', value)}
              value={profile.languages}
            />
            <div className="profile-field profile-field-wide">
              <label htmlFor="onboarding-interests">Interests</label>
              <input
                id="onboarding-interests"
                maxLength={400}
                onChange={(event) => updateTextField('interests', event.currentTarget.value)}
                value={profile.interests}
              />
            </div>
            <div className="profile-field profile-field-wide">
              <label htmlFor="onboarding-bio">A little about you</label>
              <textarea
                id="onboarding-bio"
                maxLength={600}
                onChange={(event) => updateTextField('bio', event.currentTarget.value)}
                value={profile.bio}
              />
            </div>
            {error && <p className="auth-error onboarding-error" role="alert">{error}</p>}
            <div className="onboarding-actions onboarding-actions-end">
              <button className="button button-primary" disabled={isSubmitting} type="submit">
                {isSubmitting ? 'Saving…' : 'Continue'}
              </button>
            </div>
          </form>
        ) : (
          <form className="profile-form onboarding-form" onSubmit={handleFinish}>
            <div className="onboarding-question-intro">
              <h2>What matters to you?</h2>
              <p>Answer any prompts you like. Answers are private and are not displayed to other members.</p>
              <p>Matching based on these answers is not active yet.</p>
            </div>
            {questions.map(({ id, prompt }) => (
              <div className="profile-field profile-field-wide" key={id}>
                <label htmlFor={`question-${id}`}>{prompt}</label>
                <textarea
                  id={`question-${id}`}
                  maxLength={1000}
                  onChange={(event) =>
                    setAnswers((currentAnswers) => ({
                      ...currentAnswers,
                      [id]: event.currentTarget.value,
                    }))
                  }
                  value={answers[id] ?? ''}
                />
              </div>
            ))}
            {error && <p className="auth-error onboarding-error" role="alert">{error}</p>}
            <div className="onboarding-actions">
              <button
                className="button button-outline"
                disabled={isSubmitting}
                onClick={() => setStep('profile')}
                type="button"
              >
                Back
              </button>
              <button className="button button-primary" disabled={isSubmitting} type="submit">
                {isSubmitting ? 'Finishing…' : 'Finish and discover'}
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  )
}
