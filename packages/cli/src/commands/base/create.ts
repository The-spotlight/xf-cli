import type { Command } from 'commander'
import { resolve, join } from 'node:path'
import { existsSync, readdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { logger } from '../../utils/logger'
import { loadTemplate, type TemplateName, AVAILABLE_TEMPLATES } from '../../utils/loadTemplate'
import prompts from 'prompts'

interface CreateOptions {
  template?: string
  remote?: string
}

/**
 * 校验项目目录状态
 * @param targetDir 目标目录路径
 * @returns 是否可继续创建
 */
function validateTargetDirectory(targetDir: string): { valid: boolean; message?: string } {
  if (!existsSync(targetDir)) {
    return { valid: true }
  }

  const files = readdirSync(targetDir)
  if (files.length > 0) {
    return {
      valid: false,
      message: `目标目录 "${targetDir}" 已存在且非空，请选择一个空目录或删除现有目录后重试。`
    }
  }

  return { valid: true }
}

/**
 * 获取模板选择列表
 */
function getTemplateChoices() {
  return [
    { title: 'Vue', value: 'vue', description: 'Vue 3 + JavaScript' },
    { title: 'Vue-ts', value: 'vue-ts', description: 'Vue 3 + TypeScript' },
    { title: 'React', value: 'react', description: 'React + JavaScript' },
    { title: 'React-ts', value: 'react-ts', description: 'React + TypeScript (推荐)' },
    { title: 'Vanilla', value: 'vanilla', description: '原生 JavaScript' },
    { title: 'Vanilla-ts', value: 'vanilla-ts', description: '原生 TypeScript' },
  ]
}

/**
 * 校验模板名称是否有效
 */
function isValidTemplate(template: string): template is TemplateName {
  return AVAILABLE_TEMPLATES.includes(template as TemplateName)
}

/**
 * 获取用户选择的模板（交互式或参数指定）
 */
async function resolveTemplate(options: CreateOptions): Promise<TemplateName> {
  // 如果通过参数指定了模板，直接校验并返回
  if (options.template) {
    if (!isValidTemplate(options.template)) {
      const availableList = AVAILABLE_TEMPLATES.join(', ')
      logger.error(`无效的模板名称: "${options.template}"`)
      logger.info(`可用模板: ${availableList}`)
      process.exit(1)
    }
    return options.template
  }

  // 交互式选择模板
  const response = await prompts({
    type: 'select',
    name: 'template',
    message: '请选择一个项目模板',
    choices: getTemplateChoices(),
    initial: 3 // 默认选中 react-ts
  })

  if (!response.template) {
    logger.info('已取消创建')
    process.exit(0)
  }

  return response.template
}

/**
 * 后处理：重命名 _gitignore 为 .gitignore
 */
function postProcessGitignore(targetDir: string): void {
  const gitignorePath = join(targetDir, '_gitignore')
  const targetGitignorePath = join(targetDir, '.gitignore')

  if (existsSync(gitignorePath)) {
    renameSync(gitignorePath, targetGitignorePath)
  }
}

/**
 * 后处理：更新 package.json 中的项目名称
 */
function postProcessPackageJson(targetDir: string, projectName: string): void {
  const packageJsonPath = join(targetDir, 'package.json')

  if (!existsSync(packageJsonPath)) {
    return
  }

  try {
    const content = readFileSync(packageJsonPath, 'utf-8')
    const pkg = JSON.parse(content)
    pkg.name = projectName
    writeFileSync(packageJsonPath, JSON.stringify(pkg, null, 2) + '\n')
  } catch {
    logger.warn('更新 package.json 项目名称失败，请手动修改')
  }
}

/**
 * 执行项目创建后的处理
 */
function postProcessProject(targetDir: string, projectName: string): void {
  postProcessGitignore(targetDir)
  postProcessPackageJson(targetDir, projectName)
}

/**
 * 输出创建成功后的下一步提示
 */
function printNextSteps(projectName: string, targetDir: string): void {
  const relativePath = targetDir.replace(process.cwd(), '.')

  logger.success(`项目 "${projectName}" 创建成功！`)
  logger.info('')
  logger.info('下一步操作：')
  logger.info(`  cd ${relativePath}`)
  logger.info('  npm install')
  logger.info('  npm run dev')
  logger.info('')
  logger.info('祝你开发愉快！')
}

/**
 * 创建项目命令
 */
export function create(program: Command) {
  return program
    .createCommand('create')
    .description('创建一个新项目')
    .arguments('<name>', '项目名称')
    .option('-t, --template <template>', '指定项目模板 (vue, vue-ts, react, react-ts, vanilla, vanilla-ts)')
    .option('-r, --remote <repo>', '使用远程模板仓库 (格式: owner/repo 或完整 URL)')
    .action(async (projectName: string, options: CreateOptions) => {
      const targetDir = resolve(process.cwd(), projectName)

      // 1. 校验目标目录
      const validation = validateTargetDirectory(targetDir)
      if (!validation.valid) {
        logger.error(validation.message!)
        process.exit(1)
      }

      // 2. 解析模板（交互式或参数指定）
      const template = await resolveTemplate(options)

      logger.info(`正在使用 "${template}" 模板创建项目 "${projectName}"...`)

      try {
        // 3. 加载模板
        await loadTemplate({
          projectName,
          templateName: template,
          targetDir,
          remote: options.remote
        })

        // 4. 后处理
        postProcessProject(targetDir, projectName)

        // 5. 输出成功提示
        printNextSteps(projectName, targetDir)
      } catch (error) {
        logger.error('项目创建失败')
        if (error instanceof Error) {
          logger.error(error.message)
        }
        process.exit(1)
      }
    })
}
