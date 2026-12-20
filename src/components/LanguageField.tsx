import { useEffect, useMemo, useState } from 'react'

interface LanguageFieldProps {
  value: string
  onChange: (value: string) => void
}

function parseLanguages(value: string): string[] {
  if (!value.trim()) {
    return []
  }
  return (value.includes(';') ? value.split(';') : value.split(','))
    .map((language) => language.trim())
    .filter(Boolean)
}

export function LanguageField({ value, onChange }: LanguageFieldProps) {
  const [catalog, setCatalog] = useState<string[]>([])
  const [languageInput, setLanguageInput] = useState('')
  const [loadError, setLoadError] = useState('')
  const [limitError, setLimitError] = useState('')
  const selectedLanguages = parseLanguages(value)

  useEffect(() => {
    let active = true

    fetch('/data/languages.json')
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Language data request failed with HTTP ${response.status}`)
        }
        return (await response.json()) as string[]
      })
      .then((languages) => {
        if (active) {
          setCatalog(languages)
        }
      })
      .catch((error: unknown) => {
        console.error('Unable to load ISO 639-3 language options', error)
        if (active) {
          setLoadError('Language suggestions are unavailable. You can still enter a language manually.')
        }
      })

    return () => {
      active = false
    }
  }, [])

  const suggestions = useMemo(() => {
    const search = languageInput.trim().toLocaleLowerCase()
    if (!search) {
      return []
    }
    return catalog
      .filter((language) =>
        language.toLocaleLowerCase().includes(search) &&
        !selectedLanguages.some((selected) => selected.toLocaleLowerCase() === language.toLocaleLowerCase()),
      )
      .slice(0, 20)
  }, [catalog, languageInput, selectedLanguages])

  function addLanguage() {
    const nextLanguage = languageInput.trim()
    if (
      !nextLanguage ||
      selectedLanguages.some((language) => language.toLocaleLowerCase() === nextLanguage.toLocaleLowerCase())
    ) {
      return
    }
    const updatedLanguages = [...selectedLanguages, nextLanguage]
    if (updatedLanguages.join('; ').length > 200) {
      setLimitError('You can add languages up to a total of 200 characters.')
      return
    }
    setLimitError('')
    onChange(updatedLanguages.join('; '))
    setLanguageInput('')
  }

  function removeLanguage(languageToRemove: string) {
    setLimitError('')
    onChange(selectedLanguages.filter((language) => language !== languageToRemove).join('; '))
  }

  return (
    <div className="profile-field profile-field-wide">
      <label htmlFor="profile-languages">Languages</label>
      <div className="language-add-row">
        <input
          autoComplete="off"
          id="profile-languages"
          list="profile-language-options"
          maxLength={120}
          onChange={(event) => setLanguageInput(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              addLanguage()
            }
          }}
          placeholder="Search or enter a language"
          value={languageInput}
        />
        <datalist id="profile-language-options">
          {suggestions.map((language) => <option key={language} value={language} />)}
        </datalist>
        <button className="button button-outline button-small" onClick={addLanguage} type="button">
          Add
        </button>
      </div>
      {selectedLanguages.length > 0 && (
        <ul className="language-chip-list" aria-label="Selected languages">
          {selectedLanguages.map((language) => (
            <li key={language}>
              <span>{language}</span>
              <button
                aria-label={`Remove ${language}`}
                onClick={() => removeLanguage(language)}
                type="button"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {loadError && <p className="auth-hint" role="status">{loadError}</p>}
      {limitError && <p className="auth-error" role="alert">{limitError}</p>}
    </div>
  )
}
