import type { Command } from 'commander'
import { join } from 'node:path'
import { logger } from '../../utils/logger'
import {
  loadTemplate,
  isValidTemplate,
  getValidTemplatesList,
  validateTargetDirectory
} from '../../utils/loadTemplate'
import prompts from 'prompts'
import picocolors from 'picocolors'

interface CreateOptions {
  template?: string
  remote?: string
}

const TEMPLATE_CHOICES = [
  { title: 'Vue', value: 'vue' },
  { title: 'Vue + TypeScript', value: 'vue-ts' },
  { title: 'React', value: 'react' },
  { title: 'React + TypeScript', value: 'react-ts' },
  { title: 'Vanilla', value: 'vanilla' },
  { title: 'Vanilla + TypeScript', value: 'vanilla-ts' }
]

function printSuccessMessage(projectName: string): void {
  logger.log('')
  logger.success(`项目 "${projectName}" 创建成功！`)
  logger.log('')
  logger.log('下一步操作：')
  logger.log('')
  logger.log(picocolors.cyan(`  cd ${projectName}`))
  logger.log(picocolors.cyan('  npm install'))
  logger.log(picocolors.cyan('  npm run dev'))
  logger.log('')
  logger.log('祝您开发愉快！')
  logger.log('')
}

async function promptForTemplate(): Promise<string | undefined> {
  const templateRes = await prompts({
    type: 'select',
    name: 'template',
    message: '请选择项目模板',
    choices: TEMPLATE_CHOICES
  })
  return templateRes.template
}

function validateTemplateName(template: string): { valid: boolean; message?: string } {
  if (!isValidTemplate(template)) {
    return {
      valid: false,
      message: `无效的模板名称: "${template}"\n\n可用模板:\n${getValidTemplatesList()}`
    }
  }
  return { valid: true }
}

async function handleCreate(projectName: string, options: CreateOptions): Promise<void> {
  const { template: inputTemplate, remote } = options
  const targetDir = join(process.cwd(), projectName)
  
  const dirValidation = validateTargetDirectory(targetDir)
  if (!dirValidation.valid) {
    logger.error(dirValidation.message!)
    process.exit(1)
  }
  
  let template = inputTemplate
  
  if (!template) {
    template = await promptForTemplate()
    if (!template) {
      logger.error('未选择模板，操作已取消')
      process.exit(1)
    }
  }
  
  const templateValidation = validateTemplateName(template)
  if (!templateValidation.valid) {
    logger.error(templateValidation.message!)
    process.exit(1)
  }
  
  logger.info(`正在创建项目 "${projectName}"...`)
  logger.info(`使用模板: ${template}${remote ? ` (远程: ${remote})` : ' (本地)'}`)
  
  const result = await loadTemplate({
    projectName,
    templateName: template,
    local: !remote,
    remote
  })
  
  if (!result.success) {
    logger.error(result.error || '创建项目失败')
    process.exit(1)
  }
  
  printSuccessMessage(projectName)
}

export function create(program: Command) {
  return program
    .createCommand('create')
    .description('创建新项目')
    .arguments('<name>')
    .option('-t, --template <template>', '指定模板名称')
    .option('-r, --remote <repo>', '使用远程模板仓库地址')
    .action(async (projectName: string, options: CreateOptions) => {
      await handleCreate(projectName, options)
    })
}
