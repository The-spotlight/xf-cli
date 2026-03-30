import type { Command } from 'commander'
import { logger } from '../../utils/logger'
import { loadTemplate } from '../../utils/loadTemplate'
import prompts from 'prompts'
import { existsSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { downloadTemplate } from 'giget'
import { copy } from 'fs-extra'
import * as pc from 'picocolors'

interface CreateOptions {
  template?: string
  remote?: string
}

function getAvailableTemplates(): string[] {
  const templatesDir = join(__dirname, '../../templates')
  if (!existsSync(templatesDir)) {
    return []
  }
  const entries = readdirSync(templatesDir, { withFileTypes: true })
  return entries
    .filter(entry => entry.isDirectory() && entry.name.startsWith('template-'))
    .map(dir => dir.name.replace('template-', ''))
}

function validateTargetDirectory(projectName: string): boolean {
  const targetPath = join(process.cwd(), projectName)
  if (existsSync(targetPath)) {
    const files = readdirSync(targetPath)
    if (files.length > 0) {
      logger.error(`目录 ${projectName} 已存在且非空，请选择其他目录名称`)
      process.exit(1)
    }
  }
  return true
}

async function loadRemoteFromGit(repoUrl: string, projectName: string) {
  const tempDir = join(process.cwd(), '.temp')
  try {
    const { dir } = await downloadTemplate(repoUrl, { dir: tempDir })
    const targetPath = join(process.cwd(), projectName)
    await copy(dir, targetPath)
  } finally {
    try {
      rmSync(tempDir, { recursive: true, force: true })
    } catch {
      // 忽略清理错误，避免影响主要流程
    }
  }
}

function printSuccessMessage(projectName: string) {
  console.log('')
  console.log(pc.green(`项目 ${projectName} 创建成功!`))
  console.log('')
  console.log(pc.cyan('下一步操作:'))
  console.log(pc.cyan(`  > cd ${projectName}`))
  console.log(pc.cyan(`  > pnpm install`))
  console.log(pc.cyan(`  > xf serve`))
  console.log('')
}

export function create(program: Command) {
  return program
    .createCommand('create')
    .description('Create a new project')
    .arguments('<name>')
    .option('-t, --template <template>', 'Template name')
    .option('-r, --remote <url>', 'Remote git repository URL')
    .action(async (projectName: string, options: CreateOptions) => {
      const { template, remote } = options

      validateTargetDirectory(projectName)

      if (remote) {
        logger.log(`从远程仓库拉取模板: ${remote}`)
        await loadRemoteFromGit(remote, projectName)
        printSuccessMessage(projectName)
        return
      }

      let selectedTemplate = template

      if (!selectedTemplate) {
        const templates = getAvailableTemplates()
        if (templates.length === 0) {
          logger.error('没有可用的本地模板')
          process.exit(1)
        }

        const templateRes = await prompts({
          type: 'select',
          name: 'template',
          message: '请选择一个模板',
          choices: templates.map(t => ({ title: t, value: t }))
        })

        if (!templateRes.template) {
          logger.error('未选择模板')
          process.exit(1)
        }

        selectedTemplate = templateRes.template
      }

      logger.log(`使用模板: ${selectedTemplate}`)
      await loadTemplate({
        projectName,
        templateName: selectedTemplate,
        local: true
      })

      printSuccessMessage(projectName)
    })
}
