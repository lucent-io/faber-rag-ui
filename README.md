# Faber RAG UI

基于 TypeScript + React + Vite 构建的 Faber RAG 系统前端界面

## 技术栈

- **框架**: React 18 + TypeScript
- **构建工具**: Vite
- **路由**: React Router v6
- **状态管理**: TanStack Query (React Query)
- **HTTP 客户端**: Axios
- **样式**: Tailwind CSS
- **图标**: Lucide React
- **图表**: Recharts

## 功能页面

1. **系统总览** - 显示组件配置和数据统计
2. **数据浏览** - 浏览已摄取的文档、片段和图片
3. **文档处理** - 上传文件、触发处理、删除文档
4. **查询历史** - 浏览查询追踪历史及阶段瀑布图
5. **评估面板** - 运行评估并查看指标
6. **MCP 查询** - 通过 MCP 协议进行智能查询

## 开发指南

### 环境要求

- Node.js 18+
- npm 或 yarn 或 pnpm

### 安装依赖

```bash
npm install
```

### 配置环境变量

复制 `.env.example` 到 `.env` 并根据需要修改：

```bash
cp .env.example .env
```

### 启动开发服务器

```bash
npm run dev
```

应用将在 `http://localhost:3000` 启动。

### 构建生产版本

```bash
npm run build
```

### 预览生产构建

```bash
npm run preview
```

## 项目结构

```
src/
├── components/          # React 组件
│   ├── ui/             # 基础 UI 组件
│   └── Layout.tsx      # 主布局组件
├── pages/              # 页面组件
│   ├── Overview.tsx
│   ├── DataBrowser.tsx
│   ├── IngestionManager.tsx
│   ├── QueryTraces.tsx
│   ├── EvaluationPanel.tsx
│   └── Query.tsx
├── services/           # API 服务层
│   └── api.ts         # API 客户端
├── types/             # TypeScript 类型定义
│   └── index.ts
├── utils/             # 工具函数
│   ├── cn.ts
│   ├── date.ts
│   └── number.ts
├── App.tsx            # 主应用组件
├── main.tsx           # 入口文件
└── index.css          # 全局样式
```

## 后端 API 集成

前端通过 API 服务层与后端通信。后端需要提供以下 API 端点：

### 配置服务
- `GET /api/config/components` - 获取组件配置
- `GET /api/config/collections/stats` - 获取集合统计

### 数据服务
- `GET /api/data/collections` - 获取集合列表
- `GET /api/data/documents` - 获取文档列表
- `GET /api/data/documents/:sourceHash/chunks` - 获取文档片段
- `GET /api/data/documents/:sourceHash/images` - 获取文档图片
- `DELETE /api/data/documents` - 删除文档
- `DELETE /api/data/reset` - 清空所有数据
- `POST /api/ingestion/upload` - 上传并处理文档

### 追踪服务
- `GET /api/traces` - 获取追踪列表
- `GET /api/traces/:traceId` - 获取单个追踪

### 评估服务
- `POST /api/evaluation/run` - 运行评估
- `POST /api/evaluation/evaluate-trace` - 评估单个追踪
- `GET /api/evaluation/history` - 获取评估历史

### MCP 服务
- `POST /api/mcp/query` - MCP 查询
- `GET /api/mcp/health` - MCP 健康检查

## 开发建议

### 添加新页面

1. 在 `src/pages/` 创建新的页面组件
2. 在 `src/App.tsx` 中添加路由
3. 在 `src/components/Layout.tsx` 的导航配置中添加链接

### 添加新 API 端点

1. 在 `src/types/index.ts` 中定义类型
2. 在 `src/services/api.ts` 中添加 API 函数
3. 在页面组件中使用 `useQuery` 或 `useMutation` 调用 API

## 许可证

MIT
