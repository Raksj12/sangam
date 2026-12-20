import type { MembershipPlan } from '../../shared/api.ts'

export const membershipPlans = [
  {
    id: 'free',
    name: 'Free',
    description: 'A simple way to get started.',
    features: [
      'Create your member profile',
      'Explore a limited number of profiles',
      'Receive basic interest notifications',
    ],
    featured: false,
    actionLabel: 'Explore the plan',
  },
  {
    id: 'premium',
    name: 'Premium',
    description: 'More ways to find a meaningful connection.',
    features: [
      'Expanded search filters',
      'More profile views',
      'Additional ways to communicate',
    ],
    featured: true,
    actionLabel: 'Explore the plan',
  },
  {
    id: 'assisted',
    name: 'Assisted',
    description: 'A more personal introduction experience.',
    features: [
      'Optional human-assisted introductions',
      'Personalized support',
      'Available by request',
    ],
    featured: false,
    actionLabel: 'Learn about support',
  },
] satisfies MembershipPlan[]
