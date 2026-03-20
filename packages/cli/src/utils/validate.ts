import { existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const LOCAL_TEMPLATES = ['react', 'react-ts', 'vue', 'vue-ts', 'vanilla', 'vanilla-ts'] as const
type LocalTemplate = typeof LOCAL_TEMPLATES[number]

export function isValidTemplate(templateName: string): templateName is LocalTemplate {
  return LOCAL_TEMPLATES.includes(templateName as LocalTemplate)
}

export function getAvailableTemplates(): string[] {
  return [...LOCAL_TEMPLATES]
}

export function validateTemplateName(templateName: string): { valid: boolean; suggestion?: string } {
  const normalized = templateName.toLowerCase().trim()

  if (isValidTemplate(normalized)) {
    return { valid: true }
  }

  const suggestions = LOCAL_TEMPLATES.filter(t =>
    t.includes(normalized) || normalized.includes(t)
  )

  return {
    valid: false,
    suggestion: suggestions.length > 0 ? suggestions.join(' 或 ') : undefined
  }
}

export function directoryExists(dirPath: string): boolean {
  try {
    return existsSync(dirPath) && statSync(dirPath).isDirectory()
  } catch {
    return false
  }
}

export function isEmptyOrNewProject(projectName: string, cwd: string = process.cwd()): {
  exists: boolean; isEmpty: boolean; path: string } {
  const targetPath = join(cwd, projectName)
  const exists = directoryExists(targetPath)

  if (!exists) {
    return { exists: false, isEmpty: true, path: targetPath }
  }

  try {
    const files = readdirSync(targetPath)
    return { exists: true, isEmpty: files.length === 0, path: targetPath }
  } catch {
    return { exists: true, isEmpty: false, path: targetPath }
  }
}
