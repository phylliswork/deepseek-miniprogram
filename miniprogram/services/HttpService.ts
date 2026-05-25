/**
 * HttpService — wx.request wrapper with Bearer auth & error mapping
 */

import { createLogger } from './Logger'
import { BACKEND_BASE_URL, REQUEST_TIMEOUT } from '../utils/constants'
import type { ApiResponse } from '../types/api'

const logger = createLogger('HttpService')

class HttpService {
  private baseURL: string

  constructor(baseURL?: string) {
    this.baseURL = baseURL ?? BACKEND_BASE_URL
  }

  /** Get current token from storage */
  private getToken(): string | null {
    return wx.getStorageSync('token') ?? null
  }

  /** Build full URL */
  private buildUrl(path: string): string {
    return `${this.baseURL}${path.startsWith('/') ? path : `/${path}`}`
  }

  /** Generic GET request */
  async get<T>(path: string, params?: Record<string, string>): Promise<T> {
    const url = params
      ? `${this.buildUrl(path)}?${new URLSearchParams(params).toString()}`
      : this.buildUrl(path)
    return this.request<T>({ url, method: 'GET' })
  }

  /** Generic POST request */
  async post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>({
      url: this.buildUrl(path),
      method: 'POST',
      data: body,
    })
  }

  /** Generic PATCH request */
  async patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>({
      url: this.buildUrl(path),
      method: 'PATCH',
      data: body,
    })
  }

  /** Generic DELETE request */
  async delete<T>(path: string): Promise<T> {
    return this.request<T>({
      url: this.buildUrl(path),
      method: 'DELETE',
    })
  }

  /** Internal request dispatcher */
  private request<T>(options: {
    url: string
    method: string
    data?: unknown
    header?: Record<string, string>
  }): Promise<T> {
    return new Promise((resolve, reject) => {
      const header: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(options.header ?? {}),
      }

      const token = this.getToken()
      if (token) {
        header['Authorization'] = `Bearer ${token}`
      }

      logger.debug('HTTP', options.method, options.url)

      wx.request({
        url: options.url,
        method: options.method as WechatMiniprogram.RequestMethod,
        header,
        data: options.data,
        timeout: REQUEST_TIMEOUT,
        success: (res) => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(res.data as T)
          } else if (res.statusCode === 401) {
            logger.warn('UNAUTHORIZED', res.statusCode)
            this.handleUnauthorized().then(() => {
              reject(new Error('UNAUTHORIZED'))
            })
          } else {
            const apiResp = res.data as ApiResponse<unknown>
            reject(new HttpError(apiResp?.code ?? -1, apiResp?.message ?? res.errMsg, res.statusCode))
          }
        },
        fail: (err) => {
          logger.error('NETWORK_ERROR', err.errMsg)
          reject(new NetworkError(err.errMsg))
        },
      })
    })
  }

  /** Attempt to refresh token on 401; redirect to login on failure */
  private handleUnauthorized(): Promise<void> {
    return new Promise((resolve) => {
      const refreshToken = wx.getStorageSync('refreshToken')
      if (!refreshToken) {
        // No refresh token → force login
        this.clearAuthAndNavigate()
        resolve()
        return
      }

      // TODO: Call /auth/refresh API
      logger.info('Attempting token refresh...')

      // Fallback: clear and navigate to login
      this.clearAuthAndNavigate()
      resolve()
    })
  }

  private clearAuthAndNavigate(): void {
    wx.removeStorageSync('token')
    wx.removeStorageSync('refreshToken')
    // Navigate away later when caller handles it
  }
}

/** Standard HTTP error */
export class HttpError extends Error {
  code: number
  statusCode: number

  constructor(code: number, message: string, statusCode: number) {
    super(message)
    this.name = 'HttpError'
    this.code = code
    this.statusCode = statusCode
  }
}

/** Network-level error */
export class NetworkError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'NetworkError'
  }
}

export const http = new HttpService()
export default HttpService
