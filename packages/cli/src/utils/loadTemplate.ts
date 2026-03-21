import { join, basename } from 'node:path'
import { existsSync, readdirSync, renameSync, readFileSync, writeFileSync } from 'node:fs'
import { copy, remove } from 'fs-extra'
import { downloadTemplate } from 'giget'
import { logger } from './logger'

export interface LoadTemplateOptions {
  projectName: string
  templateName: string
  local?: boolean
  remote?: string
}

export const VALID_TEMPLATES = [
  'vue',
  'vue-ts',
  'react',
  'react-ts',
  'vanilla',
  'vanilla-ts'
] as const

export type TemplateName = typeof VALID_TEMPLATES[number]

export function isValidTemplate(template: string): template is TemplateName {
  return VALID_TEMPLATES.includes(template as TemplateName)
}

export function getValidTemplatesList(): string {
  return VALID_TEMPLATES.map(t => `  - ${t}`).join('\n')
}

export function isDirectoryEmpty(dirPath: string): boolean {
  if (!existsSync(dirPath)) {
    return true
  }
  const files = readdirSync(dirPath)
  return files.length === 0
}

export function validateTargetDirectory(targetDir: string): { valid: boolean; message?: string } {
  if (!existsSync(targetDir)) {
    return { valid: true }
  }

  const files = readdirSync(targetDir)
  if (files.length === 0) {
    return { valid: true }
  }

  return {
    valid: false,
    message: `目标目录 "${basename(targetDir)}" 已存在且非空，请选择其他项目名称或手动删除该目录后重试。`
  }
}

async function postProcessTemplate(targetDir: string, projectName: string): Promise<void> {
  const gitignorePath = join(targetDir, '_gitignore')
  const newGitignorePath = join(targetDir, '.gitignore')

  if (existsSync(gitignorePath)) {
    renameSync(gitignorePath, newGitignorePath)
  }

  const packageJsonPath = join(targetDir, 'package.json')
  if (existsSync(packageJsonPath)) {
    try {
      const packageJsonContent = readFileSync(packageJsonPath, 'utf-8')
      const packageJson = JSON.parse(packageJsonContent)

      if (packageJson.name) {
        packageJson.name = projectName
        writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2) + '\n', 'utf-8')
      }
    } catch (error) {
      logger.warn(`处理 package.json 时出错: ${error instanceof Error ? error.message : String(error)}`)
    }
  }
}

async function loadRemoteTemplate(
  options: Omit<LoadTemplateOptions, 'local'> & { remote: string }
): Promise<string> {
  const { projectName, remote } = options
  const targetDir = join(process.cwd(), projectName)

  logger.info(`正在从远程仓库下载模板...`)
  logger.info(`远程地址: ${remote}`)

  try {
    const tempDir = join(process.cwd(), `.temp-${Date.now()}`)
    const { dir } = await downloadTemplate(remote, { dir: tempDir })

    await copy(dir, targetDir)
    await remove(tempDir)

    return targetDir
  } catch (error) {
    throw new Error(`下载远程模板失败: ${error instanceof Error ? error.message : String(error)}`)
  }
}

async function loadLocalTemplate(
  options: Omit<LoadTemplateOptions, 'local'>
): Promise<string> {
  const { projectName, templateName } = options
  const targetDir = join(process.cwd(), projectName)
  const templateDir = join(__dirname, `../templates/template-${templateName}`)

  if (!existsSync(templateDir)) {
    throw new Error(`本地模板不存在: ${templateName}\n可用模板:\n${getValidTemplatesList()}`)
  }

  await copy(templateDir, targetDir)

  return targetDir
}

export async function loadTemplate(options: LoadTemplateOptions): Promise<{ success: boolean; targetDir?: string; error?: string }> {
  const { local = true, remote, ...restOptions } = options

  try {
    let targetDir: string

    if (remote) {
      targetDir = await loadRemoteTemplate({ ...restOptions, remote })
    } else if (local) {
      targetDir = await loadLocalTemplate(restOptions)
    } else {
      targetDir = await loadRemoteTemplate({ ...restOptions, remote: 'https://codeload.github.com/design-sparx/antd-multipurpose-dashboard/tar.gz/refs/heads/main' })
    }

    await postProcessTemplate(targetDir, restOptions.projectName)

    return { success: true, targetDir }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    }
  }
}
