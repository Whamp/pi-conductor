#!/usr/bin/env node

/**
 * Pi-Conductor Update Script
 *
 * One-command update for pi-conductor with:
 * - Automatic change detection
 * - Changelog generation
 * - Safe installation with backups
 * - Verification
 *
 * Usage:
 *   node scripts/update.js [options]
 *
 * Options:
 *   --source <path>      Source conductor directory (default: ./conductor)
 *   --output <path>      Output directory (default: ./pi-output)
 *   --dry-run            Preview changes without installing
 *   --check-only         Only check for updates, don't convert
 *   --force              Force conversion even if no changes detected
 *   --no-backup          Skip backup creation
 *   --no-verify          Skip verification step
 *   --yes, -y            Auto-confirm installation (no prompt)
 *   --help               Show help
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

// Import conversion script
const { convert } = require('./convert-commands.js');

// Import utilities
const git = require('./lib/git');
const version = require('./lib/version');
const backup = require('./lib/backup');
const changelog = require('./lib/changelog');
const verify = require('./lib/verify');

// Configuration
const DEFAULT_SOURCE_DIR = './conductor';
const DEFAULT_OUTPUT_DIR = './pi-output';
const PI_AGENT_DIR = '~/.pi/agent';

/**
 * Parse command line arguments
 */
function parseArgs(args) {
  const options = {};

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    switch (arg) {
      case '--source':
        options.sourceDir = args[++i];
        break;
      case '--output':
        options.outputDir = args[++i];
        break;
      case '--dry-run':
        options.dryRun = true;
        break;
      case '--check-only':
        options.checkOnly = true;
        break;
      case '--force':
        options.force = true;
        break;
      case '--no-backup':
        options.noBackup = true;
        break;
      case '--no-verify':
        options.noVerify = true;
        break;
      case '--yes':
      case '-y':
        options.yes = true;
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
Pi-Conductor Update Script
==========================

Usage: node scripts/update.js [options]

Options:
  --source <path>      Source conductor directory (default: ./conductor)
  --output <path>      Output directory (default: ./pi-output)
  --dry-run            Preview changes without installing
  --check-only         Only check for updates, don't convert
  --force              Force conversion even if no changes detected
  --no-backup          Skip backup creation
  --no-verify          Skip verification step
  --yes, -y            Auto-confirm installation (no prompt)
  --help               Show this help message

Examples:
  # Check for updates
  node scripts/update.js --check-only

  # Dry run to preview changes
  node scripts/update.js --dry-run

  # Full update with confirmation
  node scripts/update.js

  # Full update auto-confirmed
  node scripts/update.js --yes

  # Force re-conversion without changes
  node scripts/update.js --force
`);
}

/**
 * Prompt user for confirmation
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
 * Display progress bar
 */
function displayProgress(step, total, message) {
  const progress = Math.floor((step / total) * 100);
  const barFilled = Math.floor(progress / 5);
  const bar = '█'.repeat(barFilled) + '░'.repeat(20 - barFilled);

  process.stdout.write(`\r[${bar}] ${progress}% ${message}`);
}

/**
 * Main update function
 */
async function update(options = {}) {
  const {
    sourceDir = DEFAULT_SOURCE_DIR,
    outputDir = DEFAULT_OUTPUT_DIR,
    dryRun = false,
    checkOnly = false,
    force = false,
    noBackup = false,
    noVerify = false,
    yes = false
  } = options;

  console.log('🔄 Pi-Conductor Update');
  console.log('======================\n');

  const steps = dryRun ? 4 : checkOnly ? 1 : 7;
  let currentStep = 0;

  // Validate source directory
  if (!fs.existsSync(sourceDir)) {
    console.error(`❌ Source directory not found: ${sourceDir}`);
    process.exit(1);
  }

  // Check if it's a git repository
  if (!git.isGitRepository(sourceDir)) {
    console.error('❌ Conductor directory is not a git repository');
    console.error('   Cannot detect changes automatically');
    console.error('   Use --force to skip change detection');
    process.exit(1);
  }

  // Step 1: Check for updates
  currentStep++;
  displayProgress(currentStep, steps, 'Checking for updates...');

  const updateStatus = version.isUpdateAvailable(sourceDir, outputDir);

  if (!updateStatus.available && !force) {
    process.stdout.write('\r' + ' '.repeat(60) + '\r');
    console.log(`✅ ${updateStatus.reason}`);
    console.log('\n📍 Current version:', version.formatVersion(version.loadConversionState(outputDir)));
    console.log('   No update needed. Use --force to re-convert anyway.\n');
    return;
  }

  if (updateStatus.available) {
    process.stdout.write('\r' + ' '.repeat(60) + '\r');
    console.log(`✨ ${updateStatus.reason}`);
  }

  if (checkOnly) {
    console.log('\n📍 Current version:', version.formatVersion(version.loadConversionState(outputDir)));
    console.log('   Available version:', version.getConductorVersion(sourceDir));
    console.log('\n💡 Run without --check-only to apply updates.\n');
    return;
  }

  // Step 2: Pull latest changes
  currentStep++;
  displayProgress(currentStep, steps, 'Pulling latest Conductor extension...');

  const pullResult = git.pullChanges(sourceDir);

  process.stdout.write('\r' + ' '.repeat(60) + '\r');

  if (!pullResult.hasChanges && !force && !dryRun) {
    console.log('✅ Already up to date (no new changes)\n');
    console.log('💡 Use --dry-run to preview conversion or --force to re-convert\n');
    return;
  }

  if (pullResult.hasChanges) {
    console.log(`✅ Pulled ${pullResult.filesChanged.length} changed file(s)\n`);

    // Show what changed
    if (pullResult.filesChanged.length > 0 && pullResult.filesChanged.length < 20) {
      console.log('   Changed files:');
      for (const file of pullResult.filesChanged.slice(0, 10)) {
        console.log(`     - ${file}`);
      }
      if (pullResult.filesChanged.length > 10) {
        console.log(`     ... and ${pullResult.filesChanged.length - 10} more`);
      }
      console.log('');
    }
  } else {
    console.log('ℹ️  No git changes detected\n');
  }

  // Step 3: Generate changelog
  currentStep++;
  displayProgress(currentStep, steps, 'Analyzing changes...');

  // Use current commit if no changes, otherwise use previous
  const previousCommit = pullResult.previousCommit || pullResult.currentCommit;
  const fromCommit = version.loadConversionState(outputDir)?.conductorCommit || previousCommit;
  const toCommit = pullResult.currentCommit;

  const changes = pullResult.hasChanges ? git.getChangedFilesSince(fromCommit, sourceDir) : [];

  const changeLog = changelog.generateChangelog({
    fromCommit,
    toCommit,
    changedFiles: changes,
    conductorDir: sourceDir
  });

  process.stdout.write('\r' + ' '.repeat(60) + '\r');

  // Step 4: Show change summary
  currentStep++;
  displayProgress(currentStep, steps, 'Change summary prepared');

  process.stdout.write('\r' + ' '.repeat(60) + '\r');

  changelog.displayChangelogSummary(changeLog);

  if (dryRun) {
    console.log('🔍 Dry run complete - no files modified\n');
    console.log('💡 Run without --dry-run to apply changes.\n');
    return;
  }

  // Step 5: Run conversion
  currentStep++;
  displayProgress(currentStep, steps, 'Converting to Pi format...');

  console.log('\n5️⃣  Converting to Pi format...\n');

  await convert({
    sourceDir,
    outputDir,
    dryRun: false
  });

  console.log('');

  // Append to changelog
  const markdown = changelog.formatChangelogMarkdown(
    changeLog,
    version.getConductorVersion(sourceDir)
  );
  changelog.appendToChangelog(markdown, path.join(outputDir, 'CHANGELOG.md'));

  console.log('   ✓ Changelog updated\n');

  // Step 6: Install to Pi
  currentStep++;
  displayProgress(currentStep, steps, 'Installing to Pi...');

  console.log('6️⃣  Installing to Pi...\n');

  // Create backup unless skipped
  let backupDir = null;
  if (!noBackup) {
    try {
      backupDir = backup.createBackup(PI_AGENT_DIR);
    } catch (error) {
      console.warn(`   ⚠️  Backup creation failed: ${error.message}`);
      console.warn('   Continuing without backup...\n');
    }
  } else {
    console.log('   ⏭️  Backup skipped (--no-backup)\n');
  }

  // Install commands
  const commandsDir = path.join(outputDir, 'commands');
  const piCommandsDir = PI_AGENT_DIR.replace('~', process.env.HOME || '~') + '/commands';

  if (fs.existsSync(commandsDir)) {
    const commands = fs.readdirSync(commandsDir).filter(f => f.endsWith('.md'));

    for (const cmd of commands) {
      const src = path.join(commandsDir, cmd);
      const dest = path.join(piCommandsDir, cmd);
      fs.copyFileSync(src, dest);
    }

    console.log(`   ✓ Installed ${commands.length} command(s)`);
  }

  // Install skill
  const skillDir = path.join(outputDir, 'skill/conductor');
  const piSkillDir = (PI_AGENT_DIR.replace('~', process.env.HOME || '~') + '/skills/conductor');

  if (fs.existsSync(skillDir)) {
    // Remove existing skill directory
    if (fs.existsSync(piSkillDir)) {
      fs.rmSync(piSkillDir, { recursive: true, force: true });
    }

    // Copy new skill (use inline function to avoid circular dependency)
    const copyDirRecursive = (src, dest) => {
      fs.mkdirSync(dest, { recursive: true });
      const entries = fs.readdirSync(src, { withFileTypes: true });
      for (const entry of entries) {
        const srcPath = path.join(src, entry.name);
        const destPath = path.join(dest, entry.name);
        if (entry.isDirectory()) {
          copyDirRecursive(srcPath, destPath);
        } else {
          fs.copyFileSync(srcPath, destPath);
        }
      }
    };
    copyDirRecursive(skillDir, piSkillDir);

    console.log('   ✓ Installed skill directory');
  }

  console.log('');

  if (backupDir) {
    console.log(`   📦 Backup: ${backupDir}`);
  }

  console.log('');

  // Step 7: Verify installation
  currentStep++;
  displayProgress(currentStep, steps, 'Verifying installation...');

  if (!noVerify) {
    const verification = verify.verifyInstallation(PI_AGENT_DIR);

    if (!verification.success) {
      console.error('❌ Verification failed!\n');
      console.error('Errors found:');
      for (const error of verification.errors) {
        console.error(`  - ${error}`);
      }
      console.error('');

      // Rollback if we have a backup
      if (backupDir) {
        console.log('🔄 Rolling back installation...\n');
        try {
          backup.restoreBackup(backupDir, PI_AGENT_DIR);
          console.log('✅ Rolled back to previous version\n');
        } catch (error) {
          console.error(`❌ Rollback failed: ${error.message}\n`);
        }
      }

      process.exit(1);
    }
  } else {
    process.stdout.write('\r' + ' '.repeat(60) + '\r');
    console.log('⏭️  Verification skipped (--no-verify)\n');
  }

  // Save conversion state
  const state = version.createConversionState({
    conductorDir: sourceDir,
    outputDir: outputDir,
    filesChanged: changes,
    convertedFiles: version.listGeneratedFiles(outputDir),
    previousCommit: fromCommit,
    currentCommit: toCommit
  });
  version.saveConversionState(state, outputDir);

  // Cleanup old backups
  try {
    backup.cleanupOldBackups(5);
  } catch (error) {
    // Ignore cleanup errors
  }

  // Final summary
  console.log('🎉 Update complete!\n');
  console.log('📝 Version:', version.getConductorVersion(sourceDir));
  console.log('📝 See CHANGELOG.md for details');
  console.log('🔄 Restart Pi to load updates\n');
}

// Main entry point
if (require.main === module) {
  const options = parseArgs(process.argv.slice(2));
  update(options).catch(error => {
    console.error('\n❌ Update failed:', error.message);
    process.exit(1);
  });
}

module.exports = { update };
