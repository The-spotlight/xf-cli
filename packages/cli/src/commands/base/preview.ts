import type { Command } from 'commander'
import { logger } from '../../utils/logger'
import { execSync } from 'node:child_process'

export function preview(program: Command) {
  return program
    .createCommand('preview')
    .description('preview CLI')
    .action(() => {
      logger.log('Previewing production build...')

      try {
        execSync('npm run preview', {
          stdio: 'inherit',
          cwd: process.cwd()
        })
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error)
        logger.error(`预览失败: ${message}`)
        process.exit(1)
      }
    })
}
