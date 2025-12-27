# Pi-Conductor Agent Context

This file provides Pi agents with essential context for using, updating, maintaining, and improving the pi-conductor project.

## Project Purpose

Converts the Gemini CLI Conductor extension (TOML-based slash commands) to Pi format (markdown-based slash commands and skills). Conductor is a spec-driven development framework with TDD workflows, track management, and git-aware task tracking.

## Quick Reference

### Project Structure

```
pi-conductor/
├── README.md              # User-facing overview
├── DETAILED-USAGE.md      # Command reference and workflows
├── HOW-TO-UPDATE.md       # Update procedures
├── AGENTS.md              # This file - agent context
├── package.json           # NPM scripts
├── scripts/
│   └── convert-commands.js # Conversion script (no dependencies)
├── conductor/             # Source: Gemini CLI extension
│   ├── commands/conductor/*.toml
│   └── templates/
├── pi-output/             # Generated: Pi artifacts
│   ├── commands/*.md      # Slash commands
│   └── skill/conductor/   # Conductor skill
└── docs/development/archive/  # Development planning docs
```

### Essential Commands

```bash
# Convert extension to Pi format
npm run convert

# Dry-run to preview changes
npm run convert:dry

# Install to Pi
cp -r pi-output/commands/* ~/.pi/agent/commands/
cp -r pi-output/skill/conductor ~/.pi/agent/skills/

# Test with custom paths
node scripts/convert-commands.js --source ./conductor --output ./test-output
```

### Installed Artifacts

**Location**: `~/.pi/agent/`

```
commands/
  ├── conductor-setup.md       (37,791 bytes)
  ├── conductor-newtrack.md    (9,488 bytes)
  ├── conductor-implement.md   (12,591 bytes)
  ├── conductor-status.md      (3,516 bytes)
  └── conductor-revert.md      (8,461 bytes)

skills/conductor/
  ├── SKILL.md
  ├── README.md
  └── templates/
      ├── workflow.md
      └── code_styleguides/
```

## Conversion Script Details

### How It Works

1. **Parse TOML**: Custom regex-based parser extracts `description` and `prompt` fields
2. **Generate Markdown**: Creates YAML frontmatter + prompt content
3. **Map Names**: camelCase → lowercase (e.g., `newTrack` → `newtrack`)
4. **Copy Templates**: Bundles workflow.md and code_styleguides/ into skill
5. **Generate Skill**: Creates SKILL.md from GEMINI.md + README.md

### Key Functions

```javascript
// Main conversion function
convert(options = { sourceDir, outputDir, commandsOnly, skillOnly, dryRun })

// Parse TOML file (returns { description, prompt })
parseToml(filePath)

// Convert TOML to Pi markdown
convertTomlToMarkdown(tomlPath) // returns { filename, content }

// Generate skill from source files
generateSkillMD(geminiMD, readmeMD)

// Copy templates to skill directory
copyTemplates(sourceDir, targetDir, dryRun)
```

### Command Name Mappings

| TOML File | Command Name | Pi Command |
|-----------|-------------|------------|
| setup.toml | setup | `/conductor-setup` |
| newTrack.toml | newtrack | `/conductor-newtrack` |
| implement.toml | implement | `/conductor-implement` |
| status.toml | status | `/conductor-status` |
| revert.toml | revert | `/conductor-revert` |

## Maintenance Procedures

### When Conductor Extension Updates

1. Update `conductor/` directory with latest extension
2. Run `npm run convert` to regenerate artifacts
3. Review `git diff pi-output/` for changes
4. Copy updated artifacts to `~/.pi/agent/`
5. Test commands in Pi session

### When Adding New Commands

1. Add new `.toml` file to `conductor/commands/conductor/`
2. Add name mapping to `COMMAND_MAPPINGS` in `scripts/convert-commands.js`
3. Run conversion script
4. Verify generated markdown has valid YAML frontmatter
5. Test command loads in Pi

### When Modifying Templates

1. Edit files in `conductor/templates/`
2. Run conversion script to copy to `pi-output/skill/conductor/templates/`
3. Reinstall skill to `~/.pi/agent/skills/`

## Common Tasks

### Regenerate All Artifacts

```bash
npm run convert
cp -r pi-output/commands/* ~/.pi/agent/commands/
rm -rf ~/.pi/agent/skills/conductor
cp -r pi-output/skill/conductor ~/.pi/agent/skills/
```

### Test Conversion Without Installing

```bash
npm run convert:dry
# Review generated files in pi-output/
```

### Check What Changed

```bash
git diff pi-output/commands/
git diff pi-output/skill/
```

### Single Command Conversion

```bash
# Commands only
node scripts/convert-commands.js --commands-only

# Skill only
node scripts/convert-commands.js --skill-only
```

## Important Constraints

### TOML Format

Script expects this exact format:
```toml
description = "Human-readable description"
prompt = """
Multi-line
prompt content
"""
```

### YAML Frontmatter

Generated commands must have:
```markdown
---
description: Command description here
---

## Prompt content starts here
```

### Skill Frontmatter

Generated SKILL.md must have:
```markdown
---
name: conductor
description: Brief skill description
---

# Skill content
```

## Known Issues & Solutions

### Issue: TOML Parse Fails

**Cause**: Malformed TOML or unexpected format

**Solution**: Verify TOML matches expected format, check for unclosed quotes or triple quotes

### Issue: Command Not Found in Pi

**Cause**: Commands not installed or Pi not restarted

**Solution**:
```bash
ls ~/.pi/agent/commands/conductor-*.md
# If empty, reinstall
cp -r pi-output/commands/* ~/.pi/agent/commands/
```

### Issue: Skill Not Loading

**Cause**: Invalid frontmatter or directory structure

**Solution**: Verify `~/.pi/agent/skills/conductor/SKILL.md` exists and has valid frontmatter

## Improvement Opportunities

### High Priority

- [ ] Add automated tests for conversion accuracy
- [ ] Create validation script to check generated artifacts
- [ ] Add error recovery for partial conversions
- [ ] Document edge cases in TOML parsing

### Medium Priority

- [ ] Add watch mode for auto-conversion on file changes
- [ ] Create interactive CLI for easier installation
- [ ] Add support for custom command mappings
- [ ] Generate test cases from command protocols

### Low Priority

- [ ] Add verbose logging mode
- [ ] Create web-based preview of converted commands
- [ ] Add support for converting extensions to other agents
- [ ] Generate statistics about command complexity

## Testing Checklist

Before considering changes complete:

- [ ] Run `npm run convert:dry` and verify no errors
- [ ] Run `npm run convert` and verify all files generated
- [ ] Check YAML frontmatter is valid in all `.md` files
- [ ] Verify command descriptions are intact
- [ ] Verify prompt content is preserved verbatim
- [ ] Check templates are copied correctly
- [ ] Test installation to `~/.pi/agent/`
- [ ] Verify commands load in Pi (restart Pi session)
- [ ] Test at least one full workflow: setup → newtrack → implement → status

## Documentation Resources

- **[README.md](README.md)** - User-facing overview and quick start
- **[DETAILED-USAGE.md](DETAILED-USAGE.md)** - Comprehensive command reference
- **[HOW-TO-UPDATE.md](HOW-TO-UPDATE.md)** - Update procedures
- **[docs/development/archive/](docs/development/archive/)** - Development planning docs
  - IMPLEMENTATION_PLAN.md - Detailed architecture
  - ANALYSIS_SUMMARY.md - Architectural insights
  - COMPARISON.md - Gemini CLI vs Pi reference
  - TODO.md - Implementation progress

## Key Technical Decisions

### Why Custom TOML Parser?

- No external dependencies
- Simple format (only 2 fields needed)
- Better error messages for our specific use case
- Easier to maintain than full TOML library

### Why Slash Commands + Skill?

- **Commands**: Quick access for common operations
- **Skill**: Progressive disclosure, bundles resources
- **Hybrid**: Best of both approaches

### Why Preserve Protocols Verbatim?

- No logic changes required
- Protocols are tested and proven
- Reduces conversion bugs
- Easier to update when extension changes

## Contact & Support

- **Conversion Issues**: Check this file, then README.md
- **Conductor Usage**: Refer to skill in `~/.pi/agent/skills/conductor/`
- **Pi Agent Issues**: Refer to Pi documentation

## File Locations for Quick Reference

```bash
# Project root
cd ~/projects/pi-conductor

# Conversion script
./scripts/convert-commands.js

# Source TOML files
./conductor/commands/conductor/*.toml

# Generated commands
./pi-output/commands/*.md

# Generated skill
./pi-output/skill/conductor/

# Installed commands
~/.pi/agent/commands/conductor-*.md

# Installed skill
~/.pi/agent/skills/conductor/
```

---

**Last Updated**: 2025-12-27
**Purpose**: Agent context for pi-conductor project maintenance
**Audience**: Pi agents working on this project
