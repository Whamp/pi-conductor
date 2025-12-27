# Update Automation & Streamlining Plan

## Overview

This plan outlines improvements to make the pi-conductor update process smarter, more automated, and more informative. The goal is to reduce manual steps, provide better visibility into changes, and enable early termination when no updates are available.

## Current Pain Points

1. **No early exit**: Script always runs full conversion even if nothing changed
2. **No change tracking**: No record of what changed between updates
3. **Manual review**: Must manually run `git diff` to see changes
4. **No version awareness**: Doesn't track conductor extension versions
5. **Manual installation**: Requires separate commands to copy files
6. **No rollback support**: Difficult to undo problematic updates
7. **No verification**: Doesn't confirm installation succeeded

## Proposed Improvements

### Phase 1: Smart Detection & Early Exit

#### 1.1 Git Change Detection
```javascript
// Check if conductor/ has changes before running full conversion
function detectConductorChanges() {
  const { execSync } = require('child_process');

  try {
    // Get last update commit
    const lastUpdate = getLastUpdateCommit();

    // Check for changes since last update
    const changes = execSync(
      `git diff --name-only ${lastUpdate} HEAD -- conductor/`,
      { encoding: 'utf8' }
    ).trim();

    return changes.split('\n').filter(Boolean);
  } catch (error) {
    console.log('⚠️  Could not detect changes, proceeding with conversion');
    return null;
  }
}
```

**Benefits:**
- Exit early if `git pull` had no changes
- Show exactly which files changed
- Reduce unnecessary processing

#### 1.2 Version Tracking
```javascript
// Track conductor extension version
function getConductorVersion() {
  const manifestPath = './conductor/gemini-extension.json';
  if (fs.existsSync(manifestPath)) {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    return manifest.version;
  }
  return null;
}

// Store last converted version in .pi-conductor-state.json
function saveConversionState(version, changes) {
  const state = {
    lastVersion: version,
    lastUpdated: new Date().toISOString(),
    filesChanged: changes,
    convertedFiles: listGeneratedFiles()
  };

  fs.writeFileSync(
    './pi-output/.conversion-state.json',
    JSON.stringify(state, null, 2)
  );
}
```

**Benefits:**
- Know exactly which conductor version you're running
- Detect version mismatches
- Enable automatic rollback points

### Phase 2: Automated Changelog

#### 2.1 Change Logging System
```javascript
// Generate changelog from git diff
function generateChangelog(changedFiles) {
  const changelog = {
    version: getConductorVersion(),
    timestamp: new Date().toISOString(),
    changes: []
  };

  for (const file of changedFiles) {
    const diff = execSync(`git diff HEAD~1 HEAD -- "${file}"`, { encoding: 'utf8' });

    changelog.changes.push({
      file: file,
      type: determineChangeType(file, diff),
      summary: generateDiffSummary(file, diff),
      linesAdded: countAddedLines(diff),
      linesRemoved: countRemovedLines(diff)
    });
  }

  return changelog;
}

// Append to pi-output/CHANGELOG.md
function appendToChangelog(changelog) {
  const entry = `
## ${changelog.version} - ${changelog.timestamp}

### Changed Files

${changelog.changes.map(c => `
**${c.file}** (${c.type})
- ${c.summary}
- +${c.linesAdded} / -${c.linesRemoved} lines
`).join('\n')}

`;

  fs.appendFileSync('./pi-output/CHANGELOG.md', entry);
}
```

**Benefits:**
- Permanent record of all updates
- Easy to review what changed and when
- Helpful for debugging issues

#### 2.2 Change Categorization
```javascript
// Determine if change is breaking, feature, or fix
function determineChangeType(file, diff) {
  if (diff.includes('deprecated') || diff.includes('removed')) {
    return 'breaking';
  }
  if (diff.includes('new') || diff.includes('added')) {
    return 'feature';
  }
  if (diff.includes('fix') || diff.includes('bug')) {
    return 'fix';
  }
  return 'update';
}

// Human-readable summary
function generateDiffSummary(file, diff) {
  // Extract key changes from diff
  const lines = diff.split('\n');

  // Find first changed hunk for summary
  for (const line of lines) {
    if (line.startsWith('+') && !line.startsWith('+++')) {
      return `Modified: ${line.substring(0, 80)}...`;
    }
  }

  return 'Content updated';
}
```

**Benefits:**
- Quick understanding of change impact
- Helps decide if update is safe to apply
- Better communication of changes

### Phase 3: Smart Installation

#### 3.1 Atomic Installation
```javascript
// Install with rollback support
function installWithBackup() {
  const backupDir = `~/.pi/agent/.backup-${Date.now()}`;

  // Create backup
  execSync(`mkdir -p "${backupDir}"`);
  execSync(`cp ~/.pi/agent/commands/conductor-*.md "${backupDir}/" 2>/dev/null || true`);
  execSync(`cp -r ~/.pi/agent/skills/conductor "${backupDir}/" 2>/dev/null || true`);

  try {
    // Install new files
    installCommands();
    installSkill();

    // Verify installation
    verifyInstallation();

    console.log('✅ Installation successful!');
    console.log(`📦 Backup saved to: ${backupDir}`);
  } catch (error) {
    // Rollback on error
    console.error('❌ Installation failed, rolling back...');
    execSync(`cp "${backupDir}"/* ~/.pi/agent/commands/ 2>/dev/null || true`);
    execSync(`rm -rf ~/.pi/agent/skills/conductor`);
    execSync(`cp -r "${backupDir}/conductor" ~/.pi/agent/skills/ 2>/dev/null || true`);

    throw error;
  }
}
```

**Benefits:**
- Automatic rollback on failure
- No broken Pi installation
- Easy manual rollback with backups

#### 3.2 Verification Step
```javascript
// Verify installation succeeded
function verifyInstallation() {
  const errors = [];

  // Check all commands exist
  const commands = ['setup', 'newtrack', 'implement', 'status', 'revert'];
  for (const cmd of commands) {
    const path = `~/.pi/agent/commands/conductor-${cmd}.md`;
    if (!fs.existsSync(path)) {
      errors.push(`Missing command: ${cmd}`);
    }
  }

  // Check skill exists
  const skillPath = `~/.pi/agent/skills/conductor/SKILL.md`;
  if (!fs.existsSync(skillPath)) {
    errors.push('Missing skill directory');
  }

  // Validate YAML frontmatter
  for (const cmd of commands) {
    const content = fs.readFileSync(`~/.pi/agent/commands/conductor-${cmd}.md`, 'utf8');
    if (!content.match(/^---\ndescription:/m)) {
      errors.push(`Invalid frontmatter in: ${cmd}`);
    }
  }

  if (errors.length > 0) {
    throw new Error('Verification failed:\n' + errors.join('\n'));
  }

  console.log('✓ All commands verified');
  console.log('✓ Skill directory verified');
  console.log('✓ YAML frontmatter valid');
}
```

**Benefits:**
- Catch installation errors early
- Prevent broken Pi installations
- Clear error messages

### Phase 4: One-Command Update

#### 4.1 Unified Update Script
```javascript
// Single command for entire update process
async function updateEverything(options) {
  console.log('🔄 Pi-Conductor Update\n');

  // Step 1: Pull latest conductor
  console.log('1️⃣  Pulling latest Conductor extension...');
  const pullResult = await pullConductorChanges();

  if (!pullResult.hasChanges) {
    console.log('✅ Already up to date!');
    return;
  }

  console.log(`   ${pullResult.filesChanged} files changed\n`);

  // Step 2: Run conversion
  console.log('2️⃣  Converting to Pi format...');
  const changes = detectConductorChanges();
  await convert({ ...options, detectOnly: true });
  console.log('');

  // Step 3: Generate changelog
  console.log('3️⃣  Generating changelog...');
  const changelog = generateChangelog(changes);
  appendToChangelog(changelog);
  console.log(`   ${changelog.changes.length} changes logged\n`);

  // Step 4: Preview changes
  console.log('4️⃣  Change Summary:');
  displayChangeSummary(changelog);
  console.log('');

  // Step 5: Confirm installation
  if (options.interactive) {
    const confirmed = await confirmInstallation();
    if (!confirmed) {
      console.log('❌ Installation cancelled');
      return;
    }
  }

  // Step 6: Install with backup
  console.log('5️⃣  Installing to Pi...');
  installWithBackup();
  console.log('');

  // Step 7: Verify
  console.log('6️⃣  Verifying installation...');
  verifyInstallation();
  console.log('');

  // Step 8: Save state
  saveConversionState(getConductorVersion(), changes);

  console.log('🎉 Update complete!');
  console.log('📝 See CHANGELOG.md for details');
  console.log('🔄 Restart Pi to load updates\n');
}
```

**Benefits:**
- Single command updates everything
- Safe with confirmation prompts
- Clear progress feedback
- Automatic verification

#### 4.2 New npm Scripts
```json
{
  "scripts": {
    "update": "node scripts/update.js",
    "update:dry": "node scripts/update.js --dry-run",
    "update:check": "node scripts/update.js --check-only",
    "update:force": "node scripts/update.js --force",
    "rollback": "node scripts/rollback.js",
    "changelog": "node scripts/changelog.js"
  }
}
```

**Benefits:**
- `npm run update` - Full automatic update
- `npm run update:dry` - Preview without installing
- `npm run update:check` - Just check for updates
- `npm run rollback` - Rollback to previous version

### Phase 5: Enhanced CLI Output

#### 5.1 Rich Progress Display
```javascript
// Beautiful progress output
function displayProgress(step, total, message) {
  const progress = Math.floor((step / total) * 100);
  const bar = '█'.repeat(Math.floor(progress / 5)) + '░'.repeat(20 - Math.floor(progress / 5));

  process.stdout.write(`\r[${bar}] ${progress}% ${message}`);
}

function displayChangeSummary(changelog) {
  console.log('📊 Changes detected:\n');

  const byType = groupBy(changelog.changes, 'type');

  if (byType.breaking) {
    console.log(`⚠️  Breaking changes: ${byType.breaking.length}`);
    for (const c of byType.breaking) {
      console.log(`   - ${c.file}: ${c.summary}`);
    }
  }

  if (byType.feature) {
    console.log(`✨ New features: ${byType.feature.length}`);
    for (const c of byType.feature) {
      console.log(`   - ${c.file}: ${c.summary}`);
    }
  }

  if (byType.fix) {
    console.log(`🐛 Bug fixes: ${byType.fix.length}`);
  }

  if (byType.update) {
    console.log(`📝 Updates: ${byType.update.length}`);
  }
}
```

**Benefits:**
- Clear visual progress indication
- Easy-to-scan change summaries
- Professional output

#### 5.2 Interactive Confirmation
```javascript
// Prompt user before installing
async function confirmInstallation() {
  const readline = require('readline');
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise((resolve) => {
    rl.question('\n❓ Install these changes? [y/N] ', (answer) => {
      rl.close();
      resolve(answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes');
    });
  });
}
```

**Benefits:**
- Prevents accidental updates
- Chance to review changes
- Safer workflow

## Implementation Priority

### High Priority (Do First)
1. **Git change detection** - Enables early exit, huge time saver
2. **Version tracking** - Foundation for other features
3. **Automated changelog** - Immediate value, easy to implement
4. **Atomic installation with backup** - Safety critical

### Medium Priority (Do Next)
5. **One-command update script** - Convenience improvement
6. **Verification step** - Improves reliability
7. **Rich CLI output** - Better UX
8. **Interactive confirmation** - Safety improvement

### Low Priority (Nice to Have)
9. **Watch mode** - Continuous conversion
10. **Diff summary generation** - Easier change review
11. **Version compatibility checks** - Warn about breaking changes
12. **Rollback command** - Easy undo

## New File Structure

```
pi-conductor/
├── scripts/
│   ├── convert-commands.js      # Existing (enhanced)
│   ├── update.js                 # NEW: One-command update
│   ├── rollback.js               # NEW: Rollback to previous
│   ├── changelog.js              # NEW: Generate changelogs
│   ├── verify.js                 # NEW: Verify installation
│   └── lib/
│       ├── git.js                # NEW: Git utilities
│       ├── version.js            # NEW: Version tracking
│       └── backup.js             # NEW: Backup/restore
├── pi-output/
│   ├── CHANGELOG.md              # NEW: Auto-generated changelog
│   ├── .conversion-state.json    # NEW: State tracking
│   └── .backups/                 # NEW: Automatic backups
└── docs/
    └── development/
        └── UPDATE-AUTOMATION-PLAN.md  # This file
```

## Example Usage After Implementation

### Check for Updates
```bash
$ npm run update:check
🔍 Checking for Conductor updates...
✅ New version available: 2.1.0 → 2.2.0
📝 3 files changed:
   - setup.toml (new feature)
   - implement.toml (bug fix)
   - templates/workflow.md (update)
```

### Dry Run Preview
```bash
$ npm run update:dry
🔄 Pi-Conductor Update (Dry Run)
================================

1️⃣  Pulling latest Conductor extension...
   ✅ 3 files changed

2️⃣  Converting to Pi format...
   ✓ conductor-setup.md
   ✓ conductor-implement.md
   ✓ templates/workflow.md

3️⃣  Generating changelog...
   ✓ 3 changes logged

4️⃣  Change Summary:
   ⚠️  Breaking changes: 0
   ✨ New features: 1
      - setup.toml: Added project type detection
   🐛 Bug fixes: 1
      - implement.toml: Fixed git commit message format
   📝 Updates: 1
      - workflow.md: Updated TDD workflow section

🔍 Dry run complete - no files modified
📝 Use "npm run update" to apply changes
```

### Full Update
```bash
$ npm run update
🔄 Pi-Conductor Update
====================

1️⃣  Pulling latest Conductor extension...
   ✅ 3 files changed

2️⃣  Converting to Pi format...
   ✓ conductor-setup.md
   ✓ conductor-implement.md
   ✓ templates/workflow.md

3️⃣  Generating changelog...
   ✓ 3 changes logged

4️⃣  Change Summary:
   ✨ New features: 1
   🐛 Bug fixes: 1
   📝 Updates: 1

❓ Install these changes? [y/N] y

5️⃣  Installing to Pi...
   ✓ Backed up to ~/.pi/agent/.backups/2025-12-27-104045/
   ✓ Installed 3 commands
   ✓ Installed skill directory

6️⃣  Verifying installation...
   ✓ All commands verified
   ✓ Skill directory verified
   ✓ YAML frontmatter valid

🎉 Update complete!
📝 Version: 2.2.0
📦 Backup: ~/.pi/agent/.backups/2025-12-27-104045/
📝 See CHANGELOG.md for details
🔄 Restart Pi to load updates
```

### Rollback
```bash
$ npm run rollback
🔄 Rolling back Pi-Conductor installation
========================================

Available backups:
  1. 2025-12-27-104045 (version 2.2.0)
  2. 2025-12-26-153020 (version 2.1.0)

❓ Select backup to restore [1-2]: 2

Restoring from 2025-12-26-153020...
   ✓ Restored commands
   ✓ Restored skill directory
   ✓ Verified installation

✅ Rollback complete!
🔄 Restart Pi to load previous version
```

## Migration Strategy

1. **Add new scripts alongside existing** - No breaking changes
2. **Enhance convert-commands.js gradually** - Add detection, state tracking
3. **Keep HOW-TO-UPDATE.md** - Update with new commands
4. **Maintain backward compatibility** - Old workflows still work
5. **Beta test new features** - Use flags to enable experimental features

## Success Metrics

- **Time savings**: Update from 5+ manual steps → 1 command
- **Safety**: Zero broken installations with auto-rollback
- **Visibility**: Clear changelog for every update
- **Confidence**: Verification ensures correctness
- **Efficiency**: Early exit when no updates available

## Open Questions

1. Should we auto-commit changelog to git?
   - *Pro: History of updates in version control*
   - *Con: Clutters git history*

2. Should we support semver-based upgrade warnings?
   - *Pro: Warn about breaking changes before install*
   - *Con: Requires strict semver in conductor extension*

3. Should we support selective updates?
   - *Pro: Update only certain commands*
   - *Con: Adds complexity, may cause inconsistency*

4. Should we integrate with Pi's update mechanism?
   - *Pro: Single update command for everything*
   - *Con: Requires Pi changes, out of scope*

## Next Steps

1. Implement Phase 1 (detection & version tracking)
2. Add changelog generation (Phase 2)
3. Build atomic installation (Phase 3)
4. Create unified update script (Phase 4)
5. Polish CLI output (Phase 5)
6. Update documentation
7. Add tests for new features
8. Release as v2.0.0

---

**Last Updated**: 2025-12-27
**Status**: Planning
**Priority**: High
