# 仿 DeepSeek Chat 微信小程序 — 产品需求详情（PRD）

> **文档版本：** v0.1  
> **状态：** Draft  
> **最后更新：** 2026-05-25

---

## 1. 产品概述

### 1.1 产品定位

**产品名（占位）：** AI 对话助手小程序

面向微信用户的极简 AI 对话产品，核心体验对标 [DeepSeek Chat](https://chat.deepseek.com/) 网页版，提供流畅的流式打字、可选深度推理（思考模式）、多轮会话管理。

### 1.2 目标用户

| 用户类型 | 描述 |
|----------|------|
| C 端普通用户 | 日常问答、文案创作、代码辅助 |
| 进阶用户 | 需要深度推理能力处理复杂问题 |
| 企业内用（后续） | 内部知识问答场景 |

### 1.3 核心价值主张

1. **低门槛对话** — 微信扫码即开，无需下载 APP
2. **流式可读** — 逐字输出的阅读体验，首 token 感知 < 1s
3. **历史可续聊** — 完整会话管理：新建、重命名、删除、回溯
4. **深度思考可选** — 复杂问题时开启"深度思考"，展示思考过程与结论分离

### 1.4 约束条件

- **仅微信小程序平台**，不兼容 H5 / APP / 其他渠道
- 技术栈默认 **微信原生 + TypeScript**
- 遵守微信小程序审核规则，AI 类目合规要求
- 主包体积 ≤ 2M，单分包 ≤ 1.5M

---

## 2. 用户角色与权限

| 角色 | 登录态 | 可用能力 | 限制 |
|------|--------|----------|------|
| **游客** | 未登录 | 浏览引导页，查看功能介绍 | 无法发送消息，无法查看历史 |
| **登录用户** | `wx.login` + 后端 Token | 全部 P0 功能：发消息、历史管理、深度思考 | 每日免费次数上限（后端配置） |
| **会员** | 付费认证 | 更高配额、不限深度思考次数、优先响应 | — |

> **待定（TBD）：** 是否允许游客试用 1~2 次？建议 MVP 阶段直接引导登录。

---

## 3. 信息架构与页面

```
启动/Bootstrap
├── 登录页（wx.login 静默登录 + 授权弹窗）
│   └── 首次使用：用户协议 + 隐私政策（必勾选）
│
├── 对话主页（核心页）
│   ├── 空态欢迎屏（品牌 Slogan + 快捷提问 chips）
│   ├── 对话流（用户/AI 气泡交替）
│   │   ├── AI 思考块（可折叠，P0）
│   │   ├── AI 正文（Markdown 渲染，P0）
│   │   └── 操作栏（复制/重新生成，P0）
│   ├── 输入区（多行文本 + 发送/停止，P0）
│   ├── 顶部「历史」按钮 → 抽屉侧栏
│   └── 底部设置入口
│
├── 侧栏抽屉（非全屏页面，组件形式）
│   ├── 「新建对话」按钮
│   ├── 历史会话列表（分页加载）
│   │   └── 长按 / 右滑 → 重命名 & 删除
│   └── 底部：账号信息 & 设置
│
├── 设置页（分包加载）
│   ├── 用户协议
│   ├── 隐私政策
│   ├── AI 使用须知
│   ├── 清理缓存
│   ├── 版本号 & 客服
│   └── 退出登录
│
└── 关于页
    ├── 产品介绍
    ├── 常见问题
    └── 意见反馈
```

### P0 页面清单

| # | 页面 | 路径 | 分包 | 备注 |
|---|------|------|------|------|
| 1 | 启动/Bootstrap | `pages/entry/index` | 主包 | 判断登录态 → 跳转 |
| 2 | 登录页 | `pages/login/index` | 主包 | wx.login + 手机号授权(可选) |
| 3 | 对话主页 | `pages/chat/index` | `packages/chat-core` | 核心交互 |
| 4 | 设置 | `pages/settings/index` | `packages/account` | — |
| 5 | 协议页组 | `pages/agreement/*` | `packages/account` | 用户协议/隐私/须知 |

### P1 页面（后续迭代）

| # | 页面 | 说明 |
|---|------|------|
| 1 | 会员中心 | 积分余额、订阅管理 |
| 2 | 反馈中心 | 点赞/点踩详述、意见反馈表单 |
| 3 | 分享卡片预览 | 自定义转发内容 |

---

## 4. 功能需求详细说明

### 4.1 对话主界面（P0）⭐

#### 4.1.1 空态欢迎屏

- **触发条件：** 无活跃会话时显示
- **内容：**
  - 品牌 Logo + Slogan（如"你的 AI 智能伙伴"）
  - 3~5 个快捷提问示例 Chips（点击自动填入输入框并发送）
  - 下方引导语："支持深度思考模式，让回答更深入"
- **交互：** 点击 Chip 自动填入 Composer；滑动切换不同推荐话题

#### 4.1.2 用户消息气泡

| 属性 | 规范 |
|------|------|
| 对齐 | 右侧 |
| 背景色 | 主题主色（默认蓝色） |
| 文字颜色 | 白色 |
| 圆角 | 上左/上右 16rpx，下左/下右 16rpx |
| 最大宽 | 92% 屏幕宽 |
| 超长处理 | > 8 行折叠，显示「展开」按钮 |

#### 4.1.3 AI 消息气泡

| 属性 | 规范 |
|------|------|
| 对齐 | 左侧 |
| 头像 | AI Bot 头像（左上角） |
| 背景色 | 浅灰/白色 |
| 文字颜色 | 深色（#1a1a1a） |
| 最大宽 | 92% 屏幕宽 |
| 流式行为 | 增量追加，滚动锚定底部 |

##### 4.1.3.1 思考块 ThinkBlock（P0）

- **显示条件：** 深度思考开关开启时
- **行为：**
  - 思考中：展示标题 "🧠 思考中…" + 旋转动画
  - 思考完成：默认收起，折叠区域显示 "已进行 XX 步思考 · 点击查看"
  - 用户点击：展开/收起切换
  - 正文在折叠区域下方展示
- **API 映射：** `reasoning_content` → ThinkBlock，`content` → 正文

##### 4.1.3.2 Markdown 渲染（P0）

- 支持：标题、粗体、斜体、代码块、行内代码、有序/无序列表、链接、引用、分隔线
- **不支持：** 表格（P1）、数学公式（P2）、图片（P2）
- 实现方式：统一走 `MarkdownService.toNodes()` → 渲染为 rich-text HTML 或自定义节点树

##### 4.1.3.3 操作栏 AnswerActions（P0）

每轮 AI 回复完成后，气泡下方展示操作栏：

| 操作 | 行为 |
|------|------|
| 📋 复制 | 复制 AI 回复全文（含 Markdown 源码） |
| 🔄 重新生成 | 基于同一 user 消息重新请求，旧回复标记"已替代"或移除 |
| 👍👎 反馈（P1） | 点踩弹出原因选择 |

#### 4.1.4 深度思考开关（P0）⭐

- **位置：** Composer 上方，独立 Toggle
- **默认值：** 关闭（全局记忆，跨会话持久化）
- **开启后：**
  - WS 请求携带 `thinkingEnabled: true`
  - 后端输出 `reasoning` + `content` 两块
  - UI 依次展示：思考中 → 思考完成（可折叠）→ 正文
- **关闭时：** 只显示正文，隐藏思考块

#### 4.1.5 停止生成（P0）⭐

- **触发：** AI 流式回复中，Composer 的发送键变为"停止"按钮
- **行为：**
  - 点击后向 WebSocket 发送中止信号（或关闭连接）
  - 500ms 内 UI 必须停止滚动、锁定输入区
  - 保留已生成的所有内容（包括部分完成的段落）
  - 停止后可重新生成或继续对话

#### 4.1.6 重新生成（P0）

- **触发：** 点击 AI 消息的操作栏「重新生成」
- **行为：**
  - 携带 `parentMessageId` 向后端发起新请求
  - 原 AI 消息渐隐或标记 "↻ 已被替代"
  - 新消息在原位置流式输出
  - 重新生成计数上限：3 次/条（防滥用）

---

### 4.2 侧栏与会话管理（P0）⭐

#### 4.2.1 侧栏形态

- **移动端：** 抽屉面板（从左侧滑出），遮罩层点击关闭
- **手势：** 从屏幕左边缘右滑打开，左滑关闭
- **宽度：** 85% 屏幕宽，最大 375px

#### 4.2.2 新建对话

- **触发：** 侧栏顶部 "+" 按钮
- **行为：**
  - 清空当前对话消息列表
  - 生成新 `conversationId`
  - 返回首页空态
  - 如果当前有未保存的对话 → 提示"是否保存当前对话到历史？"

#### 4.2.3 历史会话列表

| 属性 | 规范 |
|------|------|
| 排序 | 更新时间倒序（最近的在前） |
| 加载策略 | 瀑布流分页，首屏 20 条，每次加载更多 20 条 |
| 展示字段 | 标题（截断 20 字符）、更新时间（相对时间） |
| 标题来源 | 后端自动生成（首问摘要）或用户手动重命名 |
| 选中态 | 高亮当前会话，侧栏自动关闭 |

#### 4.2.4 会话操作

| 操作 | 行为 |
|------|------|
| **重命名** | 点击/长按 → 弹出编辑器 → 确认保存；空标题回退到首问前 20 字 |
| **删除** | 长按 → 确认弹窗「删除后不可恢复，确定要删除这个会话吗？」→ 确认后调用 DELETE 接口 → 列表刷新 |

#### 4.2.5 未登录态

- 侧栏展示登录引导区："登录后查看所有对话历史"
- 不展示历史列表
- 不展示新建对话按钮（或置灰 + 点击引导登录）

#### 4.2.6 会话切换竞态（关键）⭐

- **前置条件：** 用户在流式回复中切换会话
- **强制行为：**
  1. 立即中止（abort）当前 WS 连接
  2. 清空当前消息列表
  3. 忽略任何仍在途（in-flight）的 WS 消息帧
  4. 校验新 WS 返回的 `conversation_id` 与目标一致
- **实现建议：** 每条 WS 消息附带 `requestId`，服务端在 abort 后拒绝或标记过期

---

### 4.3 输入区 Composer（P0）⭐

#### 4.3.1 基本规格

| 属性 | 值 |
|------|-----|
| 类型 | 多行文本输入 |
| 最大字数 | 4,000 字符（前端实时校验 + 软提示） |
| 自适应高度 | 初始 1 行，随输入扩展到最多 6 行，超出滚动 |
| 最小高度 | 88rpx（符合无障碍点击区域） |
| 键盘类型 | 默认键盘；换行通过工具栏 ↵ 按钮（小程序无 Shift+Enter） |

#### 4.3.2 交互逻辑

| 场景 | 行为 |
|------|------|
| 输入为空时 | 发送按钮置灰不可点 |
| 正在流式回复中 | 发送按钮变"停止"按钮；输入区禁用 |
| 输入 ≥ 4000 字符 | 红色提示"超出最大字数"，禁止发送 |
| 发送成功 | 清空输入框，消息出现在列表中 |
| 发送失败 | 显示错误 toast + 行内重试按钮 |

#### 4.3.3 参数传递

发送时携带：
```json
{
  "conversationId": "<string>",
  "content": "<user input text>",
  "thinkingEnabled": <boolean>,
  "model": "<current model selection>",
  "parentId": "<null, always start new turn>"
}
```

---

### 4.4 账号与登录（P0）

#### 4.4.1 登录流程

```mermaid
sequenceDiagram
    participant U as 用户
    participant MP as 小程序
    participant WX as 微信
    participant BE as 后端

    U->>MP: 打开小程序
    MP->>WX: wx.login() → code
    MP->>BE: POST /auth/mp-login {code}
    BE-->>MP: {accessToken, refreshToken, expiresIn}
    MP->>MP: 存储 token (storage)
    MP->>U: 进入对话主页
```

#### 4.4.2 Token 管理

| 项目 | 规范 |
|------|------|
| 存储 | `wx.setStorageSync('token', accessToken)` |
| 有效期 | access_token 2h / refresh_token 7d（后端定） |
| 刷新 | 接口返回 401 → 自动调 refresh 接口；失败 → 跳转登录页 |
| 敏感信息 | **禁止**入 URL query / hash |

#### 4.4.3 退出登录

- **入口：** 设置页底部"退出登录"
- **二次确认：** "退出后本地数据将被清除，确定退出？"
- **行为：**
  1. 清除本地 storage 中的 token 和 session 缓存
  2. 清除内存中的 store 状态
  3. 跳转回启动页（重新走 bootstrap 流程）

---

### 4.5 消息能力（P1）

| 能力 | 优先级 | 说明 |
|------|--------|------|
| **复制全文** | P0 | 复制 Markdown 源码 |
| **复制代码块** | P1 | 识别代码块 → 仅复制该段 |
| **点赞/点踩** | P1 | 上报满意度，点踩需选原因 |
| **分享单条回答** | P1 | 自定义转发内容 + 引导海报 |
| **语音输入** | P1 | `wx.getRecorderManager`，转文字后发送 |
| **文件上传** | P1 | 相册选取 / 聊天转发文件（后续扩展） |

---

### 4.6 设置与合规（P0）

#### 4.6.1 必审页面

| 页面 | 内容 | 审核注意 |
|------|------|----------|
| 用户协议 | 服务条款、责任限制、争议解决 | 上线前法务审核 |
| 隐私政策 | 数据采集范围、第三方 SDK 列表、用户权利 | 小程序后台隐私接口需匹配 |
| AI 使用须知 | AI 生成内容免责声明 | 建议显著展示，降低投诉风险 |

#### 4.6.2 功能项

| 功能 | 说明 |
|------|------|
| 清理缓存 | 清除本地消息缓存和图片缓存 |
| 版本号 | 展示 app.json 中 version 及构建日期 |
| 客服入口 | 跳转微信小程序客服会话 (`<button open-type="contact">`) |
| 意见反馈 | 轻量表单：类型下拉 + 文本输入 + 截图（P1） |

---

## 5. 后端接口契约

> ⚠️ 以下为初步约定，需与后端团队联调后定稿。

### 5.1 REST API

| 接口 | Method | Header | Body / Params | 返回 |
|------|--------|--------|---------------|------|
| `/auth/mp-login` | POST | — | `{ code: string }` | `{ accessToken, refreshToken, expiresIn }` |
| `/auth/refresh` | POST | Authorization: Bearer | `{ refreshToken }` | `{ accessToken, refreshToken?, expiresIn }` |
| `/conversations` | GET | Auth | — | `{ total, list: [{ id, title, updatedAt }] }` |
| `/conversations` | POST | Auth | `{ title?: string }` | `{ id, title }` |
| `/conversations/:id` | GET | Auth | — | `{ id, title, createdAt, messages[] }` |
| `/conversations/:id` | PATCH | Auth | `{ title: string }` | `{ id, title }` |
| `/conversations/:id` | DELETE | Auth | — | `{ success: boolean }` |
| `/conversations/:id/messages` | GET | Auth | `?before=<msgId>&limit=20` | `{ prevCursor, messages[] }` |
| `/messages/:id/feedback` | POST | Auth | `{ messageId, score: 1\|-1, reason?: string }` | `{ success }` |

### 5.2 WebSocket 流式协议

**连接：**

```
wss://<domain>/chat/stream?token=<accessToken>&conversation_id=<id>&thinking=<0|1>&model=<name>
```

**客户端 → 服务端消息：**

```typescript
// 初始化请求（WS 建立后发一次）
interface StreamRequest {
  type: 'start';
  conversationId: string;
  content: string;       // 用户输入
  thinkingEnabled: boolean;
  model?: string;
  parentId?: string;     // 用于 regenerate
}

// 中止请求
interface AbortRequest {
  type: 'abort';
  requestId: string;
}
```

**服务端 → 客户端事件：**

```typescript
// Token chunk
interface StreamChunk {
  type: 'chunk';
  requestId: string;
  blockType: 'hint' | 'reasoning' | 'content';
  delta: string;         // 增量文本
  conversationId: string;
  messageId?: string;    // 首次 chunk 附带
  seq: number;           // 序列号，用于排序和竞态检测
}

// 结束信号
interface StreamDone {
  type: 'done';
  requestId: string;
  conversationId: string;
  messageId: string;
  stopReason?: 'end_turn' | 'max_tokens' | 'error';
}

// 错误
interface StreamError {
  type: 'error';
  code: string;          // 业务错误码
  message: string;       // 用户可见文案
  requestId?: string;
}
```

**时序图：**

```mermaid
sequenceDiagram
    participant C as 客户端 StreamService
    participant W as WebSocket
    participant S as 后端 LLM 网关

    C->>W: connect(url)
    W-->>C: onOpen
    C->>W: {"type":"start",...}
    W->>S: forward
    S-->>W: {"type":"chunk","blockType":"reasoning","delta":"..."}
    W-->>C: emit chunk
    C->>UI: 渲染思考块
    S-->>W: {"type":"chunk","blockType":"content","delta":"..."}
    W-->>C: emit chunk
    C->>UI: 渲染正文
    S-->>W: {"type":"done",...}
    W-->>C: emit done
    C->>UI: 完成态，展示操作栏
```

---

## 6. 非功能需求

### 6.1 性能指标

| 指标 | 目标值 | 测量方式 |
|------|--------|----------|
| 主包体积 | ≤ 1.2 MB | 编译后 `dist/build/weapp/` |
| 单分包体积 | ≤ 1.5 MB | 同上 |
| 首屏加载（FCP） | < 1.5s（中端机） | 真机调试 Performance |
| 首 token 延迟 | < 1s（正常网络） | 埋点：发送时间 → 首个 chunk 到达 |
| 消息列表渲染 | 100 条流畅滚动 | 真机测试 |
| 键盘弹出延迟 | < 300ms | 真机测试 |

### 6.2 稳定性

| 指标 | 目标 |
|------|------|
| 崩溃率 | < 0.1% |
| 流式中断恢复 | 提供明确提示 + 一键重试 |
| 网络超时处理 | 请求超时 15s，给出可重试 toast |

### 6.3 安全性

| 项目 | 要求 |
|------|------|
| 传输安全 | 全链路 HTTPS/WSS，禁止明文 |
| Token 存储 | 本地加密存储，不在 network 日志中出现 |
| 内容安全 | 输入调用微信 `security.msgSecCheck`，输出抽检 |
| XSS 防护 | Markdown 白名单渲染，禁 `<script>` / `javascript:` |
| 密钥 | 所有 API Key 仅在服务端，小程序不持有 |

### 6.4 兼容性

| 项目 | 最低要求 |
|------|----------|
| 微信基础库 | ≥ 2.25.0 |
| iOS | 微信最新两版 + 倒数第三版 |
| Android | 微信最新两版 + 倒数第三版 |
| 系统版本 | iOS 12+, Android 7.0+ |

### 6.5 可观测性（埋点）

| 事件名 | 触发时机 | 附带字段 |
|--------|----------|----------|
| `mp.chat.send` | 用户点击发送 | `conversation_id`, `message_length`, `thinking_enabled` |
| `mp.chat.first_token` | 首个 WS chunk 到达 | `conversation_id`, `elapsed_ms` |
| `mp.chat.complete` | WS done 事件 | `conversation_id`, `total_tokens`, `elapsed_ms` |
| `mp.chat.stop` | 用户点击停止 | `conversation_id`, `elapsed_ms` |
| `mp.chat.error` | 任意错误 | `error_code`, `error_msg`, `module` |
| `mp.chat.regenerate` | 重新生成 | `conversation_id`, `attempt` |
| `mp.chat.copy` | 复制消息 | `message_id` |

---

## 7. 版本规划

### v0.1 MVP（核心闭环）

**目标：** 能跑通「登录 → 发消息 → 流式回复 → 看历史」全流程

| 模块 | 包含 |
|------|------|
| 登录 | wx.login 静默登录 + Token 管理 |
| 对话 | 单会话流式收发、思考块 UI |
| 侧栏 | 新建对话、历史列表（只读） |
| 合规 | 用户协议 + 隐私政策弹窗 |

**验收标准：**
- [ ] 新用户打开 → 同意协议 → 登录 → 看到空态欢迎
- [ ] 输入消息 → 流式输出 AI 回复 → 可查看/可折叠思考块
- [ ] 点击停止 → 立刻停止并保留已有内容
- [ ] 侧栏新建对话 → 回到空态
- [ ] 侧栏历史列表 → 能看到刚才的对话 → 点击进入恢复上下文

### v0.2 交互增强

| 模块 | 新增 |
|------|------|
| 消息操作 | 复制全文、重新生成（≤3次） |
| 会话管理 | 重命名、删除（二次确认） |
| 体验优化 | 骨架屏、空态引导、Toast 规范化 |
| 输入区 | 字数统计、草稿保留（OFF） |

### v0.3 商业化准备

| 模块 | 新增 |
|------|------|
| 会员体系 | 积分/订阅展示、用量统计 |
| 反馈系统 | 点赞/点踩、意见反馈表单 |
| 分享 | 自定义转发卡片 |
| 语音 | 语音输入（P1 能力） |

---

## 8. 风险与依赖

### 8.1 高风险

| 风险 | 影响 | 应对方案 |
|------|------|----------|
| **微信 AI 类目审核** | 可能不被批准或不通过初审 | 提前申请类目资质；准备 AI 内容安全说明文档 |
| **内容安全责任** | 用户利用 AI 生成违规内容 | 接入微信内容安全接口 + 关键词过滤 + 举报机制 |
| **大段 Markdown 渲染性能** | 长文卡顿、白屏 | 虚拟列表 / 分片渲染；限制单次渲染长度阈值 |

### 8.2 中等风险

| 风险 | 应对方案 |
|------|----------|
| WS 断连频繁 | 指数退避重连（≤3次）+ 明确的重连提示 UI |
| 分包大小超限 | 尽早做分包拆分 + 资源压缩；定期监控各包体积 |
| 并发会话导致内存泄漏 | 严格的生命周期管理；页面销毁时 dispose 所有 Service |

### 8.3 依赖

| 依赖 | 状态 | 说明 |
|------|------|------|
| 后端 LLM 网关 | 未启动 | 需要提供 WS 流式接口；需对齐协议 |
| 后端 REST API | 未启动 | 会话 CRUD + auth |
| 微信内容安全接口 | 需开通 | 小程序后台 → 开发管理 → 接口设置 |
| AI 服务类目 | 需申请 | 小程序后台 → 设置 → 服务类目 |

---

## 9. 附录

### 附录 A：环球通能力映射表（非 P0，仅作参考）

| 环球通现有能力 | 是否纳入本 PRD | 说明 |
|----------------|----------------|------|
| 查人 / 查企 | ❌ 否 | 垂直业务能力，独立 PRD |
| 发票查询 | ❌ 否 | 垂直业务能力，独立 PRD |
| WebSocket 分块经验 | ✅ 参考 | 作为推荐实现方案写入代码规范 |
| hint/think/content 块渲染 | ✅ 参考 | 已有验证，避免重复踩坑 |

### 附录 B：术语表

| 术语 | 定义 |
|------|------|
| 深度思考 | 模型输出推理链（chain of thought）的能力，对应 API 的 `reasoning_content` 字段 |
| 思考块 | ThinkBlock 组件，用于展示和折叠推理链 |
| 流式 | Server-Sent Events / WebSocket 增量推送，逐 token 更新 UI |
| 竞态 | 快速切换会话时新旧 WS 消息交叉的问题 |
| 分包 | 微信小程序的 subPackages 机制，按需加载 |

### 附录 C：竞品参照

| 竞品 | 借鉴点 | 差异化 |
|------|--------|--------|
| DeepSeek Chat | 整体布局、思考模式、Markdown 渲染 | 微信小程序载体、更轻量的交互 |
| Kimi | 移动端友好度 | 更专注 AI 对话本身，减少社交元素 |
| 文心一言小程序 | 微信生态适配经验 | 更简洁的设计哲学 |

---

## 10. 决策记录（ADR）

### ADR-001：为什么选择微信原生而非 uni-app？

**背景：** 团队可能有 uni-app 经验，但本项目是 greenfield，目标仅为微信小程序。

**决策：** 采用微信原生 + TypeScript。

**理由：**
1. 主包体积控制最精确，无框架 overhead
2. `lazyCodeLoading` 对分包粒度最好控
3. 流式场景下原生 WebSocket API 最直接
4. 调试体验和官方文档完善度最佳
5. 不需要条件编译，代码零冗余

**反例：** 如果团队同时需要支付宝/抖音等多端发布，则 re-evaluate。

### ADR-002：消息列表正序还是倒序？

**决策：** 正序（第一条在最上面）。

**理由：**
1. 符合自然阅读习惯
2. 流式锚定底部体验更好（新消息始终可见）
3. 向下拉加载更多历史的交互模式成熟
4. DeepSeek 网页版也为正序

**权衡：** 长对话中跳转到顶部性能较差 —— 通过分页加载缓解，不一次性加载全部历史。

---

*— End of PRD —*
