#!/usr/bin/env node

/**
 * Changelog Generator Script
 *
 * Generate or display the changelog for updates
 *
 * Usage:
 *   node scripts/changelog.js [options]
 *
 * Options:
 *   --output <path>      Output directory (default: ./pi-output)
 *   --show               Display changelog to console
 *   --since <commit>     Generate changelog since specific commit
 *   --from <file>        Read changelog from file and display
 *   --help               Show help
 */

const fs = require('fs');
const path = require('path');

const git = require('./lib/git');
const version = require('./lib/version');
const changelogLib = require('./lib/changelog');

// Configuration
const DEFAULT_OUTPUT_DIR = './pi-output';
const DEFAULT_CHANGELOG_FILE = './pi-output/CHANGELOG.md';

/**
 * Parse command line arguments
 */
function parseArgs(args) {
  const options = {};

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    switch (arg) {
      case '--output':
        options.outputDir = args[++i];
        break;
      case '--show':
        options.show = true;
        break;
      case '--since':
        options.sinceCommit = args[++i];
        break;
      case '--from':
        options.fromFile = args[++i];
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
Pi-Conductor Changelog Generator
================================

Usage: node scripts/changelog.js [options]

Options:
  --output <path>      Output directory (default: ./pi-output)
  --show               Display changelog to console
  --since <commit>     Generate changelog since specific commit
  --from <file>        Read changelog from file and display
  --help               Show this help message

Examples:
  # Display existing changelog
  node scripts/changelog.js --show

  # Display changelog from specific file
  node scripts/changelog.js --from ./pi-output/CHANGELOG.md

  # Generate new changelog from git history
  node scripts/changelog.js --since HEAD~5

  # Generate and save changelog
  node scripts/changelog.js --output ./pi-output
`);
}

/**
 * Display changelog from file
 */
function displayChangelogFromFile(filePath) {
  if (!fs.existsSync(filePath)) {
    console.error(`❌ Changelog file not found: ${filePath}\n`);
    process.exit(1);
  }

  const content = fs.readFileSync(filePath, 'utf8');
  console.log(content);
}

/**
 * Generate and display changelog
 */
function generateAndDisplayChangelog(sinceCommit, conductorDir) {
  console.log(`📝 Generating changelog since ${sinceCommit}...\n`);

  const changes = git.getChangedFilesSince(sinceCommit, conductorDir);
  const changeLog = changelogLib.generateChangelog({
    fromCommit: sinceCommit,
    toCommit: 'HEAD',
    changedFiles: changes,
    conductorDir: conductorDir
  });

  const markdown = changelogLib.formatChangelogMarkdown(
    changeLog,
    version.getConductorVersion(conductorDir)
  );

  console.log(markdown);

  return markdown;
}

/**
 * Main changelog function
 */
function changelog(options = {}) {
  const {
    outputDir = DEFAULT_OUTPUT_DIR,
    show = false,
    sinceCommit = null,
    fromFile = null
  } = options;

  console.log('📝 Pi-Conductor Changelog');
  console.log('========================\n');

  // Display from file
  if (fromFile) {
    displayChangelogFromFile(fromFile);
    return;
  }

  // Display existing changelog
  const changelogPath = path.join(outputDir, 'CHANGELOG.md');

  if (show && !sinceCommit) {
    if (fs.existsSync(changelogPath)) {
      displayChangelogFromFile(changelogPath);
    } else {
      console.log('📝 No changelog found\n');
      console.log(`💡 Run "npm run convert" to create a changelog\n`);
    }
    return;
  }

  // Generate new changelog
  if (sinceCommit) {
    const conductorDir = './conductor';
    const markdown = generateAndDisplayChangelog(sinceCommit, conductorDir);

    // Ask if user wants to save
    if (!show) {
      console.log(`\n💡 Changelog generated. Add to ${changelogPath} with --output option.\n`);
    } else {
      // Save to file
      changelogLib.appendToChangelog(markdown, changelogPath);
      console.log(`\n✅ Changelog saved to ${changelogPath}\n`);
    }

    return;
  }

  // Default: show existing changelog
  if (fs.existsSync(changelogPath)) {
    displayChangelogFromFile(changelogPath);
  } else {
    console.log('📝 No changelog found\n');
    console.log(`💡 Changelogs are created automatically during updates\n`);
  }
}

// Main entry point
if (require.main === module) {
  const options = parseArgs(process.argv.slice(2));
  changelog(options);
}

module.exports = { changelog };
