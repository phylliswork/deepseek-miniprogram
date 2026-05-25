/**
 * userStore — User authentication state management
 * Exported as a Behavior for Page/Component mixin.
 */

import { TOKEN_STORAGE_KEY, REFRESH_TOKEN_STORAGE_KEY } from '../utils/constants'
import type { UserState } from '../types/store'

const defaultState: UserState = {
  token: null,
  refreshToken: null,
  profile: null,
  isLoggedIn: false,
  loginPending: false,
}

export function createUserBehavior(): Behavior.BehaviorInstance {
  return Behavior({
    data: { ...defaultState },

    /** Retrieve current user state snapshot */
    getUserState(this: WechatMiniprogram.Page.IPage & ThisTypedBehavior): UserState {
      return { ...this.data } as UserState
    },

    /** Login via WeChat code exchange */
    async login(
      this: WechatMiniprogram.Page.IPage & ThisTypedBehavior,
      code: string,
    ): Promise<void> {
      // Placeholder: replace with real AuthService.login(code) call
      // await AuthService.login(code).then(res => { ... })
      this.setData({ loginPending: true })

      try {
        const response = await new Promise<{ accessToken: string; refreshToken: string }>((resolve, reject) => {
          // TODO: Replace with actual wx.request to /auth/mp-login
          wx.login({
            success: (loginRes) => {
              resolve({
                accessToken: loginRes.code || 'test-token',
                refreshToken: 'test-refresh-token',
              })
            },
            fail: reject,
          })
        })

        wx.setStorageSync(TOKEN_STORAGE_KEY, response.accessToken)
        wx.setStorageSync(REFRESH_TOKEN_STORAGE_KEY, response.refreshToken)

        this.setData({
          token: response.accessToken,
          refreshToken: response.refreshToken,
          isLoggedIn: true,
          loginPending: false,
        })
      } catch (err) {
        console.error('[userStore] login failed:', err)
        this.setData({ loginPending: false })
        throw err
      }
    },

    /** Logout and clear all local data */
    logout(this: WechatMiniprogram.Page.IPage & ThisTypedBehavior): void {
      wx.removeStorageSync(TOKEN_STORAGE_KEY)
      wx.removeStorageSync(REFRESH_TOKEN_STORAGE_KEY)
      this.setData({
        token: null,
        refreshToken: null,
        profile: null,
        isLoggedIn: false,
        loginPending: false,
      })
    },

    /** Refresh access token using stored refresh token */
    async refreshToken(this: WechatMiniprogram.Page.IPage & ThisTypedBehavior): Promise<void> {
      const refreshToken = wx.getStorageSync(REFRESH_TOKEN_STORAGE_KEY)
      if (!refreshToken) {
        this.logout()
        return
      }

      // TODO: Call /auth/refresh API
      // const res = await http.post('/auth/refresh', { refreshToken })

      this.setData({ isLoggedIn: false })
    },

    /** Set user profile info */
    setProfile(
      this: WechatMiniprogram.Page.IPage & ThisTypedBehavior,
      profile: NonNullable<UserState['profile']>,
    ): void {
      this.setData({ profile })
    },
  })
}
