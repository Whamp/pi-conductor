/**
 * Installation verification utilities
 */

const fs = require('fs');
const path = require('path');

/**
 * Expected command files
 */
const EXPECTED_COMMANDS = [
  'conductor-setup.md',
  'conductor-newtrack.md',
  'conductor-implement.md',
  'conductor-status.md',
  'conductor-revert.md'
];

/**
 * Verify all commands exist in Pi installation
 */
function verifyCommandsExist(piAgentDir = '~/.pi/agent') {
  const expandedDir = piAgentDir.replace('~', process.env.HOME || '~');
  const commandsDir = path.join(expandedDir, 'commands');
  const errors = [];

  for (const cmd of EXPECTED_COMMANDS) {
    const cmdPath = path.join(commandsDir, cmd);
    if (!fs.existsSync(cmdPath)) {
      errors.push(`Missing command: ${cmd}`);
    }
  }

  return errors;
}

/**
 * Verify skill directory exists and has required files
 */
function verifySkillExists(piAgentDir = '~/.pi/agent') {
  const expandedDir = piAgentDir.replace('~', process.env.HOME || '~');
  const skillDir = path.join(expandedDir, 'skills/conductor');
  const errors = [];

  if (!fs.existsSync(skillDir)) {
    errors.push('Missing skill directory: skills/conductor');
    return errors;
  }

  // Check SKILL.md
  const skillMd = path.join(skillDir, 'SKILL.md');
  if (!fs.existsSync(skillMd)) {
    errors.push('Missing SKILL.md in skill directory');
  }

  // Check templates directory
  const templatesDir = path.join(skillDir, 'templates');
  if (!fs.existsSync(templatesDir)) {
    errors.push('Missing templates directory in skill');
  }

  // Check workflow.md
  const workflowMd = path.join(templatesDir, 'workflow.md');
  if (!fs.existsSync(workflowMd)) {
    errors.push('Missing workflow.md in templates');
  }

  return errors;
}

/**
 * Verify YAML frontmatter in a markdown file
 */
function verifyYamlFrontmatter(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');

    // Check for YAML frontmatter
    if (!content.startsWith('---')) {
      return { valid: false, error: 'Missing YAML frontmatter delimiter' };
    }

    // Check for description field
    if (!content.match(/^---\s*\ndescription:/m)) {
      return { valid: false, error: 'Missing description field in frontmatter' };
    }

    // Check for closing delimiter
    if (!content.match(/^---\s*\n(?!---)/m)) {
      return { valid: false, error: 'Missing YAML frontmatter closing delimiter' };
    }

    return { valid: true };
  } catch (error) {
    return { valid: false, error: error.message };
  }
}

/**
 * Verify YAML frontmatter in all commands
 */
function verifyCommandsFrontmatter(piAgentDir = '~/.pi/agent') {
  const expandedDir = piAgentDir.replace('~', process.env.HOME || '~');
  const commandsDir = path.join(expandedDir, 'commands');
  const errors = [];

  for (const cmd of EXPECTED_COMMANDS) {
    const cmdPath = path.join(commandsDir, cmd);

    if (!fs.existsSync(cmdPath)) {
      continue; // Already reported by verifyCommandsExist
    }

    const result = verifyYamlFrontmatter(cmdPath);
    if (!result.valid) {
      errors.push(`${cmd}: ${result.error}`);
    }
  }

  return errors;
}

/**
 * Verify skill frontmatter
 */
function verifySkillFrontmatter(piAgentDir = '~/.pi/agent') {
  const expandedDir = piAgentDir.replace('~', process.env.HOME || '~');
  const skillPath = path.join(expandedDir, 'skills/conductor/SKILL.md');
  const errors = [];

  if (!fs.existsSync(skillPath)) {
    return errors; // Already reported by verifySkillExists
  }

  try {
    const content = fs.readFileSync(skillPath, 'utf8');

    // Check for YAML frontmatter
    if (!content.startsWith('---')) {
      errors.push('SKILL.md: Missing YAML frontmatter delimiter');
      return errors;
    }

    // Check for name field
    if (!content.match(/^name:\s*\w+/m)) {
      errors.push('SKILL.md: Missing name field in frontmatter');
    }

    // Check for description field
    if (!content.match(/^description:\s+.+/m)) {
      errors.push('SKILL.md: Missing description field in frontmatter');
    }
  } catch (error) {
    errors.push(`SKILL.md: ${error.message}`);
  }

  return errors;
}

/**
 * Verify file sizes are reasonable (not empty, not truncated)
 */
function verifyFileSizes(piAgentDir = '~/.pi/agent') {
  const expandedDir = piAgentDir.replace('~', process.env.HOME || '~');
  const errors = [];

  // Check commands
  for (const cmd of EXPECTED_COMMANDS) {
    const cmdPath = path.join(expandedDir, 'commands', cmd);

    if (!fs.existsSync(cmdPath)) {
      continue;
    }

    const stats = fs.statSync(cmdPath);

    if (stats.size === 0) {
      errors.push(`${cmd} is empty (0 bytes)`);
    } else if (stats.size < 100) {
      errors.push(`${cmd} is suspiciously small (${stats.size} bytes)`);
    }
  }

  // Check SKILL.md
  const skillPath = path.join(expandedDir, 'skills/conductor/SKILL.md');
  if (fs.existsSync(skillPath)) {
    const stats = fs.statSync(skillPath);

    if (stats.size === 0) {
      errors.push('SKILL.md is empty (0 bytes)');
    } else if (stats.size < 100) {
      errors.push(`SKILL.md is suspiciously small (${stats.size} bytes)`);
    }
  }

  return errors;
}

/**
 * Run all verification checks
 */
function verifyInstallation(piAgentDir = '~/.pi/agent') {
  const allErrors = [];

  console.log('\n🔍 Verifying Pi installation...\n');

  // Check commands exist
  console.log('   Checking commands...');
  const commandErrors = verifyCommandsExist(piAgentDir);
  if (commandErrors.length === 0) {
    console.log('   ✓ All commands present');
  } else {
    console.log('   ✗ Missing commands:');
    for (const error of commandErrors) {
      console.log(`     - ${error}`);
    }
    allErrors.push(...commandErrors);
  }

  // Check skill exists
  console.log('   Checking skill directory...');
  const skillErrors = verifySkillExists(piAgentDir);
  if (skillErrors.length === 0) {
    console.log('   ✓ Skill directory present');
  } else {
    console.log('   ✗ Skill issues:');
    for (const error of skillErrors) {
      console.log(`     - ${error}`);
    }
    allErrors.push(...skillErrors);
  }

  // Check frontmatter
  console.log('   Checking YAML frontmatter...');
  const frontmatterErrors = [
    ...verifyCommandsFrontmatter(piAgentDir),
    ...verifySkillFrontmatter(piAgentDir)
  ];
  if (frontmatterErrors.length === 0) {
    console.log('   ✓ YAML frontmatter valid');
  } else {
    console.log('   ✗ Frontmatter issues:');
    for (const error of frontmatterErrors) {
      console.log(`     - ${error}`);
    }
    allErrors.push(...frontmatterErrors);
  }

  // Check file sizes
  console.log('   Checking file sizes...');
  const sizeErrors = verifyFileSizes(piAgentDir);
  if (sizeErrors.length === 0) {
    console.log('   ✓ File sizes valid');
  } else {
    console.log('   ✗ Size issues:');
    for (const error of sizeErrors) {
      console.log(`     - ${error}`);
    }
    allErrors.push(...sizeErrors);
  }

  console.log('');

  return {
    success: allErrors.length === 0,
    errors: allErrors
  };
}

/**
 * Verify generated output before installation
 */
function verifyGeneratedOutput(outputDir = './pi-output') {
  const errors = [];

  console.log('\n🔍 Verifying generated output...\n');

  // Check commands directory
  const commandsDir = path.join(outputDir, 'commands');
  if (!fs.existsSync(commandsDir)) {
    errors.push('Commands directory not found');
    return { success: false, errors };
  }

  const commands = fs.readdirSync(commandsDir)
    .filter(f => f.endsWith('.md') && f.startsWith('conductor-'));

  console.log(`   Found ${commands.length} command(s)`);

  for (const cmd of commands) {
    const cmdPath = path.join(commandsDir, cmd);
    const result = verifyYamlFrontmatter(cmdPath);

    if (!result.valid) {
      errors.push(`${cmd}: ${result.error}`);
    }
  }

  // Check skill directory
  const skillDir = path.join(outputDir, 'skill/conductor');
  if (!fs.existsSync(skillDir)) {
    errors.push('Skill directory not found');
  } else {
    console.log('   ✓ Skill directory present');
  }

  console.log('');

  return {
    success: errors.length === 0,
    errors
  };
}

module.exports = {
  verifyCommandsExist,
  verifySkillExists,
  verifyYamlFrontmatter,
  verifyCommandsFrontmatter,
  verifySkillFrontmatter,
  verifyFileSizes,
  verifyInstallation,
  verifyGeneratedOutput
};
