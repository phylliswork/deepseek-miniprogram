# 仿 DeepSeek Chat 微信小程序 — 架构设计文档

> **文档版本：** v0.1  
> **状态：** Draft  
> **最后更新：** 2026-05-25  
> **关联文档：** [PRD_DEEPSEEK_STYLE_MP.md](./PRD_DEEPSEEK_STYLE_MP.md) | [CODE_STANDARDS.md](./CODE_STANDARDS.md)

---

## 目录

1. [系统总览](#1-系统总览)
2. [目录结构与模块边界](#2-目录结构与模块边界)
3. [数据流与组件通信](#3-数据流与组件通信)
4. [WebSocket 流式时序](#4-websocket-流式时序)
5. [会话切换竞态处理](#5-会话切换竞态处理)
6. [分包图与加载策略](#6-分包图与加载策略)
7. [Store 状态流转](#7-store-状态流转)
8. [关键类图](#8-关键类图)

---

## 1. 系统总览

### 1.1 整体架构图

```
┌─────────────────────────────────────────────────────────────┐
│                       微信平台                                │
│                                                             │
│  ┌───────────────────────────────────────────────────────┐  │
│  │                  微信小程序 (Client)                    │  │
│  │                                                       │  │
│  │  ┌──────────────┐    ┌──────────────────────────┐    │  │
│  │  │   Pages      │    │     Components           │    │  │
│  │  │              │    │                          │    │  │
│  │  │ entry/       │    │ Sidebar                   │    │  │
│  │  │ login/       │    │ MessageList               │    │  │
│  │  │ chat/        │    │ Composer                  │    │  │
│  │  │              │    │ ThinkBlock                │    │  │
│  │  │              │    │ AnswerActions             │    │  │
│  │  │              │    │ EmptyState                │    │  │
│  │  └──────┬───────┘    └───────────┬──────────────┘    │  │
│  │         │                        │                    │  │
│  │         ▼                        ▼                    │  │
│  │  ┌──────────────────────────────────────────┐        │  │
│  │  │           Store Layer                     │        │  │
│  │  │                                          │        │  │
│  │  │ userStore ◄──── sessionStore ◄─── streamStore │      │  │
│  │  └──────────────────┬───────────────────────┘        │  │
│  │                     │                                │  │
│  │                     ▼                                │  │
│  │  ┌──────────────────────────────────────────┐        │  │
│  │  │           Service Layer                   │        │  │
│  │  │                                          │        │  │
│  │  │ AuthService ──▶ HttpService              │        │  │
│  │  │ SessionService ──▶ StreamService         │        │  │
│  │  │ MarkdownService                           │        │  │
│  │  └──────────────────┬───────────────────────┘        │  │
│  │                     │                                │  │
│  │                     ▼                                │  │
│  │  ┌──────────────────────────────────────────┐        │  │
│  │  │         Package Split                     │        │  │
│  │  │ 主包: entry + login + chat-shell          │        │  │
│  │  │ chat-core: MessageList, Composer, etc.    │        │  │
│  │  │ account: settings, agreement              │        │  │
│  │  └──────────────────────────────────────────┘        │  │
│  └───────────────────────────────────────────────────────┘  │
│                                                             │
│                      ║ HTTP / WSS                           │
│                                                             │
│  ┌───────────────────────────────────────────────────────┐  │
│  │                   后端服务 (Backend)                    │  │
│  │                                                       │  │
│  │  ┌──────────┐   ┌──────────┐   ┌──────────────────┐  │  │
│  │  │ REST API │   │ WS Gateway│   │ LLM Inference    │  │  │
│  │  │          │   │          │   │                  │  │  │
│  │  │ auth     │   │ stream   │   │ DeepSeek / ...   │  │  │
│  │  │ conv CRUD│   │ abort    │   │ token streaming  │  │  │
│  │  │ messages │   │ reconnect│   │ reasoning flow   │  │  │
│  │  └──────────┘   └──────────┘   └──────────────────┘  │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### 1.2 请求生命周期

```
用户操作
   │
   ▼
Component (UI 事件)
   │ emit event
   ▼
Page (event handler)
   │ calls
   ▼
Service (业务逻辑)
   │ Network call / WS message
   ▼
Network (wx.request / wx.connectSocket)
   │ Response / onMessage
   ▼
Service (parse & normalize)
   │ state change
   ▼
Store (update state)
   │ reactivity
   ▼
Component (rerender)
```

---

## 2. 目录结构与模块边界

### 2.1 完整目录树（含注释）

```
deepseek-miniprogram/
│
├── docs/                              # 📚 本文档、PRD、代码规范
│   ├── PRD_DEEPSEEK_STYLE_MP.md
│   ├── CODE_STANDARDS.md
│   └── ARCHITECTURE.md
│
├── miniprogram/                       # 📱 小程序源码根
│   │
│   ├── app.ts                         # App() 入口：初始化 stores、路由守卫
│   ├── app.json                       # 页面注册、window、subPackages、lazyCodeLoading
│   ├── app.wxss                       # global reset + CSS vars fallback
│   └── sitemap.json
│   │
│   ├── pages/                         # 🔵 主包页面（≤ 2MB total）
│   │   ├── entry/                     # 启动页：判断登录态 → redirect
│   │   │   ├── index.wxml             # 加载指示器
│   │   │   ├── index.wxss
│   │   │   ├── index.ts               # bootstrap logic
│   │   │   └── index.json
│   │   │
│   │   ├── login/                     # 登录页：wx.login + 协议勾选
│   │   │   ├── index.wxml
│   │   │   ├── index.wxss
│   │   │   ├── index.ts
│   │   │   └── index.json
│   │   │
│   │   └── chat/                      # 对话壳层：布局 + store 绑定
│   │       ├── index.wxml             # <Sidebar><MessageList/><Composer/>
│   │       ├── index.wxss
│   │       ├── index.ts               # 薄页面，仅编排
│   │       └── index.json
│   │
│   ├── components/                    # 🧩 全局共享组件（主包）
│   │   ├── Sidebar/                   # 侧栏抽屉
│   │   ├── MessageList/               # 消息列表（滚动锚定）
│   │   ├── Composer/                  # 输入区 + 发送/停止按钮
│   │   ├── ThinkBlock/                # 思考块（折叠/展开）
│   │   ├── AnswerActions/             # 操作栏
│   │   ├── EmptyState/                # 空态欢迎屏
│   │   ├── LoadingSkeleton/           # 骨架屏
│   │   └── ErrorRetry/                # 错误重试条
│   │
│   ├── packages/                      # 📦 分包
│   │   ├── chat-core/                 # 对话核心分包（按需加载）
│   │   │   ├── components/            # 分包专属组件（无复用价值的）
│   │   │   ├── services/              # 分包内 Service
│   │   │   └── utils/
│   │   │
│   │   └── account/                   # 账号合规分包
│   │       ├── pages/                 # 设置、协议、关于
│   │       └── utils/
│   │
│   ├── services/                      # 🔧 无 UI 业务逻辑层
│   │   ├── AuthService.ts             # 登录、Token 刷新、鉴权
│   │   ├── SessionService.ts          # 会话 CRUD、历史分页
│   │   ├── StreamService.ts           # WS 连接、帧解析、重连
│   │   ├── MarkdownService.ts         # Markdown → HTML 转换
│   │   ├── HttpService.ts             # wx.request 封装
│   │   └── Logger.ts                  # 统一日志（dev/prod 开关）
│   │
│   ├── stores/                        # 💾 全局状态
│   │   ├── userStore.ts               # 用户信息、登录态
│   │   ├── sessionStore.ts            # 会话列表、消息列表
│   │   └── streamStore.ts             # 流式状态（idle/streaming/error...）
│   │
│   ├── utils/                         # 🔨 纯函数工具
│   │   ├── constants.ts               # MAX_LENGTH, TIMEOUT 等常量
│   │   ├── validators.ts              # 输入校验
│   │   ├── formatters.ts              # 时间格式化、字数统计
│   │   └── env.ts                     # 环境判断
│   │
│   ├── styles/                        # 🎨 设计 Token 与样式资源
│   │   ├── tokens.wxss                # 所有 Design Tokens
│   │   ├── mixins.wxss                # 可复用 CSS mixin
│   │   └── global.wxss                # Reset + Common class
│   │
│   └── types/                         # 📐 TS 类型定义
│       ├── api.d.ts                   # API 请求/响应类型
│       ├── message.d.ts               # ChatMessage, ChatBlock 等
│       ├── component.d.ts             # Props / Events 类型
│       └── store.d.ts                 # Store State 类型
│
├── test/                              # 🧪 测试文件
│   ├── services/StreamService.test.ts
│   └── services/MarkdownService.test.ts
│
├── .eslintrc.js                       # ESLint 配置
├── .prettierrc                        # Prettier 配置
├── tsconfig.json                      # TypeScript 配置
├── project.config.json                # 微信开发者工具配置
└── README.md                          # 项目说明
```

### 2.2 模块依赖关系

```
dependencies → 指向所依赖的模块

pages/chat
├── → components/Sidebar
├── → components/MessageList
├── → components/Composer
├── → components/ThinkBlock (imported from components/)
├── → components/AnswerActions
├── → components/EmptyState
├── → stores/userStore
├── → stores/sessionStore
└── → stores/streamStore

components/*
├── → stores/* (via Behavior or getApp)
└── → services/* (rarely, only Action-level)

services/*
├── → utils/* (format, validate, constant)
├── → types/* (type imports)
└── no direct dependency on pages/components

stores/*
├── → utils/formatters.ts (时间格式化)
└── → types/store.d.ts

packages/chat-core/
├── ← page/chat (loads on first navigation)
└── → services/StreamService.ts
```

**禁止依赖：**

| 禁止方向 | 原因 |
|----------|------|
| services → components / pages | Service 是纯逻辑层，不应知道 UI 的存在 |
| components → pages | Component 应可独立复用 |
| 跨分包 require | `chat-core` 不能直接 `require` `account/` 中的文件 |
| stores → wx.* API | Store 只管理状态变更，具体 API 调用由 Service 完成 |

---

## 3. 数据流与组件通信

### 3.1 整体数据流

```
┌────────────────────────────────────────────────────────────────┐
│                        单向数据流                               │
│                                                                │
│  User Input ──▶ Event ──▶ Page Handler ──▶ Service ──▶ Store  │
│                                       ▲                        │
│  Store Update ◀──── State Change ◀───┘                        │
│       │                                                          │
│       ▼                                                          │
│  Component Rerender ◀──── Watcher / Binding                     │
│       │                                                          │
│       ▼                                                          │
│  User Sees Result                                                │
└────────────────────────────────────────────────────────────────┘
```

### 3.2 组件间通信矩阵

| 通信场景 | 方式 | 说明 |
|----------|------|------|
| Page → Component | Props | 标准父传子 |
| Component → Page | CustomEvent (`this.triggerEvent`) | 标准子传父 |
| Sibling Components | via Page (Lift State) | 共同祖先中转 |
| Component ↔ Store | Behavior 注入 | 读写同一状态切片 |
| Service ↔ Store | Callback registration | Service 回调触发 Store update |
| Store → All Components | Behavior / Reactive pattern | 自动响应 |

### 3.3 典型流程：发送消息

```
用户点击「发送」
   │
   ▼
[Composer] → triggerEvent('send', { content })
   │
   ▼
[Page] → handleSend(content)
   │
   ▼
[SessionService] → addPendingMessage(content)
   │                    (写入 store.session.messages)
   ▼
[StreamService] → connect({ conversationId, content, thinkingEnabled })
   │                    (写入 store.stream.status = 'streaming')
   │
   ▼
[WS] → 发送到后端
   │
   ▼
[WS onMessage] → StreamService.handleRawMessage()
   │                    (normalize chunk)
   ▼
[StreamService.onChunk callback] → store.stream.receiveChunk(chunk)
   │                                        (写入 store.session.messages)
   ▼
[Store mutation triggers] → Page re-renders
   │
   ▼
[MessageList] → display new content in real-time
```

---

## 4. WebSocket 流式时序

### 4.1 完整发送到接收时序

```mermaid
sequenceDiagram
    participant U as 用户
    participant C as Composer
    participant P as Page
    participant SS as SessionService
    participant ST as StreamService
    participant WS as WebSocket
    participant BE as 后端网关
    participant LLM as LLM 推理
    participant SM as sessionStore
    participant STR as streamStore
    participant UI as MessageList

    U->>C: 输入文本 + 点击发送
    C->>P: event: send { content }
    P->>SS: addMessage(role='user', content)
    SS->>SM: messages.push(userMsg)
    SM->>UI: rerender (显示用户气泡)

    P->>ST: connect({ conversationId, content, thinking })
    ST->>STR: status = 'connecting'
    ST->>WS: connect(url)
    WS-->>ST: onOpen
    ST->>WS: send { type:'start', requestId }
    WS->>BE: forward start

    par Thinking Phase (可选)
        BE->>LLM: generate with reasoning
        LLM-->>BE: delta (reasoning)
        BE-->>WS: {"type":"chunk","blockType":"reasoning","seq":1,"delta":"..."}
        WS-->>ST: onMessage
        ST->>ST: normalizeChunk()
        ST->>STR: receiveChunk(chunk)
        STR->>SM: append to message.blocks[reasoning]
        SM->>UI: rerender (显示思考块增量)
    end

    par Content Phase
        BE->>LLM: continue (content)
        LLM-->>BE: delta (content)
        BE-->>WS: {"type":"chunk","blockType":"content","seq":N,"delta":"..."}
        WS-->>ST: onMessage
        ST->>ST: normalizeChunk()
        ST->>STR: receiveChunk(chunk)
        STR->>SM: append to message.blocks[content]
        SM->>UI: rerender (正文增量追加)
    end

    BE-->>WS: {"type":"done","messageId":"msg_xxx","stopReason":"end_turn"}
    WS-->>ST: onMessage
    ST->>STR: markDone(messageId)
    STR->>SM: set status='done'
    SM->>UI: show AnswerActions
    ST->>STR: status = 'idle'
```

### 4.2 流式缓冲处理

WS `onMessage` 可能收到不完整帧（被 TCP 拆包），需处理：

```
收到的原始数据：
"{"type":"chunk",...}\n{\"type\":\"cu"

处理过程：
1. 追加到 buffer: '{...}\n{"type":"cu'
2. 按 '\n' 分割: ['{...}', '{"type":"cu']
3. 最后一行不完整 → 保留在 buffer
4. 处理完整行 → parse JSON → dispatch

下次收到剩余部分：
buffer 已有: '{"type":"cu'
新数据: 'nk"...}\n'
合并: '{"type":"chunk"...}\n'
→ 按 '\n' 分割 → ['{"type":"chunk"...}'] → 完整！处理。
```

---

## 5. 会话切换竞态处理

这是整个系统中最重要的并发安全机制。

### 5.1 竞态场景

```
T0: 用户在会话 A 中发消息
    → StreamService.connect(A) → reqId=1
    → WS connected, waiting for chunks

T1: 用户快速切换到会话 B（A 还没回复完）
    → StreamService.stop(reqId=1)
    → StreamService.connect(B) → reqId=2

T2: 会话 A 的 chunk 到达
    → frame.requestId = 1 (旧!)
    → 应被丢弃 ❌

T3: 会话 B 的 chunk 到达
    → frame.requestId = 2 (当前!)
    → 正常处理 ✅
```

### 5.2 实现机制

```typescript
// StreamService 中的核心逻辑
class StreamService {
  private currentRequestId: number = 0

  connect(params: Params): string {
    // 1. 递增并记录新的 requestId
    this.currentRequestId++
    const requestId = String(this.currentRequestId)
    
    // 2. 关闭旧连接（如果有）
    this.socketTask?.close()
    
    // 3. 建立新连接
    this.socketTask = wx.connectSocket({ url: /* ... */ })
    
    this.socketTask.onMessage((raw) => {
      // 4. 每一帧都校验 requestId
      this.processFrame(raw, requestId)
    })
    
    return requestId
  }

  stop(requestId: string): void {
    // 5. 标记中止（忽略后续一切帧）
    this.isAborted = true
    
    // 6. 同时确保 requestId 不匹配也是安全网
    this.socketTask?.close()
  }

  private processFrame(raw: string, expectedRequestId: string): void {
    const frame = JSON.parse(raw)
    
    // 双重保护：即使 isAborted 未设置，requestId 也能过滤
    if (frame.requestId !== expectedRequestId || this.isAborted) {
      logger.debug('dropped stale frame', { frameRequestId: frame.requestId, expected: expectedRequestId })
      return  // 静默丢弃
    }
    
    // 正常处理...
    this.dispatch(frame)
  }
}
```

### 5.3 Store 层保护

即使 Service 层有保护，Store 也应加一层守卫：

```typescript
// stores/streamStore.ts
receiveChunk(chunk: StreamChunk, currentRequestId: string) {
  if (chunk.requestId !== this.lastRequestId) {
    return  // 另一层竞态保护
  }
  
  const msg = this.messages.find(m => m.id === chunk.messageId)
  if (!msg) return
  
  // 追加到正确类型的 block
  const block = msg.blocks.find(b => b.type === chunk.blockType)
  block.text += chunk.delta
}
```

---

## 6. 分包图与加载策略

### 6.1 分包结构

```
app.json subPackages:

主包 (~600KB estimated)
├── pages/entry/index      # ~2KB
├── pages/login/index      # ~4KB
├── pages/chat/index       # ~3KB
├── components/ (全局共享) # ~120KB
│   ├── Sidebar
│   ├── MessageList
│   ├── Composer
│   ├── ThinkBlock
│   ├── AnswerActions
│   ├── EmptyState
│   ├── LoadingSkeleton
│   └── ErrorRetry
├── services/              # ~60KB
├── stores/                # ~15KB
├── utils/                 # ~10KB
├── styles/                # ~5KB
├── types/                 # ~5KB
└── resources (images...)  # ~350KB
```

### 6.2 lazyCodeLoading 策略

```json
{
  "lazyCodeLoading": "requiredComponents"
}
```

**效果：**

- 全局 `components/` 中的组件首次使用时才加载 JS
- `packages/` 中的分包在首次 `wx.navigateTo` 时整体加载
- 主包体积最小化，确保首屏快速进入

**分包触发点：**

```typescript
// 首次打开侧栏或设置页时触发对应分包加载
handleOpenSettings() {
  wx.navigateTo({ url: '/packages/account/pages/settings/index' })
}

handleViewHistory() {
  wx.navigateTo({ url: '/packages/chat-core/pages/history/index' })
}
```

### 6.3 分包大小预算

| 分包 | 目标大小 | 包含内容 |
|------|----------|----------|
| 主包 | ≤ 600 KB | Pages + 全局组件 + 基础 Service + 静态资源 |
| chat-core | ≤ 800 KB | 对话相关组件 + 高级 Service + utils |
| account | ≤ 300 KB | 设置页 + 协议页 + utils |

---

## 7. Store 状态流转

### 7.1 userStore 状态机

```
         ┌──────────┐
         │  initial  │
         └────┬─────┘
              │ wx.login()
              ▼
         ┌──────────┐     token refresh fail
   ┌────▶│ logging   │◀──────────────────────┐
   │     └────┬─────┘                        │
   │          │ success                       │
   │          ▼                               │
   │     ┌──────────┐     logout              │
   │     │ logged_in │───────────────────────┤
   │     └──────────┘                         │
   │                                         ▼
   │                                    ┌──────────┐
   └────────────────────────────────────│ unlogged  │
                                        └──────────┘
```

### 7.2 streamStore 状态机

```
        ┌─────────┐
        │  idle   │
        └────┬────┘
             │ connect()
             ▼
        ┌───────────┐   ws close error
   ┌──▶│ connecting  │────────────────────────┐
   │   └─────┬──────┘                         │
   │         │ open                           │
   │         ▼                                │
   │   ┌──────────┐   stop() / abort          │
   │   │streaming  │─────────────────────────┐│
   │   └────┬─────┘                          ││
   │        │ done                            ││
   │        ▼                                ││
   │   ┌──────────┐                          ││
   │   │   idle   │◀─────────────────────────┘│
   │   └──────────┘                           │
   │                                         ▼
   │                                    ┌───────────┐
   ├────────────────────────────────────│   error   │
   │                                    └───────────┘
   ▼
 ┌────────────┐
 │reconnecting│── timeout/max retries ──▶ error
 └────────────┘
```

### 7.3 Session 状态机

```
          ┌─────────────┐
          │  empty_list  │
          └──────┬──────┘
                 │ loadConversations()
                 ▼
          ┌──────────────┐  createConversation()
     ┌──▶ │ conversation_ │───────────────────────────────┐
     │    │    _active    │                               │
     │    └──────┬───────┘                               │
     │           │ select other conversation             │
     │           ▼                                       │
     │    ┌──────────────┐                               │
     └───▶│ conversation_ │                               │
          │    _other     │                               │
          └──────┬───────┘                               │
                 │ delete                                  │
                 ▼                                         │
          ┌─────────────┐                                 │
          │  empty_list  │◀────────────────────────────────┘
          └─────────────┘
```

---

## 8. 关键类图

### 8.1 核心类关系

```mermaid
classDiagram
    class StreamService {
      -socketTask: SocketTask
      -buffer: string
      -currentRequestId: number
      -isAborted: boolean
      +connect(params): string
      +stop(requestId): void
      -handleRawMessage(raw, requestId): void
      -scheduleReconnect(params, requestId): void
    }

    class sessionStore {
      -currentConversationId: string
      -messages: ChatMessage[]
      -conversations: ConversationBrief[]
      +addMessage(msg): void
      +removeMessage(id): void
      +loadMessages(conversationId): Promise~void~
      +rename(id, title): void
      +delete(id): void
    }

    class streamStore {
      -status: 'idle'|'streaming'|'stopped'|'error'
      -error?: {code, message}
      +receiveChunk(chunk): void
      +markDone(messageId): void
      +setError(err): void
    }

    class MessageList {
      +properties: messages, streaming, anchorBottom
      +events: scroll-to-bottom
    }

    class Composer {
      +properties: value, disabled, sending, thinkingEnabled
      +events: send, stop, toggle:thinking
    }

    class ThinkBlock {
      +properties: text, status, defaultCollapsed
      +events: toggle
    }

    class SessionService {
      +createConversation(): Promise~string~
      +deleteConversation(id): void
      +listConversations(page): Promise~ConversationBrief[]~
    }

    StreamService --> sessionStore : emits chunks
    StreamService --> streamStore : updates status
    sessionStore --> MessageList : provides data
    streamStore --> MessageList : provides streaming flag
    Composer --> SessionService : triggers new conv
    Composer --> StreamService : starts stream
    ThinkBlock ..> sessionStore : reads reasoning block
```

### 8.2 组件 Composition Tree

```
pages/chat/index.wxml
├── <LoadingSkeleton wx:if="{{loading}}" />
├── <EmptyState wx:else="{{!hasMessages}}">
│   └── Chips (快捷提问)
└── <view wx:else>
    ├── <Sidebar visible="{{showSidebar}}" bind:new-chat="handleNewChat" />
    ├── <MessageList
    │   messages="{{messages}}"
    │   streaming="{{streamStatus === 'streaming'}}"
    │   bind:scroll-to-bottom="handleScrollToBottom"
    │ >
    │   └── For each message:
    │       ├── <view class="user-bubble"> (role=user)
    │       └── <view class="ai-bubble"> (role=assistant)
    │           ├── <ThinkBlock wx:if="{{hasReasoning}}"
    │           │   text="{{reasoningText}}"
    │           │   status="{{reasoningStatus}}"
    │           │ />
    │           └── <view class="markdown-content">
    │               {{renderedContent}}
    │           </view>
    │           └── <AnswerActions messageId="{{msg.id}}" />
    ├── <view class="composer-area">
    │   └── <Composer
    │       value="{{input}}"
    │       disabled="{{streaming}}"
    │       sending="{{streaming}}"
    │       thinkingEnabled="{{thinkingEnabled}}"
    │       bind:send="handleSend"
    │       bind:stop="handleStop"
    │       bind:toggle:thinking="handleToggleThinking"
    │   />
    │   └── (全局遮罩) <View wx:if="{{showSidebar}}" catchtap="hideSidebar" />
    └── <ErrorRetry wx:if="{{streamError}}" />
```

---

*— End of Architecture Document —*
