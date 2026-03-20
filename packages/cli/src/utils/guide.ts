import { logger } from './logger'
import pc from 'picocolors'

interface GuideOptions {
  projectName: string
  packageManager?: 'npm' | 'yarn' | 'pnpm' | 'bun'
}

export function showSuccessGuide(options: GuideOptions): void {
  const { projectName, packageManager = detectPackageManager() } = options
  const isWindows = process.platform === 'win32'
  
  const commands = {
    npm: {
      install: 'npm install',
      dev: 'npm run dev',
      build: 'npm run build'
    },
    yarn: {
      install: 'yarn',
      dev: 'yarn dev',
      build: 'yarn build'
    },
    pnpm: {
      install: 'pnpm install',
      dev: 'pnpm dev',
      build: 'pnpm build'
    },
    bun: {
      install: 'bun install',
      dev: 'bun dev',
      build: 'bun build'
    }
  }

  const cmd = commands[packageManager]

  logger.log('')
  logger.log(pc.green('✨ 项目创建成功！'))
  logger.log('')
  logger.log(pc.cyan('📁 项目目录:'), pc.white(projectName))
  logger.log('')
  logger.log(pc.magenta('🚀 接下来的步骤:'))
  logger.log('')
  
  if (!isWindows || !process.cwd().endsWith(projectName)) {
    logger.log(`   ${pc.gray('进入项目目录:')}`)
    logger.log(`   ${pc.yellow(`cd ${projectName}`)}`)
    logger.log('')
  }
  
  logger.log(`   ${pc.gray('安装依赖:')}`)
  logger.log(`   ${pc.yellow(cmd.install)}`)
  logger.log('')
  
  logger.log(`   ${pc.gray('启动开发服务器:')}`)
  logger.log(`   ${pc.yellow(cmd.dev)}`)
  logger.log('')
  
  logger.log(`   ${pc.gray('构建生产版本:')}`)
  logger.log(`   ${pc.yellow(cmd.build)}`)
  logger.log('')
  
  logger.log(pc.blue('💡 提示: 可以使用其他包管理器（npm、yarn、pnpm、bun）'))
  logger.log('')
}

function detectPackageManager(): 'npm' | 'yarn' | 'pnpm' | 'bun' {
  const ua = process.env.npm_config_user_agent || ''
  
  if (ua.includes('pnpm')) return 'pnpm'
  if (ua.includes('yarn')) return 'yarn'
  if (ua.includes('bun')) return 'bun'
  return 'npm'
}
