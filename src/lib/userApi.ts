import axios from 'axios'
import { api, tokenStorage } from './api'
import { disableGoogleAutoSelect } from './googleIdentity'
import type { User, GenderValue } from './userTypes'
import { isTwoFactorChallenge, type TwoFactorChallenge } from './twoFactor'

// TODO: httpOnly Cookie 移行時に各関数内の tokenStorage.setXxx() / removeXxx() を削除する。
//   Rails がレスポンスで Set-Cookie するため、フロント側での token 保存・削除は不要になる。

export async function signup(params: {
  name: string
  email: string
  password: string
  birthday?: string
  gender?: GenderValue
  tenantId: string
}): Promise<User> {
  const { tenantId, ...rest } = params
  const res = await api.post<{ token: string; user: User }>('/auth/signup', { ...rest, tenant_id: tenantId })
  tokenStorage.setUser(res.data.token)
  tokenStorage.setUserTenantId(tenantId)
  return res.data.user
}

export async function login(email: string, password: string, tenantId: string): Promise<User | TwoFactorChallenge> {
  const res = await api.post<{ token: string; user: User } | TwoFactorChallenge>('/auth/login', { email, password, tenant_id: tenantId })
  if (isTwoFactorChallenge(res.data)) return res.data
  tokenStorage.setUser(res.data.token)
  tokenStorage.setUserTenantId(tenantId)
  return res.data.user
}

export async function verifyTwoFactor(challengeToken: string, passcode: string, tenantId: string): Promise<User> {
  const res = await api.post<{ token: string; user: User }>('/auth/two_factor/verify', { challenge_token: challengeToken, passcode })
  tokenStorage.setUser(res.data.token)
  tokenStorage.setUserTenantId(tenantId)
  return res.data.user
}

export async function resendTwoFactor(challengeToken: string): Promise<TwoFactorChallenge> {
  const res = await api.post<TwoFactorChallenge>('/auth/two_factor/resend', { challenge_token: challengeToken })
  return res.data
}

export async function loginWithGoogle(credential: string, tenantId: string): Promise<User> {
  const res = await api.post<{ token: string; user: User }>('/auth/google/login', { credential, tenant_id: tenantId })
  tokenStorage.setUser(res.data.token)
  tokenStorage.setUserTenantId(tenantId)
  return res.data.user
}

export async function logout(): Promise<void> {
  await api.delete('/auth/logout').catch(() => {})
  tokenStorage.removeUser()
  disableGoogleAutoSelect()
}

export async function getCurrentUser(): Promise<User | null> {
  const token = tokenStorage.getUser()
  if (!token) return null
  try {
    const res = await api.get<{ user: User }>('/auth/me')
    return res.data.user
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.status === 401) {
      tokenStorage.removeUser()
      return null
    }
    throw err
  }
}
