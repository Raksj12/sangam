import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ApiError,
  deleteAccount,
  getCurrentAccount,
  getPartnerPreferences,
  logoutAccount,
  saveDiscoverability,
  savePartnerPreferences,
  saveMemberProfile,
} from '../api/account.ts'
import type { MemberAccount, MemberProfile, PartnerPreferences } from '../../shared/api.ts'
import { LanguageField } from '../components/LanguageField.tsx'
import { LocationFields } from '../components/LocationFields.tsx'
import { educationOptions, professionOptions } from '../data/profileOptions.ts'

type EditableProfile = Omit<MemberProfile, 'visibility'>
type EditableTextField = Exclude<keyof EditableProfile, 'age'>

interface PartnerPreferencesDraft {
  ageMin: string
  ageMax: string
  locations: string
  education: string
  lifestyle: string
}

const emptyProfile: EditableProfile = {
  age: null,
  city: '',
  state: '',
  education: '',
  profession: '',
  languages: '',
  interests: '',
  bio: '',
}

const defaultPreferences: PartnerPreferencesDraft = {
  ageMin: '18',
  ageMax: '100',
  locations: '',
  education: '',
  lifestyle: '',
}

function editableProfile(profile: MemberProfile): EditableProfile {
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

function preferencesDraft(preferences: PartnerPreferences): PartnerPreferencesDraft {
  return {
    ageMin: String(preferences.ageMin),
    ageMax: String(preferences.ageMax),
    locations: preferences.locations,
    education: preferences.education,
    lifestyle: preferences.lifestyle,
  }
}

export function MemberPage() {
  const navigate = useNavigate()
  const [account, setAccount] = useState<MemberAccount | null>(null)
  const [profile, setProfile] = useState<EditableProfile>(emptyProfile)
  const [preferences, setPreferences] = useState<PartnerPreferencesDraft>(defaultPreferences)
  const [isDiscoverable, setIsDiscoverable] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isSavingDiscoverability, setIsSavingDiscoverability] = useState(false)
  const [isSavingPreferences, setIsSavingPreferences] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [preferencesError, setPreferencesError] = useState('')
  const [preferencesNotice, setPreferencesNotice] = useState('')
  const [discoverabilityError, setDiscoverabilityError] = useState('')
  const [discoverabilityNotice, setDiscoverabilityNotice] = useState('')

  useEffect(() => {
    let active = true

    Promise.all([getCurrentAccount(), getPartnerPreferences()])
      .then(([currentAccount, currentPreferences]) => {
        if (active) {
          if (!currentAccount.onboardingComplete) {
            navigate('/onboarding', { replace: true })
            return
          }
          setAccount(currentAccount)
          setProfile(editableProfile(currentAccount.profile))
          setPreferences(preferencesDraft(currentPreferences))
          setIsDiscoverable(currentAccount.isDiscoverable)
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
        console.error('Unable to load the member account', requestError)
        if (active) {
          setError('We could not load your profile. Please refresh and try again.')
          setIsLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [navigate])

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    setIsSaving(true)

    try {
      const savedProfile = await saveMemberProfile(profile)
      setProfile(editableProfile(savedProfile))
      setNotice('Your private profile draft has been saved.')
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'We could not save your profile. Please try again.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function handleSavePreferences(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPreferencesError('')
    setPreferencesNotice('')

    const ageMin = Number(preferences.ageMin)
    const ageMax = Number(preferences.ageMax)
    if (
      !Number.isInteger(ageMin) ||
      !Number.isInteger(ageMax) ||
      ageMin < 18 ||
      ageMin > 100 ||
      ageMax < 18 ||
      ageMax > 100 ||
      ageMin > ageMax
    ) {
      setPreferencesError('Choose whole-number ages from 18 to 100, with the minimum no greater than the maximum.')
      return
    }

    setIsSavingPreferences(true)

    try {
      const savedPreferences = await savePartnerPreferences({
        ...preferences,
        ageMin,
        ageMax,
      })
      setPreferences(preferencesDraft(savedPreferences))
      setPreferencesNotice('Your private preferences have been saved.')
    } catch (requestError) {
      setPreferencesError(
        requestError instanceof Error
          ? requestError.message
          : 'We could not save your preferences. Please try again.',
      )
    } finally {
      setIsSavingPreferences(false)
    }
  }

  async function handleSaveDiscoverability(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setDiscoverabilityError('')
    setDiscoverabilityNotice('')
    setIsSavingDiscoverability(true)

    try {
      const saved = await saveDiscoverability(isDiscoverable)
      setIsDiscoverable(saved.isDiscoverable)
      setAccount((currentAccount) =>
        currentAccount ? { ...currentAccount, isDiscoverable: saved.isDiscoverable } : currentAccount,
      )
      setDiscoverabilityNotice(
        saved.isDiscoverable
          ? 'Your profile is now visible to signed-in members.'
          : 'Your profile has been removed from member discovery.',
      )
    } catch (requestError) {
      setDiscoverabilityError(
        requestError instanceof Error
          ? requestError.message
          : 'We could not update your discovery setting. Please try again.',
      )
    } finally {
      setIsSavingDiscoverability(false)
    }
  }

  async function handleSignOut() {
    setError('')
    setIsSigningOut(true)
    try {
      await logoutAccount()
      navigate('/', { replace: true })
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'We could not sign you out. Please try again.',
      )
      setIsSigningOut(false)
    }
  }

  async function handleDeleteAccount() {
    const confirmed = window.confirm(
      'Delete this local development account and its private profile? This cannot be undone.',
    )
    if (!confirmed) {
      return
    }

    setError('')
    setIsDeleting(true)
    try {
      await deleteAccount()
      navigate('/', { replace: true })
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'We could not delete your account. Please try again.',
      )
      setIsDeleting(false)
    }
  }

  function updateField(field: EditableTextField, value: string) {
    setProfile((currentProfile) => ({ ...currentProfile, [field]: value }))
  }

  function updateAge(value: string) {
    const age = value === '' ? null : Number(value)
    if (age === null || (Number.isInteger(age) && age >= 18 && age <= 100)) {
      setProfile((currentProfile) => ({ ...currentProfile, age }))
    }
  }

  function updatePreferenceField(field: keyof PartnerPreferencesDraft, value: string) {
    setPreferences((currentPreferences) => ({ ...currentPreferences, [field]: value }))
  }

  if (isLoading) {
    return <main className="member-content"><p className="profile-loading" role="status">Loading your private profile…</p></main>
  }

  if (!account) {
    return (
      <main className="member-content">
        <p className="auth-error" role="alert">{error || 'Your account could not be loaded.'}</p>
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
        <div className="member-header-actions">
          <span className="member-email">{account.email}</span>
          <Link className="button button-outline button-small" to="/discover">Discover</Link>
          {account.isModerator && (
            <>
              <Link className="button button-outline button-small" to="/admin">Admin</Link>
              <Link className="button button-outline button-small" to="/moderation">Reports</Link>
            </>
          )}
          <button
            className="button button-outline button-small"
            disabled={isSigningOut}
            onClick={handleSignOut}
            type="button"
          >
            {isSigningOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </header>

      <section className="member-content">
        <p className="auth-eyebrow">Your Sangam space</p>
        <h1>Welcome, {account.displayName}.</h1>
        <p className="member-intro">
          Add only what you’re comfortable sharing. You control whether signed-in members can discover your profile.
        </p>

        <div className="private-banner" role="status">
          <span aria-hidden="true">✦</span>
          <div>
            <strong>{account.isDiscoverable ? 'Visible to signed-in members' : 'Private by default'}</strong>
            <p>
              {account.isDiscoverable
                ? 'You opted in to member discovery. Turn it off below whenever you like.'
                : 'Your profile is not included in member discovery unless you opt in below.'}
            </p>
          </div>
        </div>

        <form className="profile-form" onSubmit={handleSave}>
          <div className="profile-field">
            <label htmlFor="profile-age">Age</label>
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
                id="profile-age"
                max={100}
                min={18}
                onChange={(event) => updateAge(event.currentTarget.value)}
                type="number"
                value={profile.age ?? ''}
              />
            </div>
            <p className="auth-hint">Age only; do not enter your date of birth. Age verification is not active yet.</p>
          </div>
          <LocationFields
            city={profile.city}
            onCityChange={(value) => updateField('city', value)}
            onStateChange={(value) => updateField('state', value)}
            state={profile.state}
          />
          <div className="profile-field">
            <label htmlFor="profile-education">Education</label>
            <input
              id="profile-education"
              list="education-options"
              maxLength={120}
              onChange={(event) => updateField('education', event.currentTarget.value)}
              placeholder="Choose a suggestion or enter your own"
              value={profile.education}
            />
            <datalist id="education-options">
              {educationOptions.map((option) => <option key={option} value={option} />)}
            </datalist>
          </div>
          <div className="profile-field">
            <label htmlFor="profile-profession">Profession</label>
            <input
              id="profile-profession"
              list="profession-options"
              maxLength={120}
              onChange={(event) => updateField('profession', event.currentTarget.value)}
              placeholder="Choose a category or enter your own title"
              value={profile.profession}
            />
            <datalist id="profession-options">
              {professionOptions.map((option) => <option key={option} value={option} />)}
            </datalist>
          </div>
          <LanguageField
            onChange={(value) => updateField('languages', value)}
            value={profile.languages}
          />
          <div className="profile-field profile-field-wide">
            <label htmlFor="profile-interests">Interests</label>
            <input
              id="profile-interests"
              maxLength={400}
              onChange={(event) => updateField('interests', event.currentTarget.value)}
              value={profile.interests}
            />
          </div>
          <div className="profile-field profile-field-wide">
            <label htmlFor="profile-bio">A little about you</label>
            <textarea
              id="profile-bio"
              maxLength={600}
              onChange={(event) => updateField('bio', event.currentTarget.value)}
              value={profile.bio}
            />
          </div>
          <div className="profile-save-row">
            {error && <p className="auth-error" role="alert">{error}</p>}
            {notice && <p className="auth-notice" role="status">{notice}</p>}
            <button className="button button-primary" disabled={isSaving} type="submit">
              {isSaving ? 'Saving…' : 'Save private draft'}
            </button>
          </div>
        </form>

        <section className="discovery-settings-section">
          <p className="auth-eyebrow">Visibility controls</p>
          <h2>Choose whether members can discover you</h2>
          <p className="member-intro">
            When enabled, signed-in members can see your name, location, education, profession, languages, interests, and bio.
            Your email address and partner preferences are never included. This does not make your profile public on the internet.
          </p>
          <form className="profile-form discovery-setting-form" onSubmit={handleSaveDiscoverability}>
            <label className="discoverability-option" htmlFor="discoverability-enabled">
              <input
                checked={isDiscoverable}
                id="discoverability-enabled"
                onChange={(event) => setIsDiscoverable(event.currentTarget.checked)}
                type="checkbox"
              />
              <span>
                <strong>Let signed-in members discover my profile</strong>
                <small>You can turn discovery off at any time.</small>
              </span>
            </label>
            <div className="profile-save-row">
              {discoverabilityError && <p className="auth-error" role="alert">{discoverabilityError}</p>}
              {discoverabilityNotice && <p className="auth-notice" role="status">{discoverabilityNotice}</p>}
              <button
                className="button button-primary"
                disabled={isSavingDiscoverability}
                type="submit"
              >
                {isSavingDiscoverability ? 'Saving…' : 'Save discovery setting'}
              </button>
            </div>
          </form>
        </section>

        <section className="preferences-section">
          <p className="auth-eyebrow">Your preferences</p>
          <h2>Who would you like to meet?</h2>
          <p className="member-intro">
            These choices are private and are not used to search or show profiles yet.
          </p>
          <form className="profile-form" onSubmit={handleSavePreferences}>
            <div className="profile-field">
              <label htmlFor="preferences-age-min">Minimum age</label>
              <div className="age-range-controls">
                <input
                  aria-label="Minimum age slider"
                  max={100}
                  min={18}
                  onChange={(event) => updatePreferenceField('ageMin', event.currentTarget.value)}
                  type="range"
                  value={preferences.ageMin}
                />
                <input
                  id="preferences-age-min"
                  max={100}
                  min={18}
                  onChange={(event) => updatePreferenceField('ageMin', event.currentTarget.value)}
                  required
                  type="number"
                  value={preferences.ageMin}
                />
              </div>
            </div>
            <div className="profile-field">
              <label htmlFor="preferences-age-max">Maximum age</label>
              <div className="age-range-controls">
                <input
                  aria-label="Maximum age slider"
                  max={100}
                  min={18}
                  onChange={(event) => updatePreferenceField('ageMax', event.currentTarget.value)}
                  type="range"
                  value={preferences.ageMax}
                />
                <input
                  id="preferences-age-max"
                  max={100}
                  min={18}
                  onChange={(event) => updatePreferenceField('ageMax', event.currentTarget.value)}
                  required
                  type="number"
                  value={preferences.ageMax}
                />
              </div>
            </div>
            <div className="profile-field profile-field-wide">
              <label htmlFor="preferences-locations">Preferred locations</label>
              <input
                id="preferences-locations"
                maxLength={250}
                onChange={(event) => updatePreferenceField('locations', event.currentTarget.value)}
                placeholder="Cities, states, or regions"
                value={preferences.locations}
              />
            </div>
            <div className="profile-field">
              <label htmlFor="preferences-education">Education preference</label>
              <input
                id="preferences-education"
                maxLength={160}
                onChange={(event) => updatePreferenceField('education', event.currentTarget.value)}
                value={preferences.education}
              />
            </div>
            <div className="profile-field">
              <label htmlFor="preferences-lifestyle">Lifestyle preference</label>
              <input
                id="preferences-lifestyle"
                maxLength={250}
                onChange={(event) => updatePreferenceField('lifestyle', event.currentTarget.value)}
                value={preferences.lifestyle}
              />
            </div>
            <div className="profile-save-row">
              {preferencesError && <p className="auth-error" role="alert">{preferencesError}</p>}
              {preferencesNotice && <p className="auth-notice" role="status">{preferencesNotice}</p>}
              <button className="button button-primary" disabled={isSavingPreferences} type="submit">
                {isSavingPreferences ? 'Saving…' : 'Save private preferences'}
              </button>
            </div>
          </form>
        </section>

        <section className="delete-account-section">
          <div>
            <h2>Delete this development account</h2>
            <p>This removes your account, profile, preferences, discovery setting, and sessions from the local database.</p>
          </div>
          <button
            className="button button-danger"
            disabled={isDeleting}
            onClick={handleDeleteAccount}
            type="button"
          >
            {isDeleting ? 'Deleting…' : 'Delete account'}
          </button>
        </section>
      </section>
    </main>
  )
}
