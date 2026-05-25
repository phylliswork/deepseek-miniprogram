/**
 * Settings Page — Version, legal links, cache, logout
 */

import { APP_VERSION } from '../../../../utils/constants'
import { authService } from '../../../../services/AuthService'

Page({
  data: {
    version: `v${APP_VERSION}`,
    cacheSize: '0 KB',
  },

  onAbout(): void {
    wx.showModal({
      title: 'AI 对话助手',
      content: `版本 ${APP_VERSION}\n© 2026 DeepSeek Mini Program`,
    })
  },

  onOpenUserAgreement(): void {
    wx.navigateTo({ url: '/packages/account/pages/agreement/user-agreement' })
  },

  onOpenPrivacyPolicy(): void {
    wx.navigateTo({ url: '/packages/account/pages/agreement/privacy-policy' })
  },

  onOpenAiNotice(): void {
    wx.navigateTo({ url: '/packages/account/pages/agreement/ai-notice' })
  },

  onClearCache(): void {
    wx.showModal({
      title: '清理缓存',
      content: '确定要清理本地缓存数据吗？（不影响账户信息）',
      success: (res) => {
        if (res.confirm) {
          wx.clearStorageSync()
          // Only keep token & refresh token
          const token = wx.getStorageSync('token')
          const refreshToken = wx.getStorageSync('refreshToken')
          wx.clearStorageSync()
          if (token) wx.setStorageSync('token', token)
          if (refreshToken) wx.setStorageSync('refreshToken', refreshToken)
          wx.showToast({ title: '已清理', icon: 'success' })
          this.setData({ cacheSize: '0 KB' })
        }
      },
    })
  },

  onContactSupport(): void {
    // Open WeChat customer service
    wx.openCustomerServiceChat({
      extInfo: [{ usrMsg: '你好，我需要帮助' }],
      success: () => {},
      fail: () => {
        wx.showToast({ title: '客服不可用', icon: 'none' })
      },
    })
  },

  onLogout(): void {
    wx.showModal({
      title: '确认退出',
      content: '退出后本地数据将被清除，确定退出？',
      success: (res) => {
        if (res.confirm) {
          authService.logout()
          wx.reLaunch({ url: '/pages/entry/index' })
        }
      },
    })
  },
})
