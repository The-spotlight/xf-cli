import type { Command } from 'commander'
import { logger } from '../../utils/logger'
import { execSync } from 'node:child_process'

export function build(program: Command) {
  return program
    .createCommand('build')
    .description('Build CLI')
    .action(() => {
      logger.log('Building project...')

      try {
        execSync('npm run build', {
          stdio: 'inherit',
          cwd: process.cwd()
        })
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error)
        logger.error(`构建失败: ${message}`)
        process.exit(1)
      }
    })
}
