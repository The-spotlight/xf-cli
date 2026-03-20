import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { loadLocalTemplate, TemplateError } from '../src/utils/loadTemplate'
import { isValidTemplate } from '../src/utils/validate'
import { copy } from 'fs-extra'
import { join } from 'node:path'
import { rmSync, mkdirSync } from 'node:fs'

vi.mock('../src/utils/validate', () => ({
  isValidTemplate: vi.fn()
}))

vi.mock('fs-extra', () => ({
  copy: vi.fn()
}))

describe('loadTemplate', () => {
  const testDir = join('/tmp', 'test-load-template')
  const projectName = 'test-project'
  const targetPath = join(testDir, projectName)

  beforeEach(() => {
    rmSync(testDir, { recursive: true, force: true })
    mkdirSync(testDir, { recursive: true })
    vi.clearAllMocks()
  })

  afterEach(() => {
    rmSync(testDir, { recursive: true, force: true })
  })

  describe('TemplateError', () => {
    it('should create TemplateError instance', () => {
      const error = new TemplateError('Test error')
      expect(error).toBeInstanceOf(Error)
      expect(error.name).toBe('TemplateError')
      expect(error.message).toBe('Test error')
    })
  })

  describe('loadLocalTemplate', () => {
    it('should throw error for invalid template', async () => {
      vi.mocked(isValidTemplate).mockReturnValue(false)
      
      await expect(
        loadLocalTemplate({
          projectName,
          templateName: 'invalid',
          targetPath
        })
      ).rejects.toThrow(TemplateError)
    })

    it('should pass for valid template with copy mock', async () => {
      vi.mocked(isValidTemplate).mockReturnValue(true)
      vi.mocked(copy).mockResolvedValue(undefined)
      
      await expect(
        loadLocalTemplate({
          projectName,
          templateName: 'react',
          targetPath
        })
      ).resolves.not.toThrow()
    })
  })
})
