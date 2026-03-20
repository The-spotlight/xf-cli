import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { pathExists, copy } from 'fs-extra'
import { loadTemplate, validateTemplate, getTemplateDir, AVAILABLE_TEMPLATES } from '../loadTemplate'

// Mock fs-extra
vi.mock('fs-extra', async () => {
  const actual = await vi.importActual<typeof import('fs-extra')>('fs-extra')
  return {
    ...actual,
    pathExists: vi.fn(),
    remove: vi.fn(),
    copy: vi.fn()
  }
})

// Mock logger
vi.mock('../logger', () => ({
  logger: {
    info: vi.fn(),
    success: vi.fn(),
    warn: vi.fn(),
    error: vi.fn()
  }
}))

describe('create 命令核心逻辑', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('项目名称验证', () => {
    it('应该接受有效的项目名称', () => {
      const validNames = ['my-project', 'my_project', 'myProject', 'project123', 'a']
      validNames.forEach(name => {
        const result = validateProjectName(name)
        expect(result).toBe(true)
      })
    })

    it('应该拒绝空项目名称', () => {
      const result = validateProjectName('')
      expect(result).toBe('项目名称不能为空')
    })

    it('应该拒绝包含特殊字符的项目名称', () => {
      const invalidNames = ['my project', 'my@project', 'my#project', 'my$project']
      invalidNames.forEach(name => {
        const result = validateProjectName(name)
        expect(result).toBe('项目名称只能包含字母、数字、横线和下划线')
      })
    })

    it('应该拒绝过长的项目名称', () => {
      const longName = 'a'.repeat(51)
      const result = validateProjectName(longName)
      expect(result).toBe('项目名称长度不能超过 50 个字符')
    })
  })

  describe('模板选择逻辑', () => {
    it('应该包含所有 6 个模板选项', () => {
      expect(AVAILABLE_TEMPLATES).toHaveLength(6)
    })

    it('每个模板选项应该包含必要的属性', () => {
      AVAILABLE_TEMPLATES.forEach(template => {
        expect(template).toHaveProperty('title')
        expect(template).toHaveProperty('value')
        expect(template).toHaveProperty('description')
        expect(typeof template.title).toBe('string')
        expect(typeof template.value).toBe('string')
        expect(typeof template.description).toBe('string')
      })
    })

    it('应该支持通过别名选择模板', () => {
      expect(getTemplateDir('v')).toBe('template-vue')
      expect(getTemplateDir('rts')).toBe('template-react-ts')
      expect(getTemplateDir('js')).toBe('template-vanilla')
    })
  })

  describe('模板验证逻辑', () => {
    it('对于存在的本地模板应该返回 true', async () => {
      vi.mocked(pathExists).mockResolvedValue(true)
      const result = await validateTemplate('vue', true)
      expect(result).toBe(true)
    })

    it('对于不存在的本地模板应该返回 false', async () => {
      vi.mocked(pathExists).mockResolvedValue(false)
      const result = await validateTemplate('nonexistent', true)
      expect(result).toBe(false)
    })

    it('对于无效的模板名称应该返回 false', async () => {
      const result = await validateTemplate('invalid', true)
      expect(result).toBe(false)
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

  describe('loadTemplate 参数处理', () => {
    it('应该正确处理本地模板加载参数', async () => {
      vi.mocked(pathExists).mockResolvedValue(true)
      vi.mocked(copy).mockResolvedValue(undefined)

      await loadTemplate({
        projectName: 'test-project',
        templateName: 'vue',
        local: true
      })

      expect(copy).toHaveBeenCalled()
    })

    it('对于不存在的模板应该抛出错误', async () => {
      vi.mocked(pathExists).mockResolvedValue(false)

      await expect(
        loadTemplate({
          projectName: 'test-project',
          templateName: 'nonexistent',
          local: true
        })
      ).rejects.toThrow('未知的模板名称')
    })
  })
})

// 辅助函数：验证项目名称
function validateProjectName(name: string): string | true {
  if (!name || name.trim() === '') {
    return '项目名称不能为空'
  }
  if (!/^[a-zA-Z0-9-_]+$/.test(name)) {
    return '项目名称只能包含字母、数字、横线和下划线'
  }
  if (name.length > 50) {
    return '项目名称长度不能超过 50 个字符'
  }
  return true
}
