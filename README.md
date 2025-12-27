# Pi-Conductor

Converting the Gemini CLI Conductor extension to Pi skills and commands.

## Overview

**Pi-Conductor** converts the [Gemini CLI Conductor extension](https://github.com/yourusername/conductor) to work with the [Pi coding agent](https://github.com/yourusername/pi). Conductor is a context-driven development framework that follows "measure twice, code once" through spec-driven workflows.

### What is Conductor?

Conductor treats context as a managed artifact alongside code. It provides:

- **Tracks**: High-level units of work (features, bug fixes) with specs and plans
- **TDD Workflow**: Test-driven development with phase checkpointing
- **Context Management**: Product goals, tech stack, workflow, and style guides
- **Git-Aware**: Uses git notes and commits for task tracking

## Installation

### Quick Install

```bash
# Clone this repository
git clone https://github.com/yourusername/pi-conductor.git
cd pi-conductor

# Run the conversion script
npm run convert

# Install to Pi
cp -r pi-output/commands/* ~/.pi/agent/commands/
cp -r pi-output/skill/conductor ~/.pi/agent/skills/
```

### From Source

```bash
# Convert the extension
node scripts/convert-commands.js

# Review generated files in pi-output/
ls pi-output/commands/
ls pi-output/skill/conductor/

# Install to Pi
cp -r pi-output/commands/* ~/.pi/agent/commands/
cp -r pi-output/skill/conductor ~/.pi/agent/skills/
```

## Usage

Once installed, restart Pi and the following commands will be available:

### 1. Setup a Project

```bash
/conductor-setup
```

Guides you through:
- Project discovery (greenfield vs brownfield)
- Product definition (goals, users, features)
- Technology stack selection
- Code style guide selection
- Workflow customization

### 2. Create a Track

```bash
/conductor-newtrack "Add user authentication"
```

Creates:
- `conductor/tracks/<track_id>/spec.md` - Requirements
- `conductor/tracks/<track_id>/plan.md` - Implementation tasks
- `conductor/tracks/<track_id>/metadata.json` - Track status
- Updates `conductor/tracks.md` - Master track list

### 3. Implement the Track

```bash
/conductor-implement
```

Executes tasks following the TDD workflow:
1. Selects the current track
2. Executes tasks in order
3. Writes tests first, then implementation
4. Commits after each task
5. Attaches git notes for summaries

### 4. Check Status

```bash
/conductor-status
```

Displays:
- Current track and phase
- Progress percentage
- Next action needed
- Any blockers

### 5. Revert Work

```bash
/conductor-revert
```

Provides git-aware revert of:
- Entire tracks
- Specific phases
- Individual tasks

## Project Structure

After running `/conductor-setup`, your project will have:

```
conductor/
├── product.md                  # Project goals, users, features
├── product-guidelines.md       # Brand, voice, visual identity
├── tech-stack.md              # Languages, frameworks, databases
├── workflow.md                # Development methodology (TDD)
├── tracks.md                  # Master list of all tracks
├── setup_state.json           # Setup progress tracking
├── code_styleguides/          # Language-specific style guides
│   ├── python.md
│   ├── typescript.md
│   ├── javascript.md
│   └── ...
└── tracks/
    └── <track_id>/
        ├── spec.md            # Requirements
        ├── plan.md            # Implementation tasks
        └── metadata.json      # Track status
```

## Conversion Script

The `scripts/convert-commands.js` script converts Gemini CLI TOML files to Pi markdown commands.

### Options

```bash
node scripts/convert-commands.js [options]

Options:
  --source <path>    Source conductor directory (default: ./conductor)
  --output <path>    Output directory (default: ./pi-output)
  --commands-only    Only convert slash commands
  --skill-only       Only generate skill
  --dry-run          Show what would be done without writing files
  --help             Show help
```

### Examples

```bash
# Convert with default settings
npm run convert

# Dry run to see what would be generated
npm run convert:dry

# Custom source and output
node scripts/convert-commands.js --source /path/to/conductor --output /path/to/output
```

## Command Mapping

| Gemini CLI | Pi | Notes |
|------------|-----|-------|
| `/conductor:setup` | `/conductor-setup` | Colon to dash |
| `/conductor:newTrack` | `/conductor-newtrack` | Camel to lowercase |
| `/conductor:implement` | `/conductor-implement` | Direct mapping |
| `/conductor:status` | `/conductor-status` | Direct mapping |
| `/conductor:revert` | `/conductor-revert` | Direct mapping |

## Architecture

### Conversion Process

1. **Parse TOML**: Extract `description` and `prompt` fields
2. **Generate Markdown**: Create YAML frontmatter + prompt content
3. **Map Names**: Convert camelCase to lowercase (e.g., `newTrack` → `newtrack`)
4. **Copy Templates**: Bundle workflow and code style guides in skill
5. **Generate Skill**: Create SKILL.md from GEMINI.md + README.md

### Key Insights

- **No Logic Changes**: The conversion is purely syntactic
- **Protocol Compatible**: Multi-section markdown prompts work as-is
- **State Management**: JSON files + git notes preserved
- **User Interaction**: A/B choice patterns work identically

## Documentation

- **[DETAILED-USAGE.md](DETAILED-USAGE.md)** - Comprehensive command reference, workflows, best practices, and troubleshooting guide
- **[HOW-TO-UPDATE.md](HOW-TO-UPDATE.md)** - Step-by-step instructions for updating when the Conductor extension changes
- **[Development Archive](docs/development/archive/)** - Planning documents, architectural analysis, comparison notes, and implementation progress

## Development

### Project Status

- ✅ **Phase 1**: Analysis and Script Design - Complete
- ✅ **Phase 2**: Create Conversion Script - Complete
- ✅ **Phase 3**: Generate Pi Artifacts - Complete
- 🔄 **Phase 4**: Testing and Validation - In Progress
- ⏳ **Phase 5**: Documentation - In Progress

### Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License - See [LICENSE](LICENSE) for details.

## Acknowledgments

- Original Conductor extension for Gemini CLI
- Pi coding agent framework
- The "measure twice, code once" philosophy

## Support

For issues with:
- **Conversion**: Open an issue in this repository
- **Conductor usage**: Refer to the skill documentation in `~/.pi/agent/skills/conductor/`
- **Pi agent**: Refer to Pi documentation

## Roadmap

- [ ] Automated testing of converted commands
- [ ] Watch mode for auto-conversion on extension updates
- [ ] Validation tests for conversion accuracy
- [ ] Custom command mappings configuration
- [ ] CLI tool for easy installation (`pi-conductor install`)
