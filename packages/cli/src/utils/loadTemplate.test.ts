import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { join, resolve } from 'node:path'
import { pathExists, readdir, ensureDir, remove, readJson } from 'fs-extra'
import {
  getAvailableTemplates,
  validateTemplate,
  loadLocalTemplate,
} from '../utils/loadTemplate'

describe('loadTemplate utils', () => {
  describe('getAvailableTemplates', () => {
    it('should return available templates', async () => {
      const templates = await getAvailableTemplates()

      expect(templates.length).toBeGreaterThan(0)

      const templateNames = templates.map((t) => t.name)
      expect(templateNames).toContain('react')
      expect(templateNames).toContain('vue')
      expect(templateNames).toContain('vanilla')
    })

    it('should have correct template structure', async () => {
      const templates = await getAvailableTemplates()

      templates.forEach((t) => {
        expect(t).toHaveProperty('name')
        expect(t).toHaveProperty('displayName')
        expect(t).toHaveProperty('path')
        expect(t.name).not.toMatch(/^template-/)
      })
    })
  })

  describe('validateTemplate', () => {
    it('should validate existing template', async () => {
      const result = await validateTemplate('react')

      expect(result.valid).toBe(true)
      expect(result.path).toContain('template-react')
    })

    it('should reject non-existing template', async () => {
      const result = await validateTemplate('nonexistent')

      expect(result.valid).toBe(false)
      expect(result.error).toContain('not found')
      expect(result.error).toContain('Available templates:')
    })
  })
})

describe('loadLocalTemplate', () => {
  const testDir = join(process.cwd(), '.test-projects')

  beforeEach(async () => {
    await ensureDir(testDir)
  })

  afterEach(async () => {
    await remove(testDir)
  })

  it('should create project from template', async () => {
    const projectName = 'test-react-app'
    const targetDir = join(testDir, projectName)

    const result = await loadLocalTemplate({
      projectName,
      templateName: 'react',
      targetDir,
    })

    expect(result.success).toBe(true)

    const exists = await pathExists(targetDir)
    expect(exists).toBe(true)

    const packageJson = await readJson(join(targetDir, 'package.json'))
    expect(packageJson).toHaveProperty('name')
    expect(packageJson).toHaveProperty('dependencies')
  })

  it('should rename _gitignore to .gitignore', async () => {
    const projectName = 'test-gitignore-app'
    const targetDir = join(testDir, projectName)

    await loadLocalTemplate({
      projectName,
      templateName: 'react',
      targetDir,
    })

    const gitignoreExists = await pathExists(join(targetDir, '.gitignore'))
    expect(gitignoreExists).toBe(true)

    const oldGitignoreExists = await pathExists(join(targetDir, '_gitignore'))
    expect(oldGitignoreExists).toBe(false)
  })

  it('should fail for invalid template', async () => {
    const projectName = 'test-invalid-app'
    const targetDir = join(testDir, projectName)

    const result = await loadLocalTemplate({
      projectName,
      templateName: 'invalid-template',
      targetDir,
    })

    expect(result.success).toBe(false)
    expect(result.error).toContain('not found')
  })

  it('should support absolute path', async () => {
    const projectName = 'test-absolute-path'
    const targetDir = resolve('/tmp', projectName)

    const result = await loadLocalTemplate({
      projectName,
      templateName: 'react',
      targetDir,
    })

    expect(result.success).toBe(true)

    const exists = await pathExists(targetDir)
    expect(exists).toBe(true)

    await remove(targetDir)
  })

  it('should filter out node_modules and .git', async () => {
    const projectName = 'test-filter-app'
    const targetDir = join(testDir, projectName)

    await loadLocalTemplate({
      projectName,
      templateName: 'react',
      targetDir,
    })

    const entries = await readdir(targetDir)
    expect(entries).not.toContain('node_modules')
    expect(entries).not.toContain('.git')
  })
})
