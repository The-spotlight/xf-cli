import { join, basename, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { copy, pathExists, readdir, rename } from 'fs-extra'
import { logger } from './logger'

interface LoadTemplateOptions {
  projectName: string
  templateName: string
  targetDir?: string
}

interface TemplateInfo {
  name: string
  displayName: string
  path: string
}

function getDirname(): string {
  if (typeof __dirname !== 'undefined') {
    return __dirname
  }
  const __filename = fileURLToPath(import.meta.url)
  return dirname(__filename)
}

const currentDir = getDirname()

async function findTemplatesDir(): Promise<string> {
  const possiblePaths = [
    join(currentDir, '../templates'),
    join(currentDir, '../../templates'),
  ]

  for (const p of possiblePaths) {
    if (await pathExists(p)) {
      return p
    }
  }

  return possiblePaths[0]
}

let _templatesDir: string | null = null

async function getTemplatesDir(): Promise<string> {
  if (!_templatesDir) {
    _templatesDir = await findTemplatesDir()
  }
  return _templatesDir
}

export const TEMPLATES_DIR = join(currentDir, '../templates')

export async function getAvailableTemplates(): Promise<TemplateInfo[]> {
  try {
    const templatesDir = await getTemplatesDir()
    const exists = await pathExists(templatesDir)
    if (!exists) {
      logger.warn('Templates directory not found')
      return []
    }

    const entries = await readdir(templatesDir, { withFileTypes: true })
    const templates: TemplateInfo[] = []

    for (const entry of entries) {
      if (entry.isDirectory() && entry.name.startsWith('template-')) {
        const templateName = entry.name.replace('template-', '')
        const displayName = formatTemplateName(templateName)
        templates.push({
          name: templateName,
          displayName,
          path: join(templatesDir, entry.name)
        })
      }
    }

    return templates
  } catch {
    logger.error('Failed to read templates directory')
    return []
  }
}

function formatTemplateName(name: string): string {
  const parts = name.split('-')
  if (parts.length === 1) {
    return parts[0].charAt(0).toUpperCase() + parts[0].slice(1)
  }
  return parts.map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' + ')
}

export async function validateTemplate(templateName: string): Promise<{ valid: boolean; path?: string; error?: string }> {
  const templatesDir = await getTemplatesDir()
  const templatePath = join(templatesDir, `template-${templateName}`)

  const exists = await pathExists(templatePath)
  if (!exists) {
    const availableTemplates = await getAvailableTemplates()
    const availableNames = availableTemplates.map(t => t.name).join(', ')
    return {
      valid: false,
      error: `Template "${templateName}" not found. Available templates: ${availableNames}`
    }
  }

  return { valid: true, path: templatePath }
}

async function renameGitignoreFiles(targetDir: string): Promise<void> {
  try {
    const entries = await readdir(targetDir, { withFileTypes: true })

    for (const entry of entries) {
      if (entry.isFile() && entry.name === '_gitignore') {
        const oldPath = join(targetDir, entry.name)
        const newPath = join(targetDir, '.gitignore')
        await rename(oldPath, newPath)
        logger.info(`Renamed _gitignore to .gitignore`)
      } else if (entry.isDirectory()) {
        await renameGitignoreFiles(join(targetDir, entry.name))
      }
    }
  } catch (error) {
    logger.warn(`Failed to rename gitignore files: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

export async function loadLocalTemplate(options: LoadTemplateOptions): Promise<{ success: boolean; error?: string }> {
  const { projectName, templateName, targetDir } = options
  const destDir = targetDir || join(process.cwd(), projectName)

  logger.start(`Validating template "${templateName}"...`)

  const validation = await validateTemplate(templateName)
  if (!validation.valid) {
    return { success: false, error: validation.error }
  }

  logger.info(`Template found at: ${validation.path}`)

  try {
    logger.start(`Creating project "${projectName}"...`)

    await copy(validation.path!, destDir, {
      filter: (src) => {
        const name = basename(src)
        return name !== 'node_modules' && name !== '.git'
      }
    })

    await renameGitignoreFiles(destDir)

    logger.success(`Project "${projectName}" created successfully!`)

    return { success: true }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
    logger.error(`Failed to create project: ${errorMessage}`)
    return { success: false, error: errorMessage }
  }
}
