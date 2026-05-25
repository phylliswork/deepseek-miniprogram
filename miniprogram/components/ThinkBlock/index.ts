/**
 * ThinkBlock Component — Collapsible reasoning/thinking block
 */

import { markdownService } from '../../services/MarkdownService'

Component({
  properties: {
    text: { type: String, value: '' },
    status: { type: String, value: 'thinking' }, // 'thinking' | 'done'
    stepCount: { type: Number, value: 0 },
    defaultCollapsed: { type: Boolean, value: false },
  },

  data: {
    collapsed: true,
    htmlText: '',
  },

  observers: {
    'text': function (this: any, _val: string) {
      this.setData({ htmlText: markdownService.toHtml(_val) })
    },
  },

  lifetimes: {
    attached(): void {
      // When status changes to done and defaultCollapsed is true, keep collapsed
    },
  },

  methods: {
    onToggle(): void {
      const next = !this.data.collapsed
      this.setData({ collapsed: next })
      this.triggerEvent('toggle', { collapsed: next })
    },
  },
})
