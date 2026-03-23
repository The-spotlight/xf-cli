import { logger } from '../../utils/logger'
import pc from 'picocolors'
import pkg from '../../../package.json'
import type { Command } from 'commander'

export function info(program: Command) {
  // 打印日志
  // 提问
  return program
    .createCommand('info')
    .description('Info CLI')
    .action(() => {
      logger.box('xf-cli 信息')
      logger.log(pc.bgGreen(`产品: xf-cli v${pkg.version}`))
      logger.log(pc.green(`作者: ${pkg.author}`))
      logger.log(pc.underline(`许可证: ${pkg.license}`))
    })
}
