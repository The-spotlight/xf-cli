import { join } from 'node:path'
import { copy, pathExists } from 'fs-extra'
import { downloadTemplate } from 'giget'
import { logger } from './logger'

export interface LoadTemplateOptions {
  projectName: string
  templateName: string
  local?: boolean
}

// 远程模板配置
interface RemoteTemplateConfig {
  url: string
  description: string
}

// 远程模板注册表 - 与本地模板分离，便于后续扩展
const REMOTE_TEMPLATE_REGISTRY: Record<string, RemoteTemplateConfig> = {
  'antd-dashboard': {
    url: 'https://codeload.github.com/design-sparx/antd-multipurpose-dashboard/tar.gz/refs/heads/main',
    description: 'Ant Design 多用途仪表盘模板'
  }
}

// 获取包根目录
function getPackageRoot(): string {
  // 在开发环境：__dirname 是 src/utils
  // 在生产环境：__dirname 是 dist
  // 我们需要找到包含 templates 目录的根目录

  // 首先尝试从当前文件位置向上查找
  const currentDir = __dirname

  // 检查是否在 dist 目录中
  if (currentDir.includes('dist')) {
    return join(currentDir, '..')
  }

  // 在开发环境，从 src/utils 向上到 cli 根目录
  return join(currentDir, '../..')
}

// 模板映射配置 - 统一命名规则
export const TEMPLATE_MAP: Record<string, string> = {
  // 标准名称映射到目录名
  'vue': 'template-vue',
  'vue-ts': 'template-vue-ts',
  'react': 'template-react',
  'react-ts': 'template-react-ts',
  'vanilla': 'template-vanilla',
  'vanilla-ts': 'template-vanilla-ts',
  // 别名映射
  'v': 'template-vue',
  'vts': 'template-vue-ts',
  'r': 'template-react',
  'rts': 'template-react-ts',
  'js': 'template-vanilla',
  'ts': 'template-vanilla-ts',
}

// 可用的模板列表（仅本地模板）
export const AVAILABLE_TEMPLATES = [
  { title: 'Vue', value: 'vue', description: 'Vue 3 项目 (JavaScript)' },
  { title: 'Vue-ts', value: 'vue-ts', description: 'Vue 3 项目 (TypeScript)' },
  { title: 'React', value: 'react', description: 'React 项目 (JavaScript)' },
  { title: 'React-ts', value: 'react-ts', description: 'React 项目 (TypeScript)' },
  { title: 'Vanilla', value: 'vanilla', description: '原生 JavaScript 项目' },
  { title: 'Vanilla-ts', value: 'vanilla-ts', description: '原生 TypeScript 项目' },
]

// 获取模板目录名
export function getTemplateDir(templateName: string): string | null {
  // 如果直接是目录名格式
  if (templateName.startsWith('template-')) {
    return templateName
  }
  // 从映射中查找
  return TEMPLATE_MAP[templateName] || null
}

// 获取模板完整路径
function getTemplatePath(templateDir: string): string {
  const packageRoot = getPackageRoot()
  return join(packageRoot, 'templates', templateDir)
}

// 验证模板是否存在
export async function validateTemplate(templateName: string, local: boolean = true): Promise<boolean> {
  if (!local) {
    // 远程模板验证：检查是否在注册表中
    return templateName in REMOTE_TEMPLATE_REGISTRY
  }

  const templateDir = getTemplateDir(templateName)
  if (!templateDir) {
    return false
  }

  const templatePath = getTemplatePath(templateDir)
  return await pathExists(templatePath)
}

// 获取远程模板 URL
function getRemoteTemplateUrl(templateName: string): string | null {
  const config = REMOTE_TEMPLATE_REGISTRY[templateName]
  return config?.url || null
}

// 加载远程模板
const loadRemoteTemplate = async (options: Omit<LoadTemplateOptions, 'local'>): Promise<void> => {
  const { projectName, templateName } = options

  // 验证远程模板是否已注册
  const remoteUrl = getRemoteTemplateUrl(templateName)
  if (!remoteUrl) {
    throw new Error(
      `未找到远程模板: ${templateName}\n` +
      `可用的远程模板: ${Object.keys(REMOTE_TEMPLATE_REGISTRY).join(', ')}\n` +
      `提示: 使用本地模板时不需要指定 --remote 选项`
    )
  }

  const config = REMOTE_TEMPLATE_REGISTRY[templateName]
  logger.info(`正在从远程下载模板: ${config.description}`)

  try {
    const tempDir = join(process.cwd(), '.temp-xf-cli')
    const { dir } = await downloadTemplate(remoteUrl, { dir: tempDir })
    await copy(dir, join(process.cwd(), projectName))
    logger.success('远程模板下载完成')
  } catch (error) {
    throw new Error(`远程模板下载失败: ${error instanceof Error ? error.message : String(error)}`)
  }
}

// 加载本地模板
const loadLocalTemplate = async (options: Omit<LoadTemplateOptions, 'local'>): Promise<void> => {
  const { projectName, templateName } = options

  const templateDir = getTemplateDir(templateName)
  if (!templateDir) {
    throw new Error(
      `未知的模板名称: ${templateName}\n` +
      `可用的本地模板: ${AVAILABLE_TEMPLATES.map(t => t.value).join(', ')}\n` +
      `提示: 如需使用远程模板，请使用 --remote 选项并指定以下模板: ${Object.keys(REMOTE_TEMPLATE_REGISTRY).join(', ')}`
    )
  }

  const sourcePath = getTemplatePath(templateDir)
  const targetPath = join(process.cwd(), projectName)

  // 验证源模板是否存在
  const exists = await pathExists(sourcePath)
  if (!exists) {
    throw new Error(`模板不存在: ${templateName} (查找路径: ${sourcePath})`)
  }

  logger.info(`正在复制模板文件...`)
  await copy(sourcePath, targetPath)
}

// 主加载函数
export async function loadTemplate(options: LoadTemplateOptions): Promise<void> {
  const { local, ...restOptions } = options

  if (local) {
    await loadLocalTemplate(restOptions)
  } else {
    await loadRemoteTemplate(restOptions)
  }
}

// 导出远程模板注册表，供外部查询
export { REMOTE_TEMPLATE_REGISTRY }
