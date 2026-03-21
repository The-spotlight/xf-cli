import { join, dirname } from 'node:path'
import { copy, ensureDir, remove } from 'fs-extra'
import { downloadTemplate } from 'giget'
import { fileURLToPath } from 'node:url'

/**
 * 支持的模板名称列表
 */
export const AVAILABLE_TEMPLATES = [
  'vue',
  'vue-ts',
  'react',
  'react-ts',
  'vanilla',
  'vanilla-ts'
] as const

/**
 * 模板名称类型
 */
export type TemplateName = typeof AVAILABLE_TEMPLATES[number]

/**
 * 加载模板选项
 */
export interface LoadTemplateOptions {
  /** 项目名称 */
  projectName: string
  /** 模板名称 */
  templateName: TemplateName
  /** 目标目录路径 */
  targetDir: string
  /** 远程模板仓库地址（可选） */
  remote?: string
}

/**
 * 获取模板源目录路径
 *
 * 开发环境：模板位于 packages/cli/templates/
 * 生产环境：模板位于 dist/../templates/（与 dist 目录同级）
 */
function getTemplateSourcePath(templateName: TemplateName): string {
  // 获取当前文件的目录（支持 ESM 和 CommonJS）
  const currentFilePath = fileURLToPath(import.meta.url)
  const currentDir = dirname(currentFilePath)

  // 在开发环境：currentDir 是 src/utils，需要向上两级到 cli 目录
  // 在生产环境：currentDir 是 dist，templates 与 dist 同级
  // 统一处理：先尝试生产环境路径，如果不存在则尝试开发环境路径

  // 生产环境路径：dist/../templates/
  const prodTemplateDir = join(currentDir, '../templates', `template-${templateName}`)

  return prodTemplateDir
}

/**
 * 从远程仓库加载模板
 */
async function loadRemoteTemplate(
  targetDir: string,
  remoteRepo: string
): Promise<void> {
  // 规范化远程仓库地址
  let repoUrl = remoteRepo

  // 支持简写格式：owner/repo
  if (!repoUrl.includes('://') && !repoUrl.startsWith('github:')) {
    // 如果只是一个简单的 owner/repo 格式，转换为 github 完整 URL
    if (/^[\w-]+\/[\w-]+$/.test(repoUrl)) {
      repoUrl = `github:${repoUrl}`
    }
  }

  const tempDir = join(process.cwd(), '.xf-cli-temp')

  try {
    // 下载到临时目录
    const { dir: downloadedDir } = await downloadTemplate(repoUrl, {
      dir: tempDir,
      force: true
    })

    // 确保目标目录存在
    await ensureDir(targetDir)

    // 复制到目标目录
    await copy(downloadedDir, targetDir)
  } finally {
    // 清理临时目录
    try {
      await remove(tempDir)
    } catch {
      // 忽略清理错误
    }
  }
}

/**
 * 从本地模板目录加载模板
 */
async function loadLocalTemplate(
  templateName: TemplateName,
  targetDir: string
): Promise<void> {
  const templateSourcePath = getTemplateSourcePath(templateName)

  // 确保目标目录存在
  await ensureDir(targetDir)

  // 复制模板文件到目标目录
  await copy(templateSourcePath, targetDir, {
    filter: () => {
      // 可以在这里添加过滤逻辑，例如排除某些文件
      return true
    }
  })
}

/**
 * 加载项目模板
 * 优先使用远程模板（如果指定了 remote 参数），否则使用本地模板
 */
export async function loadTemplate(options: LoadTemplateOptions): Promise<void> {
  const { templateName, targetDir, remote } = options

  if (remote) {
    // 使用远程模板
    await loadRemoteTemplate(targetDir, remote)
  } else {
    // 使用本地模板
    await loadLocalTemplate(templateName, targetDir)
  }
}
