# Updating Pi-Conductor

This guide explains how to update the Pi-Conductor installation when the original Gemini CLI Conductor extension is updated.

## Quick Start (Recommended)

### One-Command Update

```bash
npm run update
```

That's it! The update script will:
1. Check for updates
2. Pull latest changes
3. Convert to Pi format
4. Generate changelog
5. Create backup
6. Install to Pi
7. Verify installation

### Other Update Commands

```bash
# Check for updates without installing
npm run update:check

# Dry run to preview changes
npm run update:dry

# Force re-conversion (even if no changes)
npm run update:force

# Rollback to previous version
npm run rollback

# List available backups
npm run rollback:list

# View changelog
npm run changelog
```

---

## Detailed Update Process

### Automated Update (Recommended)

#### Step 1: Check for Updates

```bash
npm run update:check
```

This will show you if there are any updates available without making any changes.

#### Step 2: Preview Changes (Optional)

```bash
npm run update:dry
```

This runs a full conversion without installing, so you can review what will change.

#### Step 3: Apply Update

```bash
npm run update
```

The script will:
- Pull latest changes from conductor/ git repository
- Detect which files changed
- Generate changelog with change summary
- Ask for confirmation (use `--yes` or `-y` to skip)
- Create backup of current installation
- Install updated commands and skill
- Verify installation succeeded
- Save conversion state

#### Step 4: Restart Pi

```bash
exit
pi
```

Restart Pi to load the updated commands and skill.

### Manual Update (Legacy)

If you prefer manual control:

#### Step 1: Pull Latest Changes

```bash
cd conductor
git pull origin main
cd ..
```

#### Step 2: Run Conversion

```bash
# Preview what will change
npm run convert:dry

# Run conversion
npm run convert
```

#### Step 3: Review Changes

```bash
# Check what changed
git diff pi-output/

# View specific file changes
git diff pi-output/commands/conductor-setup.md
```

#### Step 4: Install Manually

```bash
# Backup first (recommended)
cp -r ~/.pi/agent/commands/conductor-*.md ~/.pi/agent/commands/backup/
cp -r ~/.pi/agent/skills/conductor ~/.pi/agent/skills/backup_conductor

# Copy updated commands
cp -r pi-output/commands/* ~/.pi/agent/commands/

# Copy updated skill
rm -rf ~/.pi/agent/skills/conductor
cp -r pi-output/skill/conductor ~/.pi/agent/skills/
```

#### Step 5: Restart Pi

Restart your Pi session to load the updated commands and skill.

---

## Rollback

### Quick Rollback

```bash
# Rollback to latest backup
npm run rollback

# List available backups first
npm run rollback:list

# Restore specific backup
node scripts/rollback.js --backup ~/.pi/agent/.backups/pi-conductor-2025-12-27-104045
```

### Manual Rollback

If you have a backup:

```bash
# Restore from backup
cp ~/.pi/agent/commands/backup/* ~/.pi/agent/commands/
rm -rf ~/.pi/agent/skills/conductor
cp -r ~/.pi/agent/skills/backup_conductor ~/.pi/agent/skills/conductor
```

---

## Version Tracking

### Check Versions

```bash
# Conductor extension version
cat conductor/gemini-extension.json | grep version

# Current pi-conductor version
cat package.json | grep version

# Conversion state (includes commit hash)
cat pi-output/.conversion-state.json
```

### Conversion State

The automated update process tracks:
- Conductor version
- Git commit hash
- Files that changed
- Conversion timestamp
- Generated files

View state:
```bash
cat pi-output/.conversion-state.json
```

---

## Changelog

### View Changelog

```bash
# Display changelog
npm run changelog

# Or read the file directly
cat pi-output/CHANGELOG.md
```

### Generate Changelog Manually

```bash
# Generate from git history
npm run changelog:generate -- --since HEAD~5
```

---

## Handling Specific Update Scenarios

### New Commands Added

If the Conductor extension adds new commands:

```bash
npm run update
```

The conversion script automatically detects new TOML files and converts them.

### Commands Removed

If the Conductor extension removes commands:

```bash
npm run update
```

Then manually remove old commands:
```bash
rm ~/.pi/agent/commands/conductor-oldcmd.md
```

### Protocol Changes

If command protocols (prompts) change:

```bash
npm run update
```

The conversion automatically updates prompt content. Review with:
```bash
git diff pi-output/commands/
```

### Template Updates

If templates (workflow.md, style guides) are updated:

```bash
npm run update
```

Templates are automatically copied to the skill directory.

---

## Update Script Options

### Full Options Reference

```bash
node scripts/update.js [options]

Options:
  --source <path>      Source conductor directory (default: ./conductor)
  --output <path>      Output directory (default: ./pi-output)
  --dry-run            Preview changes without installing
  --check-only         Only check for updates, don't convert
  --force              Force conversion even if no changes detected
  --no-backup          Skip backup creation
  --no-verify          Skip verification step
  --yes, -y            Auto-confirm installation (no prompt)
  --help               Show help
```

### Examples

```bash
# Update with custom paths
node scripts/update.js --source ~/extensions/conductor --output ~/pi-output

# Force re-conversion
node scripts/update.js --force

# Skip backup and verification (faster but less safe)
node scripts/update.js --no-backup --no-verify

# Non-interactive update (for scripts)
node scripts/update.js --yes
```

---

## Migration from Previous Version

### Existing Projects

**Good news**: Existing `conductor/` directories are **fully compatible** with updates.

The conversion only affects:
- Commands (how you interact with Conductor)
- Skill (documentation and templates)
- Not: Track data, specs, plans, or metadata

Your existing projects continue to work without changes.

### Customizations

If you've customized files:

```bash
# Check for local modifications
cd ~/.pi/agent/skills/conductor
git status

# Your customizations are preserved in backups
ls ~/.pi/agent/.backups/

# Merge customizations with new templates
vim templates/workflow.md
```

---

## Verification

### Automated Verification

The update script automatically verifies:
- All commands exist
- Skill directory structure is correct
- YAML frontmatter is valid
- File sizes are reasonable

If verification fails, the update automatically rolls back.

### Manual Verification

```bash
# Check commands exist
ls ~/.pi/agent/commands/conductor-*.md

# Check skill directory exists
ls ~/.pi/agent/skills/conductor/SKILL.md

# Verify YAML frontmatter
head -5 ~/.pi/agent/commands/conductor-setup.md
```

---

## Troubleshooting Updates

### "Command not found after update"

**Problem**: Pi hasn't reloaded commands.

**Solution**:
```bash
# Restart Pi completely
exit
pi
```

### "Skill not loading"

**Problem**: Skill directory structure is invalid.

**Solution**:
```bash
# Verify skill structure
ls -la ~/.pi/agent/skills/conductor/SKILL.md
ls -la ~/.pi/agent/skills/conductor/templates/

# Reinstall skill
npm run update
```

### "Old prompts still showing"

**Problem**: Commands cached in Pi session.

**Solution**:
```bash
# Restart Pi
exit
pi
```

### "Update failed during installation"

**Problem**: Installation error occurred.

**Solution**:
```bash
# Rollback to previous version
npm run rollback

# Check error details
cat pi-output/.conversion-state.json
```

### "Verification failed"

**Problem**: Generated files are invalid.

**Solution**:
```bash
# Check what was generated
ls -la pi-output/commands/
ls -la pi-output/skill/conductor/

# Try dry run to see details
npm run update:dry

# Rollback if needed
npm run rollback
```

---

## Best Practices

1. **Always use `npm run update`** - Safer than manual install
2. **Review changelog** - See what changed before updating
3. **Keep backups** - Automatic backups enable easy rollback
4. **Test in isolated environment** - Use `--dry-run` first
5. **Restart Pi after update** - Ensures new commands load
6. **Monitor verification** - Failed verification = automatic rollback

---

## Automation

### CI/CD Integration

For automated updates in CI/CD:

```bash
# Check for updates non-interactively
node scripts/update.js --check-only --quiet

# Apply updates without prompts
node scripts/update.js --yes --no-backup --no-verify
```

### Cron Jobs

Schedule automatic updates:

```cron
# Check for updates daily at 9am
0 9 * * * cd ~/projects/pi-conductor && npm run update:check
```

---

## Contributing Updates

If you improve the conversion script:

```bash
# Test your changes
npm run convert:dry

# Run update with dry run
npm run update:dry

# Force update to apply your changes
npm run update:force
```

---

## Resources

- **[IMPLEMENTATION_PLAN.md](docs/development/archive/IMPLEMENTATION_PLAN.md)** - Conversion architecture
- **[COMPARISON.md](docs/development/archive/COMPARISON.md)** - Format reference
- **[AGENTS.md](AGENTS.md)** - Agent context for this project
- **[UPDATE-AUTOMATION-PLAN.md](docs/development/UPDATE-AUTOMATION-PLAN.md)** - Implementation details

---

**Last Updated**: 2025-12-27
**Purpose**: Guide for updating pi-conductor installation
