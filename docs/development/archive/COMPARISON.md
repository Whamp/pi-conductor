# Gemini CLI Conductor vs Pi - Quick Reference

## Command Mapping

| Gemini CLI | Pi | TOML Lines | Purpose |
|------------|-----|------------|---------|
| `/conductor:setup` | `/conductor-setup` | 423 | Initialize project context |
| `/conductor:newTrack` | `/conductor-newtrack` | 141 | Create spec + plan |
| `/conductor:implement` | `/conductor-implement` | 170 | Execute tasks |
| `/conductor:status` | `/conductor-status` | 56 | Show progress |
| `/conductor:revert` | `/conductor-revert` | 123 | Git-aware revert |

## File Structure Mapping

### Gemini CLI Extension

```
conductor/
├── gemini-extension.json       # name, version, contextFileName
├── GEMINI.md                   # Context file
├── README.md                   # User docs
├── commands/conductor/
│   ├── setup.toml              # /conductor:setup
│   ├── newTrack.toml           # /conductor:newTrack
│   ├── implement.toml          # /conductor:implement
│   ├── status.toml             # /conductor:status
│   └── revert.toml             # /conductor:revert
└── templates/
    ├── workflow.md
    └── code_styleguides/
```

### Pi Structure

```
~/.pi/agent/
├── commands/                   # Slash commands (global)
│   ├── conductor-setup.md
│   ├── conductor-newtrack.md
│   ├── conductor-implement.md
│   ├── conductor-status.md
│   └── conductor-revert.md
└── skills/conductor/           # Skill directory
    ├── SKILL.md                # name: conductor
    ├── README.md               # User docs
    └── templates/
        ├── workflow.md
        └── code_styleguides/
```

## Format Comparison

### Gemini CLI (TOML)

```toml
description = "Plans a track, generates track-specific spec documents"
prompt = """
## 1.0 SYSTEM DIRECTIVE
You are an AI agent assistant...

CRITICAL: Validate all tool calls...

## 2.0 NEW TRACK INITIALIZATION
PROTOCOL: Follow this sequence...
"""
```

### Pi (Markdown)

```markdown
---
description: Plans a track, generates track-specific spec documents
---

## 1.0 SYSTEM DIRECTIVE
You are an AI agent assistant...

CRITICAL: Validate all tool calls...

## 2.0 NEW TRACK INITIALIZATION
PROTOCOL: Follow this sequence...
```

**Difference:** Just the wrapper - TOML vs YAML frontmatter. Content identical.

## Context Loading

| Gemini CLI | Pi |
|------------|-----|
| `GEMINI.md` (from `contextFileName`) | `AGENTS.md` or `CLAUDE.md` |
| Specified in `gemini-extension.json` | Auto-discovered from directories |

### AGENTS.md Loading Order (Pi)

1. `~/.pi/agent/AGENTS.md` (global)
2. Walk up parent directories
3. `./AGENTS.md` (current directory)

## Discovery Mechanisms

### Gemini CLI

- Extension installed via `gemini extensions install <url>`
- `gemini-extension.json` defines extension
- Commands discovered from `commands/` directory
- Context loaded from `GEMINI.md`

### Pi

- Skills discovered from:
  - `~/.pi/agent/skills/**/SKILL.md` (recursive)
  - `.pi/skills/**/SKILL.md` (recursive)
  - `~/.claude/skills/*/SKILL.md` (one level)
  - Custom directories in `settings.json`
- Commands discovered from:
  - `~/.pi/agent/commands/*.md`
  - `.pi/commands/*.md`
- Context auto-loaded from `AGENTS.md` files

## Prompt Protocol Features (Both Support)

| Feature | Example | Works In |
|---------|---------|----------|
| Numbered sections | `## 1.0`, `## 2.0` | Both |
| Critical markers | `CRITICAL:` | Both |
| Protocol markers | `PROTOCOL:` | Both |
| Step numbering | `1.`, `2.`, `3.` | Both |
| A/B choices | `A) Yes\nB) No` | Both |
| Code blocks | ` ```bash ` | Both |
| State files | `setup_state.json` | Both |
| Git notes | Task metadata | Both |

## User Interaction Patterns

### Multiple Choice Questions

**Works identically in both:**

```
What would you like to do?
A) Create a new component
B) Modify existing component
C) Delete component
D) Type your own answer

Please respond with A, B, C, or D.
```

The agent in both systems interprets this pattern the same way.

### Confirmation Loops

**Works identically:**

```
I've drafted the spec. Please review:

[content]

What would you like to do?
A) Approve
B) Suggest changes

Please respond with A or B.
```

## Tool Usage (Both Systems)

| Tool | Purpose | Available |
|------|---------|-----------|
| `read` | Read files | ✅ Both |
| `write` | Write files | ✅ Both |
| `edit` | Edit files | ✅ Both |
| `bash` | Execute commands | ✅ Both |

No tool translation needed.

## State Management Patterns

### JSON State Files

```json
// conductor/setup_state.json
{
  "last_successful_step": "2.3_tech_stack"
}
```

**Works identically** in both systems - agent reads/writes JSON.

### Git Notes

```bash
# Attach note to commit
git notes add -m "Task summary..." <commit-sha>
```

**Works identically** - agent executes via `bash` tool.

### Plan Status Markers

```markdown
- [ ] Pending task
- [~] In-progress task
- [x] Completed task [abc1234]
```

**Works identically** - markdown file editing.

## Conversion Script Inputs/Outputs

### Input

```
conductor/
├── commands/conductor/*.toml
├── templates/
├── GEMINI.md
└── README.md
```

### Output

```
pi-output/
├── commands/
│   ├── conductor-setup.md
│   ├── conductor-newtrack.md
│   ├── conductor-implement.md
│   ├── conductor-status.md
│   └── conductor-revert.md
└── skills/conductor/
    ├── SKILL.md
    ├── README.md
    └── templates/
```

## Quick Conversion Checklist

For each `.toml` file:

- [ ] Read `description` field
- [ ] Read `prompt` field (multi-line)
- [ ] Create `.md` file with YAML frontmatter
- [ ] Convert command name (camel → lowercase)
- [ ] Preserve all prompt content verbatim
- [ ] Copy templates to skill directory
- [ ] Generate `SKILL.md` from docs

## Naming Conventions

| Source | Destination | Rule |
|--------|-------------|------|
| `setup.toml` | `conductor-setup.md` | Lowercase, hyphenated |
| `newTrack.toml` | `conductor-newtrack.md` | camelCase → lowercase |
| `implement.toml` | `conductor-implement.md` | Direct |
| `status.toml` | `conductor-status.md` | Direct |
| `revert.toml` | `conductor-revert.md` | Direct |

## Command Invocation

### Gemini CLI

```
/conductor:setup
/conductor:newTrack "Add user authentication"
/conductor:implement
/conductor:status
/conductor:revert
```

### Pi

```
/conductor-setup
/conductor-newtrack "Add user authentication"
/conductor-implement
/conductor-status
/conductor-revert
```

## Installation Comparison

### Gemini CLI

```bash
gemini extensions install https://github.com/gemini-cli-extensions/conductor --auto-update
```

### Pi (Manual)

```bash
# Copy skill
cp -r pi-output/skills/conductor ~/.pi/agent/skills/

# Copy commands
cp pi-output/commands/*.md ~/.pi/agent/commands/

# Restart pi
pi
```

## Update Process

### Gemini CLI

```bash
# Auto-update if --auto-update was used
# Or manually:
gemini extensions update conductor
```

### Pi (Script-Based)

```bash
# Run conversion script
node scripts/convert-commands.js

# Copy new artifacts
cp -r pi-output/* ~/.pi/agent/

# Restart pi
pi
```

---

## Summary

| Aspect | Gemini CLI | Pi |
|--------|------------|-----|
| **Command format** | TOML | Markdown + YAML |
| **Context file** | `GEMINI.md` | `AGENTS.md` |
| **Discovery** | Extension manifest | Directory conventions |
| **Installation** | `gemini extensions install` | Manual copy |
| **Updates** | Auto-update flag | Re-run script |
| **Protocol support** | ✅ Full | ✅ Full |
| **Tools** | Built-in | Built-in |
| **State management** | JSON + git notes | JSON + git notes |

The conversion is **straightforward syntax transformation** with no semantic changes needed.
