# xf-cli

一个基于 pnpm monorepo 的前端脚手架 CLI 工具，支持快速创建 Vue、React、Vanilla 项目模板。

## 安装

```bash
npm install -g xf-cli-cw
```

## 使用方法

### 创建项目

```bash
# 交互式创建（会提示选择模板）
xf-cli create my-app

# 指定模板创建
xf-cli create my-app -t react-ts
xf-cli create my-app --template vue-ts

# 使用远程模板仓库
xf-cli create my-app -t react-ts --remote https://github.com/user/repo
```

### 可用模板

| 模板名称 | 描述 |
|---------|------|
| `vue` | Vue 3 项目 |
| `vue-ts` | Vue 3 + TypeScript 项目 |
| `react` | React 项目 |
| `react-ts` | React + TypeScript 项目 |
| `vanilla` | 原生 JavaScript 项目 |
| `vanilla-ts` | 原生 TypeScript 项目 |

### 命令参数

| 参数 | 简写 | 说明 |
|------|------|------|
| `--template <name>` | `-t` | 指定模板名称 |
| `--remote <repo>` | `-r` | 使用远程模板仓库地址 |

### 其他命令

```bash
# 查看环境信息
xf-cli info

# 构建项目
xf-cli build

# 启动开发服务器
xf-cli serve

# 预览构建结果
xf-cli preview
```

## 项目创建后

创建项目成功后，按照提示执行以下命令：

```bash
cd my-app
npm install
npm run dev
```

## 目录校验

- 如果目标目录不存在，将自动创建
- 如果目标目录已存在但为空，将正常创建项目
- 如果目标目录已存在且非空，命令将终止并提示错误

## 开发

```bash
# 安装依赖
pnpm install

# 构建 CLI
pnpm build

# 开发模式（监听文件变化）
pnpm dev
```

## License

ISC
