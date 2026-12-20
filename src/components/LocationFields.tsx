import { useEffect, useMemo, useState } from 'react'
import { usStates } from '../data/profileOptions.ts'

interface StatePlaces {
  code: string
  state: string
  places: string[]
}

interface LocationFieldsProps {
  city: string
  state: string
  onCityChange: (city: string) => void
  onStateChange: (state: string) => void
  required?: boolean
}

export function LocationFields({
  city,
  state,
  onCityChange,
  onStateChange,
  required = false,
}: LocationFieldsProps) {
  const [placeData, setPlaceData] = useState<StatePlaces[]>([])
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let active = true

    fetch('/data/us-places.json')
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`US place data request failed with HTTP ${response.status}`)
        }
        return (await response.json()) as StatePlaces[]
      })
      .then((placeData) => {
        if (active) {
          setPlaceData(placeData)
        }
      })
      .catch((error: unknown) => {
        console.error('Unable to load US Census place options', error)
        if (active) {
          setLoadError('City suggestions are unavailable. You can still enter your city manually.')
        }
      })

    return () => {
      active = false
    }
  }, [])

  const statePlaces = placeData.find((item) => item.state === state)
  const citySuggestions = useMemo(() => {
    const search = city.trim().toLocaleLowerCase()
    if (!search || !statePlaces) {
      return []
    }
    return statePlaces.places
      .filter((place) => place.toLocaleLowerCase().includes(search))
      .slice(0, 20)
  }, [city, statePlaces])

  return (
    <>
      <div className="profile-field">
        <label htmlFor="profile-state">State</label>
        <select
          autoComplete="address-level1"
          id="profile-state"
          onChange={(event) => {
            onStateChange(event.currentTarget.value)
            onCityChange('')
          }}
          required={required}
          value={state}
        >
          <option value="">Select a state</option>
          {usStates.map((stateName) => <option key={stateName} value={stateName}>{stateName}</option>)}
        </select>
      </div>
      <div className="profile-field">
        <label htmlFor="profile-city">City or Census-designated place</label>
        <input
          autoComplete="address-level2"
          disabled={!state}
          id="profile-city"
          list="profile-city-options"
          maxLength={100}
          onChange={(event) => onCityChange(event.currentTarget.value)}
          placeholder={state ? 'Search or enter a city' : 'Choose a state first'}
          required={required}
          value={city}
        />
        <datalist id="profile-city-options">
          {citySuggestions.map((place) => <option key={place} value={place} />)}
        </datalist>
        {loadError && <p className="auth-hint" role="status">{loadError}</p>}
      </div>
    </>
  )
}
