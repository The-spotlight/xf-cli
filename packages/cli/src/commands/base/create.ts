import type { Command } from 'commander'
import { logger } from '../../utils/logger'
import { getAvailableTemplates, loadLocalTemplate } from '../../utils/loadTemplate'
import { pathExists } from 'fs-extra'
import { isAbsolute, resolve, basename } from 'node:path'
import prompts from 'prompts'
import pc from 'picocolors'

interface CreateOptions {
  template?: string
}

function printSuccessGuide(targetDir: string) {
  const dirName = basename(targetDir)
  const commands = {
    install: 'pnpm install',
    dev: 'pnpm dev',
    build: 'pnpm build'
  }

  logger.log('')
  logger.log(pc.green('  Done! Now run:'))
  logger.log('')
  if (isAbsolute(targetDir)) {
    logger.log(pc.cyan(`  cd ${targetDir}`))
  } else {
    logger.log(pc.cyan(`  cd ${dirName}`))
  }
  logger.log(pc.cyan(`  ${commands.install}`))
  logger.log(pc.cyan(`  ${commands.dev}`))
  logger.log('')
  logger.log(pc.gray('  To build for production:'))
  logger.log(pc.gray(`  ${commands.build}`))
  logger.log('')
}

export function create(program: Command) {
  return program
    .createCommand('create')
    .description('Create a new project from template')
    .arguments('<name>')
    .option('-t, --template <template>', 'Specify template name')
    .action(async (name: string, options: CreateOptions) => {
      const targetDir = isAbsolute(name) ? name : resolve(process.cwd(), name)
      const projectName = basename(targetDir)

      const dirExists = await pathExists(targetDir)
      if (dirExists) {
        logger.error(`Directory "${targetDir}" already exists. Please choose a different name or remove the existing directory.`)
        process.exit(1)
      }

      const templates = await getAvailableTemplates()
      if (templates.length === 0) {
        logger.error('No templates available. Please check the templates directory.')
        process.exit(1)
      }

      let templateName = options.template

      if (templateName) {
        const matchedTemplate = templates.find(
          t => t.name === templateName || t.name.toLowerCase() === templateName.toLowerCase()
        )
        if (!matchedTemplate) {
          logger.error(`Template "${templateName}" not found.`)
          logger.log('')
          logger.log(pc.yellow('Available templates:'))
          templates.forEach(t => {
            logger.log(pc.gray(`  - ${t.name} (${t.displayName})`))
          })
          logger.log('')
          process.exit(1)
        }
        templateName = matchedTemplate.name
      } else {
        const templateRes = await prompts({
          type: 'select',
          name: 'template',
          message: 'Select a template',
          choices: templates.map(t => ({
            title: t.displayName,
            value: t.name
          })),
          initial: 0
        })

        if (!templateRes.template) {
          logger.info('Operation cancelled.')
          process.exit(0)
        }

        templateName = templateRes.template
      }

      const selectedTemplate = templates.find(t => t.name === templateName)
      logger.info(`Using template: ${pc.cyan(selectedTemplate?.displayName || templateName)}`)
      logger.info(`Target directory: ${pc.cyan(targetDir)}`)

      const result = await loadLocalTemplate({
        projectName,
        templateName,
        targetDir
      })

      if (result.success) {
        printSuccessGuide(targetDir)
      } else {
        logger.error(result.error || 'Failed to create project')
        process.exit(1)
      }
    })
}
