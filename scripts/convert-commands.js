#!/usr/bin/env node

/**
 * Converts Gemini CLI Conductor extension to Pi format
 *
 * Usage: node scripts/convert-commands.js [options]
 *
 * Options:
 *   --source <path>    Source conductor directory (default: ./conductor)
 *   --output <path>    Output directory (default: ./pi-output)
 *   --commands-only    Only convert slash commands
 *   --skill-only       Only generate skill
 *   --dry-run          Show what would be done without writing files
 *   --help             Show help
 *
 * Example:
 *   node scripts/convert-commands.js
 *   node scripts/convert-commands.js --source /path/to/conductor --output /path/to/output
 */

const fs = require('fs');
const path = require('path');

// Configuration
const DEFAULT_SOURCE_DIR = './conductor';
const DEFAULT_OUTPUT_DIR = './pi-output';

// Command name mappings (camelCase -> lowercase)
const COMMAND_MAPPINGS = {
  'setup': 'setup',
  'newTrack': 'newtrack',
  'implement': 'implement',
  'status': 'status',
  'revert': 'revert'
};

/**
 * Parse TOML file (simple parser for our specific format)
 */
function parseToml(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const result = {};

  // Extract description
  const descMatch = content.match(/^description\s*=\s*"([^"]*)"/m);
  if (descMatch) {
    result.description = descMatch[1];
  }

  // Extract prompt (multi-line string)
  const promptMatch = content.match(/prompt\s*=\s*"""([\s\S]*?)"""/);
  if (promptMatch) {
    result.prompt = promptMatch[1].trim();
  }

  return result;
}

/**
 * Convert TOML to Pi slash command markdown
 */
function convertTomlToMarkdown(tomlPath) {
  const parsed = parseToml(tomlPath);
  const basename = path.basename(tomlPath, '.toml');

  // Map command name
  const commandName = COMMAND_MAPPINGS[basename] || basename.toLowerCase();

  // Generate YAML frontmatter
  const frontmatter = `---
description: ${parsed.description}
---`;

  // Combine frontmatter and prompt
  return {
    filename: `conductor-${commandName}.md`,
    content: `${frontmatter}\n\n${parsed.prompt}`
  };
}

/**
 * Generate SKILL.md from GEMINI.md and README.md
 */
function generateSkillMD(geminiMD, readmeMD) {
  const skillContent = `---
name: conductor
description: Context-driven development with spec-driven workflows, TDD-based task execution, track management, and phase checkpointing
---

# Conductor

## Overview

Conductor is a context-driven development framework that treats context as a managed artifact alongside code. It follows the "measure twice, code once" philosophy through spec-driven workflows.

## Quick Start

1. **Setup your project:**
   \`\`\`
   /conductor-setup
   \`\`\`

2. **Create a new track:**
   \`\`\`
   /conductor-newtrack "Add user authentication"
   \`\`\`

3. **Implement the track:**
   \`\`\`
   /conductor-implement
   \`\`\`

## Core Concepts

### Tracks
A **track** is a high-level unit of work (feature, bug fix, chore) that contains:
- \`spec.md\` - Requirements and specifications
- \`plan.md\` - Implementation tasks organized in phases
- \`metadata.json\` - Track status and metadata

### Workflow
Conductor follows a Test-Driven Development (TDD) workflow:
- Write tests first
- Implement features to pass tests
- Commit changes after each task
- Use git notes for task summaries

### Project Context
The \`conductor/\` directory contains:
- \`product.md\` - Project goals, users, features
- \`product-guidelines.md\` - Brand, voice, visual identity
- \`tech-stack.md\` - Languages, frameworks, databases
- \`workflow.md\` - Development methodology (TDD)
- \`tracks.md\` - Master list of all tracks

## Commands

### /conductor-setup
Initializes the Conductor environment for your project. Creates the \`conductor/\` directory and guides you through:
- Project discovery (greenfield vs brownfield)
- Product definition (goals, users, features)
- Technology stack selection
- Code style guide selection
- Workflow customization

### /conductor-newtrack
Creates a new track with spec and plan documents.

**Usage:**
\`\`\`
/conductor-newtrack "Add user authentication"
\`\`\`

The command will:
1. Ask for track description (if not provided)
2. Generate spec.md through interactive questions
3. Create plan.md with phased tasks
4. Create track directory with all artifacts

### /conductor-implement
Executes the current track tasks following the workflow.md protocol.

**Usage:**
\`\`\`
/conductor-implement
\`\`\`

The command will:
1. Select the current track
2. Execute tasks in order
3. Follow TDD workflow (tests first)
4. Commit after each task
5. Attach git notes for summaries

### /conductor-status
Displays the current track status and progress.

**Usage:**
\`\`\`
/conductor-status
\`\`\`

### /conductor-revert
Reverts tracks, phases, or tasks using git history.

**Usage:**
\`\`\`
/conductor-revert
\`\`\`

## File Structure

\`\`\`
conductor/
├── product.md                  # Project goals, users, features
├── product-guidelines.md       # Brand, voice, visual identity
├── tech-stack.md              # Languages, frameworks, databases
├── workflow.md                # Development methodology (TDD)
├── tracks.md                  # Master list of all tracks
├── setup_state.json           # Setup progress tracking
├── code_styleguides/          # Language-specific style guides
└── tracks/
    └── <track_id>/
        ├── spec.md            # Requirements
        ├── plan.md            # Implementation tasks
        └── metadata.json      # Track status
\`\`\`

## Templates

This skill includes templates for:
- \`workflow.md\` - TDD workflow template
- \`code_styleguides/\` - Language-specific style guides

See the \`templates/\` directory in this skill for more details.

## Best Practices

1. **Always use /conductor-setup first** - Initializes your project properly
2. **Create one track at a time** - Focus on completing tracks before starting new ones
3. **Follow the workflow** - The TDD workflow ensures code quality
4. **Review specs before implementing** - Good specs lead to good implementations
5. **Commit frequently** - Small commits make reverts easier

## Migration from Gemini CLI

If you're migrating from the Gemini CLI Conductor extension:

1. Your existing \`conductor/\` directory is fully compatible
2. The commands work identically (just with different names)
3. All artifacts (specs, plans, tracks) remain the same

## Support

For issues or questions about Conductor, refer to:
- Project documentation in this skill
- The original Conductor extension documentation
`;

  return skillContent;
}

/**
 * Copy templates from source to destination
 */
function copyTemplates(sourceDir, targetDir, dryRun = false) {
  const templatesDir = path.join(sourceDir, 'templates');
  const targetTemplatesDir = path.join(targetDir, 'skill/conductor/templates');

  if (!fs.existsSync(templatesDir)) {
    console.log(`⚠️  Templates directory not found: ${templatesDir}`);
    return [];
  }

  const copiedFiles = [];

  // Copy workflow.md
  const workflowSource = path.join(templatesDir, 'workflow.md');
  if (fs.existsSync(workflowSource)) {
    const workflowTarget = path.join(targetTemplatesDir, 'workflow.md');
    if (!dryRun) {
      fs.mkdirSync(path.dirname(workflowTarget), { recursive: true });
      fs.copyFileSync(workflowSource, workflowTarget);
    }
    copiedFiles.push({ source: workflowSource, target: workflowTarget });
  }

  // Copy code_styleguides directory
  const styleguidesSource = path.join(templatesDir, 'code_styleguides');
  if (fs.existsSync(styleguidesSource)) {
    const styleguidesTarget = path.join(targetTemplatesDir, 'code_styleguides');
    const files = fs.readdirSync(styleguidesSource);

    for (const file of files) {
      const sourcePath = path.join(styleguidesSource, file);
      const targetPath = path.join(styleguidesTarget, file);

      if (!dryRun) {
        fs.mkdirSync(styleguidesTarget, { recursive: true });
        fs.copyFileSync(sourcePath, targetPath);
      }
      copiedFiles.push({ source: sourcePath, target: targetPath });
    }
  }

  return copiedFiles;
}

/**
 * Main conversion function
 */
function convert(options = {}) {
  const {
    sourceDir = DEFAULT_SOURCE_DIR,
    outputDir = DEFAULT_OUTPUT_DIR,
    commandsOnly = false,
    skillOnly = false,
    dryRun = false
  } = options;

  console.log('🎼 Pi-Conductor Conversion Script');
  console.log('===================================\n');

  // Validate source directory
  if (!fs.existsSync(sourceDir)) {
    console.error(`❌ Source directory not found: ${sourceDir}`);
    process.exit(1);
  }

  const commandsSourceDir = path.join(sourceDir, 'commands/conductor');
  if (!fs.existsSync(commandsSourceDir)) {
    console.error(`❌ Commands directory not found: ${commandsSourceDir}`);
    process.exit(1);
  }

  // Convert slash commands
  if (!skillOnly) {
    console.log('📝 Converting slash commands...');
    const commandsOutputDir = path.join(outputDir, 'commands');
    const tomlFiles = fs.readdirSync(commandsSourceDir).filter(f => f.endsWith('.toml'));

    console.log(`   Found ${tomlFiles.length} TOML files to convert\n`);

    for (const tomlFile of tomlFiles) {
      const tomlPath = path.join(commandsSourceDir, tomlFile);
      console.log(`   Processing: ${tomlFile}`);

      try {
        const { filename, content } = convertTomlToMarkdown(tomlPath);
        const outputPath = path.join(commandsOutputDir, filename);

        if (dryRun) {
          console.log(`     → Would write: ${outputPath}`);
          console.log(`     → Size: ${content.length} bytes\n`);
        } else {
          fs.mkdirSync(commandsOutputDir, { recursive: true });
          fs.writeFileSync(outputPath, content);
          console.log(`     ✓ Written: ${filename}\n`);
        }
      } catch (error) {
        console.error(`     ✗ Error: ${error.message}\n`);
      }
    }
  }

  // Generate skill
  if (!commandsOnly) {
    console.log('🎨 Generating Pi skill...');

    const geminiMD = path.join(sourceDir, 'GEMINI.md');
    const readmeMD = path.join(sourceDir, 'README.md');

    let geminiContent = '';
    let readmeContent = '';

    if (fs.existsSync(geminiMD)) {
      geminiContent = fs.readFileSync(geminiMD, 'utf8');
    }
    if (fs.existsSync(readmeMD)) {
      readmeContent = fs.readFileSync(readmeMD, 'utf8');
    }

    const skillContent = generateSkillMD(geminiContent, readmeContent);
    const skillPath = path.join(outputDir, 'skill/conductor/SKILL.md');

    if (dryRun) {
      console.log(`   → Would write: ${skillPath}`);
      console.log(`   → Size: ${skillContent.length} bytes\n`);
    } else {
      fs.mkdirSync(path.dirname(skillPath), { recursive: true });
      fs.writeFileSync(skillPath, skillContent);
      console.log(`   ✓ Written: SKILL.md\n`);
    }

    // Copy templates
    console.log('📋 Copying templates...');
    const copiedFiles = copyTemplates(sourceDir, outputDir, dryRun);

    if (dryRun) {
      console.log(`   → Would copy ${copiedFiles.length} template files\n`);
    } else {
      console.log(`   ✓ Copied ${copiedFiles.length} template files\n`);
      for (const { source, target } of copiedFiles) {
        console.log(`     ${path.basename(source)} → templates/`);
      }
      console.log('');
    }

    // Copy README to skill directory
    if (fs.existsSync(readmeMD)) {
      const readmeTarget = path.join(outputDir, 'skill/conductor/README.md');
      if (dryRun) {
        console.log(`   → Would copy README.md to skill directory\n`);
      } else {
        fs.copyFileSync(readmeMD, readmeTarget);
        console.log(`   ✓ Copied: README.md to skill directory\n`);
      }
    }
  }

  // Summary
  console.log('✅ Conversion complete!');
  console.log('\nNext steps:');
  console.log(`1. Review the generated files in: ${outputDir}`);
  console.log(`2. Copy slash commands to: ~/.pi/agent/commands/`);
  console.log(`3. Copy skill directory to: ~/.pi/agent/skills/`);
  console.log(`4. Restart Pi and verify commands load\n`);

  if (dryRun) {
    console.log('🔍 Dry run mode - no files were written');
  }
}

/**
 * CLI argument parser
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
      case '--commands-only':
        options.commandsOnly = true;
        break;
      case '--skill-only':
        options.skillOnly = true;
        break;
      case '--dry-run':
        options.dryRun = true;
        break;
      case '--help':
        console.log(`
Usage: node scripts/convert-commands.js [options]

Options:
  --source <path>    Source conductor directory (default: ./conductor)
  --output <path>    Output directory (default: ./pi-output)
  --commands-only    Only convert slash commands
  --skill-only       Only generate skill
  --dry-run          Show what would be done without writing files
  --help             Show this help message

Examples:
  node scripts/convert-commands.js
  node scripts/convert-commands.js --source /path/to/conductor
  node scripts/convert-commands.js --dry-run
        `);
        process.exit(0);
        break;
    }
  }

  return options;
}

// Main entry point
if (require.main === module) {
  const options = parseArgs(process.argv.slice(2));
  convert(options);
}

module.exports = { convert, parseToml, convertTomlToMarkdown, generateSkillMD };
