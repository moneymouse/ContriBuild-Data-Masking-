# ContriBuild Backend

> Notice: 本仓库为ContriBuild项目脱敏后的后端部分内容，删除了部分项目组件。
> 
ContriBuild 后端服务是一个基于 TypeScript 和 Express 的 Web3 贡献管理平台，集成了 Discord Bot、Twitter API、SBT（Soul Bound Token）等功能，用于管理项目贡献者、任务分配和激励体系。

## 📋 目录

- [功能特性](#功能特性)
- [技术栈](#技术栈)
- [项目结构](#项目结构)
- [快速开始](#快速开始)
- [环境配置](#环境配置)
- [API 文档](#api-文档)
- [开发指南](#开发指南)
- [测试](#测试)
- [部署](#部署)

## 功能特性

- **项目管理**: 创建、管理和追踪 Web3 项目
- **任务系统**: 任务创建、分配和进度跟踪
- **用户管理**: 用户认证、授权和信息管理
- **Discord 集成**: Discord Bot 自动化和社区管理
- **Twitter 集成**: Twitter OAuth 和社交功能
- **徽章系统**: 成就徽章和激励机制
- **SBT 功能**: Soul Bound Token 的铸造和管理
- **表单系统**: 自定义表单创建和数据收集
- **文件上传**: AWS S3 文件上传和管理
- **权限管理**: 基于角色的访问控制（RBAC）
- **缓存系统**: Redis 缓存优化性能
- **审计日志**: 完整的操作审计追踪

## 技术栈

### 核心框架
- **Node.js** + **TypeScript**: 类型安全的后端开发
- **Express**: Web 应用框架
- **Sequelize**: ORM 数据库操作

### 数据库
- **MySQL**: 主数据库
- **Redis**: 缓存和会话管理

### Web3 集成
- **Web3.js**: 以太坊区块链交互
- **Smart Contracts**: SBT 合约部署和管理

### 第三方集成
- **Discord.js**: Discord Bot 开发
- **Twitter API SDK**: Twitter 社交集成
- **AWS SDK**: S3 文件存储
- **JWT**: 用户认证
- **Canvas**: 图像处理

### 开发工具
- **Webpack**: 模块打包
- **Jest**: 单元测试和集成测试
- **ts-node**: TypeScript 运行时
- **nodemon**: 热重载开发

## 项目结构

```
contribuildBackend/
├── src/                          # 源代码目录
│   ├── app.ts     
│   ├── index.ts                  
│   ├── database.ts 
│   ├── env.ts                    
│   ├── snowflake.ts              # 雪花 ID 生成器
│   ├── routers/                  # API 路由层
│   ├── managers/                 # 业务逻辑管理层
│   ├── models/                   # 数据模型层
│   ├── app/                      
│   ├── bot/                      # Discord Bot
│   ├── utils/                   
│   ├── script/                   
│   └── SUB/                      # 子模块
│       └── ChainListener/       # 区块链监听器
├── script/                       
├── webpack/                      # Webpack 配置
├── projectData/                  # 项目数据存储
├── package.json                  # 项目依赖配置
└── tsconfig.json                # TypeScript 配置

```

## 快速开始

### 前置要求

- Node.js >= 14.x
- npm 或 yarn
- MySQL >= 5.7
- Redis >= 6.0
- 已配置的 AWS S3 账户（用于文件上传）

### 安装

```bash
# 克隆项目
git clone <repository-url>
cd contribuildBackend

# 安装依赖
npm install
```

### 环境配置

创建 `.env` 文件并配置以下环境变量：

```env
# 服务配置
NODE_ENV=development
PORT=3000
SECRET_KEY=your_secret_key

# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_NAME=contribuild
DB_USER=root
DB_PASSWORD=your_password

# Redis 配置
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Discord 配置
DISCORD_CLIENT_ID=your_discord_client_id
DISCORD_CLIENT_SECRET=your_discord_client_secret
DISCORD_BOT_TOKEN=your_discord_bot_token
DISCORD_REDIRECT_URI=http://localhost:3000/api/discord/callback

# Twitter 配置
TWITTER_CLIENT_ID=your_twitter_client_id
TWITTER_CLIENT_SECRET=your_twitter_client_secret
TWITTER_BEARER_TOKEN=your_twitter_bearer_token
TWITTER_REDIRECT_URI=http://localhost:3000/api/twitter/callback

# AWS S3 配置
AWS_ACCESS_KEY_ID=your_aws_access_key
AWS_SECRET_ACCESS_KEY=your_aws_secret_key
AWS_REGION=us-east-1
AWS_BUCKET_NAME=your_bucket_name

# Web3 配置
WEB3_PROVIDER_URL=https://mainnet.infura.io/v3/your_project_id
CONTRACT_ADDRESS=your_contract_address
PRIVATE_KEY=your_private_key
```

### 启动服务

```bash
# 开发环境（热重载）
npm run dev

# 使用 ts-node 启动
npm start

# 构建生产版本
npm run build

# 启动 Discord Bot
npm run bot

# 数据库开发模式
npm run DBDev

# 异步任务开发模式
npm run asyncDev
```

服务将在 `http://localhost:3000` 上运行。

## 🔧 环境配置

### 数据库初始化

1. 创建 MySQL 数据库：
```sql
CREATE DATABASE contribuild CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

2. 应用启动时会自动创建表结构（Sequelize sync）

### Redis 配置

确保 Redis 服务已启动：
```bash
# macOS (使用 Homebrew)
brew services start redis

# 检查 Redis 状态
redis-cli ping
```

## API 文档

### 基础路由

- `GET /api/snowflake` - 生成雪花 ID

### 认证相关
- `POST /api/auth/login` - 用户登录
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/logout` - 用户登出
- `GET /api/auth/profile` - 获取用户信息

### 项目管理
- `GET /api/project` - 获取项目列表
- `POST /api/project` - 创建项目
- `GET /api/project/:id` - 获取项目详情
- `PUT /api/project/:id` - 更新项目
- `DELETE /api/project/:id` - 删除项目

### 任务管理
- `GET /api/task` - 获取任务列表
- `POST /api/task` - 创建任务
- `GET /api/task/:id` - 获取任务详情
- `PUT /api/task/:id` - 更新任务
- `DELETE /api/task/:id` - 删除任务

### OAuth 认证
- `GET /api/discord/auth` - Discord OAuth 登录
- `GET /api/discord/callback` - Discord OAuth 回调
- `GET /api/twitter/auth` - Twitter OAuth 登录
- `GET /api/twitter/callback` - Twitter OAuth 回调

### SBT 相关
- `POST /api/SBT/deploy` - 部署 SBT 合约
- `POST /api/SBT/mint` - 铸造 SBT
- `GET /api/SBT/:address` - 查询 SBT 信息

### 徽章系统
- `GET /api/badge` - 获取徽章列表
- `POST /api/badge` - 创建徽章
- `POST /api/badge/award` - 授予徽章

### 表单系统
- `GET /api/form` - 获取表单列表
- `POST /api/form` - 创建表单
- `POST /api/form/submit` - 提交表单

### 文件上传
- `POST /api/upload` - 上传文件到 S3

### 管理员功能
- `GET /api/admin/getProjectUsers` - 导出项目用户数据
- `GET /api/admin/stats` - 获取统计信息

## 开发指南

### 添加新的 API 端点

1. 在 `src/routers/` 创建或编辑路由文件
2. 在 `src/managers/` 实现业务逻辑
3. 在 `src/models/` 定义数据模型（如需要）
4. 在 `src/app.ts` 中注册路由

示例：
```typescript
// src/routers/Example.router.ts
import { Router } from 'express';
import { exampleMgr } from '../managers/ExampleManager';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const data = await exampleMgr().getData();
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
```

### 数据库模型

使用 Sequelize TypeScript 装饰器定义模型：

```typescript
import { Table, Column, Model, DataType } from 'sequelize-typescript';

@Table({ tableName: 'examples' })
class Example extends Model {
  @Column({ type: DataType.STRING })
  name: string;

  @Column({ type: DataType.TEXT })
  description: string;
}

export default Example;
```

## 测试

项目使用 Jest 进行测试：

```bash
# 运行所有测试
npm test

# 运行特定测试文件
npm test -- Project.test.ts

# 查看测试覆盖率
npm test -- --coverage
```

测试文件位置：
- `src/routers/*.test.ts` - 路由测试
- `src/managers/test/` - 管理器测试
- `src/models/test/` - 模型测试

## 部署

### 生产环境构建

```bash
# 构建项目
npm run build

# 构建输出在 script/build/ 目录
node script/build/main.js
```

### Docker 部署（可选）

创建 `Dockerfile`:

```dockerfile
FROM node:16-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3000

CMD ["node", "script/build/main.js"]
```

构建和运行：
```bash
docker build -t contribuild-backend .
docker run -p 3000:3000 --env-file .env contribuild-backend
```

### 环境变量

确保生产环境配置了所有必需的环境变量，特别是：
- 数据库连接信息
- Redis 连接信息
- AWS 凭证
- Discord/Twitter API 密钥
- Web3 提供商 URL

## 贡献指南

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request