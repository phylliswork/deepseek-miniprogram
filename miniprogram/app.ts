// miniprogram/app.ts
import { createStore } from './stores'

App<{ $store: ReturnType<typeof createStore> }>({
  globalData: {
    // Placeholder — set in createStore
    $store: null as any,
  },

  onLaunch() {
    const $store = createStore(this.globalData)
    this.globalData.$store = $store

    // Check login status
    const token = wx.getStorageSync('token')
    if (!token) {
      // Will redirect at entry page
    }
  },
})
