import type { Command } from 'commander'
import { execSync } from 'node:child_process'
import { logger } from '../../utils/logger'

export function serve(program: Command) {
  return program
    .createCommand('serve')
    .description('Serve CLI')
    .action(() => {
      logger.log('Starting development server...')

      try {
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
