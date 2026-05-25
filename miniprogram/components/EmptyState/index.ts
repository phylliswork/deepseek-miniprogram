/**
 * EmptyState Component — Welcome screen with slogan and quick suggestions
 */

Component({
  properties: {
    slogan: { type: String, value: '你的 AI 智能伙伴' },
    suggestions: {
      type: Array,
      value: [
        { label: '写一首诗', query: '请写一首关于春天的诗' },
        { label: '代码调试', query: '帮我检查这段代码有没有bug：\nfunction add(a, b) { return a - b; }' },
        { label: '文案创作', query: '帮我写一段产品发布会的开场白' },
        { label: '翻译', query: '把这句话翻译成英文：技术是为了解决问题，而不是制造复杂性。' },
      ] as Array<{ label: string; query: string }>,
    },
  },

  methods: {
    onSelectSuggestion(e: WechatMiniprogram.TouchEvent): void {
      const { label, query } = (e.currentTarget.dataset as unknown as { label: string; query: string })
      this.triggerEvent('select:suggestion', { label, query })
    },
  },
})
