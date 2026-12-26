export interface TwoFactorChallenge {
  twoFactorRequired: true
  challengeToken: string
  maskedEmail: string
  expiresAt: string
  resendAvailableAt: string
}

export function isTwoFactorChallenge(value: unknown): value is TwoFactorChallenge {
  return typeof value === 'object' && value !== null && (value as { twoFactorRequired?: unknown }).twoFactorRequired === true
}
