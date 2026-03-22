import type { Command } from 'commander'
import { logger } from '../../utils/logger'
import { execSync } from 'node:child_process'

export function build(program: Command) {
  return program
    .createCommand('build')
    .description('Build CLI')
    .action(() => {
      logger.log('Building CLI')

      try {
        execSync('npm run build', {
          stdio: 'inherit',
          cwd: process.cwd()
        })
      } catch {
        logger.error('构建失败')
        process.exit(1)
      }
    })
}
