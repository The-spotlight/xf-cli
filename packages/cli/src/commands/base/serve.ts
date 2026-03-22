import type { Command } from 'commander'
import { execSync } from 'node:child_process'
import { logger } from '../../utils/logger'

export function serve(program: Command) {
  return program
    .createCommand('serve')
    .description('启动开发服务器')
    .action(() => {
      try {
        logger.log('正在启动开发服务器...')
        execSync('npm run dev', {
          stdio: 'inherit',
          cwd: process.cwd()
        })
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error)
        logger.error(`启动开发服务器失败: ${message}`)
        process.exit(1)
      }
    })
}
