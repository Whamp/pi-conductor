/**
 * Backup and restore utilities for safe installation
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

/**
 * Generate timestamp for backup directory
 */
function generateTimestamp() {
  const now = new Date();
  return now.toISOString().replace(/[:.]/g, '-').substring(0, 19);
}

/**
 * Get backup directory path
 */
function getBackupDir(baseDir = '~/.pi/agent/.backups') {
  const expandedBase = baseDir.replace('~', process.env.HOME || '~');
  return path.join(expandedBase, `pi-conductor-${generateTimestamp()}`);
}

/**
 * Create backup of current Pi installation
 * Returns backup directory path
 */
function createBackup(piAgentDir = '~/.pi/agent') {
  const expandedDir = piAgentDir.replace('~', process.env.HOME || '~');
  const backupDir = getBackupDir();

  console.log(`   Creating backup: ${backupDir}`);

  // Create backup directory
  fs.mkdirSync(backupDir, { recursive: true });

  // Backup commands
  const commandsDir = path.join(expandedDir, 'commands');
  if (fs.existsSync(commandsDir)) {
    const commands = fs.readdirSync(commandsDir)
      .filter(f => f.startsWith('conductor-') && f.endsWith('.md'));

    if (commands.length > 0) {
      const backupCommandsDir = path.join(backupDir, 'commands');
      fs.mkdirSync(backupCommandsDir, { recursive: true });

      for (const cmd of commands) {
        const src = path.join(commandsDir, cmd);
        const dest = path.join(backupCommandsDir, cmd);
        fs.copyFileSync(src, dest);
      }
      console.log(`   ✓ Backed up ${commands.length} command(s)`);
    }
  }

  // Backup skill directory
  const skillDir = path.join(expandedDir, 'skills/conductor');
  if (fs.existsSync(skillDir)) {
    const backupSkillDir = path.join(backupDir, 'skills');
    fs.mkdirSync(backupSkillDir, { recursive: true });

    // Recursive copy
    copyDirectoryRecursive(skillDir, path.join(backupSkillDir, 'conductor'));
    console.log(`   ✓ Backed up skill directory`);
  }

  // Create backup metadata
  const metadata = {
    timestamp: new Date().toISOString(),
    piConductorVersion: null, // Will be filled by caller
    backupDir: backupDir
  };
  fs.writeFileSync(path.join(backupDir, 'backup-metadata.json'), JSON.stringify(metadata, null, 2));

  return backupDir;
}

/**
 * Copy directory recursively
 */
function copyDirectoryRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });

  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDirectoryRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

/**
 * List all available backups
 */
function listBackups(baseDir = '~/.pi/agent/.backups') {
  const expandedBase = baseDir.replace('~', process.env.HOME || '~');

  if (!fs.existsSync(expandedBase)) {
    return [];
  }

  const backups = [];

  try {
    const entries = fs.readdirSync(expandedBase, { withFileTypes: true })
      .filter(e => e.isDirectory() && e.name.startsWith('pi-conductor-'))
      .sort((a, b) => b.name.localeCompare(a.name)); // Newest first

    for (const entry of entries) {
      const backupPath = path.join(expandedBase, entry.name);
      const metadataPath = path.join(backupPath, 'backup-metadata.json');

      let metadata = {};
      if (fs.existsSync(metadataPath)) {
        try {
          metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
        } catch (error) {
          // Invalid metadata, use defaults
        }
      }

      backups.push({
        name: entry.name,
        path: backupPath,
        timestamp: metadata.timestamp || entry.name.replace('pi-conductor-', ''),
        version: metadata.piConductorVersion || 'unknown'
      });
    }
  } catch (error) {
    // Directory doesn't exist or can't be read
  }

  return backups;
}

/**
 * Restore from a backup
 */
function restoreBackup(backupPath, piAgentDir = '~/.pi/agent') {
  const expandedDir = piAgentDir.replace('~', process.env.HOME || '~');

  console.log(`   Restoring from: ${backupPath}`);

  if (!fs.existsSync(backupPath)) {
    throw new Error(`Backup not found: ${backupPath}`);
  }

  // Restore commands
  const backupCommandsDir = path.join(backupPath, 'commands');
  if (fs.existsSync(backupCommandsDir)) {
    const commands = fs.readdirSync(backupCommandsDir);

    for (const cmd of commands) {
      const src = path.join(backupCommandsDir, cmd);
      const dest = path.join(expandedDir, 'commands', cmd);
      fs.copyFileSync(src, dest);
    }
    console.log(`   ✓ Restored ${commands.length} command(s)`);
  }

  // Restore skill directory
  const backupSkillDir = path.join(backupPath, 'skills/conductor');
  if (fs.existsSync(backupSkillDir)) {
    const targetSkillDir = path.join(expandedDir, 'skills/conductor');

    // Remove existing skill directory
    if (fs.existsSync(targetSkillDir)) {
      fs.rmSync(targetSkillDir, { recursive: true, force: true });
    }

    // Copy from backup
    copyDirectoryRecursive(backupSkillDir, targetSkillDir);
    console.log(`   ✓ Restored skill directory`);
  }

  return true;
}

/**
 * Delete old backups (keep only N most recent)
 */
function cleanupOldBackups(keepCount = 5, baseDir = '~/.pi/agent/.backups') {
  const backups = listBackups(baseDir);

  if (backups.length <= keepCount) {
    return;
  }

  // Delete oldest backups
  const toDelete = backups.slice(keepCount);

  for (const backup of toDelete) {
    try {
      fs.rmSync(backup.path, { recursive: true, force: true });
      console.log(`   ✓ Cleaned up old backup: ${backup.name}`);
    } catch (error) {
      console.warn(`   ⚠️  Could not delete backup: ${backup.name}`);
    }
  }
}

/**
 * Get latest backup
 */
function getLatestBackup(baseDir = '~/.pi/agent/.backups') {
  const backups = listBackups(baseDir);
  return backups.length > 0 ? backups[0] : null;
}

module.exports = {
  generateTimestamp,
  getBackupDir,
  createBackup,
  listBackups,
  restoreBackup,
  cleanupOldBackups,
  getLatestBackup
};
