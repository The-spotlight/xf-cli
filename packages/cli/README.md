# xf-cli

一个基于 pnpm monorepo 的前端脚手架 CLI 工具，支持快速创建 Vue、React、Vanilla 项目模板。

## 安装

### 全局安装（推荐）

```bash
npm install -g xf-cli-x
```

### 使用 npx（无需安装）

```bash
npx xf-cli-x create my-app
```

## 命令

### `create` - 创建新项目

创建一个新的前端项目，基于内置模板或远程模板。

```bash
xf-cli create <name> [options]
```

#### 参数

- `name` - 项目名称，也是创建的目录名

#### 选项

| 选项 | 简写 | 说明 |
|------|------|------|
| `--template <template>` | `-t` | 指定项目模板，可选值：vue, vue-ts, react, react-ts, vanilla, vanilla-ts |
| `--remote <repo>` | `-r` | 使用远程模板仓库（格式：`owner/repo` 或完整 URL） |

#### 使用示例

**交互式创建（推荐新手使用）**

```bash
xf-cli create my-app
```

执行后会提示选择模板，然后自动创建项目。

**指定模板创建**

```bash
# 创建 React + TypeScript 项目
xf-cli create my-app -t react-ts

# 创建 Vue + TypeScript 项目
xf-cli create my-app -t vue-ts

# 创建原生 JavaScript 项目
xf-cli create my-app -t vanilla
```

**使用远程模板**

```bash
# 使用 GitHub 仓库作为模板（简写格式）
xf-cli create my-app -r owner/repo

# 使用完整 URL
xf-cli create my-app -r https://github.com/owner/repo
```

#### 创建后的操作

项目创建成功后，会输出以下提示：

```bash
cd my-app
npm install
npm run dev
```

#### 可用模板

| 模板 | 说明 |
|------|------|
| `vue` | Vue 3 + JavaScript + Vite |
| `vue-ts` | Vue 3 + TypeScript + Vite |
| `react` | React + JavaScript + Vite |
| `react-ts` | React + TypeScript + Vite |
| `vanilla` | 原生 JavaScript + Vite |
| `vanilla-ts` | 原生 TypeScript + Vite |

#### 目录校验规则

- 如果目标目录不存在，正常创建
- 如果目录已存在但为空，可以继续创建
- 如果目录已存在且非空，会给出明确错误提示并终止

### `serve` - 启动开发服务器

```bash
xf-cli serve
```

### `build` - 构建项目

```bash
xf-cli build
```

### `preview` - 预览生产构建

```bash
xf-cli preview
```

### `info` - 显示项目信息

```bash
xf-cli info
```

## 项目结构

```
my-app/
├── public/          # 静态资源
├── src/             # 源代码
│   ├── assets/      # 资源文件
│   ├── components/  # 组件（Vue/React）
│   ├── App.vue      # 根组件（Vue）
│   ├── App.jsx      # 根组件（React）
│   └── main.js      # 入口文件
├── index.html       # HTML 模板
├── package.json     # 项目配置
├── vite.config.js   # Vite 配置
└── README.md        # 项目说明
```

## 开发

```bash
# 安装依赖
pnpm install

# 开发模式
pnpm dev

# 构建
pnpm build

# 测试
pnpm test
```

## 许可证

ISC
