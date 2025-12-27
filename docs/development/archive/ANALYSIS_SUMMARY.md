# Conductor & Pi Architecture Analysis Summary

## Overview

This document provides a concise summary of the Gemini CLI Conductor extension and Pi coding agent architectures, explaining how they map to each other for the purpose of creating a reproducible conversion process.

## What is Conductor?

**Conductor** is a "context-driven development" methodology that treats project context as a managed artifact. The core philosophy is:

> **"Measure twice, code once."**

### The Three-Phase Lifecycle

1. **Context** → Define product, tech stack, workflow
2. **Spec & Plan** → Create detailed requirements and task breakdowns
3. **Implement** → Execute tasks using TDD with verification checkpoints

### Key Artifacts Generated

```
conductor/
├── product.md              # What are we building?
├── product-guidelines.md   # How should it look/feel?
├── tech-stack.md          # What technologies?
├── workflow.md            # How do we work? (TDD)
├── tracks.md              # Master list of features/bugs
├── setup_state.json       # Progress tracking
└── tracks/<id>/
    ├── spec.md            # Requirements
    ├── plan.md            # Tasks with [ ] [~] [x]
    └── metadata.json      # Track info
```

## Gemini CLI Extension Architecture

### Structure

```
conductor/
├── gemini-extension.json       # Metadata: name, version
├── GEMINI.md                   # Context file (always loaded)
├── README.md                   # User docs
├── commands/conductor/         # Slash command definitions
│   ├── setup.toml
│   ├── newTrack.toml
│   ├── implement.toml
│   ├── status.toml
│   └── revert.toml
└── templates/
    ├── workflow.md
    └── code_styleguides/
```

### Command Format (TOML)

Each command is a `.toml` file:

```toml
description = "Human-readable description"
prompt = """
## 1.0 SYSTEM DIRECTIVE
You are an AI agent. Your function is X.

CRITICAL: Halt on tool call failures.

## 2.0 PHASE 1: NAME
PROTOCOL: Follow these steps precisely.

### 2.1 Step Name
1. Read file Y
2. Validate content
3. Execute action

## 3.0 PHASE 2: NAME
...
"""
```

**Key characteristics:**
- **Declarative:** The TOML file IS the prompt
- **Protocol-driven:** Clear numbered sections with steps
- **Self-contained:** All logic in prompt, interpreted by LLM
- **No external code:** No JavaScript/TypeScript execution

### Five Commands

| Command | Purpose | Lines |
|---------|---------|-------|
| `/conductor:setup` | Initialize project interactively | 423 |
| `/conductor:newTrack` | Create spec + plan for feature/bug | 141 |
| `/conductor:implement` | Execute tasks following workflow | 170 |
| `/conductor:status` | Display progress overview | 56 |
| `/conductor:revert` | Git-aware revert of work | 123 |

## Pi Coding Agent Architecture

### Extension Points

| Type | Format | Location | Trigger |
|------|--------|----------|---------|
| **Context Files** | Markdown | `~/.pi/agent/AGENTS.md`, `./AGENTS.md` | Auto-loaded |
| **Slash Commands** | Markdown | `~/.pi/agent/commands/*.md`, `.pi/commands/*.md` | User `/cmd` |
| **Skills** | Directory with `SKILL.md` | `~/.pi/agent/skills/**/`, `.pi/skills/**/` | Agent decides |
| **Custom Tools** | TypeScript | `~/.pi/agent/tools/*/index.ts` | LLM invokes |
| **Hooks** | TypeScript | Config file | Event-driven |

### Slash Command Format

```markdown
---
description: Review staged git changes
---

Review the staged changes (`git diff --cached`). Focus on:
- Bugs and logic errors
- Security issues
- Error handling gaps
```

**Arguments:**
- `$1`, `$2` = positional
- `$@` = all args
- Example: `/review` uses content as-is

### Skills Format

```markdown
---
name: conductor
description: Context-driven development with spec-driven workflows
---

# Conductor

## Setup
\`\`\`bash
npm install
\`\`\`

## Usage
Follow the workflow...
```

**Discovery:** Progressive disclosure - description always visible, full content loaded on-demand.

### Context Files (AGENTS.md)

Loaded at startup, used for:
- Project instructions
- Common commands
- Architecture docs
- Coding conventions

## The Mapping: Gemini CLI → Pi

### Direct Equivalents

| Gemini CLI | Pi | Notes |
|------------|-----|-------|
| `gemini-extension.json` | Not needed | Pi uses conventions |
| `GEMINI.md` | `AGENTS.md` | Same purpose |
| `.toml` commands | `.md` slash commands | Main transformation |
| `templates/` | Skill subdirectory | Bundle resources |

### Conversion Pattern

**From TOML:**
```toml
description = "Plans a track, generates..."
prompt = """
## 1.0 SYSTEM DIRECTIVE
...
"""
```

**To Markdown:**
```markdown
---
description: Plans a track, generates...
---

## 1.0 SYSTEM DIRECTIVE
...
```

**That's it.** The protocol text remains unchanged.

### Command Naming

| Gemini CLI | Pi | Reason |
|------------|-----|--------|
| `/conductor:setup` | `/conductor-setup` | Colon not standard |
| `/conductor:newTrack` | `/conductor-newtrack` | Lowercase |
| `/conductor:implement` | `/conductor-implement` | Direct |
| `/conductor:status` | `/conductor-status` | Direct |
| `/conductor:revert` | `/conductor-revert` | Direct |

## Key Insights

### 1. Protocol Compatibility

The multi-section protocol format (`## 1.0`, `## 2.0`, `PROTOCOL:`, `CRITICAL:`) works identically in both systems. The LLM interprets these structural cues the same way.

### 2. It's Just Syntax

The conversion is **purely syntactic**:
- Extract fields from TOML
- Wrap in markdown with YAML frontmatter
- Preserve all protocol text verbatim

No logic changes needed.

### 3. State Management

Both systems use the same patterns:
- JSON files (`setup_state.json`, `metadata.json`)
- Git notes for task/phase metadata
- Markdown files for plans and specs

### 4. User Interaction Works

The A/B choice patterns in prompts work identically:
```
A) Yes
B) No
Please respond with A or B.
```

The agent in both systems interprets this the same way.

### 5. No Code Execution Required

Conductor doesn't execute any external code. The agent:
- Reads the protocol
- Interprets instructions using LLM reasoning
- Uses built-in tools (`read`, `write`, `edit`, `bash`)

This maps directly to Pi's capabilities.

## Recommended Pi Structure

```
~/.pi/agent/skills/conductor/
├── SKILL.md                    # Main skill
├── README.md                   # User docs
├── AGENTS.md                   # Optional always-loaded context
└── templates/
    ├── workflow.md             # TDD workflow
    └── code_styleguides/       # Style guides
        ├── general.md
        ├── typescript.md
        └── ...
```

**Slash commands** can be either:
1. Inside skill: `~/.pi/agent/skills/conductor/commands/`
2. Global: `~/.pi/agent/commands/conductor-*.md`

## The Implementation

### Conversion Script

A Node.js script that:

1. **Reads** `.toml` files from `conductor/commands/conductor/`
2. **Extracts** `description` and `prompt` fields
3. **Generates** markdown with YAML frontmatter
4. **Copies** templates to skill directory
5. **Creates** `SKILL.md` from `GEMINI.md` + `README.md`

**Reusability:** Script can be re-run when Conductor extension updates.

### What Gets Generated

1. **Slash commands** (5 files):
   - `conductor-setup.md`
   - `conductor-newtrack.md`
   - `conductor-implement.md`
   - `conductor-status.md`
   - `conductor-revert.md`

2. **Skill structure**:
   - `conductor/SKILL.md`
   - `conductor/templates/workflow.md`
   - `conductor/templates/code_styleguides/*.md`

3. **Documentation**:
   - Usage instructions
   - Mapping documentation
   - Update procedure

## Why This Works

### Pi is Compatible

Pi implements the [Agent Skills standard](https://agentskills.io/specification), which is compatible with:
- Claude Code skills (`~/.claude/skills/*/SKILL.md`)
- Codex CLI skills (`~/.codex/skills/**/SKILL.md`)
- Pi skills (`~/.pi/agent/skills/**/SKILL.md`)

The Conductor extension follows a pattern that maps cleanly to this standard.

### The Protocol IS the Code

In both Gemini CLI and Pi, the "protocol" (the prompt instructions) IS the implementation. The LLM:
- Reads the protocol
- Interprets the structured steps
- Uses built-in tools
- Follows the instructions

No JavaScript/TypeScript code is needed for Conductor to work.

### Repeatable Updates

When the Conductor extension updates:
1. Pull new `.toml` files
2. Re-run conversion script
3. Copy new artifacts to Pi directories
4. Test the updated commands

## Conclusion

The conversion from Gemini CLI's Conductor extension to Pi is:
- **Simple:** Primarily syntax transformation (TOML → Markdown)
- **Complete:** All functionality preserved
- **Repeatable:** Script can be re-run on updates
- **Compatible:** Pi's architecture supports all Conductor patterns

The key insight is that both systems rely on **protocol-based prompts** interpreted by LLMs, making the conversion straightforward and maintainable.
