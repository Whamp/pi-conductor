# Updating Pi-Conductor

This guide explains how to update the Pi-Conductor installation when the original Gemini CLI Conductor extension is updated.

## Overview

The conversion is designed to be **repeatable**. When the Conductor extension is updated, you can re-run the conversion script to regenerate the Pi artifacts.

## Update Process

### Step 1: Get Latest Conductor Extension

```bash
cd pi-conductor

# Option A: Pull latest if using git submodule
cd conductor
git pull origin main
cd ..

# Option B: Copy new extension files
cp -r /path/to/new/conductor/* conductor/
```

### Step 2: Re-run Conversion

```bash
# Review what changed
npm run convert:dry

# Run conversion
npm run convert
```

The script will:
- Parse all TOML files
- Generate updated markdown commands
- Regenerate SKILL.md
- Copy updated templates

### Step 3: Review Changes

```bash
# Check what changed
git diff pi-output/

# View specific file changes
git diff pi-output/commands/conductor-setup.md
git diff pi-output/skill/conductor/SKILL.md
```

### Step 4: Backup Existing Installation

```bash
# Backup current installation (optional but recommended)
cp -r ~/.pi/agent/commands/conductor-*.md ~/.pi/agent/commands/backup/
cp -r ~/.pi/agent/skills/conductor ~/.pi/agent/skills/backup_conductor
```

### Step 5: Install Updated Artifacts

```bash
# Copy updated commands
cp -r pi-output/commands/* ~/.pi/agent/commands/

# Copy updated skill
rm -rf ~/.pi/agent/skills/conductor
cp -r pi-output/skill/conductor ~/.pi/agent/skills/
```

### Step 6: Restart Pi

Restart your Pi session to load the updated commands and skill.

## Version Tracking

### Check Versions

```bash
# Conductor extension version
cat conductor/gemini-extension.json

# Pi-conductor version
cat package.json
```

### Version Compatibility

The conversion script handles:
- New commands (automatically converted)
- Modified commands (regenerated with updates)
- Deprecated commands (manually remove old files)

## Handling Specific Update Scenarios

### New Commands Added

If the Conductor extension adds new commands:

```bash
# Run conversion
npm run convert

# New command will appear in pi-output/commands/
ls pi-output/commands/

# Install to Pi
cp pi-output/commands/conductor-newcmd.md ~/.pi/agent/commands/
```

### Commands Removed

If the Conductor extension removes commands:

```bash
# Manually remove old command
rm ~/.pi/agent/commands/conductor-oldcmd.md
```

### Protocol Changes

If command protocols (prompts) change:

```bash
# Conversion automatically updates prompt content
npm run convert

# Review changes
git diff pi-output/commands/conductor-setup.md

# Reinstall if changes look correct
cp pi-output/commands/* ~/.pi/agent/commands/
```

### Template Updates

If templates (workflow.md, style guides) are updated:

```bash
# Conversion automatically copies templates
npm run convert

# Templates updated in:
# pi-output/skill/conductor/templates/workflow.md
# pi-output/skill/conductor/templates/code_styleguides/

# Reinstall skill
rm -rf ~/.pi/agent/skills/conductor
cp -r pi-output/skill/conductor ~/.pi/agent/skills/
```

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

# Merge customizations with new templates
vim templates/workflow.md

# Or keep customized versions
cp ~/.pi/agent/commands/backup/conductor-setup.md ~/.pi/agent/commands/
```

## Rollback

If something goes wrong with an update:

### Quick Rollback

```bash
# Restore from backup
cp ~/.pi/agent/commands/backup/* ~/.pi/agent/commands/
rm -rf ~/.pi/agent/skills/conductor
cp -r ~/.pi/agent/skills/backup_conductor ~/.pi/agent/skills/conductor
```

### Git Rollback

If you track `~/.pi/agent/` in git:

```bash
cd ~/.pi/agent

# Check what changed
git diff commands/conductor-*.md
git diff skills/conductor/

# Rollback specific files
git checkout commands/conductor-setup.md

# Or rollback everything
git reset --hard HEAD
```

## Automated Updates

### Watch Mode (Future)

Planned feature to automatically detect Conductor updates and reconvert:

```bash
# Watch for changes and auto-convert
npm run watch

# Will run conversion when conductor/ files change
```

### Update Script (Future)

Planned CLI tool for easier updates:

```bash
# Install pi-conductor globally
npm install -g pi-conductor

# Check for updates
pi-conductor check

# Update to latest
pi-conductor update
```

## Testing Updates

Before deploying to your main Pi installation:

### Test in Separate Directory

```bash
# Create test environment
mkdir -p ~/pi-test/agent/commands
mkdir -p ~/pi-test/agent/skills

# Install to test location
node scripts/convert-commands.js --output ./pi-test-output
cp -r pi-test-output/commands/* ~/pi-test/agent/commands/
cp -r pi-test-output/skills/conductor ~/pi-test/agent/skills/

# Test with PI_HOME set
export PI_HOME=~/pi-test
pi

# Verify commands work
/conductor-status
```

### Dry Run

Always review changes before installing:

```bash
# Dry run shows what will be generated
npm run convert:dry

# Review file sizes and names
ls -la pi-output/commands/
ls -la pi-output/skill/conductor/
```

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
rm -rf ~/.pi/agent/skills/conductor
cp -r pi-output/skill/conductor ~/.pi/agent/skills/
```

### "Old prompts still showing"

**Problem**: Commands cached in Pi session.

**Solution**:
```bash
# Clear any caches (if Pi has caching)
rm -rf ~/.pi/cache/

# Restart Pi
exit
pi
```

## Best Practices

1. **Always backup** before updating
2. **Use dry-run** to preview changes
3. **Test in isolated environment** first
4. **Review git diff** before installing
5. **Keep track of versions** that work for you
6. **Document customizations** so you can reapply them

## Contributing Updates

If you improve the conversion script:

```bash
# Fork and clone
git clone https://github.com/yourusername/pi-conductor.git
cd pi-conductor

# Make changes
vim scripts/convert-commands.js

# Test changes
npm run convert:dry
npm run convert

# Submit pull request
git push origin feature/improvement
```

## Resources

- **[IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md)** - Conversion architecture
- **[COMPARISON.md](COMPARISON.md)** - Format reference
- **[TODO.md](TODO.md)** - Development progress
- **[USAGE.md](USAGE.md)** - Command usage guide
