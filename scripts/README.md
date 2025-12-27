# Scripts Reference

Quick reference for all pi-conductor scripts.

## Conversion Scripts

### convert-commands.js
Converts TOML files to Pi markdown commands and generates skill.

```bash
# Convert everything
node scripts/convert-commands.js

# Dry run (preview only)
node scripts/convert-commands.js --dry-run

# Custom paths
node scripts/convert-commands.js --source ./conductor --output ./pi-output

# Commands only
node scripts/convert-commands.js --commands-only

# Skill only
node scripts/convert-commands.js --skill-only
```

## Update Scripts

### update.js
One-command update for pi-conductor with automatic change detection, backup, and verification.

```bash
# Check for updates
npm run update:check

# Dry run to preview changes
npm run update:dry

# Full update with confirmation
npm run update

# Full update auto-confirmed
npm run update --yes

# Force re-conversion (even if no changes)
npm run update:force

# Custom paths
node scripts/update.js --source ./conductor --output ./pi-output

# Skip backup (faster but less safe)
node scripts/update.js --no-backup

# Skip verification (faster but less safe)
node scripts/update.js --no-verify
```

### rollback.js
Rollback to a previous pi-conductor installation.

```bash
# List available backups
npm run rollback:list

# Restore latest backup (interactive)
npm run rollback

# Restore specific backup
node scripts/rollback.js --backup ~/.pi/agent/.backups/pi-conductor-2025-12-27-104045

# Keep backup after restoring
node scripts/rollback.js --keep-old
```

### changelog.js
View or generate changelogs.

```bash
# Display changelog
npm run changelog

# Generate new changelog from git history
npm run changelog:generate

# Generate since specific commit
node scripts/changelog.js --since HEAD~5

# Display from specific file
node scripts/changelog.js --from ./pi-output/CHANGELOG.md
```

## Library Modules

### lib/git.js
Git utility functions.

- `getCurrentBranch(cwd)` - Get current git branch
- `getCurrentCommit(cwd)` - Get current commit hash
- `pullChanges(cwd, remote, branch)` - Pull latest changes
- `getChangedFilesSince(commit, cwd)` - Get changed files since commit
- `getFileDiff(filePath, fromCommit, toCommit, cwd)` - Get diff for file
- `countDiffLines(diff)` - Count added/removed lines
- `hasUncommittedChanges(cwd)` - Check for uncommitted changes
- `isGitRepository(cwd)` - Check if directory is git repo
- `getRemoteUrl(cwd, remote)` - Get remote URL
- `getCommitHistory(sinceCommit, cwd, limit)` - Get commit history

### lib/version.js
Version tracking and state management.

- `getConductorVersion(conductorDir)` - Get version from gemini-extension.json
- `getConductorName(conductorDir)` - Get name from gemini-extension.json
- `loadConversionState(outputDir)` - Load .conversion-state.json
- `saveConversionState(state, outputDir)` - Save .conversion-state.json
- `createConversionState(options)` - Create state object
- `getPiConductorVersion(projectDir)` - Get version from package.json
- `compareVersions(v1, v2)` - Compare two versions
- `isUpdateAvailable(conductorDir, outputDir)` - Check for updates
- `formatVersion(state)` - Format version for display
- `listGeneratedFiles(outputDir)` - List generated files

### lib/backup.js
Backup and restore utilities.

- `generateTimestamp()` - Generate timestamp for backup dir
- `getBackupDir(baseDir)` - Get backup directory path
- `createBackup(piAgentDir)` - Create backup of Pi installation
- `copyDirectoryRecursive(src, dest)` - Copy directory recursively
- `listBackups(baseDir)` - List all available backups
- `restoreBackup(backupPath, piAgentDir)` - Restore from backup
- `cleanupOldBackups(keepCount, baseDir)` - Delete old backups
- `getLatestBackup(baseDir)` - Get latest backup

### lib/changelog.js
Changelog generation.

- `determineChangeType(filePath, diff)` - Determine change type
- `generateDiffSummary(filePath, diff)` - Generate summary from diff
- `generateChangelog(options)` - Generate detailed changelog
- `formatChangelogMarkdown(changelog, version)` - Format as markdown
- `appendToChangelog(markdown, outputPath)` - Append to CHANGELOG.md
- `displayChangelogSummary(changelog)` - Display summary to console

### lib/verify.js
Installation verification.

- `verifyCommandsExist(piAgentDir)` - Verify commands exist
- `verifySkillExists(piAgentDir)` - Verify skill exists
- `verifyYamlFrontmatter(filePath)` - Verify YAML frontmatter
- `verifyCommandsFrontmatter(piAgentDir)` - Verify all commands
- `verifySkillFrontmatter(piAgentDir)` - Verify skill frontmatter
- `verifyFileSizes(piAgentDir)` - Verify file sizes
- `verifyInstallation(piAgentDir)` - Run all verification checks
- `verifyGeneratedOutput(outputDir)` - Verify generated output

## Quick Reference

| Task | Command |
|------|---------|
| Check for updates | `npm run update:check` |
| Preview update | `npm run update:dry` |
| Apply update | `npm run update` |
| Force update | `npm run update:force` |
| List backups | `npm run rollback:list` |
| Rollback | `npm run rollback` |
| View changelog | `npm run changelog` |
| Convert commands | `npm run convert` |
| Dry run convert | `npm run convert:dry` |

## Common Workflows

### First-Time Setup
```bash
# Convert and install manually
npm run convert
cp -r pi-output/commands/* ~/.pi/agent/commands/
cp -r pi-output/skill/conductor ~/.pi/agent/skills/
```

### Regular Updates
```bash
# Check if updates available
npm run update:check

# Preview what will change
npm run update:dry

# Apply update
npm run update

# Restart Pi
exit && pi
```

### After Failed Update
```bash
# List backups
npm run rollback:list

# Rollback to previous
npm run rollback

# Restart Pi
exit && pi
```

### Development
```bash
# Make changes to scripts
vim scripts/convert-commands.js

# Test with dry run
npm run convert:dry

# Force update to apply changes
npm run update:force
```
