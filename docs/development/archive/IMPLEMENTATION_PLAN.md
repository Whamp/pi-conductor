# Pi-Conductor Implementation Plan

## Executive Summary

This document outlines the mapping from the Gemini CLI Conductor extension format to Pi skills and commands. The goal is to create a scripted, repeatable transformation that can be reapplied when the Conductor extension is updated.

**Tracking:** Implementation progress is tracked in [TODO.md](TODO.md). The agent will update this file as work progresses through each phase.

## Document Structure

1. [Conductor Workflow Overview](#conductor-workflow-overview)
2. [Gemini CLI Extension Architecture](#gemini-cli-extension-architecture)
3. [Pi Architecture Comparison](#pi-architecture-comparison)
4. [Mapping Strategy](#mapping-strategy)
5. [Implementation Plan](#implementation-plan)
6. [Migration Script Design](#migration-script-design)

## Appendices

- **[ANALYSIS_SUMMARY.md](ANALYSIS_SUMMARY.md)** - Concise overview of the Conductor methodology, architectural comparison between Gemini CLI and Pi, key insights about protocol compatibility, and recommended Pi structure. Use this for quick understanding of why the conversion works.

- **[COMPARISON.md](COMPARISON.md)** - Quick reference tables for command mappings, file structure comparisons, format examples, tool usage, and installation procedures. Use this for looking up specific differences between the two systems.

- **[TODO.md](TODO.md)** - Task tracking for this project. Maintained throughout implementation. Updated by agent as phases are completed.

---

## 1. Conductor Workflow Overview

### Philosophy

**"Measure twice, code once."** - Context-driven development that treats context as a managed artifact alongside code.

### Core Lifecycle

1. **Context** → Project setup (product, tech stack, workflow)
2. **Spec & Plan** → Track creation (spec.md, plan.md)
3. **Implement** → TDD-based execution with checkpoints

### Key Artifacts

```
conductor/
├── product.md                  # Project goals, users, features
├── product-guidelines.md       # Brand, voice, visual identity
├── tech-stack.md              # Languages, frameworks, databases
├── workflow.md                # Development methodology (TDD)
├── tracks.md                  # Master list of all tracks
├── setup_state.json           # Setup progress tracking
├── code_styleguides/          # Language-specific style guides
└── tracks/
    └── <track_id>/
        ├── spec.md            # Requirements
        ├── plan.md            # Implementation tasks
        └── metadata.json      # Track status
```

### Commands (Gemini CLI)

| Command | Description |
|---------|-------------|
| `/conductor:setup` | Initialize project context interactively |
| `/conductor:newTrack` | Create a feature/bug track with spec and plan |
| `/conductor:implement` | Execute track tasks following workflow.md |
| `/conductor:status` | Display track progress |
| `/conductor:revert` | Git-aware revert of tracks/phases/tasks |

---

## 2. Gemini CLI Extension Architecture

### Extension Structure

```
conductor/
├── gemini-extension.json       # Extension metadata
├── GEMINI.md                   # Context file (loaded by Gemini)
├── README.md                   # User documentation
├── commands/
│   └── conductor/
│       ├── setup.toml          # /conductor:setup (423 lines)
│       ├── newTrack.toml       # /conductor:newTrack (141 lines)
│       ├── implement.toml      # /conductor:implement (170 lines)
│       ├── status.toml         # /conductor:status (56 lines)
│       └── revert.toml         # /conductor:revert (123 lines)
└── templates/
    ├── workflow.md             # TDD workflow template
    └── code_styleguides/       # Language style guide templates
        ├── general.md
        ├── typescript.md
        ├── python.md
        └── ...
```

### Extension Metadata (gemini-extension.json)

```json
{
  "name": "conductor",
  "version": "0.1.1",
  "contextFileName": "GEMINI.md"
}
```

### Command Format (TOML)

Each `.toml` file defines a slash command with:

```toml
description = "Human-readable description"
prompt = """
## Multi-line prompt that serves as:
1. System directive for the agent
2. Step-by-step protocol
3. Error handling instructions
4. User interaction patterns
"""
```

**Key Characteristics:**
- **Declarative:** The TOML file IS the prompt
- **Self-contained:** All instructions in one file
- **No external logic:** Agent interprets instructions using LLM reasoning
- **State management via JSON:** `setup_state.json`, `metadata.json`
- **Git-aware:** Uses git notes for task/phase metadata

### Protocol Pattern (from implement.toml)

Commands use a structured protocol format:

```markdown
## 1.0 SYSTEM DIRECTIVE
You are an AI agent. Your primary function is X.

CRITICAL: Validate all tool calls. Halt on failure.

## 2.0 PHASE 1: NAME
PROTOCOL: Follow this sequence precisely.

### 2.1 Step
1. Read file
2. Validate content
3. Take action

## 3.0 PHASE 2: NAME
...
```

---

## 3. Pi Architecture Comparison

### Pi Extension Points

| Extension | Mechanism | Format | Trigger |
|-----------|-----------|--------|---------|
| **Context Files** | AGENTS.md | Markdown | Auto-loaded at startup |
| **Slash Commands** | File-based | Markdown | User invokes `/command` |
| **Skills** | Directories | SKILL.md + resources | Agent decides or user requests |
| **Custom Tools** | TypeScript | `index.ts` | LLM invokes as tool |
| **Hooks** | Config/inline | TypeScript | Event-driven |

### Key Architectural Differences

| Aspect | Gemini CLI | Pi |
|--------|------------|-----|
| **Slash Commands** | TOML with embedded prompts | Markdown files with frontmatter |
| **Context Loading** | `contextFileName` | Auto-scans `AGENTS.md`, `CLAUDE.md` |
| **State Management** | JSON files + git notes | Same patterns possible |
| **User Interaction** | In-prompt protocols with A/B choices | Same possible, or custom tools |
| **Tool Access** | Built-in tools | Built-in + custom tools |

### Pi Slash Command Format

```markdown
---
description: Review staged git changes
---

Review the staged changes (`git diff --cached`). Focus on:
- Bugs and logic errors
- Security issues
- Error handling gaps
```

**Arguments supported:**
- `$1`, `$2`, etc. = positional
- `$@` = all arguments
- Example: `/component Button "onClick support"` → `$1` = `Button`, `$@` = `Button onClick support`

### Pi Skills Format

```markdown
---
name: conductor
description: Context-driven development with spec-driven workflows
---

# Conductor

## Setup
Run `npm install` in skill directory

## Usage
Follow the workflow...
```

**Key Points:**
- Frontmatter required (name, description)
- Must match directory name
- Progressive disclosure: description always visible, full content loaded on-demand
- Can include scripts, references, templates

### Pi Context Files (AGENTS.md)

Loaded at startup from:
1. `~/.pi/agent/AGENTS.md` (global)
2. Walk up parent directories
3. `./AGENTS.md` (current directory)

```markdown
# Common Commands
- npm run build: Build the project
- npm test: Run tests

# Code Style
- Use TypeScript strict mode
- Prefer async/await over promises
```

---

## 4. Mapping Strategy

### Core Mapping Decisions

| Gemini CLI Component | Pi Equivalent | Rationale |
|---------------------|---------------|-----------|
| `GEMINI.md` | `AGENTS.md` | Same purpose: always-loaded context |
| `.toml` command files | `.md` slash commands | Both inject content on `/command` |
| `gemini-extension.json` | Not needed | Pi uses directory conventions |
| `templates/` directory | Skill subdirectory | Skills bundle resources |
| Prompt protocols | Preserved in markdown | The protocol text is the value |
| Multi-section prompts | Single markdown file | Pi loads full file content |

### Critical Insight

**The TOML `prompt` field maps directly to Pi slash command content.**

The transformation is primarily:
1. Extract `description` and `prompt` from TOML
2. Create markdown file with YAML frontmatter
3. Preserve all protocol sections verbatim
4. Handle command naming differences

### Command Mapping

| Gemini CLI | Pi Slash Command | Notes |
|------------|------------------|-------|
| `/conductor:setup` | `/conductor-setup` | Colon syntax not standard in Pi |
| `/conductor:newTrack` | `/conductor-newtrack` | Camel to lowercase |
| `/conductor:implement` | `/conductor-implement` | Direct mapping |
| `/conductor:status` | `/conductor-status` | Direct mapping |
| `/conductor:revert` | `/conductor-revert` | Direct mapping |

**Alternative approach:** Use a namespace prefix:
- Pi: `/conductor:setup` → `/conductor setup`
- Implemented as single command with args: `/conductor setup`

### Skill vs Slash Command Decision

**Use Slash Commands when:**
- User explicitly triggers the action
- Command should be quickly accessible
- Short, focused prompts

**Use Skills when:**
- Need to bundle resources (templates, scripts)
- Complex workflow requiring progressive disclosure
- Agent should autonomously decide to use it
- Need setup instructions

**Hybrid Approach:**
- **Skill:** Provides main workflow, templates, always-available context
- **Slash Commands:** Quick entry points to skill functionality

### Recommended Architecture for Pi

```
~/.pi/agent/skills/conductor/
├── SKILL.md                    # Main skill (overview + agent-triggered)
├── README.md                   # User documentation
├── AGENTS.md                   # Conductor context (always loaded when skill active)
├── templates/
│   ├── workflow.md
│   └── code_styleguides/
│       └── ...
└── commands/
    ├── setup.md                # /conductor-setup
    ├── newtrack.md             # /conductor-newtrack
    ├── implement.md            # /conductor-implement
    ├── status.md               # /conductor-status
    └── revert.md               # /conductor-revert
```

**Alternative:** Put slash commands in `~/.pi/agent/commands/` for global availability.

---

## 5. Implementation Plan

### Phase 1: Analysis and Script Design (Current)

**Status:** ✅ Complete

- [x] Analyzed Gemini CLI extension structure
- [x] Analyzed Pi architecture (skills, slash commands, context files)
- [x] Identified mapping strategy
- [x] Created this implementation plan
- [x] Created supporting documentation (ANALYSIS_SUMMARY.md, COMPARISON.md)
- [x] Created TODO.md for task tracking
- [x] Updated TODO.md with Phase 1 completion

### Phase 2: Create Conversion Script

**Goal:** Build a script that converts `.toml` → `.md` commands

**Location:** `/home/will/projects/pi-conductor/scripts/convert-commands.js`

**Input:**
- Source: `conductor/commands/conductor/*.toml`
- Templates: `conductor/templates/`

**Output:**
- Pi slash commands: `pi-commands/*.md`
- Pi skill structure: `pi-skill/conductor/`

**Script Steps:**

1. Parse each `.toml` file
2. Extract `description` and `prompt` fields
3. Generate markdown with YAML frontmatter
4. Handle command naming (e.g., `newTrack` → `newtrack`)
5. Copy templates to skill directory
6. Generate `SKILL.md` from `GEMINI.md` + `README.md`

**TODO.md Updates:**
- [ ] Mark Phase 2 as in-progress when starting
- [ ] Add individual script tasks (TOML parser, markdown generator, etc.)
- [ ] Mark Phase 2 as complete when script is tested

### Phase 3: Generate Pi Artifacts

**Deliverables:**

1. **Pi Slash Commands** (`~/.pi/agent/commands/`)
   - `conductor-setup.md`
   - `conductor-newtrack.md`
   - `conductor-implement.md`
   - `conductor-status.md`
   - `conductor-revert.md`

2. **Pi Skill** (`~/.pi/agent/skills/conductor/`)
   - `SKILL.md` - Main skill definition
   - `templates/` - Workflow and code styleguides
   - `AGENTS.md` - Optional always-loaded context

3. **Conversion Script** (`scripts/convert-commands.js`)
   - Reusable for extension updates

### Phase 4: Testing and Validation

**Test Cases:**

1. Verify slash commands load: `pi` → check for `/conductor-setup` in autocomplete
2. Verify skill loads: Check skill is listed in startup
3. Run setup: Execute `/conductor-setup` and verify directory creation
4. Create track: Execute `/conductor-newtrack` and verify spec/plan generation
5. Implement: Execute `/conductor-implement` and verify task execution
6. Status: Execute `/conductor-status` and verify display

**TODO.md Updates:**
- [ ] Mark Phase 4 as in-progress when starting tests
- [ ] Create individual test items for each test case
- [ ] Update test items as they pass/fail
- [ ] Mark Phase 4 as complete when all tests pass

### Phase 5: Documentation

**Deliverables:**

1. `README.md` - Project overview
2. `MAPPING.md` - Detailed mapping documentation
3. `USAGE.md` - How to use the converted commands
4. `UPDATE.md` - How to update when extension changes

**TODO.md Updates:**
- [ ] Mark Phase 5 as in-progress when starting documentation
- [ ] Add individual documentation tasks (README, MAPPING, etc.)
- [ ] Mark Phase 5 as complete when all documentation is finished

---

## 6. Migration Script Design

### Script Specification

```javascript
// scripts/convert-commands.js

/**
 * Converts Gemini CLI Conductor extension to Pi format
 *
 * Usage: node scripts/convert-commands.js [options]
 *
 * Options:
 *   --source <path>    Source conductor directory (default: ./conductor)
 *   --output <path>    Output directory (default: ./pi-output)
 *   --commands-only    Only convert slash commands
 *   --skill-only       Only generate skill
 *   --help             Show help
 */

const fs = require('fs');
const path = require('path');
const toml = require('toml'); // or use custom TOML parser

function convertTomlToMarkdown(tomlFile) {
  // 1. Read TOML file
  // 2. Extract description and prompt
  // 3. Generate YAML frontmatter
  // 4. Return markdown content
}

function generateSkillMD(geminiMD, readmeMD) {
  // 1. Read GEMINI.md and README.md
  // 2. Extract relevant sections
  // 3. Generate SKILL.md with proper frontmatter
  // 4. Return skill content
}

function copyTemplates(sourceDir, targetDir) {
  // 1. Copy workflow.md
  // 2. Copy code_styleguides/ directory
  // 3. Return list of copied files
}

function main() {
  // 1. Parse arguments
  // 2. Read all .toml files
  // 3. Convert each to markdown
  // 4. Generate skill structure
  // 5. Copy templates
  // 6. Write outputs
  // 7. Print summary
}

if (require.main === module) {
  main();
}
```

### TOML Parsing Considerations

The `.toml` files are simple:
- `description = "string"` - Simple string value
- `prompt = """multi-line string"""` - Multi-line string

Can use:
- `toml` npm package
- Simple regex extraction
- Custom parser

### Output Directory Structure

```
pi-output/
├── commands/                    # Pi slash commands
│   ├── conductor-setup.md
│   ├── conductor-newtrack.md
│   ├── conductor-implement.md
│   ├── conductor-status.md
│   └── conductor-revert.md
└── skill/                       # Pi skill (for ~/.pi/agent/skills/)
    └── conductor/
        ├── SKILL.md
        ├── README.md
        └── templates/
            ├── workflow.md
            └── code_styleguides/
                ├── general.md
                ├── typescript.md
                ├── python.md
                ├── javascript.md
                ├── go.md
                ├── html-css.md
                └── dart.md
```

### File Naming Mapping

| Source TOML | Output Markdown | Command Name |
|-------------|-----------------|--------------|
| `setup.toml` | `conductor-setup.md` | `/conductor-setup` |
| `newTrack.toml` | `conductor-newtrack.md` | `/conductor-newtrack` |
| `implement.toml` | `conductor-implement.md` | `/conductor-implement` |
| `status.toml` | `conductor-status.md` | `/conductor-status` |
| `revert.toml` | `conductor-revert.md` | `/conductor-revert` |

---

## Key Findings

### 1. Protocol Compatibility

The Gemini CLI Conductor's **protocol-based prompts** are directly compatible with Pi's slash command format. The multi-section markdown format with explicit steps (`## 1.0`, `## 2.0`, etc.) works as-is in Pi.

### 2. No Logic Changes Required

The conversion is **purely syntactic**:
- Extract content from TOML
- Wrap in markdown with YAML frontmatter
- Preserve all protocol instructions verbatim

### 3. State Management

Both systems can use:
- JSON files for state (`setup_state.json`, `metadata.json`)
- Git notes for task metadata
- Markdown files for plans and specs

No architectural changes needed.

### 4. User Interaction Patterns

The A/B choice patterns in the prompts (e.g., "A) Yes, B) No") work identically in Pi. The agent interprets these patterns using LLM reasoning in both systems.

### 5. Templates and Resources

Templates should be bundled within the skill directory to maintain the self-contained nature of the skill.

---

## Next Steps

1. **Review this plan** with user feedback
2. **Create conversion script** (Phase 2)
3. **Generate initial Pi artifacts** (Phase 3)
4. **Test in real Pi session** (Phase 4)
5. **Document usage** (Phase 5)

---

## Appendix: Command Content Examples

### Example: setup.toml → conductor-setup.md

**Input (setup.toml):**
```toml
description = "Scaffolds the project and sets up the Conductor environment"
prompt = """
## 1.0 SYSTEM DIRECTIVE
You are an AI agent...
"""
```

**Output (conductor-setup.md):**
```markdown
---
description: Scaffolds the project and sets up the Conductor environment
---

## 1.0 SYSTEM DIRECTIVE
You are an AI agent...
```

### Example: newTrack.toml → conductor-newtrack.md

**Input (newTrack.toml):**
```toml
description = "Plans a track, generates track-specific spec documents and updates the tracks file"
prompt = """
## 1.0 SYSTEM DIRECTIVE
You are an AI agent assistant...
"""
```

**Output (conductor-newtrack.md):**
```markdown
---
description: Plans a track, generates track-specific spec documents and updates the tracks file
---

## 1.0 SYSTEM DIRECTIVE
You are an AI agent assistant...
```

---

## Document Metadata

- **Created:** 2025-12-27
- **Author:** Generated for pi-conductor project
- **Version:** 1.0
- **Status:** Ready for review
