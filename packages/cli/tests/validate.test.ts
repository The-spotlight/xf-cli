import { describe, it, expect } from 'vitest'
import {
  isValidTemplate,
  getAvailableTemplates,
  validateTemplateName,
  directoryExists,
  isEmptyOrNewProject
} from '../src/utils/validate'
import { join } from 'node:path'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'

describe('validate utils', () => {
  describe('isValidTemplate', () => {
    it('should return true for valid templates', () => {
      expect(isValidTemplate('react')).toBe(true)
      expect(isValidTemplate('react-ts')).toBe(true)
      expect(isValidTemplate('vue')).toBe(true)
      expect(isValidTemplate('vue-ts')).toBe(true)
      expect(isValidTemplate('vanilla')).toBe(true)
      expect(isValidTemplate('vanilla-ts')).toBe(true)
    })

    it('should return false for invalid templates', () => {
      expect(isValidTemplate('invalid')).toBe(false)
      expect(isValidTemplate('')).toBe(false)
      expect(isValidTemplate('angular')).toBe(false)
      expect(isValidTemplate('svelte')).toBe(false)
    })
  })

  describe('getAvailableTemplates', () => {
    it('should return all available templates', () => {
      const templates = getAvailableTemplates()
      expect(templates).toEqual(['react', 'react-ts', 'vue', 'vue-ts', 'vanilla', 'vanilla-ts'])
    })
  })

  describe('validateTemplateName', () => {
    it('should return valid for correct template names', () => {
      expect(validateTemplateName('react').valid).toBe(true)
      expect(validateTemplateName('react-ts').valid).toBe(true)
    })

    it('should return invalid with suggestions for partial matches', () => {
      const result = validateTemplateName('rea')
      expect(result.valid).toBe(false)
      expect(result.suggestion).toContain('react')
    })

    it('should return invalid without suggestions for unknown names', () => {
      const result = validateTemplateName('unknown')
      expect(result.valid).toBe(false)
      expect(result.suggestion).toBeUndefined()
    })

    it('should be case insensitive', () => {
      expect(validateTemplateName('React').valid).toBe(true)
      expect(validateTemplateName('VUE').valid).toBe(true)
    })
  })

  describe('directoryExists', () => {
    it('should return true for existing directory', () => {
      expect(directoryExists(__dirname)).toBe(true)
    })

    it('should return false for non-existing directory', () => {
      expect(directoryExists('/non/existing/path')).toBe(false)
    })
  })

  describe('isEmptyOrNewProject', () => {
    const testDir = join('/tmp', 'test-project-check')
    
    beforeEach(() => {
      rmSync(testDir, { recursive: true, force: true })
    })

    afterEach(() => {
      rmSync(testDir, { recursive: true, force: true })
    })

    it('should return non-existing for new project name', () => {
      const result = isEmptyOrNewProject('non-existing-dir', '/tmp')
      expect(result.exists).toBe(false)
      expect(result.isEmpty).toBe(true)
    })

    it('should detect empty directory', () => {
      const emptyDir = join(testDir, 'empty')
      mkdirSync(emptyDir, { recursive: true })
      
      const result = isEmptyOrNewProject('empty', testDir)
      expect(result.exists).toBe(true)
      expect(result.isEmpty).toBe(true)
    })

    it('should detect non-empty directory', () => {
      const nonEmptyDir = join(testDir, 'non-empty')
      mkdirSync(nonEmptyDir, { recursive: true })
      writeFileSync(join(nonEmptyDir, 'file.txt'), 'content')
      
      const result = isEmptyOrNewProject('non-empty', testDir)
      expect(result.exists).toBe(true)
      expect(result.isEmpty).toBe(false)
    })
  })
})
