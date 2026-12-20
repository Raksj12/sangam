import type { MembershipPlansResponse } from '../../shared/api.ts'

function isMembershipPlansResponse(value: unknown): value is MembershipPlansResponse {
  if (typeof value !== 'object' || value === null || !('plans' in value)) {
    return false
  }

  const plans = value.plans
  return (
    Array.isArray(plans) &&
    plans.every(
      (plan) =>
        typeof plan === 'object' &&
        plan !== null &&
        typeof plan.id === 'string' &&
        typeof plan.name === 'string' &&
        typeof plan.description === 'string' &&
        Array.isArray(plan.features) &&
        plan.features.every((feature: unknown) => typeof feature === 'string') &&
        typeof plan.featured === 'boolean' &&
        typeof plan.actionLabel === 'string',
    )
  )
}

export async function fetchMembershipPlans(): Promise<MembershipPlansResponse> {
  const response = await fetch('/api/membership-plans')
  if (!response.ok) {
    throw new Error(`Membership API returned ${response.status}`)
  }

  const payload: unknown = await response.json()
  if (!isMembershipPlansResponse(payload)) {
    throw new Error('Membership API returned an invalid response')
  }

  return payload
}
