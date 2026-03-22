import type { Command } from 'commander'
import { logger } from '../../utils/logger'
import { execSync } from 'node:child_process'

export function preview(program: Command) {
  return program
    .createCommand('preview')
    .description('preview CLI')
    .action(() => {
      logger.log('preview CLI')

      try {
        execSync('npm run preview', {
          stdio: 'inherit',
          cwd: process.cwd()
        })
      } catch {
        logger.error('预览失败')
        process.exit(1)
      }
    })
}
