import { join } from 'node:path'
import { copy } from 'fs-extra'
import { logger } from './logger'
import { isValidTemplate } from './validate'

interface LoadTemplateOptions {
  projectName: string
  templateName: string
  targetPath: string
}

export class TemplateError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'TemplateError'
  }
}

function getErrorMessage(error: unknown): string | undefined {
  return error instanceof Error ? error.message : undefined
}

export async function loadLocalTemplate(options: LoadTemplateOptions): Promise<void> {
  const { projectName, templateName, targetPath } = options

  if (!isValidTemplate(templateName)) {
    throw new TemplateError(`无效的模板名称: ${templateName}`)
  }

  const templateDir = join(__dirname, '../templates', `template-${templateName}`)
  const destPath = targetPath || join(process.cwd(), projectName)

  logger.info(`加载本地模板: ${templateName}`)
  logger.debug(`模板源目录: ${templateDir}`)
  logger.debug(`目标目录: ${destPath}`)

  try {
    await copy(templateDir, destPath, {
      overwrite: false,
      errorOnExist: true
    })
    logger.success(`模板 ${templateName} 已成功加载`)
  } catch (error: unknown) {
    const message = getErrorMessage(error)

    if (message?.includes('already exists')) {
      throw new TemplateError(`目标目录已存在: ${destPath}`)
    }
    throw new TemplateError(`模板拷贝失败: ${message || '未知错误'}`)
  }
}

export async function loadTemplate(options: LoadTemplateOptions): Promise<void> {
  await loadLocalTemplate(options)
}
