/**
 * Login Page — WeChat login flow with agreement acceptance
 */

import { authService } from '../../services/AuthService'

Page({
  data: {
    agreed: false,
    loading: false,
  },

  toggleAgree(): void {
    this.setData({ agreed: !this.data.agreed })
  },

  onLogin(): void {
    if (!this.data.agreed) {
      wx.showToast({ title: '请先同意用户协议', icon: 'none' })
      return
    }

    this.setData({ loading: true })

    authService
      .login()
      .then(() => {
        wx.switchTab({ url: '/pages/chat/index' })
      })
      .catch((err: unknown) => {
        console.error('[Login] failed:', err)
        const msg = err instanceof Error ? err.message : '登录失败，请重试'
        wx.showToast({ title: msg, icon: 'error' })
        this.setData({ loading: false })
      })
  },

  onOpenUserAgreement(): void {
    wx.navigateTo({ url: '/packages/account/pages/agreement/user-agreement' })
  },

  onOpenPrivacyPolicy(): void {
    wx.navigateTo({ url: '/packages/account/pages/agreement/privacy-policy' })
  },
})
