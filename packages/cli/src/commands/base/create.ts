import type { Command } from 'commander'
import { existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { logger } from '../../utils/logger'
import { loadTemplate, validateTemplateName } from '../../utils/loadTemplate'
import prompts from 'prompts'
import pc from 'picocolors'

const AVAILABLE_TEMPLATES = ['vue', 'vue-ts', 'react', 'react-ts', 'vanilla', 'vanilla-ts'] as const

interface CreateOptions {
  template?: string
  remote?: string
}

function validateTargetDirectory(targetDir: string): { valid: boolean; message?: string } {
  if (!existsSync(targetDir)) {
    return { valid: true }
  }

  const files = readdirSync(targetDir)
  if (files.length === 0) {
    return { valid: true }
  }

  return {
    valid: false,
    message: `目标目录 ${pc.cyan(targetDir)} 已存在且非空，请选择一个新的目录名称或清空现有目录`
  }
}

export function create(program: Command) {
  return program
    .createCommand('create')
    .description('使用指定模板创建新项目')
    .arguments('<project-name>')
    .option('-t, --template <template>', '指定项目模板名称')
    .option('--remote <repo>', '使用远程 Git 仓库作为模板源')
    .action(async (projectName: string, options: CreateOptions) => {
      try {
        const targetDir = resolve(process.cwd(), projectName)

        const directoryValidation = validateTargetDirectory(targetDir)
        if (!directoryValidation.valid) {
          logger.error(directoryValidation.message!)
          process.exit(1)
        }

        let template = options.template
        const useRemote = !!options.remote

        if (!useRemote && !template) {
          const templateRes = await prompts({
            type: 'select',
            name: 'template',
            message: '请选择一个项目模板',
            choices: AVAILABLE_TEMPLATES.map(t => ({
              title: t.charAt(0).toUpperCase() + t.slice(1),
              value: t
            }))
          })

          if (!templateRes.template) {
            logger.info('已取消创建')
            return
          }

          template = templateRes.template
        }

        if (!useRemote && template) {
          const { valid, availableTemplates } = validateTemplateName(template)
          if (!valid) {
            logger.error(`无效的模板名称: ${pc.cyan(template)}`)
            logger.info(`可用模板: ${availableTemplates.map(t => pc.cyan(t)).join(', ')}`)
            process.exit(1)
          }
        }

        logger.info(`开始创建项目: ${pc.cyan(projectName)}`)
        if (useRemote) {
          logger.info(`使用远程模板源: ${pc.cyan(options.remote!)}`)
        } else {
          logger.info(`使用模板: ${pc.cyan(template!)}`)
        }

        await loadTemplate({
          projectName,
          templateName: template || '',
          local: !useRemote,
          remoteUrl: options.remote
        })

        logger.log('')
        logger.success(`项目 ${pc.cyan(projectName)} 创建成功!`)
        logger.log('')
        logger.info('下一步操作:')
        logger.log(`  ${pc.gray('>')} ${pc.cyan(`cd ${projectName}`)}`)
        logger.log(`  ${pc.gray('>')} ${pc.cyan('pnpm install')} 或 ${pc.cyan('npm install')}`)
        logger.log(`  ${pc.gray('>')} ${pc.cyan('xf-cli serve')}`)
        logger.log('')

      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error)
        logger.error(`创建项目失败: ${message}`)
        process.exit(1)
      }
    })
}
