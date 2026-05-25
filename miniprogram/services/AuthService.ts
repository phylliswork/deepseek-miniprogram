/**
 * AuthService — WeChat login & token management
 */

import { createLogger } from './Logger'
import { http } from './HttpService'
import { TOKEN_STORAGE_KEY, REFRESH_TOKEN_STORAGE_KEY } from '../utils/constants'
import type { LoginResponse } from '../types/api'

const logger = createLogger('AuthService')

class AuthService {
  /** Perform WeChat silent login flow */
  async login(): Promise<LoginResponse> {
    return new Promise((resolve, reject) => {
      wx.login({
        success: async (loginRes) => {
          if (!loginRes.code) {
            reject(new Error('wx.login failed: no code'))
            return
          }
          logger.info('wx.login got code, calling backend...')

          try {
            const response = await http.post<LoginResponse>('/auth/mp-login', {
              code: loginRes.code,
            })
            logger.info('Login successful')
            this.storeTokens(response.accessToken, response.refreshToken)
            resolve(response)
          } catch (err) {
            logger.error('Backend login failed:', err)
            reject(err)
          }
        },
        fail: (err) => {
          logger.error('wx.login failed:', err.errMsg)
          reject(new Error(err.errMsg))
        },
      })
    })
  }

  /** Refresh access token */
  async refreshToken(): Promise<LoginResponse> {
    const storedRefreshToken = wx.getStorageSync(REFRESH_TOKEN_STORAGE_KEY)
    if (!storedRefreshToken) {
      throw new Error('No refresh token available')
    }

    logger.info('Refreshing token...')
    const response = await http.post<LoginResponse>('/auth/refresh', {
      refreshToken: storedRefreshToken,
    })
    this.storeTokens(response.accessToken, response.refreshToken)
    logger.info('Token refreshed successfully')
    return response
  }

  /** Store tokens in local storage */
  storeTokens(accessToken: string, refreshToken: string): void {
    wx.setStorageSync(TOKEN_STORAGE_KEY, accessToken)
    wx.setStorageSync(REFRESH_TOKEN_STORAGE_KEY, refreshToken)
  }

  /** Clear all authentication data */
  logout(): void {
    wx.removeStorageSync(TOKEN_STORAGE_KEY)
    wx.removeStorageSync(REFRESH_TOKEN_STORAGE_KEY)
    logger.info('Logout: cleared auth data')
  }

  /** Check if user has a valid token */
  isLoggedIn(): boolean {
    return !!wx.getStorageSync(TOKEN_STORAGE_KEY)
  }
}

export const authService = new AuthService()
export default AuthService
