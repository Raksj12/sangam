export interface PasswordStrength {
  score: number
  label: string
}

export function estimatePasswordStrength(password: string): PasswordStrength {
  if (!password) {
    return { score: 0, label: 'Not entered' }
  }

  const distinctCharacters = new Set(password).size
  const lengthScore =
    password.length >= 20 ? 4 :
    password.length >= 16 ? 3 :
    password.length >= 12 ? 2 :
    password.length >= 8 ? 1 :
    0
  const distinctRatio = distinctCharacters / password.length
  const varietyBonus = distinctCharacters >= Math.min(12, password.length * 0.75) ? 1 : 0
  const repetitionPenalty = distinctRatio < 0.35 ? 2 : distinctRatio < 0.55 ? 1 : 0
  const score = Math.max(0, Math.min(4, lengthScore + varietyBonus - repetitionPenalty))
  const labels = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong']

  return { score, label: labels[score] }
}
