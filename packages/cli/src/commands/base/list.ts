import type { Command } from 'commander'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { logger } from '../../utils/logger'

interface TemplateInfo {
  name: string
  description: string
}

/**
 * 读取模板的 package.json 并获取描述
 * @param templatePath 模板路径
 * @returns 模板描述信息
 */
function getTemplateDescription(templatePath: string): string {
  const packageJsonPath = join(templatePath, 'package.json')

  if (!existsSync(packageJsonPath)) {
    return '暂无描述'
  }

  try {
    const packageJsonContent = readFileSync(packageJsonPath, 'utf-8')
    const packageJson = JSON.parse(packageJsonContent) as { description?: string; name?: string }
    return packageJson.description || '暂无描述'
  } catch {
    return '暂无描述'
  }
}

/**
 * 获取所有可用模板列表
 * @returns 模板信息数组
 */
function getAvailableTemplates(): TemplateInfo[] {
  // 向上查找项目根目录，适配构建后的路径
  const findTemplatesDir = (): string => {
    let currentDir = __dirname
    // 最多向上查找 5 级目录
    for (let i = 0; i < 5; i++) {
      const templatesDir = join(currentDir, 'templates')
      if (existsSync(templatesDir)) {
        return templatesDir
      }
      const parentDir = join(currentDir, '..')
      if (parentDir === currentDir) break
      currentDir = parentDir
    }
    // 回退到相对于 cli 包的路径
    return join(__dirname, '../../../../templates')
  }

  const templatesDir = findTemplatesDir()

  if (!existsSync(templatesDir)) {
    return []
  }

  try {
    const templateDirs = readdirSync(templatesDir, { withFileTypes: true })
      .filter(dirent => dirent.isDirectory() && dirent.name.startsWith('template-'))
      .map(dirent => dirent.name)

    return templateDirs.map(dirName => {
      const templateName = dirName.replace('template-', '')
      const templatePath = join(templatesDir, dirName)
      const description = getTemplateDescription(templatePath)

      return {
        name: templateName,
        description
      }
    })
  } catch {
    return []
  }
}

export function list(program: Command) {
  return program
    .createCommand('list')
    .description('List all available templates')
    .action(() => {
      const templates = getAvailableTemplates()

      if (templates.length === 0) {
        logger.info('暂无可用模板')
        return
      }

      logger.info('可用模板列表：')
      logger.info('')

      templates.forEach(template => {
        logger.info(`  - ${template.name}: ${template.description}`)
      })
    })
}
