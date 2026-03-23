import { join, resolve } from 'node:path'
import { existsSync, readFileSync, writeFileSync, renameSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { copy } from 'fs-extra'
import { downloadTemplate } from 'giget'
import { logger } from './logger'

function getPackageDir(): string {
  try {
    const currentDir = resolve(__dirname)
    return resolve(currentDir, '..', '..')
  } catch {
    try {
      const __filename = fileURLToPath(import.meta.url)
      return resolve(__filename, '..', '..', '..')
    } catch {
      return process.cwd()
    }
  }
}

const AVAILABLE_TEMPLATES = ['vue', 'vue-ts', 'react', 'react-ts', 'vanilla', 'vanilla-ts'] as const
type TemplateName = typeof AVAILABLE_TEMPLATES[number]

export interface LoadTemplateOptions {
  projectName: string
  templateName: string
  local?: boolean
  remoteUrl?: string
}

export function validateTemplateName(templateName: string): {
  valid: boolean
  availableTemplates: readonly TemplateName[]
} {
  const valid = AVAILABLE_TEMPLATES.includes(templateName as TemplateName)
  return {
    valid,
    availableTemplates: AVAILABLE_TEMPLATES
  }
}

export function getAvailableTemplates(): readonly TemplateName[] {
  return AVAILABLE_TEMPLATES
}

function postProcessTemplate(targetDir: string, projectName: string): void {
  const gitignorePath = join(targetDir, '_gitignore')
  if (existsSync(gitignorePath)) {
    renameSync(gitignorePath, join(targetDir, '.gitignore'))
  }

  const packageJsonPath = join(targetDir, 'package.json')
  if (existsSync(packageJsonPath)) {
    try {
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'))
      packageJson.name = projectName
      writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2), 'utf-8')
    } catch (error) {
      logger.warn(`无法更新 package.json 中的项目名称: ${(error as Error).message}`)
    }
  }
}

const loadRemoteTemplate = async (options: LoadTemplateOptions): Promise<void> => {
  const { projectName, remoteUrl } = options

  if (!remoteUrl) {
    throw new Error('远程模板 URL 不能为空')
  }

  logger.info('正在下载远程模板...')
  const { dir: tempDir } = await downloadTemplate(remoteUrl, {
    dir: resolve(process.cwd(), '.temp'),
    force: true
  })

  const targetDir = resolve(process.cwd(), projectName)
  logger.info('正在复制文件...')
  await copy(tempDir, targetDir)

  postProcessTemplate(targetDir, projectName)

  logger.info('正在清理临时文件...')
  rmSync(tempDir, { recursive: true, force: true })
}

const loadLocalTemplate = async (options: LoadTemplateOptions): Promise<void> => {
  const { projectName, templateName } = options

  const { valid } = validateTemplateName(templateName)
  if (!valid) {
    throw new Error(`无效的模板名称: ${templateName}`)
  }

  const packageDir = getPackageDir()

  const possibleTemplatePaths = [
    resolve(packageDir, 'cli', 'templates', `template-${templateName}`),
    resolve(packageDir, 'templates', `template-${templateName}`),
    resolve(packageDir, '..', 'templates', `template-${templateName}`),
    resolve(process.cwd(), 'templates', `template-${templateName}`),
    resolve(process.cwd(), 'packages', 'cli', 'templates', `template-${templateName}`),
  ]

  let templateDir = ''
  for (const path of possibleTemplatePaths) {
    if (existsSync(path)) {
      templateDir = path
      break
    }
  }

  if (!templateDir) {
    throw new Error(`无法找到模板目录，请确保模板文件存在`)
  }

  const targetDir = resolve(process.cwd(), projectName)
  logger.info('正在复制模板文件...')
  await copy(templateDir, targetDir)

  postProcessTemplate(targetDir, projectName)
}

export async function loadTemplate(options: LoadTemplateOptions): Promise<void> {
  const { local = true } = options

  if (!local) {
    await loadRemoteTemplate(options)
  } else {
    await loadLocalTemplate(options)
  }
}
