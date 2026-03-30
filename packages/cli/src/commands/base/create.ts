import type { Command } from 'commander'
import { resolve } from 'node:path'
import { pathExists, readdir } from 'fs-extra'
import { logger } from '../../utils/logger'
import { loadTemplate } from '../../utils/loadTemplate'
import prompts from 'prompts'

interface TemplateOption {
  title: string
  value: string
}

const AVAILABLE_TEMPLATES: TemplateOption[] = [
  { title: 'Vue', value: 'vue' },
  { title: 'Vue-ts', value: 'vue-ts' },
  { title: 'React', value: 'react' },
  { title: 'React-ts', value: 'react-ts' },
  { title: 'Vanilla', value: 'vanilla' },
  { title: 'Vanilla-ts', value: 'vanilla-ts' },
]

function getAvailableTemplates(): TemplateOption[] {
  return AVAILABLE_TEMPLATES
}

async function isDirectoryNonEmpty(dirPath: string): Promise<boolean> {
  const exists = await pathExists(dirPath)
  if (!exists) {
    return false
  }
  const files = await readdir(dirPath)
  return files.length > 0
}

function printSuccessGuide(projectName: string): void {
  console.log('')
  logger.success(`项目 ${projectName} 创建成功!`)
  console.log('')
  logger.info('下一步操作:')
  console.log(`  > cd ${projectName}`)
  console.log('  > pnpm install')
  console.log('  > xf serve')
  console.log('')
}

export function create(program: Command) {
  return program
    .createCommand('create')
    .description('Create CLI')
    .arguments('<name>')
    .option('-t, --template <template>', 'Template')
    .option('-r, --remote <url>', 'Remote Git repository URL')
    .action(async (projectName: string, option: { template?: string; remote?: string }) => {
      const { template: templateOption, remote } = option
      const targetDir = resolve(process.cwd(), projectName)

      const isNonEmpty = await isDirectoryNonEmpty(targetDir)
      if (isNonEmpty) {
        logger.error(`目录 "${projectName}" 已存在且非空，请选择其他目录名称或删除现有目录后再试。`)
        process.exit(1)
      }

      if (remote) {
        logger.info(`正在从远程仓库拉取模板: ${remote}`)
        await loadTemplate({ projectName, templateName: remote, local: false })
        printSuccessGuide(projectName)
        return
      }

      let selectedTemplate: string | undefined = templateOption

      if (!selectedTemplate) {
        const templateRes = await prompts({
          type: 'select',
          name: 'template',
          message: '请选择一个模版',
          choices: getAvailableTemplates().map((t) => ({
            title: t.title,
            value: t.value,
          })),
        })
        selectedTemplate = templateRes.template
      }

      if (!selectedTemplate) {
        logger.error('未选择模板，操作已取消。')
        process.exit(1)
      }

      logger.info('正在创建项目...')
      await loadTemplate({ projectName, templateName: selectedTemplate, local: true })
      printSuccessGuide(projectName)
    })
}
