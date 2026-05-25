/**
 * AI 对话助手 — Web 模拟器交互逻辑
 * 模拟微信小程序的完整交互体验
 */

// ========================================
// 状态管理
// ========================================
const state = {
  currentPage: 'emptyStatePage', // emptyStatePage | chatPage | loginPage
  isLoggedIn: true, // 演示默认登录
  conversations: [
    { id: '1', title: '帮我写一首春天的诗', time: '2 分钟前' },
    { id: '2', title: '量子计算的基本原理', time: '1 小时前' },
    { id: '3', title: '推荐几部科幻电影', time: '昨天' }
  ],
  currentConversation: null,
  messages: [],
  isStreaming: false,
  thinkingEnabled: false
};

// ========================================
// DOM 元素引用
// ========================================
const dom = {
  // Pages
  emptyStatePage: document.getElementById('emptyStatePage'),
  chatPage: document.getElementById('chatPage'),
  loginPage: document.getElementById('loginPage'),
  
  // Chat UI
  messagesContainer: document.getElementById('messagesContainer'),
  userInput: document.getElementById('userInput'),
  sendBtn: document.getElementById('sendBtn'),
  charCount: document.getElementById('charCount'),
  thinkingSwitch: document.getElementById('thinkingSwitch'),
  
  // Sidebar
  toggleSidebar: document.getElementById('toggleSidebar'),
  sidebar: document.getElementById('sidebar'),
  sidebarOverlay: document.getElementById('sidebarOverlay'),
  newChatBtn: document.getElementById('newChatBtn'),
  conversationList: document.getElementById('conversationList'),
  goHomeBtn: document.getElementById('goHomeBtn'),
  
  // Login
  agreementCheck: document.getElementById('agreementCheck'),
  loginBtn: document.getElementById('loginBtn')
};

// ========================================
// 页面切换
// ========================================
function switchPage(pageName) {
  // Hide all pages
  document.querySelectorAll('.page').forEach(page => {
    page.classList.remove('active');
  });
  
  // Show target page
  const targetPage = dom[pageName];
  if (targetPage) {
    targetPage.classList.add('active');
    state.currentPage = pageName;
  }
}

// ========================================
// 消息处理
// ========================================
function addMessage(role, content, options = {}) {
  const messageEl = document.createElement('div');
  messageEl.className = `message ${role}`;
  
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  
  if (role === 'user') {
    bubble.textContent = content;
  } else if (role === 'ai') {
    if (options.thinking) {
      // 思考块
      const thinkingBlock = document.createElement('div');
      thinkingBlock.className = 'thinking-block';
      thinkingBlock.innerHTML = `
        <div class="thinking-header">
          🧠 思考中...
        </div>
        <div class="thinking-body">${content}</div>
      `;
      
      thinkingBlock.addEventListener('click', () => {
        thinkingBlock.querySelector('.thinking-header').innerHTML = 
          thinkingBlock.querySelector('.thinking-header').innerHTML.includes('完成')
            ? '🧠 思考中...'
            : '✅ 已进行 5 步思考 · 点击收起';
        thinkingBlock.querySelector('.thinking-body').classList.toggle('expanded');
      });
      
      bubble.appendChild(thinkingBlock);
      
      // 正文内容（如果有）
      if (options.content) {
        const contentDiv = document.createElement('div');
        contentDiv.className = 'ai-content';
        contentDiv.innerHTML = formatMarkdown(options.content);
        bubble.appendChild(contentDiv);
      }
    } else {
      bubble.innerHTML = formatMarkdown(content);
    }
    
    // 添加操作栏
    if (!options.streaming && !options.typing) {
      const actions = document.createElement('div');
      actions.className = 'answer-actions';
      actions.innerHTML = `
        <button class="action-btn" onclick="copyMessage(this)">📋 复制</button>
        <button class="action-btn" onclick="regenerate()">🔄 重新生成</button>
      `;
      bubble.appendChild(actions);
    }
  }
  
  messageEl.appendChild(bubble);
  dom.messagesContainer.appendChild(messageEl);
  
  // 滚动到底部
  scrollToBottom();
  
  return messageEl;
}

function scrollToBottom() {
  setTimeout(() => {
    dom.messagesContainer.scrollTop = dom.messagesContainer.scrollHeight;
  }, 50);
}

function formatMarkdown(text) {
  // 简单的 Markdown → HTML 转换
  let html = text
    .replace(/```(\w+)?\n([\s\S]*?)```/g, '<pre><code>$2</code></pre>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br>');
  
  return html;
}

// ========================================
// 流式打字动画模拟
// ========================================
async function simulateStreaming(userInput) {
  state.isStreaming = true;
  updateSendButton(true);
  
  // 显示 typing indicator
  const typingMsg = addMessage('ai', '', { streaming: true, typing: true });
  const bubble = typingMsg.querySelector('.bubble');
  bubble.innerHTML = `
    <div class="typing-indicator">
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
    </div>
  `;
  
  // 等待片刻开始回复
  await delay(800);
  
  // 移除 typing indicator
  bubble.innerHTML = '';
  
  // 模拟 AI 回复文本（根据输入生成不同回复）
  let aiResponse = '';
  let thinkingText = '';
  
  if (state.thinkingEnabled || Math.random() > 0.5) {
    // 深度思考模式
    thinkingText = getThinkingSnippet(userInput);
    
    const thinkingBlock = document.createElement('div');
    thinkingBlock.className = 'thinking-block';
    thinkingBlock.innerHTML = `
      <div class="thinking-header">🧠 思考中...</div>
      <div class="thinking-body expanded">${thinkingText}</div>
    `;
    
    thinkingBlock.addEventListener('click', () => {
      thinkingBlock.querySelector('.thinking-header').innerHTML = 
        thinkingBlock.querySelector('.thinking-header').innerHTML.includes('完成')
          ? '🧠 思考中...'
          : '✅ 已进行 5 步思考 · 点击收起';
      thinkingBlock.querySelector('.thinking-body').classList.toggle('expanded');
    });
    
    bubble.appendChild(thinkingBlock);
    scrollToBottom();
    
    await delay(1500);
  }
  
  // 生成回复内容
  if (userInput.includes('春')) {
    aiResponse = generatePoemResponse();
  } else if (userInput.includes('量子')) {
    aiResponse = generateQuantumResponse();
  } else if (userInput.includes('科幻') || userInput.includes('电影')) {
    aiResponse = generateMovieResponse();
  } else {
    aiResponse = generateGeneralResponse(userInput);
  }
  
  // 逐字输出
  for (let i = 0; i < aiResponse.length; i += 2) {
    await delay(30 + Math.random() * 40);
    bubble.innerHTML = formatMarkdown(aiResponse.slice(0, i + 2));
    scrollToBottom();
  }
  
  // 完成
  state.isStreaming = false;
  updateSendButton(false);
  
  // 替换为完整消息（带操作按钮）
  const lastBubble = bubble;
  lastBubble.innerHTML = formatMarkdown(aiResponse);
  
  const actions = document.createElement('div');
  actions.className = 'answer-actions';
  actions.innerHTML = `
    <button class="action-btn" onclick="copyMessage(this)">📋 复制</button>
    <button class="action-btn" onclick="regenerate()">🔄 重新生成</button>
  `;
  bubble.appendChild(actions);
  
  scrollToBottom();
}

function getThinkingSnippet(input) {
  const snippets = [
    '让我仔细分析一下这个问题...',
    '首先需要理解核心概念，然后逐步推理...',
    '考虑多个角度后，我认为最佳方案是...',
    '通过类比和具体例子来说明...',
    '这是一个复杂的问题，需要综合考虑...'
  ];
  return snippets[Math.floor(Math.random() * snippets.length)];
}

function generatePoemResponse() {
  return `当然！这是一首关于春天的诗：

**《春日随想》**

东风化雨润新芽，
桃李争妍映晚霞。
燕语呢喃寻旧巷，
柳丝轻拂钓渔家。

花开两岸香千里，
草长三江绿一涯。
莫负春光无限好，
且将诗酒伴飞花。

---

这首诗通过描写春风、细雨、花草、燕子等意象，展现了一幅生机盎然的春日画卷。希望你喜欢！🌸`;
}

function generateQuantumResponse() {
  return `**量子计算的基本原理** ⚛️

简单来说，传统计算机使用「比特」（0 或 1），而量子计算机使用「量子比特」（qubit），可以同时处于多种状态的叠加。

### 核心概念

1. **量子叠加**：就像一枚旋转中的硬币，既是正面也是反面
2. **量子纠缠**：两个量子比特无论相距多远都相互关联
3. **量子并行**：可同时探索多个可能性

### 举个例子

想象你在一个巨大的迷宫里找出口：
- 🐢 经典计算机：一次走一条路，试错了再回来
- ⚡ 量子计算机：像分身术一样同时尝试所有路径

这就是为什么量子计算机在特定问题上比经典计算机快得多的原因！`;
}

function generateMovieResponse() {
  return `🎬 **科幻电影推荐清单**

### 硬核科学类
1. **《星际穿越》**(2014) — 黑洞、时空弯曲，硬科学家的浪漫
2. **《降临》**(2016) — 语言如何改变我们对时间的认知
3. **《火星救援》**(2015) — 用科学解决生存问题的爽文

### 哲学思辨类
4. **《银翼杀手 2049》**(2017) — "你被制造出来，还是自然生长？"
5. **《黑客帝国》**(1999) — 什么是真实？虚拟是否也算存在？
6. **《她》**(2013) — 人与 AI 的爱情，探讨意识的本质

### 经典必看
7. **《2001 太空漫游》**(1968) — 影史最伟大的科幻片之一
8. **《少数派报告》**(2002) — 预知犯罪 vs 自由意志

每部都值得反复品味！想看哪类的详细介绍？`;
}

function generateGeneralResponse(input) {
  const responses = [
    `这是一个很好的问题！让我来分析一下：

关于「${input.substring(0, 20)}...」这个话题，我认为有几个关键点值得注意：

• **背景理解** — 首先我们需要明确相关概念
• **多角度分析** — 从不同角度审视会得到不同见解
• **实践建议** — 理论结合实际才能发挥最大价值

如果你需要更具体的解答，可以告诉我你的应用场景哦！`,
    
    `好的，我来帮你看看：

对于「${input.substring(0, 25)}...」这个需求，我有几个思路：

1. **第一步** — 明确目标和约束条件
2. **第二步** — 选择合适的工具和方法
3. **第三步** — 迭代优化直到满意

要不要我详细展开某个部分？`;
  ];
  
  return responses[Math.floor(Math.random() * responses.length)];
}

// ========================================
// 辅助函数
// ========================================
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function updateSendButton(isStreaming) {
  dom.sendBtn.disabled = isStreaming;
  dom.sendBtn.textContent = isStreaming ? '停止' : '发送';
  dom.userInput.disabled = isStreaming;
}

function copyMessage(btn) {
  const bubble = btn.closest('.bubble');
  navigator.clipboard.writeText(bubble.innerText).then(() => {
    const originalText = btn.innerHTML;
    btn.innerHTML = '✅ 已复制';
    setTimeout(() => {
      btn.innerHTML = originalText;
    }, 2000);
  });
}

async function regenerate() {
  if (state.isStreaming) return;
  
  // 移除最后两条消息（用户问题和 AI 回复）
  const messages = dom.messagesContainer.children;
  if (messages.length >= 2) {
    messages[messages.length - 1].remove();
    messages[messages.length - 1].remove();
    
    // 重新获取最后一条用户消息并再次发送
    const lastUserMsg = dom.messagesContainer.lastElementChild;
    if (lastUserMsg) {
      const input = lastUserMsg.querySelector('.bubble').textContent;
      await simulateStreaming(input);
    }
  }
}

// ========================================
// 事件监听
// ========================================
function initEventListeners() {
  // Page navigation
  dom.goHomeBtn?.addEventListener('click', () => switchPage('emptyStatePage'));
  
  // Sidebar toggle
  dom.toggleSidebar?.addEventListener('click', () => {
    dom.sidebar.classList.toggle('active');
    dom.sidebarOverlay.classList.toggle('active');
  });
  
  dom.sidebarOverlay?.addEventListener('click', () => {
    dom.sidebar.classList.remove('active');
    dom.sidebarOverlay.classList.remove('active');
  });
  
  // New chat
  dom.newChatBtn?.addEventListener('click', () => {
    state.messages = [];
    dom.messagesContainer.innerHTML = '';
    dom.userInput.value = '';
    updateCharCount();
    switchPage('chatPage');
  });
  
  // Conversation list selection
  dom.conversationList?.addEventListener('click', (e) => {
    const item = e.target.closest('.conv-item');
    if (!item) return;
    
    // Update active state
    document.querySelectorAll('.conv-item').forEach(i => i.classList.remove('active'));
    item.classList.add('active');
    
    // Load conversation messages (demo purposes)
    const convId = item.dataset.id;
    loadDemoConversation(convId);
    
    // Close sidebar
    dom.sidebar.classList.remove('active');
    dom.sidebarOverlay.classList.remove('active');
    switchPage('chatPage');
  });
  
  // Suggestion chips
  document.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const suggestion = chip.dataset.suggestion;
      dom.userInput.value = suggestion;
      updateCharCount();
      handleSendMessage();
    });
  });
  
  // User input
  dom.userInput?.addEventListener('input', updateCharCount);
  
  dom.userInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  });
  
  dom.sendBtn?.addEventListener('click', handleSendMessage);
  
  // Thinking toggle
  dom.thinkingSwitch?.addEventListener('change', (e) => {
    state.thinkingEnabled = e.target.checked;
  });
  
  // Login agreement checkbox
  dom.agreementCheck?.addEventListener('change', checkAgreement);
  
  dom.loginBtn?.addEventListener('click', handleLogin);
}

function updateCharCount() {
  const count = dom.userInput.value.length;
  dom.charCount.textContent = `${count} / 4000`;
  dom.sendBtn.disabled = count === 0 || state.isStreaming;
}

function checkAgreement() {
  dom.loginBtn.disabled = !dom.agreementCheck.checked;
}

async function handleSendMessage() {
  const input = dom.userInput.value.trim();
  if (!input || state.isStreaming) return;
  
  // Add user message
  addMessage('user', input);
  
  // Clear input
  dom.userInput.value = '';
  updateCharCount();
  
  // Start streaming simulation
  await simulateStreaming(input);
}

async function handleLogin() {
  if (!dom.agreementCheck.checked) return;
  
  // Simulate login
  dom.loginBtn.textContent = '登录中...';
  dom.loginBtn.disabled = true;
  
  await delay(1000);
  
  // Switch to chat page after "login"
  switchPage('chatPage');
  dom.loginBtn.textContent = '微信一键登录';
  dom.loginBtn.disabled = false;
}

function loadDemoConversation(id) {
  // Demo: load some sample messages based on conversation ID
  if (id === '1') {
    addMessage('user', '帮我写一首春天的诗');
    addMessage('ai', generatePoemResponse(), { streaming: false });
  } else if (id === '2') {
    addMessage('user', '量子计算的基本原理是什么？');
    addMessage('ai', generateQuantumResponse(), { streaming: false });
  } else {
    addMessage('user', '推荐几部科幻电影');
    addMessage('ai', generateMovieResponse(), { streaming: false });
  }
}

// ========================================
// 初始化
// ========================================
window.addEventListener('DOMContentLoaded', () => {
  initEventListeners();
  
  // Set initial state
  if (state.isLoggedIn) {
    switchPage('chatPage');
  } else {
    switchPage('loginPage');
  }
  
  // Demo message on start
  if (state.isLoggedIn) {
    addMessage('user', '推荐几部好看的科幻电影');
    addMessage('ai', generateMovieResponse(), { streaming: false });
  }
});
