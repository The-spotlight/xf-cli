import type { Command } from 'commander'
import { join } from 'node:path'
import { pathExists, remove } from 'fs-extra'
import { logger } from '../../utils/logger'
import {
  loadTemplate,
  validateTemplate,
  AVAILABLE_TEMPLATES,
  getTemplateDir,
  type LoadTemplateOptions
} from '../../utils/loadTemplate'
import prompts from 'prompts'
import pc from 'picocolors'

interface CreateOptions {
  template?: string
  force?: boolean
}

// 验证项目名称
function validateProjectName(name: string): string | true {
  if (!name || name.trim() === '') {
    return '项目名称不能为空'
  }
  if (!/^[a-zA-Z0-9-_]+$/.test(name)) {
    return '项目名称只能包含字母、数字、横线和下划线'
  }
  if (name.length > 50) {
    return '项目名称长度不能超过 50 个字符'
  }
  return true
}

// 检查目标目录
async function checkTargetDir(projectName: string, force?: boolean): Promise<{ canProceed: boolean; shouldRemove?: boolean }> {
  const targetPath = join(process.cwd(), projectName)

  if (await pathExists(targetPath)) {
    if (force) {
      logger.warn(`目录 ${pc.yellow(projectName)} 已存在，将覆盖`)
      return { canProceed: true, shouldRemove: true }
    }

    const { action } = await prompts({
      type: 'select',
      name: 'action',
      message: `目标目录 ${pc.yellow(projectName)} 已存在，请选择操作:`,
      choices: [
        { title: '覆盖', value: 'overwrite', description: '删除现有目录并创建新项目' },
        { title: '合并', value: 'merge', description: '合并到现有目录' },
        { title: '取消', value: 'cancel', description: '退出创建流程' }
      ]
    })

    if (action === 'cancel' || !action) {
      return { canProceed: false }
    }

    if (action === 'overwrite') {
      const { confirm } = await prompts({
        type: 'confirm',
        name: 'confirm',
        message: pc.red(`确定要删除 ${projectName} 吗? 此操作不可恢复。`),
        initial: false
      })
      if (!confirm) {
        return { canProceed: false }
      }
      return { canProceed: true, shouldRemove: true }
    }

    return { canProceed: true, shouldRemove: false }
  }

  return { canProceed: true, shouldRemove: false }
}

// 选择模板
async function selectTemplate(): Promise<string | null> {
  const { template } = await prompts({
    type: 'select',
    name: 'template',
    message: '请选择一个项目模板:',
    choices: AVAILABLE_TEMPLATES.map(t => ({
      title: t.title,
      value: t.value,
      description: t.description
    }))
  })

  return template || null
}

// 获取包管理器
function getPackageManager(): string {
  const userAgent = process.env.npm_config_user_agent || ''
  if (userAgent.includes('pnpm')) return 'pnpm'
  if (userAgent.includes('yarn')) return 'yarn'
  if (userAgent.includes('bun')) return 'bun'
  return 'npm'
}

// 打印创建成功后的指引
function printNextSteps(projectName: string): void {
  const pkgManager = getPackageManager()
  const cdCommand = pc.cyan(`cd ${projectName}`)
  const installCmd = pkgManager === 'npm' ? 'npm install' : `${pkgManager} install`
  const devCmd = pkgManager === 'npm' ? 'npm run dev' : `${pkgManager} dev`

  logger.success(`${pc.green('✔')} 项目创建成功!`)
  process.stdout.write(
    '\n' +
    `${pc.bold('接下来你可以执行:')}\n\n` +
    `  ${cdCommand}\n\n` +
    `  ${pc.cyan(installCmd)}\n` +
    `${pc.gray('    安装项目依赖')}\n\n` +
    `  ${pc.cyan(devCmd)}\n` +
    `${pc.gray('    启动开发服务器')}\n\n` +
    `${pc.gray('─────────────────────────────')}\n` +
    `${pc.gray('提示: 你可以使用 --help 查看更多命令选项')}\n\n`
  )
}

export function create(program: Command): void {
  program
    .command('create <name>')
    .description('创建新项目')
    .option('-t, --template <template>', '指定项目模板')
    .option('-f, --force', '强制覆盖已存在的目录')
    .action(async (projectName: string, options: CreateOptions) => {
      process.stdout.write('\n')
      logger.info(`正在创建项目 ${pc.cyan(projectName)}...`)
      process.stdout.write('\n')

      try {
        // 1. 验证项目名称
        const nameValidation = validateProjectName(projectName)
        if (nameValidation !== true) {
          logger.error(nameValidation)
          process.exit(1)
        }

        // 2. 检查/选择模板
        let template = options.template
        if (!template) {
          template = await selectTemplate()
          if (!template) {
            logger.info('已取消创建')
            process.exit(0)
          }
          process.stdout.write('\n')
        }

        // 标准化模板名称
        const templateDir = getTemplateDir(template)
        if (!templateDir) {
          logger.error(`未知的模板: ${pc.yellow(template)}`)
          logger.info(`可用的模板: ${AVAILABLE_TEMPLATES.map(t => pc.cyan(t.value)).join(', ')}`)
          process.exit(1)
        }

        // 3. 验证模板是否存在
        const isTemplateValid = await validateTemplate(template, true)
        if (!isTemplateValid) {
          logger.error(`模板不存在: ${pc.yellow(template)}`)
          logger.info(`可用的模板: ${AVAILABLE_TEMPLATES.map(t => pc.cyan(t.value)).join(', ')}`)
          process.exit(1)
        }

        logger.info(`使用模板: ${pc.cyan(template)}`)

        // 4. 检查目标目录
        const { canProceed, shouldRemove } = await checkTargetDir(projectName, options.force)
        if (!canProceed) {
          logger.info('已取消创建')
          process.exit(0)
        }

        // 如果需要覆盖，先删除目录
        if (shouldRemove) {
          const targetPath = join(process.cwd(), projectName)
          logger.info('正在清理现有目录...')
          await remove(targetPath)
        }

        // 5. 加载模板
        const loadOptions: LoadTemplateOptions = {
          projectName,
          templateName: template,
          local: true
        }

        await loadTemplate(loadOptions)

        // 6. 打印后续指引
        printNextSteps(projectName)

      } catch (error) {
        process.stdout.write('\n')
        logger.error('创建项目失败')
        if (error instanceof Error) {
          logger.error(error.message)
        } else {
          logger.error(String(error))
        }
        process.stdout.write('\n')
        process.exit(1)
      }
    })
}
