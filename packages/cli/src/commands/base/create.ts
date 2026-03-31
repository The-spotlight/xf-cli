import type { Command } from 'commander'
import { existsSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { remove } from 'fs-extra'
import { logger } from '../../utils/logger'
import { loadTemplate } from '../../utils/loadTemplate'
import prompts from 'prompts'

// 与本地模板目录保持一致的模板列表
// 模板路径: packages/cli/templates/template-<name>
const AVAILABLE_TEMPLATES = [
  { title: 'Vue', value: 'vue' },
  { title: 'Vue-ts', value: 'vue-ts' },
  { title: 'React', value: 'react' },
  { title: 'React-ts', value: 'react-ts' },
  { title: 'Vanilla', value: 'vanilla' },
  { title: 'Vanilla-ts', value: 'vanilla-ts' },
] as const

type TemplateValue = typeof AVAILABLE_TEMPLATES[number]['value']

interface CreateOptions {
  template?: string
  remote?: string
  force?: boolean
}

/**
 * 检查目录是否存在且非空
 * @param dirPath 目录路径
 * @returns 如果目录存在且非空返回 true，否则返回 false
 */
function isDirectoryExistsAndNonEmpty(dirPath: string): boolean {
  if (!existsSync(dirPath)) {
    return false
  }

  try {
    const files = readdirSync(dirPath)
    return files.length > 0
  } catch {
    return false
  }
}

/**
 * 验证模板名称是否有效
 * @param template 模板名称
 * @returns 是否是有效的模板名称
 */
function isValidTemplate(template: string): template is TemplateValue {
  return AVAILABLE_TEMPLATES.some(t => t.value === template)
}

export function create(program: Command) {
  return program
    .createCommand('create')
    .description('Create a new project')
    .arguments('<name>')
    .option('-t, --template <template>', 'Template name')
    .option('-r, --remote <url>', 'Remote git repository URL to use as template')
    .option('-f, --force', 'Overwrite existing directory if it exists')
    .action(async (projectName: string, options: CreateOptions) => {
      const targetDir = resolve(process.cwd(), projectName)

      // 1. 目标目录校验：检查目录是否存在且非空
      if (isDirectoryExistsAndNonEmpty(targetDir)) {
        if (options.force) {
          // 提醒用户并确认删除
          const confirm = await prompts({
            type: 'confirm',
            name: 'value',
            message: `目录 "${projectName}" 已存在且非空。是否确定要覆盖？`,
            initial: false,
          })

          if (!confirm.value) {
            logger.info('已取消创建项目')
            process.exit(0)
          }

          // 删除已有目录
          logger.info(`正在删除已有目录 "${projectName}"...`)
          await remove(targetDir)
          logger.success(`已删除已有目录 "${projectName}"`)
        } else {
          logger.error(`目标目录 "${projectName}" 已存在且非空，请选择一个空目录或使用 --force 选项覆盖。`)
          process.exit(1)
        }
      }

      const { template, remote } = options

      // 2. --remote 参数实现：直接从远程 Git 仓库拉取模板
      if (remote) {
        logger.info(`正在从远程仓库 "${remote}" 创建项目 "${projectName}"...`)

        try {
          // 远程下载时 local 设为 false
          await loadTemplate({ projectName, templateName: remote, local: false })

          // 5. 创建成功后的引导提示
          logger.success(`项目 "${projectName}" 创建成功!`)
          logger.info('')
          logger.info('下一步操作:')
          logger.info(`  > cd ${projectName}`)
          logger.info('  > pnpm install')
          logger.info('  > xf serve')
        } catch (error) {
          logger.error(`从远程仓库创建项目失败: ${error instanceof Error ? error.message : String(error)}`)
          process.exit(1)
        }
        return
      }

      // 3. 本地模板流程：选择模板
      let selectedTemplate = template

      if (!selectedTemplate) {
        const templateRes = await prompts({
          type: 'select',
          name: 'template',
          message: '请选择一个模版',
          choices: AVAILABLE_TEMPLATES.map(t => ({ title: t.title, value: t.value })),
        })

        if (!templateRes.template) {
          logger.info('已取消创建项目')
          process.exit(0)
        }

        selectedTemplate = templateRes.template
      }

      // 验证模板名称有效性
      if (!isValidTemplate(selectedTemplate)) {
        logger.error(`无效的模板名称: "${selectedTemplate}"`)
        logger.info(`可用的模板: ${AVAILABLE_TEMPLATES.map(t => t.value).join(', ')}`)
        process.exit(1)
      }

      logger.info(`正在使用 "${selectedTemplate}" 模板创建项目 "${projectName}"...`)

      try {
        // 4. 本地模板流程：不传 --remote 时 local 设为 true
        await loadTemplate({ projectName, templateName: selectedTemplate, local: true })

        // 5. 创建成功后的引导提示
        logger.success(`项目 "${projectName}" 创建成功!`)
        logger.info('')
        logger.info('下一步操作:')
        logger.info(`  > cd ${projectName}`)
        logger.info('  > pnpm install')
        logger.info('  > xf serve')
      } catch (error) {
        logger.error(`创建项目失败: ${error instanceof Error ? error.message : String(error)}`)
        process.exit(1)
      }
    })
}
