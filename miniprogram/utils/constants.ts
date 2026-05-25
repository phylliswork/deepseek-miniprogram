/** Application-wide constants */

export const APP_NAME = 'AI 对话助手'
export const APP_VERSION = '0.1.0'
export const MAX_MESSAGE_LENGTH = 4000
export const REQUEST_TIMEOUT = 15000
export const WS_MAX_RETRIES = 3
export const RECONNECT_BASE_DELAY = 1000
export const RECONNECT_MAX_DELAY = 10000
export const BACKEND_BASE_URL = 'https://api.example.com' // TODO: replace with real URL
export const BACKEND_WS_URL = 'wss://api.example.com'     // TODO: replace with real URL
export const DEFAULT_MODEL = 'deepseek-chat'
export const PAGE_SIZE = 20
export const REGENERATE_MAX_ATTEMPTS = 3
export const TOKEN_STORAGE_KEY = 'token'
export const REFRESH_TOKEN_STORAGE_KEY = 'refreshToken'
export const THINKING_ENABLED_KEY = 'thinkingEnabled'
