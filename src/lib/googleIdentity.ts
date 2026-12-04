const GOOGLE_IDENTITY_SCRIPT_URL = 'https://accounts.google.com/gsi/client'

export const GOOGLE_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ''

interface GoogleCredentialResponse {
  credential: string
}

interface GoogleButtonOptions {
  type: 'standard'
  theme: 'outline'
  size: 'large'
  text: 'signin_with'
  shape: 'rectangular'
  width: number
  locale: string
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string
    callback: (response: GoogleCredentialResponse) => void
    auto_select: boolean
  }) => void
  renderButton: (parent: HTMLElement, options: GoogleButtonOptions) => void
  disableAutoSelect: () => void
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleAccountsId } }
  }
}

let scriptLoading: Promise<GoogleAccountsId> | null = null

export function loadGoogleIdentity(): Promise<GoogleAccountsId> {
  if (window.google) return Promise.resolve(window.google.accounts.id)
  if (scriptLoading) return scriptLoading

  scriptLoading = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GOOGLE_IDENTITY_SCRIPT_URL
    script.async = true
    script.onload = () => {
      if (window.google) resolve(window.google.accounts.id)
      else reject(new Error('Google のスクリプトを読み込めませんでした。'))
    }
    script.onerror = () => {
      scriptLoading = null
      reject(new Error('Google のスクリプトを読み込めませんでした。'))
    }
    document.head.appendChild(script)
  })
  return scriptLoading
}

// スクリプトを読み込んでいない画面（ログイン画面を開かずにログアウトした）では何もしない
export function disableGoogleAutoSelect(): void {
  window.google?.accounts.id.disableAutoSelect()
}
