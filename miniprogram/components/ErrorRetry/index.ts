/**
 * ErrorRetry Component — Inline error banner with retry button
 */

Component({
  properties: {
    message: { type: String, value: '操作失败，请重试' },
    code: { type: String, value: '' },
  },

  methods: {
    onRetry(): void {
      this.triggerEvent('retry')
    },
  },
})
