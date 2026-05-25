# 仿 DeepSeek Chat 微信小程序 — 代码规范

> **文档版本：** v0.1  
> **状态：** Draft  
> **最后更新：** 2026-05-25  
> **关联文档：** [PRD_DEEPSEEK_STYLE_MP.md](./PRD_DEEPSEEK_STYLE_MP.md)

---

## 目录

1. [项目与仓库约定](#1-项目与仓库约定)
2. [分层与职责](#2-分层与职责)
3. [状态管理](#3-状态管理)
4. [网络与流式协议实现](#4-网络与流式协议实现)
5. [UI / UX 组件契约](#5-ui--ux-组件契约)
6. [微信小程序专项规范](#6-微信小程序专项规范)
7. [样式与主题系统](#7-样式与主题系统)
8. [错误处理、日志与安全](#8-错误处理日志与安全)
9. [Git 工作流与 Code Review](#9-git-工作流与-code-review)
10. [测试规范](#10-测试规范)
11. [性能红线](#11-性能红线)
12. [DeepSeek 差异约束](#12-deepseek-差异约束)

---

## 1. 项目与仓库约定

### 1.1 目录结构（强制）

```
miniprogram/
├── app.ts                        # 应用入口：初始化 store、全局路由守卫
├── app.json                      # 页面注册、窗口配置、分包配置
├── app.wxss                      # 全局样式重置、CSS 变量
├── sitemap.json                  # 微信索引配置
│
├── pages/
│   ├── entry/                    # 启动页：鉴权、redirect
│   │   ├── index.wxml
│   │   ├── index.wxss
│   │   ├── index.ts
│   │   └── index.json
│   │
│   └── chat/                     # 对话主页壳层（薄页面）
│       ├── index.wxml
│       ├── index.wxss
│       ├── index.ts
│       └── index.json
│
├── packages/                     # 分包目录
│   ├── chat-core/                # 对话核心功能分包
│   │   ├── pages/                # 无，纯组件 + services
│   │   ├── components/           # 消息相关组件
│   │   ├── services/             # 流式、Markdown、消息处理
│   │   └── utils/                # 分包专属工具
│   │
│   └── account/                  # 账号 & 合规分包
│       ├── pages/                # 设置、协议、关于
│       ├── components/
│       └── utils/
│
├── components/                   # 全局共享组件（主包）
│   ├── Sidebar/                  # 侧栏抽屉
│   ├── MessageList/              # 消息列表容器
│   ├── Composer/                 # 输入区
│   ├── ThinkBlock/               # 思考块
│   ├── AnswerActions/            # 操作栏（复制/重新生成）
│   ├── EmptyState/               # 空态欢迎屏
│   ├── LoadingSkeleton/          # 骨架屏
│   └── ErrorRetry/               # 错误重试条
│
├── services/                     # 全局 Service（无 UI）
│   ├── AuthService.ts
│   ├── SessionService.ts
│   ├── StreamService.ts
│   ├── MarkdownService.ts
│   ├── HttpService.ts
│   └── Logger.ts
│
├── stores/                       # 全局 Store
│   ├── userStore.ts
│   ├── sessionStore.ts
│   └── streamStore.ts
│
├── utils/                        # 全局工具函数
│   ├── constants.ts              # 常量集中管理
│   ├── validators.ts             # 校验函数
│   ├── formatters.ts             # 格式化（时间戳、字数等）
│   └── env.ts                    # 环境判断 (dev/prod)
│
├── styles/                       # 全局样式资源
│   ├── tokens.wxss               # Design Tokens（颜色、字号、间距、圆角）
│   ├── mixins.wxss               # CSS mixin（阴影、渐变等）
│   └── global.wxss               # reset / common class
│
└── types/                        # 全局 TS 类型定义
    ├── api.d.ts                  # API 请求/响应类型
    ├── message.d.ts              # 消息模型类型
    ├── component.d.ts            # 组件 props/events 类型
    └── store.d.ts                # Store 状态类型
```

**关键规则：**

- Page 文件不超过 `pages/` 和 `packages/` 两个位置
- 组件在对应作用域内自包含：`.wxml` + `.wxss` + `.ts` + `.json`
- `services/` 零 DOM 依赖——不操作 `setData`、不调用 WXML 相关 API
- `stores/` 通过 `Behavior` 注入到 Page/Component

### 1.2 命名规范

| 实体 | 命名方式 | 示例 |
|------|----------|------|
| 组件名 | PascalCase | `<MessageList />` → `components/MessageList/` |
| 页面路径 | kebab-case | `pages/chat/index` |
| 服务类 | PascalCase + `Service` 后缀 | `StreamService` |
| Store 类 | PascalCase + `Store` 后缀 | `sessionStore`（单例变量名 camelCase） |
| 方法 / 变量 | camelCase | `sendMessage()` |
| 常量 | UPPER_SNAKE_CASE | `MAX_MESSAGE_LENGTH = 4000` |
| 私有属性 | `_prefix` | `_abortController` |
| TS 接口 | PascalCase + 语义后缀 | `ChatMessage`, `StreamChunk` |
| TS 类型别名 | CamelCase | `MessageRole`, `BlockType` |
| 事件名 | camelCase | `onSend`、`onSelectSession` |

**禁止：**

- ❌ 文件名含 `copy`、`备份`、`temp`、`test`
- ❌ 未引用的静态资源提交到 git
- ❌ `console.log` 进入生产（使用统一 `Logger`，dev 开关控制）
- ❌ 魔数（magic number），必须提取为具名常量

### 1.3 TypeScript 配置

```typescript
// tsconfig.json 最小要求
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "esModuleInterop": false,        // 小程序模块系统
    "moduleResolution": "node",
    "target": "ES2020",
    "lib": ["ES2020"],
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]               // 可选，团队统一 alias
    }
  },
  "exclude": ["node_modules", "dist"]
}
```

---

## 2. 分层与职责

### 2.1 四层架构

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│    Page      │────▶│ Component   │────▶│  Service    │────▶│  Network    │
│  (布局编排)  │     │  (纯 UI)    │     │ (业务逻辑)   │     │  (API/WS)   │
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
       │                                              ▲
       ▼                                              │
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│    Store     │◀────│  Behavior   │     │  WebSocket  │
│  (全局状态)  │     │  (混入模式)  │     │  (连接管理)  │
└─────────────┘     └─────────────┘     └─────────────┘
```

### 2.2 各层职责矩阵

| 层级 | 职责 ✅ | 禁止 🚫 |
|------|---------|---------|
| **Page** | 布局编排、路由参数解析、绑定 Store、转发用户事件 | 直接解析 WS JSON；调 `wx.request`；业务逻辑封装 |
| **Component** | Props/Events 纯 UI 渲染；受控组件状态局部管理 | 调 `wx.request`；修改全局 Store；跨组件通信（用事件） |
| **Service** | REST API 调用；WS 连接/帧解析/重连；会话 CRUD；流式状态机 | 操作 `setData`；引用任何 `.wxml`/`.wxss` |
| **Store** | 状态存储 + 变更方法；通过 `Behavior` 注入 | 持有 UI 实例引用；直接操作 wx API |
| **Utils** | 纯函数、无副作用 | 持有闭包可变状态；调用 wx API（特殊标注除外） |

### 2.3 文件行数硬限制

| 文件类型 | 最大行数 | 超过后动作 |
|----------|----------|-----------|
| Page (.ts) | **400 行** | 提取 composable / 拆分子页面 |
| Component (.ts) | **400 行** | 拆分子组件或抽 composable |
| Service | **300 行** | 按功能拆分多个 Service |
| Store | **200 行** | 拆分为更小的切片 Store |
| Component (.wxml) | 200 行 | 提取子组件 |
| Component (.wxss) | 300 行 | 提取 mixin / 拆分模块 |

> 📏 此限制针对当前环球通 `chat.vue` 约 4000 行的反模式教训。严格遵守。

### 2.4 Composable 模式推荐

TS 中复用逻辑优先使用 **Composable 函数**（非 Class）：

```typescript
// services/useStreamLogic.ts — 推荐
export function useStreamLogic() {
  const streamStatus: Ref<'idle' | 'streaming' | 'stopped' | 'error'> = $ref('idle')
  const abortController = new AbortController()

  function connect(params: StreamConnectParams) {
    // ...
  }

  function stop() {
    abortController.abort()
    streamStatus.value = 'stopped'
  }

  return { streamStatus, connect, stop }
}
```

**禁止** 在 Service 中使用类实例作为唯一交互方式（单例可接受）。

---

## 3. 状态管理

### 3.1 Store 切片设计

采用轻量自建 Store，三切片独立管理：

#### 3.1.1 userStore

```typescript
// stores/userStore.ts
interface UserState {
  token: string | null
  refreshToken: string | null
  profile: UserProfile | null
  isLoggedIn: boolean
  loginPending: boolean
}

interface UserProfile {
  userId: string
  nickname: string
  avatarUrl: string
  isMember: boolean
}
```

**操作：** `login(code)`, `logout()`, `refreshToken()`, `setProfile(profile)`

#### 3.1.2 sessionStore

```typescript
// stores/sessionStore.ts
interface SessionState {
  currentConversationId: string | null
  conversations: ConversationBrief[]
  messages: ChatMessage[]
  loadingHistory: boolean
  hasMoreHistory: boolean
  nextCursor: string | null
}

interface ConversationBrief {
  id: string
  title: string
  updatedAt: number
}
```

**操作：** `createConversation()`, `loadConversations(page)`, `selectConversation(id)`,
`loadMessages(conversationId, cursor?)`, `addMessage(msg)`, `removeMessage(id)`,
`renameConversation(id, title)`, `deleteConversation(id)`

#### 3.1.3 streamStore

```typescript
// stores/streamStore.ts
interface StreamState {
  status: 'idle' | 'connecting' | 'streaming' | 'stopped' | 'error'
  error?: { code: string; message: string }
  lastRequestId: string | null
  elapsedMs: number
}
```

**操作：** `connect()`, `stop()`, `receiveChunk(chunk)`, `markDone()`, `setError(err)`

### 3.2 Store 注入方式

```typescript
// 推荐使用 Behavior 混入
import { userBehavior } from '../../stores/userBehavior'
import { sessionBehavior } from '../../stores/sessionBehavior'
import { streamBehavior } from '../../stores/streamBehavior'

Component({
  behaviors: [userBehavior, sessionBehavior, streamBehavior],
  // ...
})
```

或使用 `getApp().$store` 全局访问（备选方案）：

```typescript
const app = getApp<{ $store: Stores }>()
const { user, session, stream } = app.$store
```

### 3.3 消息模型（与 PRD 一致）

```typescript
// types/message.d.ts
type MessageRole = 'user' | 'assistant' | 'system'

type BlockType = 'hint' | 'reasoning' | 'content'
// hint  = 引导/提示性片段（可选，取决于后端）
// reasoning = 思考链内容（深度思考模式产出）
// content = 正式回复正文

type BlockRenderStatus = 'thinking' | 'done'

interface ChatMessage {
  id: string                         // 唯一 ID，建议 UUID v4
  role: MessageRole
  blocks: ChatBlock[]
  createdAt: number                  // ms timestamp
  status: 'pending' | 'streaming' | 'done' | 'failed'
  parentId?: string                  // 被哪条 user 消息触发
  replacedBy?: string                // 被哪条消息替代（regenerate 场景）
}

interface ChatBlock {
  type: BlockType
  text: string                       // 累积文本，增量追加
  status: BlockRenderStatus
  seq?: number                       // WS 序列号，用于排序
}
```

---

## 4. 网络与流式协议实现

### 4.1 HTTP 请求封装

```typescript
// services/HttpService.ts
class HttpService {
  private baseURL: string
  private accessToken: string | null

  constructor(baseURL: string) {
    this.baseURL = baseURL
    this.accessToken = wx.getStorageSync('token') ?? null
  }

  async request<T>(url: string, options: RequestOptions): Promise<T> {
    return new Promise((resolve, reject) => {
      wx.request({
        url: `${this.baseURL}${url}`,
        method: options.method ?? 'GET',
        header: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.accessToken}`,
          ...(options.header ?? {}),
        },
        data: options.body,
        timeout: 15000,
        success: (res) => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(res.data as T)
          } else if (res.statusCode === 401) {
            this.handleUnauthorized().then(() => reject(new Error('UNAUTHORIZED')))
          } else {
            reject(new HttpError(res.data?.code, res.data?.message, res.statusCode))
          }
        },
        fail: (err) => reject(new NetworkError(err.errMsg)),
      })
    })
  }

  private async handleUnauthorized(): Promise<void> {
    // 尝试 refresh token；失败则跳转登录
    // ...
  }
}
```

**错误码映射：**

| HTTP 状态 | 内部错误 | 用户可见文案 | 动作 |
|-----------|----------|--------------|------|
| 401 | UNAUTHORIZED | "登录已过期，请重新登录" | 刷新 token → 失败则跳登录 |
| 403 | FORBIDDEN | "该功能暂未开放" | Toast 提示 |
| 429 | RATE_LIMITED | "请求过于频繁，请稍后再试" | Toast + 倒计时按钮 |
| 500 | SERVER_ERROR | "服务器繁忙，请稍后重试" | Toast + 重试按钮 |
| 其他 5xx | SERVER_ERROR | 同上 | 同上 |
| network error | NETWORK_ERROR | "网络不可用，请检查网络设置" | Toast |

### 4.2 WebSocket 流式服务

```typescript
// services/StreamService.ts

/**
 * 流式连接管理器
 * 职责：建立 WS 连接、帧解析、重连、中止
 * 输出：通过回调将结构化事件通知给 Store/UI
 */
class StreamService {
  private socketTask: wx.SocketTask | null = null
  private buffer = ''                              // 不完整帧缓冲
  private requestIdCounter = 0
  private reconnectionRetries = 0
  private maxRetries = 3
  private isAborted = false

  // 回调注册
  private onChunk?: (chunk: StreamChunk) => void
  private onDone?: (data: StreamDone) => void
  private onError?: (err: StreamError) => void
  private onClose?: () => void

  /**
   * 建立流式连接
   * @param params - 连接参数
   * @returns requestId - 本次连接的 ID（用于竞态校验）
   */
  connect(params: StreamConnectParams): string {
    this.isAborted = false
    this.reconnectionRetries = 0
    const requestId = ++this.requestIdCounter

    const url = this.buildWsUrl(params, requestId)
    this.socketTask = wx.connectSocket({
      url,
      protocols: ['stream-v1'],
    })

    this.socketTask.onMessage((raw) => this.handleRawMessage(raw, requestId))
    this.socketTask.onClose(() => {
      if (!this.isAborted && this.reconnectionRetries < this.maxRetries) {
        this.scheduleReconnect(params, requestId)
      } else {
        this.onError?.({ type: 'error', code: 'CONNECTION_CLOSED', message: '连接断开' })
        this.onClose?.()
      }
    })
    this.socketTask.onError((err) => {
      this.onError?.({ type: 'error', code: 'WS_ERROR', message: err errMsg })
    })

    this.socketTask.onOpen(() => {
      this.sendStart(params, requestId)
    })

    // 立即触发 connecting
    this.onChunk?.({ /* connecting placeholder or skip */ })

    return requestId
  }

  stop(requestId: string): void {
    this.isAborted = true
    if (this.socketTask) {
      this.socketTask.sendSocketMessage({
        data: JSON.stringify({ type: 'abort', requestId }),
      })
    }
    this.socketTask?.close()
  }

  // ---- 私有方法 ----

  private handleRawMessage(raw: string | ArrayBuffer, requestId: number): void {
    // 只处理当前 request 的消息，忽略过时 requestId
    const text = typeof raw === 'string' ? raw : arrayBufferToString(raw)
    this.buffer += text

    // 按行分割，保留不完整的最后一行
    const lines = this.buffer.split('\n')
    this.buffer = lines.pop() ?? ''

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed) continue

      try {
        const frame = JSON.parse(trimmed) as WsFrame
        // 竞态校验：忽略 stale requestId
        if (frame.requestId && frame.requestId !== requestId) continue

        switch (frame.type) {
          case 'chunk':
            this.onChunk?.(this.normalizeChunk(frame, requestId))
            break
          case 'done':
            this.onDone?.(this.normalizeDone(frame, requestId))
            break
          case 'error':
            this.onError?.(this.normalizeError(frame))
            break
        }
      } catch (e) {
        // 解析失败的帧打日志（仅 dev），不抛异常阻断流
        logger.warn('WS frame parse failed', { raw: trimmed.slice(0, 200) })
      }
    }
  }

  private scheduleReconnect(params: StreamConnectParams, requestId: number): void {
    this.reconnectionRetries++
    const delay = Math.min(1000 * Math.pow(2, this.reconnectionRetries), 10000)
    setTimeout(() => {
      if (!this.isAborted) {
        this.connect(params)  // 递归重建
      }
    }, delay)
  }

  // 对外订阅
  on(event: 'chunk', handler: (chunk: StreamChunk) => void): void
  on(event: 'done', handler: (data: StreamDone) => void): void
  on(event: 'error', handler: (err: StreamError) => void): void
  on(event: 'close', handler: () => void): void
  // ...
}
```

### 4.3 帧格式规范

**JSON 行格式（推荐默认）：**

每条消息以 `\n` 分隔，每条是一个完整 JSON 对象：

```json
{"type":"chunk","requestId":"req_1","blockType":"reasoning","seq":1,"delta":"首先","conversationId":"conv_abc"}
{"type":"chunk","requestId":"req_1","blockType":"reasoning","seq":2,"delta":"需要分析","conversationId":"conv_abc"}
{"type":"chunk","requestId":"req_1","blockType":"content","seq":3,"delta":"好的","conversationId":"conv_abc"}
{"type":"done","requestId":"req_1","conversationId":"conv_abc","messageId":"msg_xyz","stopReason":"end_turn"}
```

**SSE 转译（备选，如果后端原生 SSE）：**

如果后端原生 SSE，客户端需自行转换为上述 JSON 行格式，或在内部保持 SSE 解析并在出口统一转换。

**字段说明：**

| 字段 | 必填 | 类型 | 说明 |
|------|------|------|------|
| `type` | ✅ | `'chunk'\|'done'\|'error'` | 帧类型 |
| `requestId` | ✅ | `string` | 连接请求 ID，用于竞态过滤 |
| `conversationId` | ✅ | `string` | 会话 ID |
| `blockType` | chunk 必填 | `'hint'\|'reasoning'\|'content'` | 块类型 |
| `seq` | chunk 必填 | `number` | 递增序列号，用于排序和去重 |
| `delta` | chunk 必填 | `string` | 增量文本（不重复前面的内容） |
| `messageId` | done 必填 | `string` | 生成的消息 ID |
| `stopReason` | done 可选 | `'end_turn'\|'max_tokens'\|'error'` | 停止原因 |
| `code` | error 必填 | `string` | 错误码 |
| `message` | error 必填 | `string` | 用户可见描述 |

### 4.4 会话切换竞态处理（⭐ 关键）

```
时间线：
T1: 用户在会话 A 发送消息 → StreamService.connect(A) → req_1
T2: 用户快速切换到会话 B → StreamService.stop(req_1) + StreamService.connect(B) → req_2
T3: 旧流 req_1 的 chunk 到达（来自 T1）→ 应被丢弃！
T4: 新流 req_2 的 chunk 到达 → 正常处理
```

**实现要点：**

1. **每次 `connect()` 自增 `requestId`**
2. **`stop(requestId)` 后立即标记 `isAborted = true` 并关闭 socket**
3. **`handleRawMessage` 中校验每个帧的 `requestId`，不匹配的静默丢弃**
4. **Store 中的消息追加也必须带 requestId 守卫**

### 4.5 重连策略

| 重连次数 | 延迟计算 | 最大延迟 |
|----------|----------|----------|
| 第 1 次 | 1000ms | — |
| 第 2 次 | 2000ms | — |
| 第 3 次 | 4000ms | — |
| > 3 | 放弃，展示可重试错误条 | — |

---

## 5. UI / UX 组件契约

### 5.1 设计 Token（单源）

```css
/* styles/tokens.wxss */
page {
  /* 颜色 */
  --color-primary: #3B82F6;
  --color-primary-light: #60A5FA;
  --color-bg-page: #F9FAFB;
  --color-bg-card: #FFFFFF;
  --color-text-primary: #1A1A1A;
  --color-text-secondary: #6B7280;
  --color-text-tertiary: #9CA3AF;
  --color-border: #E5E7EB;
  --color-user-bubble: #3B82F6;
  --color-user-text: #FFFFFF;
  --color-ai-bubble: #FFFFFF;
  --color-danger: #EF4444;
  --color-success: #10B981;
  --color-warning: #F59E0B;

  /* 字号 */
  --font-size-xs: 20rpx;
  --font-size-sm: 24rpx;
  --font-size-base: 28rpx;
  --font-size-md: 32rpx;
  --font-size-lg: 36rpx;
  --font-size-xl: 44rpx;

  /* 间距 */
  --space-1: 8rpx;
  --space-2: 16rpx;
  --space-3: 24rpx;
  --space-4: 32rpx;
  --space-5: 48rpx;

  /* 布局 */
  --sidebar-width: 300rpx;
  --bubble-max-width: 92%;
  --bubble-radius: 16rpx;
  --tap-target-min: 88rpx;

  /* 动画 */
  --transition-fast: 150ms ease;
  --transition-normal: 250ms ease;
}
```

### 5.2 组件 Props / Events 契约

#### Sidebar

```typescript
// components/Sidebar/index.json
{
  "component": true
}

// 事件
events: ['new-chat', 'select-session', 'rename', 'delete']

// Props
Properties: {
  visible: Boolean,           // 是否显示
  conversations: Array,       // 历史列表
  currentId: String,          // 当前选中会话
}
```

#### MessageList

```typescript
properties: {
  messages: Array,            // ChatMessage[]
  streaming: Boolean,         // 是否正在流式
  anchorBottom: Boolean,      // 是否锚定底部
  scrollId: String,           // 滚动目标 ID
}
events: ['scroll-to-bottom']
```

#### Composer

```typescript
properties: {
  value: String,              // 输入内容（受控）
  disabled: Boolean,          // 禁用（流式中）
  placeholder: String,
  maxLength: Number,          // 默认 4000
  sending: Boolean,           // 是否正在发送
  thinkingEnabled: Boolean,   // 思考模式开关
}
events: ['send', 'stop', 'update:value', 'toggle:thinking']
```

#### ThinkBlock

```typescript
properties: {
  text: String,               // 思考内容
  status: String,             // 'thinking' | 'done'
  stepCount: Number,          // 推理步数（可选）
  defaultCollapsed: Boolean,  // 完成后是否默认收起
}
events: ['toggle']
```

#### AnswerActions

```typescript
properties: {
  messageId: String,
}
events: ['copy', 'regenerate', 'feedback']
```

### 5.3 Markdown 渲染规范

- **统一入口：** `MarkdownService.toHtml(markdown: string): string`
- **白名单标签：** `p, h1-h6, strong, em, code, pre, blockquote, ul, ol, li, hr, a, br`
- **禁用的标签：** `script, style, iframe, img`（图片渲染单独走 P2 能力）
- **链接处理：** 外部链接添加 `target="_blank"`，小程序内使用 `<navigator>` 包裹
- **代码块：** 添加语言标识，高亮背景色区分
- **行内代码：** 浅灰背景 + 等宽字体

---

## 6. 微信小程序专项规范

### 6.1 分包策略

```json
// app.json
{
  "pages": [
    "pages/entry/index",
    "pages/login/index",
    "pages/chat/index"
  ],
  "subPackages": [
    {
      "root": "packages/chat-core",
      "pages": []
    },
    {
      "root": "packages/account",
      "pages": [
        "pages/settings/index",
        "pages/agreement/user-agreement",
        "pages/agreement/privacy-policy",
        "pages/agreement/ai-notice"
      ]
    }
  ],
  "lazyCodeLoading": "requiredComponents",
  "window": {
    "navigationBarBackgroundColor": "#FFFFFF",
    "navigationBarTextStyle": "black",
    "backgroundColor": "#F9FAFB"
  }
}
```

**分包原则：**

1. 主包 ≤ 2MB —— 仅入口 + 登录 + 聊天壳层
2. `chat-core` 分包放所有对话重逻辑（消息组件、流式服务）
3. `account` 分包放低频页面（设置、协议、关于）
4. 公共组件放主包 `components/` 以减少按需加载延迟
5. 分包之间通过 `wx.navigateTo` 跳转（不可在代码中 require 对方分包的文件）

### 6.2 体积优化清单

| 手段 | 效果 | 实施优先级 |
|------|------|-----------|
| 图片转 WebP | 减少 30~60% | ⭐⭐⭐ |
| SVG Symbol / 图标字体子集 | 减少图标集体积 | ⭐⭐⭐ |
| Tree Shaking（ESM 模块化） | 移除未使用代码 | ⭐⭐⭐ |
| 第三方库按需引入 | 避免全量打包 | ⭐⭐⭐ |
| 压缩代码（terser） | 减小 JS 体积 | ⭐⭐ |
| 移除 console.log | 减小 + 安全 | ⭐⭐⭐ |
| 长图切分懒加载 | 减少首屏加载 | ⭐ |

### 6.3 登录规范

```
✅ 推荐做法：
  wx.login() → code → 后端换 token → storage 存储
  Token 放在请求 Header 中
  敏感操作二次确认

❌ 禁止做法：
  将 token 拼接在 URL query 中
  将用户手机号明文存储在 storage
  前端硬编码 API Key
  跳过 wx.login 直接使用 openid 做鉴权
```

### 6.4 隐私合规

```json
// app.json 中启用隐私协议
{
  "__usePrivacyCheck__": true
}
```

**合规清单：**

- [ ] 首次启动展示《用户协议》+《隐私政策》，需勾选同意才能继续使用
- [ ] `app.json` 声明 `__usePrivacyCheck__`
- [ ] 隐私接口调用前获取用户授权（如相机、麦克风等）
- [ ] 不在 localStorage/storage 存储个人信息未脱敏
- [ ] 小程序后台「用户隐私保护指引」与实际采集行为匹配

### 6.5 AI 审核合规

| 要求 | 实现 |
|------|------|
| AI 生成内容标识 | 在消息气泡中标注 "AI 生成" 水印（灰色小字） |
| 停止生成功能 | Composer 中提供明确的"停止"按钮（已在 P0 定义） |
| 举报/反馈入口 | 设置页放置客服入口；P1 加入点赞/点踩 |
| 内容安全抽检 | 输入端调用 `security.msgSecCheck`；输出端可选抽检 |

---

## 7. 样式与主题系统

### 7.1 单位规范

| 用途 | 单位 | 说明 |
|------|------|------|
| 布局和间距 | `rpx` | 响应式设计基准 |
| 边框 | `1rpx` | 统一一种，不混用真 1px |
| 字体大小 | `rpx` | 跟随屏幕宽度缩放 |
| 阴影 | `rpx` | `box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.08)` |

### 7.2 CSS 变量（Design Token）

- 所有颜色、字号、间距通过 CSS 变量定义
- 页面/组件中引用变量，不用硬编码值
- 深色模式（P1）：在 `page` 级别设置 `[theme="dark"]` 覆盖变量

```css
/* 浅色 */
:root { --color-bg-page: #F9FAFB; --color-text-primary: #1A1A1A; }

/* 深色 */
[theme="dark"] { --color-bg-page: #111827; --color-text-primary: #F9FAFB; }
```

### 7.3 禁止事项

- ❌ WXML 中写内联 `style=""`（动态 `--var` 除外）
- ❌ 不同组件对同一元素使用不同颜色值
- ❌ 未在 `tokens.wxss` 中定义的新颜色

---

## 8. 错误处理、日志与安全

### 8.1 错误分级

| 级别 | 定义 | 示例 | 用户可见 | 上报 |
|------|------|------|----------|------|
| **UserFacing** | 影响功能的明确错误 | 网络超时、服务端 500 | Toast + 文字提示 + 重试按钮 | ✅ |
| **SilentRetry** | 自动恢复的错误 | 临时网络抖动、重连 | 不可见 | ✅（仅计数） |
| **Fatal** | 崩溃级错误 | 内存溢出、白屏 | 友好降级页 | ✅ |

### 8.2 日志系统

```typescript
// services/Logger.ts
enum LogLevel { DEBUG = 0, INFO = 1, WARN = 2, ERROR = 3 }

const Logger = {
  level: __DEV__ ? LogLevel.DEBUG : LogLevel.WARN,

  debug(module: string, ...args: any[]) { this._log(LogLevel.DEBUG, module, args) },
  info(module: string, ...args: any[]) { this._log(LogLevel.INFO, module, args) },
  warn(module: string, ...args: any[]) { this._log(LogLevel.WARN, module, args) },
  error(module: string, ...args: any[]) { this._log(LogLevel.ERROR, module, args) },

  _log(level: LogLevel, module: string, args: any[]) {
    if (level < this.level) return
    const prefix = `[${new Date().toISOString()}][${module}]`
    console[level](`${prefix}`, ...args)
  }
}
```

**生产日志规则：**

- ❌ 不打印完整的 WS payload
- ✅ 仅打印 `messageId` + `error_code` + 简要上下文
- ✅ 前端埋点上报错误（独立上报接口）

### 8.3 安全规范

| 类别 | 要求 |
|------|------|
| XSS 防护 | Markdown 渲染走白名单；禁止 `innerHTML` 直接绑定用户数据 |
| 密钥管理 | API Key / Secret 仅存在于后端；小程序仅持有短期 Token |
| 输入清洗 | 用户输入在发送到后端前做一次长度截断和基础清洗 |
| 数据安全 | 不在 `storage` 中存放 token 的明文（可选加密） |
| 域名白名单 | 开发环境域名在微信公众平台手动配置为可信域名 |

---

## 9. Git 工作流与 Code Review

### 9.1 分支模型

```
main              ← 生产就绪，随时可发布
  └── develop     ← 集成分支，所有 feature 合并到这里
       ├── feature/auth-login
       ├── feature/stream-chat
       ├── feature/think-block
       └── fix/ws-reconnect
```

**分支命名：**

| 类型 | 格式 | 示例 |
|------|------|------|
| 功能 | `feature/<short-desc>` | `feature/deep-thinking-toggle` |
| 修复 | `fix/<short-desc>` | `fix/ws-frame-ordering` |
| 重构 | `refactor/<short-desc>` | `refactor/split-composer` |
| 文档 | `docs/<short-desc>` | `docs/add-prd` |

### 9.2 Commit 规范

采用 [Conventional Commits](https://www.conventionalcommits.org/)：

```
<type>(<scope>): <subject>

<body> (optional)
<footer> (optional)
```

**Type：** `feat` / `fix` / `docs` / `style` / `refactor` / `perf` / `test` / `build` / `ci` / `chore` / `revert`

**示例：**

```
feat(chat): add deep thinking toggle to composer

- Add ThinkingToggle component
- Wire up thinkingEnabled flag in StreamService
- Persist toggle state to backend preference

Closes #42
```

### 9.3 Pull Request 规范

PR 必须包含：

1. **功能描述** — 解决了什么问题，做了什么改动
2. **截图对比** — 至少一张主路径前后对比截图
3. **流式录屏** — 涉及流式的改动需提供 Gif 或录屏
4. **自测清单** — 列出已验证的验收项
5. **影响范围** — 受影响的模块和服务

### 9.4 Code Review 检查清单

| 检查项 | 说明 |
|--------|------|
| 文件大小 | 是否超过行数限制？ |
| 分层正确 | Page 是否直接调了 Service/WX API？ |
| 竞态处理 | 会话切换是否有 abort + requestId 校验？ |
| 错误处理 | 是否处理了所有可能的错误路径？ |
| 日志级别 | 生产环境是否泄露敏感信息？ |
| 分包边界 | 是否跨分包 require 了文件？ |
| Token 安全 | Token 是否在 URL 中出现？ |
| 无障碍 | 点击区域 ≥ 88rpx？ |

---

## 10. 测试规范

### 10.1 最小测试集

| 测试类型 | 覆盖范围 | 工具 |
|----------|----------|------|
| 单元测试 | `StreamService` 帧解析、竞态逻辑、重连策略 | Jest + ts-jest |
| 组件快照 | MessageList 渲染树（3 种状态：空、流式、完成） | miniprogram-snapshot（可选） |
| E2E | 登录 → 发送 → 等待完成 → 查看历史 | miniprogram-automator（后续） |

### 10.2 关键测试用例 — StreamService

```typescript
// tests/services/StreamService.test.ts

describe('StreamService', () => {
  it('should append delta text to correct block by blockType', () => {
    // Given: blockType=reasoning 的 chunk
    // When: receiveChunk()
    // Then: sessionStore 中对应 message 的 reasoning block text 追加 delta
  })

  it('should ignore chunks with mismatched requestId', () => {
    // Given: requestId=1 的连接收到 requestId=2 的帧
    // When: handleRawMessage()
    // Then: 帧被丢弃，不写入任何状态
  })

  it('should retry connection with exponential backoff', () => {
    // Given: onClosed 触发 3 次
    // When: ...
    // Then: 延迟分别为 1s, 2s, 4s；第 4 次放弃
  })

  it('should stop all activity when stop() is called mid-stream', () => {
    // Given: streaming 状态，有 in-flight chunks
    // When: stop()
    // Then: 所有后续帧被丢弃，status=stopped
  })
})
```

### 10.3 CI/CD 集成

```yaml
# .github/workflows/ci.yml (示例)
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run lint
      - run: npm run test
      - run: npm run build
```

---

## 11. 性能红线

| 红线项 | 阈值 | 检测方式 |
|--------|------|----------|
| 主包体积 | ≤ 2 MB | `npm run build` 后目录大小 |
| 单分包体积 | ≤ 1.5 MB | 同上 |
| 单个 .ts 文件 | ≤ 400 行 | ESLint plugin 或 Husky pre-commit |
| 单个 .wxml 文件 | ≤ 200 行 | Lint |
| 单个 .wxss 文件 | ≤ 300 行 | Lint |
| 图片大小 | 单张 ≤ 500KB | CI 检查 |
| Markdown 单次渲染节点数 | ≤ 500 | 超时截断告警 |
| 首屏耗时 | < 1.5s | 真机调试 |
| 列表渲染 FPS | ≥ 50fps（百条数据） | WeChat DevTools Performance 面板 |

---

## 12. DeepSeek 差异约束

以下差异需在开发中始终遵守，防止产品范围蔓延：

| DeepSeek 网页版 | 本小程序 P0 | 本小程序 P1 | 备注 |
|-----------------|-------------|-------------|------|
| 宽屏常驻左侧栏 | 抽屉式侧栏 + 顶部「历史」入口 | 平板横屏分栏 | 移动优先，不要强行复刻桌面布局 |
| 文件拖拽上传 | — | 相册 / 聊天文件选择 | MVP 暂不支持文件 |
| 语音输入 | — | `wx.getRecorderManager` 语音转文字 | 记录在案，后续迭代 |
| 插件式对话导航 | — | 长对话锚点索引（章节导航） | 记录在案，后续迭代 |
| 多模型同时对话 | 仅单模型（后端可配） | — | 第一期固定一个模型 |
| 国际化 | 仅中文 | — | 不处理 i18n |
| Web 搜索增强 | — | — | 本期不涉及联网搜索 |

---

*— End of Code Standards —*
