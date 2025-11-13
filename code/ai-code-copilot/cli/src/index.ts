#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import figlet from 'figlet';
import boxen from 'boxen';
import { scanCommand } from './commands/scan';
import { fixCommand } from './commands/fix';
import { previewCommand } from './commands/preview';
import { summaryCommand } from './commands/summary';
import { configCommand } from './commands/config';
import { validateCommand } from './commands/validate';

const program = new Command();

// Display banner
function showBanner() {
  console.log(
    chalk.cyan(
      figlet.textSync('AI Copilot', {
        font: 'Standard',
        horizontalLayout: 'default',
        verticalLayout: 'default'
      })
    )
  );
  
  console.log(
    boxen(
      chalk.white('AI-powered Code Copilot for Web Applications\n') +
      chalk.gray('Scan • Fix • Optimize • Secure\n\n') +
      chalk.yellow('Version: 1.0.0') + ' | ' +
      chalk.green('Ready to enhance your code!'),
      {
        padding: 1,
        margin: 1,
        borderStyle: 'round',
        borderColor: 'cyan',
        backgroundColor: '#0f1419'
      }
    )
  );
}

// Program configuration
program
  .name('ai-copilot')
  .description('AI-powered Code Copilot for Web Applications')
  .version('1.0.0')
  .option('-v, --verbose', 'Enable verbose output')
  .option('--api-url <url>', 'API server URL', 'http://localhost:5000')
  .option('--no-color', 'Disable colored output')
  .hook('preAction', (_thisCommand: any, actionCommand: any) => {
    if (!actionCommand.opts().noColor) {
      showBanner();
    }
  });

// Commands
program
  .addCommand(scanCommand)
  .addCommand(fixCommand)
  .addCommand(previewCommand)
  .addCommand(summaryCommand)
  .addCommand(configCommand)
  .addCommand(validateCommand);

// Help customization
program.configureHelp({
  sortSubcommands: true,
  subcommandTerm: (cmd: any) => cmd.name() + ' ' + cmd.usage(),
});

// Error handling
program.exitOverride();

try {
  program.parse();
} catch (err: any) {
  if (err.code === 'commander.help') {
    process.exit(0);
  } else if (err.code === 'commander.version') {
    process.exit(0);
  } else {
    console.error(chalk.red('Error:'), err.message);
    process.exit(1);
  }
}

// Show help if no command provided
if (!process.argv.slice(2).length) {
  showBanner();
  program.outputHelp();
}