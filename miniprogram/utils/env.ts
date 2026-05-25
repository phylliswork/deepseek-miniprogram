/** Environment detection for dev/prod */

const ENV_MAP: Record<string, string> = {
  'wx://env-version': 'miniprogram',
}

let customEnv = ''
try {
  customEnv = wx.getSystemInfoSync().environmentVersion || ''
} catch (_e) {
  // ignore
}

/** Whether we are running in the development environment */
export const isDev: boolean =
  typeof __DEV__ !== 'undefined' ? !!__DEV__ : /test|dev|experimental/i.test(customEnv)

/** Current environment tag for display/logging */
export const envTag: string = isDev ? '[DEV]' : '[PROD]'

/** Build a full API base URL, honouring an optional override env var */
export function getApiBaseUrl(): string {
  if (isDev) {
    return wx.getSystemInfoSync().environmentId
      ? `https://${wx.getSystemInfoSync().environmentId}.example.com`
      : 'https://api-dev.example.com'
  }
  return 'https://api.example.com' // TODO: replace
}

/** Build a full WebSocket URL, honouring optional env params */
export function getWsBaseUrl(): string {
  if (isDev) {
    return 'wss://ws-dev.example.com' // TODO: replace
  }
  return 'wss://api.example.com' // TODO: replace
}
