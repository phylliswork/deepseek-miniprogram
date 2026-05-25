# AI 对话助手 — DeepSeek 式微信小程序

> **状态：** Draft（规范文档已输出，业务代码待开发）  
> **最后更新：** 2026-05-25

---

## 📋 文档索引

| 文档 | 说明 |
|------|------|
| [产品需求详情 (PRD)](./docs/PRD_DEEPSEEK_STYLE_MP.md) | 功能模块、接口契约、验收标准、版本规划 |
| [代码规范](./docs/CODE_STANDARDS.md) | 目录分层、状态管理、流式协议、小程序专项、Git 规范 |
| [架构设计](./docs/ARCHITECTURE.md) | 模块图、WS 时序、竞态处理、分包策略、类图 |

---

## 🎯 项目定位

仿 [DeepSeek Chat](https://chat.deepseek.com/) 的极简 AI 对话微信小程序：

- **流式打字** — 逐 token 输出，首感知 < 1s
- **深度思考模式** — 推理链与正文分离，可折叠展示
- **会话管理** — 新建、重命名、删除、历史回溯
- **Markdown 渲染** — 标题、代码块、列表、引用等完整支持

---

## 🏗️ 项目结构

```
deepseek-miniprogram/
├── docs/                        # 📚 产品 & 技术文档
│   ├── PRD_DEEPSEEK_STYLE_MP.md
│   ├── CODE_STANDARDS.md
│   └── ARCHITECTURE.md
│
├── miniprogram/                 # 📱 小程序源码（待创建）
│   ├── app.ts / app.json / app.wxss
│   ├── pages/                   # 主包页面
│   ├── packages/                # 分包
│   ├── components/              # 全局组件
│   ├── services/                # 业务逻辑层
│   ├── stores/                  # 状态管理
│   ├── utils/                   # 工具函数
│   ├── styles/                  # Design Tokens
│   └── types/                   # TS 类型
│
├── test/                        # 🧪 测试
├── .eslintrc.js
├── .prettierrc
├── tsconfig.json
└── project.config.json          # 微信开发者工具配置
```

---

## 🚀 快速启动

### 前置条件

- **微信开发者工具** stable 版（建议最新版）
- **Node.js** ≥ 18
- **npm** / pnpm

### 初始化步骤

#### 1. 创建空项目骨架

```bash
# 创建 miniprogram 目录结构
mkdir -p miniprogram/{pages/{entry,login,chat},packages/{chat-core,account}/pages,\
  components,Services,stOrEs,utils,styles,types}

# 初始化基础文件
touch miniprogram/app.ts
touch miniprogram/app.json
touch miniprogram/app.wxss
touch miniprogram/sitemap.json
```

#### 2. 配置 app.json

参照 [CODE_STANDARDS.md §6](./docs/CODE_STANDARDS.md#61-分包策略) 中的 `app.json` 示例。

#### 3. 安装依赖

```bash
npm init -y
npm install -D typescript eslint prettier @typescript-eslint/eslint-plugin \
  @typescript-eslint/parser eslint-config-prettier
npx tsc --init
```

#### 4. 配置 ESLint + Prettier

参照 [CODE_STANDARDS.md §9](./docs/CODE_STANDARDS.md#9-git-工作流与-code-review)。

#### 5. 打开微信开发者工具

```
导入项目 → 选择本仓库根目录
AppID: 填写你的小程序 AppID（或选测试号）
编译模式: ES6
```

### 开发流程

```bash
# 启动开发者工具后
npm run lint          # 检查代码规范
npm run test          # 运行测试
npm run build         # 编译（如有构建步骤）

# 提交前自检
git add . && git commit -m "feat(chat): <描述>" && git push
```

---

## 📐 核心规范速览

### 文件行数硬限制

| 类型 | 上限 |
|------|------|
| Page (.ts) | 400 行 |
| Component (.ts) | 400 行 |
| Service | 300 行 |
| Store | 200 行 |

### 分包原则

- **主包** ≤ 2MB：仅 entry + login + chat shell
- **chat-core 分包**：对话核心逻辑
- **account 分包**：设置 + 合规页

### 命名规范

| 实体 | 风格 |
|------|------|
| 组件名 | PascalCase (`MessageList`) |
| 方法/变量 | camelCase (`sendMessage`) |
| 常量 | UPPER_SNAKE (`MAX_LENGTH`) |
| 页面路径 | kebab-case (`pages/chat/index`) |

---

## 🔗 关键技术点

### WebSocket 流式

```
客户端                          服务端
   │                              │
   ├─ connect(url) ─────────────▶ │
   ├─ {type:"start",...} ───────▶ │
   │                              │── generate → reasoning ──▶
   │◀─ {type:"chunk","blockType":"reasoning"} │
   │◀─ {type:"chunk","blockType":"content"}    │
   │◀─ {type:"done"}             │
   │                              │
```

详见 [ARCHITECTURE.md §4](./docs/ARCHITECTURE.md#4-websocket-流式时序)。

### 会话切换竞态保护

```
connect(A) → reqId=1     ←── 旧连接
stop(reqId=1)            ←── 中止信号
connect(B) → reqId=2     ←── 新连接
                         │
frame.requestId === expectedRequestId  ✅
frame.requestId !== expectedRequestId  ❌ 丢弃
```

详见 [ARCHITECTURE.md §5](./docs/ARCHITECTURE.md#5-会话切换竞态处理)。

---

## 📦 版本规划

| 版本 | 内容 |
|------|------|
| **v0.1 MVP** | 登录 + 单会话流式 + 思考块 UI + 历史列表 |
| **v0.2** | 重命名/删除/regenerate/复制/骨架屏 |
| **v0.3** | 会员配额/反馈/分享/语音输入 |

详见 [PRD §7](./docs/PRD_DEEPSEEK_STYLE_MP.md#7-版本规划)。

---

## 🔒 合规注意

- 微信 AI 类目资质需提前申请
- 接入 `security.msgSecCheck` 内容安全接口
- 首次启动强制用户协议 + 隐私政策勾选
- AI 生成内容需标注来源声明

---

## 🤝 Contributing

1. Fork → 创建 `feature/<short-desc>` 分支
2. 改动遵循 [代码规范](./docs/CODE_STANDARDS.md)
3. PR 附截图对比 + 流式录屏
4. Code Review 通过后方可合并到 `develop`

---

*— 基于 [DeepSeek Chat](https://chat.deepseek.com/) 交互体验的微信小程序实现 —*

---

## 🎮 Web 演示效果

你可以在浏览器中查看小程序的界面效果！

### 方法一：本地打开（推荐）

1. 下载 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 导入项目目录 `deepseek-miniprogram/miniprogram`
3. 点击「编译」即可看到界面

### 方法二：GitHub Pages 在线预览

> ⚡ **正在启用 GitHub Pages**，预计需要 1-2 分钟生效。

请访问：`https://phylliswork.github.io/deepseek-miniprogram/` （等待设置完成）

---

*AI 对话助手 — DeepSeek 式微信小程序*
