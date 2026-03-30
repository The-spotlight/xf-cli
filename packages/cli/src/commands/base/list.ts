import type { Command } from 'commander'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { logger } from '../../utils/logger'

interface TemplateInfo {
  name: string
  description: string
}

/**
 * 获取模板目录路径
 * @returns 模板目录的绝对路径
 */
function getTemplatesDir(): string {
  // 在开发环境：__dirname 是 src/commands/base，需要回到 packages/cli/templates
  // 在生产环境：__dirname 是 dist，templates 在 dist/templates
  const devPath = join(__dirname, '../../../templates')
  const prodPath = join(__dirname, 'templates')

  if (existsSync(prodPath)) {
    return prodPath
  }
  return devPath
}

/**
 * 从模板目录名称中提取模板名称
 * @param dirName 目录名称 (如: template-vue)
 * @returns 模板名称 (如: vue)
 */
function extractTemplateName(dirName: string): string {
  return dirName.replace(/^template-/, '')
}

/**
 * 读取模板的描述信息
 * @param templatePath 模板目录路径
 * @returns 模板的描述，如果不存在则返回默认描述
 */
function readTemplateDescription(templatePath: string): string {
  const packageJsonPath = join(templatePath, 'package.json')

  if (!existsSync(packageJsonPath)) {
    return '暂无描述'
  }

  try {
    const content = readFileSync(packageJsonPath, 'utf-8')
    const packageJson = JSON.parse(content) as { description?: string }
    return packageJson.description || '暂无描述'
  } catch {
    return '暂无描述'
  }
}

/**
 * 扫描并获取所有可用模板信息
 * @returns 模板信息数组
 */
function scanTemplates(): TemplateInfo[] {
  const templatesDir = getTemplatesDir()

  if (!existsSync(templatesDir)) {
    return []
  }

  const entries = readdirSync(templatesDir, { withFileTypes: true })
  const templates: TemplateInfo[] = []

  for (const entry of entries) {
    if (entry.isDirectory() && entry.name.startsWith('template-')) {
      const templateName = extractTemplateName(entry.name)
      const templatePath = join(templatesDir, entry.name)
      const description = readTemplateDescription(templatePath)

      templates.push({
        name: templateName,
        description,
      })
    }
  }

  return templates.sort((a, b) => a.name.localeCompare(b.name))
}

type OutputFormat = 'text' | 'json' | 'simple'

function outputText(templates: TemplateInfo[]): void {
  if (templates.length === 0) {
    logger.info('暂无可用模板')
    return
  }

  logger.info('可用模板列表:')
  logger.info('')

  for (const template of templates) {
    logger.info(`  ${template.name}: ${template.description}`)
  }
}

function outputJson(templates: TemplateInfo[]): void {
  logger.log(JSON.stringify(templates, null, 2))
}

function outputSimple(templates: TemplateInfo[]): void {
  for (const template of templates) {
    logger.log(template.name)
  }
}

export function list(program: Command) {
  return program
    .createCommand('list')
    .description('List all available templates')
    .option('-f, --format <format>', 'output format (text, json, simple)', 'text')
    .action((options: { format: string }) => {
      const format = options.format as OutputFormat
      const validFormats: OutputFormat[] = ['text', 'json', 'simple']

      if (!validFormats.includes(format)) {
        logger.error(`无效的输出格式: ${format}`)
        logger.error(`支持的格式: ${validFormats.join(', ')}`)
        process.exit(1)
      }

      const templates = scanTemplates()

      switch (format) {
        case 'json':
          outputJson(templates)
          break
        case 'simple':
          outputSimple(templates)
          break
        case 'text':
        default:
          outputText(templates)
          break
      }
    })
}
