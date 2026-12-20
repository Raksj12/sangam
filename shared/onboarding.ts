export const onboardingQuestions = [
  { id: 'good-weekend', prompt: 'What does a great weekend look like for you?' },
  { id: 'meaningful-tradition', prompt: 'What tradition or ritual is meaningful to you?' },
  { id: 'home-life', prompt: 'What kind of home life would you hope to build?' },
  { id: 'communication', prompt: 'What helps you feel understood when getting to know someone?' },
  { id: 'shared-time', prompt: 'What is something you enjoy sharing with someone close to you?' },
  { id: 'future-goal', prompt: 'What is a goal you are excited to work toward?' },
  { id: 'learning', prompt: 'What is something new you would like to learn or experience?' },
  { id: 'family-values', prompt: 'What values would you like to bring into a future family?' },
  { id: 'meaningful-place', prompt: 'What place feels especially meaningful to you, and why?' },
  { id: 'everyday-joy', prompt: 'What small thing reliably brings you joy?' },
  { id: 'support', prompt: 'What does support look like to you in a relationship?' },
  { id: 'growth', prompt: 'How do you like to grow together with someone?' },
] as const

export type OnboardingQuestionId = (typeof onboardingQuestions)[number]['id']
