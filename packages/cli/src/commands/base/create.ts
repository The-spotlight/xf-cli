import type { Command } from 'commander'
import { logger } from '../../utils/logger'
import { loadTemplate, TemplateError } from '../../utils/loadTemplate'
import { getAvailableTemplates, validateTemplateName, isEmptyOrNewProject } from '../../utils/validate'
import { showSuccessGuide } from '../../utils/guide'
import prompts from 'prompts'
import pc from 'picocolors'

function getErrorMessage(error: unknown): string | undefined {
  return error instanceof Error ? error.message : undefined
}

export function create(program: Command) {
  return program
    .createCommand('create')
    .description('使用指定模板创建新项目')
    .argument('<name>', '项目名称')
    .option('-t, --template <template>', '指定使用的模板（react、react-ts、vue、vue-ts、vanilla、vanilla-ts）')
    .action(async (projectName: string, options: { template?: string }) => {
      try {
        logger.info(`开始创建项目: ${pc.bold(projectName)}`)
        logger.log('')

        const projectCheck = isEmptyOrNewProject(projectName)

        if (projectCheck.exists && !projectCheck.isEmpty) {
          logger.error(`目录 ${pc.bold(projectName)} 已存在且不为空`)
          logger.info(`请选择其他项目名称，或手动删除该目录后重试`)
          process.exit(1)
        }

        if (projectCheck.exists && projectCheck.isEmpty) {
          logger.warn(`目录 ${pc.bold(projectName)} 已存在但为空，将继续使用`)
          logger.log('')
        }

        let template = options.template?.toLowerCase().trim()

        if (!template) {
          logger.info(pc.cyan('🤔 未指定模板，请选择一个模板:'))

          const templateChoices = getAvailableTemplates().map(t => ({
            title: getTemplateDisplayName(t),
            value: t
          }))

          const response = await prompts({
            type: 'select',
            name: 'template',
            message: '请选择一个项目模板',
            choices: templateChoices,
            initial: 0
          })

          if (!response.template) {
            logger.error('未选择模板，操作取消')
            process.exit(1)
          }

          template = response.template
          logger.log('')
        }

        const templateValidation = validateTemplateName(template)
        if (!templateValidation.valid) {
          logger.error(`无效的模板名称: ${pc.bold(template)}`)

          if (templateValidation.suggestion) {
            logger.info(`你是不是想说: ${pc.cyan(templateValidation.suggestion)}`)
          }

          logger.info(`可用模板: ${pc.cyan(getAvailableTemplates().join('、'))}`)
          process.exit(1)
        }

        logger.info(`使用模板: ${pc.cyan(getTemplateDisplayName(template))}`)
        logger.log('')
        logger.start('正在创建项目...')

        await loadTemplate({
          projectName,
          templateName: template,
          targetPath: projectCheck.path
        })

        logger.success('项目创建完成！')
        showSuccessGuide({ projectName })

      } catch (error: unknown) {
        logger.log('')

        if (error instanceof TemplateError) {
          logger.error(`模板错误: ${error.message}`)
        } else if (getErrorMessage(error)?.includes('cancelled')) {
          logger.warn('操作已取消')
        } else {
          logger.error(`创建失败: ${getErrorMessage(error) || '未知错误'}`)
          if (error instanceof Error) {
            logger.debug(error.stack)
          }
        }

        process.exit(1)
      }
    })
}

function getTemplateDisplayName(template: string): string {
  const displayNames: Record<string, string> = {
    'react': 'React (JavaScript)',
    'react-ts': 'React + TypeScript',
    'vue': 'Vue (JavaScript)',
    'vue-ts': 'Vue + TypeScript',
    'vanilla': 'Vanilla JavaScript',
    'vanilla-ts': 'Vanilla + TypeScript'
  }
  return displayNames[template] || template
}
