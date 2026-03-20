import { describe, it, expect } from 'vitest'
import {
  getTemplateDir,
  validateTemplate,
  TEMPLATE_MAP,
  AVAILABLE_TEMPLATES,
  REMOTE_TEMPLATE_REGISTRY
} from '../loadTemplate'

describe('loadTemplate', () => {
  describe('getTemplateDir', () => {
    it('应该返回标准模板名称对应的目录名', () => {
      expect(getTemplateDir('vue')).toBe('template-vue')
      expect(getTemplateDir('react')).toBe('template-react')
      expect(getTemplateDir('vue-ts')).toBe('template-vue-ts')
      expect(getTemplateDir('react-ts')).toBe('template-react-ts')
      expect(getTemplateDir('vanilla')).toBe('template-vanilla')
      expect(getTemplateDir('vanilla-ts')).toBe('template-vanilla-ts')
    })

    it('应该支持别名映射', () => {
      expect(getTemplateDir('v')).toBe('template-vue')
      expect(getTemplateDir('r')).toBe('template-react')
      expect(getTemplateDir('vts')).toBe('template-vue-ts')
      expect(getTemplateDir('rts')).toBe('template-react-ts')
      expect(getTemplateDir('js')).toBe('template-vanilla')
      expect(getTemplateDir('ts')).toBe('template-vanilla-ts')
    })

    it('如果输入已经是 template- 前缀，应该直接返回', () => {
      expect(getTemplateDir('template-vue')).toBe('template-vue')
      expect(getTemplateDir('template-react-ts')).toBe('template-react-ts')
    })

    it('对于无效的模板名称应该返回 null', () => {
      expect(getTemplateDir('invalid')).toBeNull()
      expect(getTemplateDir('unknown')).toBeNull()
      expect(getTemplateDir('')).toBeNull()
    })
  })

  describe('TEMPLATE_MAP', () => {
    it('应该包含所有标准模板映射', () => {
      expect(TEMPLATE_MAP).toHaveProperty('vue', 'template-vue')
      expect(TEMPLATE_MAP).toHaveProperty('react', 'template-react')
      expect(TEMPLATE_MAP).toHaveProperty('vue-ts', 'template-vue-ts')
      expect(TEMPLATE_MAP).toHaveProperty('react-ts', 'template-react-ts')
      expect(TEMPLATE_MAP).toHaveProperty('vanilla', 'template-vanilla')
      expect(TEMPLATE_MAP).toHaveProperty('vanilla-ts', 'template-vanilla-ts')
    })

    it('应该包含所有别名映射', () => {
      expect(TEMPLATE_MAP).toHaveProperty('v', 'template-vue')
      expect(TEMPLATE_MAP).toHaveProperty('r', 'template-react')
      expect(TEMPLATE_MAP).toHaveProperty('vts', 'template-vue-ts')
      expect(TEMPLATE_MAP).toHaveProperty('rts', 'template-react-ts')
      expect(TEMPLATE_MAP).toHaveProperty('js', 'template-vanilla')
      expect(TEMPLATE_MAP).toHaveProperty('ts', 'template-vanilla-ts')
    })
  })

  describe('AVAILABLE_TEMPLATES', () => {
    it('应该包含 6 个模板选项', () => {
      expect(AVAILABLE_TEMPLATES).toHaveLength(6)
    })

    it('每个模板应该有 title, value, description 属性', () => {
      AVAILABLE_TEMPLATES.forEach(template => {
        expect(template).toHaveProperty('title')
        expect(template).toHaveProperty('value')
        expect(template).toHaveProperty('description')
      })
    })

    it('应该包含所有标准模板', () => {
      const values = AVAILABLE_TEMPLATES.map(t => t.value)
      expect(values).toContain('vue')
      expect(values).toContain('react')
      expect(values).toContain('vue-ts')
      expect(values).toContain('react-ts')
      expect(values).toContain('vanilla')
      expect(values).toContain('vanilla-ts')
    })
  })

  describe('validateTemplate', () => {
    it('对于有效的本地模板应该返回 true', async () => {
      const result = await validateTemplate('vue', true)
      expect(result).toBe(true)
    })

    it('对于无效的模板名称应该返回 false', async () => {
      const result = await validateTemplate('invalid-template', true)
      expect(result).toBe(false)
    })

    it('对于不存在的模板目录应该返回 false', async () => {
      const result = await validateTemplate('template-nonexistent', true)
      expect(result).toBe(false)
    })

    it('应该支持别名验证', async () => {
      const result = await validateTemplate('v', true)
      expect(result).toBe(true)
    })

    it('对于已注册的远程模板应该返回 true', async () => {
      const result = await validateTemplate('antd-dashboard', false)
      expect(result).toBe(true)
    })

    it('对于未注册的远程模板应该返回 false', async () => {
      const result = await validateTemplate('unknown-remote', false)
      expect(result).toBe(false)
    })
  })

  describe('REMOTE_TEMPLATE_REGISTRY', () => {
    it('应该包含 antd-dashboard 远程模板', () => {
      expect(REMOTE_TEMPLATE_REGISTRY).toHaveProperty('antd-dashboard')
      expect(REMOTE_TEMPLATE_REGISTRY['antd-dashboard']).toHaveProperty('url')
      expect(REMOTE_TEMPLATE_REGISTRY['antd-dashboard']).toHaveProperty('description')
    })

    it('远程模板配置应该包含 url 和 description', () => {
      Object.values(REMOTE_TEMPLATE_REGISTRY).forEach(config => {
        expect(config).toHaveProperty('url')
        expect(config).toHaveProperty('description')
        expect(typeof config.url).toBe('string')
        expect(typeof config.description).toBe('string')
      })
    })
  })
})
