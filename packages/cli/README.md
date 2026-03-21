# xf-cli

一个轻量级的前端脚手架 CLI 工具，支持快速创建 Vue、React、Vanilla 等模板项目。

## 安装

### 全局安装

```bash
npm install -g xf-cli-x
# 或
pnpm add -g xf-cli-x
```

## 使用

### 创建项目

#### 交互式创建（推荐）

不指定模板时，会进入交互式选择界面：

```bash
xf-cli create my-app
```

#### 指定模板创建

使用 `-t` 或 `--template` 参数直接指定模板：

```bash
xf-cli create my-app -t react-ts
# 或
xf-cli create my-app --template vue
```

#### 使用远程模板（高级）

使用 `--remote` 参数从远程 Git 仓库拉取模板：

```bash
xf-cli create my-app --remote https://github.com/user/repo.git
# 或使用简写格式
xf-cli create my-app --remote github:user/repo
```

## 可用模板

| 模板名称 | 描述 |
|---------|------|
| `vue` | Vue 3 + JavaScript |
| `vue-ts` | Vue 3 + TypeScript |
| `react` | React + JavaScript |
| `react-ts` | React + TypeScript |
| `vanilla` | 原生 JavaScript |
| `vanilla-ts` | 原生 TypeScript |

## 命令参数

| 参数 | 说明 | 示例 |
|------|------|------|
| `-t, --template <template>` | 指定项目模板 | `-t react-ts` |
| `--remote <repo>` | 使用远程 Git 仓库作为模板 | `--remote github:user/repo` |

## 完整示例

```bash
# 1. 创建项目
xf-cli create my-demo -t react-ts

# 2. 进入项目目录
cd my-demo

# 3. 安装依赖
pnpm install
# 或 npm install

# 4. 启动开发服务
xf-cli serve

# 5. 构建生产版本
xf-cli build

# 6. 预览生产构建
xf-cli preview
```

## 其他命令

```bash
# 查看 CLI 信息
xf-cli info

# 查看帮助
xf-cli --help
xf-cli create --help
```

## 注意事项

- 创建项目时，如果目标目录已存在且非空，命令会终止并提示
- 空目录可以继续使用
- 创建完成后，`_gitignore` 文件会自动重命名为 `.gitignore`
- 项目名称会自动写入 `package.json` 的 `name` 字段
