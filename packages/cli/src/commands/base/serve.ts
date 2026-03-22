import type { Command } from 'commander'
import { execSync } from 'node:child_process'
import { logger } from '../../utils/logger'

export function serve(program: Command) {
  return program
    .createCommand('serve')
    .description('Serve CLI')
    .action(() => {
      logger.log('Serving CLI')

      try {
        execSync('npm run dev', {
          stdio: 'inherit',
          cwd: process.cwd()
        })
      } catch {
        logger.error('启动开发服务器失败')
        process.exit(1)
      }
    })
}
