#!/usr/bin/env node

/**
 * Pi-Conductor Rollback Script
 *
 * Rollback to a previous Pi-Conductor installation
 *
 * Usage:
 *   node scripts/rollback.js [options]
 *
 * Options:
 *   --backup <path>     Specific backup directory to restore
 *   --list              List available backups and exit
 *   --keep-old          Don't delete the backup after restoring
 *   --help              Show help
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const backup = require('./lib/backup');
const version = require('./lib/version');

// Configuration
const PI_AGENT_DIR = '~/.pi/agent';

/**
 * Parse command line arguments
 */
function parseArgs(args) {
  const options = {};

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    switch (arg) {
      case '--backup':
        options.backupPath = args[++i];
        break;
      case '--list':
        options.listOnly = true;
        break;
      case '--keep-old':
        options.keepOld = true;
        break;
      case '--help':
        showHelp();
        process.exit(0);
        break;
    }
  }

  return options;
}

/**
 * Show help message
 */
function showHelp() {
  console.log(`
Pi-Conductor Rollback Script
============================

Usage: node scripts/rollback.js [options]

Options:
  --backup <path>     Specific backup directory to restore
  --list              List available backups and exit
  --keep-old          Don't delete the backup after restoring
  --help              Show this help message

Examples:
  # List available backups
  node scripts/rollback.js --list

  # Restore latest backup
  node scripts/rollback.js

  # Restore specific backup
  node scripts/rollback.js --backup ~/.pi/agent/.backups/pi-conductor-2025-12-27-104045
`);
}

/**
 * Prompt user for selection
 */
function selectPrompt(options) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise((resolve) => {
    rl.question('\n❓ Select backup [1-' + options.length + ']: ', (answer) => {
      rl.close();
      const index = parseInt(answer) - 1;
      if (index >= 0 && index < options.length) {
        resolve(options[index]);
      } else {
        resolve(null);
      }
    });
  });
}

/**
 * Confirm prompt
 */
function confirmPrompt(message) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise((resolve) => {
    rl.question(`${message} [y/N] `, (answer) => {
      rl.close();
      resolve(answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes');
    });
  });
}

/**
 * Format backup for display
 */
function formatBackup(backup, index) {
  const date = new Date(backup.timestamp);
  const formattedDate = date.toLocaleString();
  const age = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));

  let ageStr = '';
  if (age === 0) {
    ageStr = 'today';
  } else if (age === 1) {
    ageStr = 'yesterday';
  } else {
    ageStr = `${age} days ago`;
  }

  return `  ${index + 1}. ${backup.name} (${ageStr})\n     ${formattedDate}\n     Version: ${backup.version}`;
}

/**
 * Main rollback function
 */
async function rollback(options = {}) {
  const {
    backupPath = null,
    listOnly = false,
    keepOld = false
  } = options;

  console.log('🔄 Pi-Conductor Rollback');
  console.log('========================\n');

  // List available backups
  console.log('📦 Available backups:\n');

  const backups = backup.listBackups();

  if (backups.length === 0) {
    console.log('   No backups found\n');
    console.log('💡 Backups are created automatically during updates');
    console.log('   Run "npm run update" to create a backup\n');
    process.exit(0);
  }

  // Display backups
  for (let i = 0; i < backups.length; i++) {
    console.log(formatBackup(backups[i], i));
  }

  console.log('');

  if (listOnly) {
    process.exit(0);
  }

  // Select backup to restore
  let selectedBackup = null;

  if (backupPath) {
    // Specific backup requested
    selectedBackup = backups.find(b => b.path === backupPath || b.name === path.basename(backupPath));

    if (!selectedBackup) {
      console.error(`❌ Backup not found: ${backupPath}\n`);
      process.exit(1);
    }
  } else {
    // Interactive selection
    const latest = backups[0];
    console.log(`💡 Latest backup: ${latest.name} (${new Date(latest.timestamp).toLocaleString()})\n`);

    selectedBackup = await selectPrompt(backups);

    if (!selectedBackup) {
      console.log('❌ Invalid selection\n');
      process.exit(1);
    }
  }

  console.log('\n📋 Selected backup:');
  console.log(`   Path: ${selectedBackup.path}`);
  console.log(`   Date: ${new Date(selectedBackup.timestamp).toLocaleString()}`);
  console.log(`   Version: ${selectedBackup.version}\n`);

  // Confirm restoration
  const confirmed = await confirmPrompt('❓ Restore this backup?');

  if (!confirmed) {
    console.log('\n❌ Rollback cancelled\n');
    process.exit(0);
  }

  console.log('\n🔄 Restoring backup...\n');

  try {
    backup.restoreBackup(selectedBackup.path, PI_AGENT_DIR);

    console.log('\n✅ Rollback complete!\n');
    console.log('🔄 Restart Pi to load the previous version\n');

    // Update conversion state to reflect rollback
    if (fs.existsSync(selectedBackup.path + '/backup-metadata.json')) {
      try {
        const metadata = JSON.parse(
          fs.readFileSync(selectedBackup.path + '/backup-metadata.json', 'utf8')
        );

        // Save rollback state
        version.saveConversionState({
          rolledBack: true,
          rollbackFrom: version.loadConversionState('./pi-output'),
          rollbackTo: metadata,
          rollbackDate: new Date().toISOString()
        }, './pi-output');
      } catch (error) {
        // Metadata not critical
      }
    }

    // Ask if user wants to delete the backup
    if (!keepOld) {
      const deleteConfirmed = await confirmPrompt('❓ Delete this backup after successful rollback?');

      if (deleteConfirmed) {
        try {
          fs.rmSync(selectedBackup.path, { recursive: true, force: true });
          console.log('\n🗑️  Backup deleted\n');
        } catch (error) {
          console.warn(`\n⚠️  Could not delete backup: ${error.message}\n`);
        }
      }
    }

  } catch (error) {
    console.error(`\n❌ Rollback failed: ${error.message}\n`);
    process.exit(1);
  }
}

// Main entry point
if (require.main === module) {
  const options = parseArgs(process.argv.slice(2));
  rollback(options).catch(error => {
    console.error('\n❌ Rollback failed:', error.message);
    process.exit(1);
  });
}

module.exports = { rollback };
