import {program} from 'commander';
import './commands'
import { logger } from './utils/logger';

export const run = (args: string[]) => {
  program.parseAsync(args).catch((error) => {
    logger.error(error);
    process.exit(1);
  });
}
