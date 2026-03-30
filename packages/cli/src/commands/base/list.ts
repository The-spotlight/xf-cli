import type { Command } from 'commander'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { logger } from '../../utils/logger'

interface TemplatePackage {
  name: string
  description?: string
}

function list(program: Command) {
  return program
    .createCommand('list')
    .description('List all available templates')
    .action(() => {
      const templatesDir = join(__dirname, '../templates')

      if (!existsSync(templatesDir)) {
        logger.info('暂无可用模板')
        return
      }

      const templateDirs = readdirSync(templatesDir, { withFileTypes: true })
        .filter(dirent => dirent.isDirectory() && dirent.name.startsWith('template-'))
        .map(dirent => dirent.name)

      if (templateDirs.length === 0) {
        logger.info('暂无可用模板')
        return
      }

      const templates: { name: string; description: string }[] = []

      for (const dir of templateDirs) {
        const packageJsonPath = join(templatesDir, dir, 'package.json')

        if (existsSync(packageJsonPath)) {
          try {
            const content = readFileSync(packageJsonPath, 'utf-8')
            const pkg: TemplatePackage = JSON.parse(content)
            const templateName = dir.replace(/^template-/, '')
            const description = pkg.description || pkg.name || '无描述'
            templates.push({ name: templateName, description })
          } catch {
            const templateName = dir.replace(/^template-/, '')
            templates.push({ name: templateName, description: '无描述' })
          }
        } else {
          const templateName = dir.replace(/^template-/, '')
          templates.push({ name: templateName, description: '无描述' })
        }
      }

      templates.sort((a, b) => a.name.localeCompare(b.name))

      logger.info('可用模板列表：\n')
      for (const template of templates) {
        logger.info(`  ${template.name} - ${template.description}`)
      }
    })
}

export { list }
