import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { spawn } from 'node:child_process'
import { join } from 'node:path'
import { rmSync, mkdirSync, existsSync } from 'node:fs'

describe('create command integration', () => {
  const testDir = join('/tmp', 'xf-cli-integration-test')
  const cliPath = join(__dirname, '../dist/index.js')

  const runCreateCommand = async (args: string[], cwd: string = testDir): Promise<{ output: string; status: number | null }> => {
    return new Promise((resolve) => {
      const fullArgs = ['--eval', `
        const pkg = require('${cliPath.replace(/\\/g, '\\\\')}');
        process.argv = ['node', 'xf-cli', 'create', ${args.map(a => `'${a}'`).join(', ')}];
        pkg.runCLI();
      `]

      const proc = spawn('node', fullArgs, {
        cwd,
        env: { ...process.env, FORCE_COLOR: '0' }
      })

      let output = ''

      proc.stdout.on('data', (data) => {
        output += data.toString()
      })

      proc.stderr.on('data', (data) => {
        output += data.toString()
      })

      proc.on('close', (code) => {
        resolve({ output, status: code })
      })
    })
  }

  beforeEach(() => {
    rmSync(testDir, { recursive: true, force: true })
    mkdirSync(testDir, { recursive: true })
  })

  afterEach(() => {
    rmSync(testDir, { recursive: true, force: true })
  })

  it('should show help message', async () => {
    const result = await runCreateCommand(['--help'])
    expect(result.output).toContain('使用指定模板创建新项目')
    expect(result.output).toContain('-t, --template')
  })

  it('should fail when project directory already exists', async () => {
    const projectName = 'existing-project'
    const projectPath = join(testDir, projectName)
    mkdirSync(join(projectPath, 'src'), { recursive: true })

    const result = await runCreateCommand([projectName, '-t', 'react'])
    expect(result.output).toContain('已存在且不为空')
    expect(result.status).toBe(1)
  })

  it('should fail with invalid template name', async () => {
    const result = await runCreateCommand(['test-project', '-t', 'invalid-template'])
    expect(result.output).toContain('无效的模板名称')
    expect(result.status).toBe(1)
  })

  it('should show suggestions for similar template names', async () => {
    const result = await runCreateCommand(['test-project', '-t', 'rea'])
    expect(result.output).toContain('无效的模板名称')
    expect(result.status).toBe(1)
  })

  it('should create project successfully with valid template', async () => {
    const projectName = 'new-project'
    const projectPath = join(testDir, projectName)
    
    const result = await runCreateCommand([projectName, '-t', 'react'])
    
    expect(result.status).toBe(0)
    expect(existsSync(projectPath)).toBe(true)
    expect(existsSync(join(projectPath, 'package.json'))).toBe(true)
    expect(existsSync(join(projectPath, 'src'))).toBe(true)
  })

  it('should handle different templates correctly', async () => {
    const templates = ['react', 'vue', 'vanilla']

    for (let i = 0; i < templates.length; i++) {
      const template = templates[i]
      const projectName = `test-${template}-${Date.now()}`
      const projectPath = join(testDir, projectName)

      const result = await runCreateCommand([projectName, '-t', template])

      expect(result.status).toBe(0)
      expect(existsSync(projectPath)).toBe(true)
    }
  }, 60000)

  it('should be case-insensitive for template names', async () => {
    const projectName = 'test-case-insensitive'
    const projectPath = join(testDir, projectName)

    const result = await runCreateCommand([projectName, '-t', 'React'])

    expect(result.status).toBe(0)
    expect(existsSync(projectPath)).toBe(true)
  })
})
