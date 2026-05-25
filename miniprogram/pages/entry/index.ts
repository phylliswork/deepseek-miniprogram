/**
 * Entry Page — Bootstrap: check token → login or chat
 */

Page({
  data: {},

  onLoad(): void {
    this.bootstrap()
  },

  onShow(): void {
    // Also re-check when returning from background
    this.bootstrap()
  },

  private async bootstrap(): Promise<void> {
    const token = wx.getStorageSync('token')
    if (!token) {
      // Not logged in → go to login page
      wx.redirectTo({ url: '/pages/login/index' })
      return
    }

    // Logged in → go to chat page
    wx.redirectTo({ url: '/pages/chat/index' })
  },
})
