# Conductor Usage Guide

This guide provides detailed usage instructions for the Conductor Pi commands.

## Table of Contents

- [Quick Start](#quick-start)
- [Command Reference](#command-reference)
- [Workflows](#workflows)
- [Best Practices](#best-practices)
- [Troubleshooting](#troubleshooting)

## Quick Start

### New Project

```bash
# 1. Navigate to your project directory
cd my-project

# 2. Start Pi
pi

# 3. Run setup
/conductor-setup

# 4. Follow the prompts to define:
#    - Product goals and users
#    - Technology stack
#    - Code style guides
#    - Development workflow

# 5. Create your first track
/conductor-newtrack "Build user authentication"

# 6. Implement the track
/conductor-implement
```

### Existing Project

```bash
# 1. Navigate to your existing project
cd existing-project

# 2. Start Pi
pi

# 3. Run setup (it will detect brownfield project)
/conductor-setup

# 4. Conductor will analyze your codebase and infer:
#    - Tech stack from dependencies
#    - Architecture from file structure
#    - Goals from README
```

## Command Reference

### /conductor-setup

**Purpose**: Initialize Conductor for your project.

**What it does**:
- Detects if project is new (greenfield) or existing (brownfield)
- Creates `conductor/` directory
- Guides interactive creation of:
  - `product.md` - Project goals, users, features
  - `product-guidelines.md` - Brand, voice, visual identity
  - `tech-stack.md` - Languages, frameworks, databases
  - `workflow.md` - Development methodology (TDD)
  - `code_styleguides/` - Language-specific style guides
- Tracks progress in `setup_state.json`

**Usage**:
```bash
/conductor-setup
```

**Process**:
1. Analyzes project (checks for .git, package.json, etc.)
2. Asks 3-5 questions per section
3. Provides suggested answers (A, B, C)
4. Allows custom input (D) or auto-generation (E)
5. Shows preview before writing files
6. Can be resumed if interrupted

**Resuming Setup**:
If setup is interrupted, run `/conductor-setup` again. It will detect `setup_state.json` and resume from the last completed step.

### /conductor-newtrack

**Purpose**: Create a new track (feature, bug fix, chore).

**What it does**:
- Creates track directory: `conductor/tracks/<track_id>/`
- Generates `spec.md` through interactive questions
- Creates `plan.md` with phased implementation tasks
- Creates `metadata.json` with track status
- Updates `conductor/tracks.md` master list

**Usage**:
```bash
# With description
/conductor-newtrack "Add user authentication"

# Without description (will prompt)
/conductor-newtrack
```

**Track ID Format**:
Generated as `shortname_YYYYMMDD` (e.g., `auth_20251227`)

**Spec Generation**:
- Asks context-aware questions based on track type
- For features: user stories, requirements, acceptance criteria
- For bugs: reproduction steps, error context, expected behavior
- Provides 2-3 suggested answers per question
- Allows auto-generation based on previous answers

**Plan Structure**:
Tasks are organized into phases following `workflow.md`:
```
## Phase 1: Specification
- [ ] Task: Write tests for login form
- [ ] Task: Implement login form
- [ ] Task: Conductor - User Manual Verification 'Specification'

## Phase 2: Implementation
- [ ] Task: Write tests for authentication API
- [ ] Task: Implement authentication API
- [ ] Task: Conductor - User Manual Verification 'Implementation'
```

### /conductor-implement

**Purpose**: Execute the current track tasks.

**What it does**:
- Reads current track from `tracks.md`
- Follows `plan.md` task order
- Executes tasks following TDD workflow:
  1. Write tests first
  2. Implement feature
  3. Run tests to verify
  4. Commit changes
  5. Attach git note with task summary
- Updates task status in `plan.md`
- Creates checkpoints at phase completion

**Usage**:
```bash
/conductor-implement
```

**Workflow**:
1. Displays current track and next task
2. Executes task following `workflow.md` protocol
3. Validates success (halts on failure)
4. Commits changes with descriptive message
5. Attaches git note: `Task: <task-name>\nStatus: <completed/failed>`
6. Updates `plan.md` task status
7. Moves to next task

**Task Commit Messages**:
Format: `conductor(track): <task-description>`

Example: `conductor(track): Write tests for login form`

### /conductor-status

**Purpose**: Display current track progress.

**What it does**:
- Reads `conductor/tracks.md`
- Parses all track `plan.md` files
- Calculates progress percentage
- Shows current phase and task
- Indicates next action

**Usage**:
```bash
/conductor-status
```

**Output**:
```
Conductor Status - 2025-12-27 09:00:00

Project Status: On Track

Current Phase: Phase 2 - Implementation
Current Task: Task: Implement authentication API
Status: IN PROGRESS

Next Action:
- Complete authentication API implementation
- Write integration tests

Progress:
- Phases: 3 total
- Tasks: 12 total, 5 completed, 1 in progress, 6 pending
- Overall: 50% complete
```

### /conductor-revert

**Purpose**: Revert tracks, phases, or tasks using git history.

**What it does**:
- Analyzes git commit history
- Identifies conductor commits
- Presents revert options:
  - Revert entire track
  - Revert specific phase
  - Revert specific task
- Shows execution plan
- Executes git revert

**Usage**:
```bash
/conductor-revert
```

**Options Presented**:
```
What would you like to revert?

A) Revert entire track "auth_20251227"
   - This will revert 8 commits
   - Will return to state before track started

B) Revert phase "Phase 2: Implementation"
   - This will revert 4 commits
   - Will return to end of Phase 1

C) Revert specific task
   - Choose from list of completed tasks

D) Cancel
```

**Safe Reverts**:
- Creates backup branch before reverting
- Shows exact commits that will be reverted
- Requires confirmation before execution

## Workflows

### Feature Development Workflow

```bash
# 1. Setup project (one time)
/conductor-setup

# 2. Create feature track
/conductor-newtrack "Add user profile page"

# 3. Implement feature
/conductor-implement

# 4. Check progress anytime
/conductor-status

# 5. If needed, revert work
/conductor-revert
```

### Bug Fix Workflow

```bash
# 1. Create bug track
/conductor-newtrack "Fix login button not working on mobile"

# 2. Conductor will ask bug-specific questions:
#    - Reproduction steps
#    - Error messages
#    - Expected behavior
#    - Browser/device affected

# 3. Implement fix
/conductor-implement

# 4. Verify fix
/conductor-status
```

### Multi-Track Project

```bash
# 1. Setup project
/conductor-setup

# 2. Create first track
/conductor-newtrack "User authentication"
/conductor-implement

# 3. Create second track
/conductor-newtrack "User profile"
/conductor-implement

# 4. Check overall status
/conductor-status
```

## Best Practices

### 1. Always Run Setup First

Setup creates the foundation for all tracks. Don't skip it.

```bash
# Good
/conductor-setup
/conductor-newtrack "Add feature"

# Bad - will fail
/conductor-newtrack "Add feature"  # No conductor/ directory
```

### 2. Create One Track at a Time

Focus on completing tracks before starting new ones.

```bash
# Good
/conductor-newtrack "Auth"
/conductor-implement  # Complete this first
/conductor-newtrack "Profile"  # Then start next

# Avoid
/conductor-newtrack "Auth"
/conductor-newtrack "Profile"  # Too many WIP tracks
```

### 3. Review Specs Before Implementing

Good specs lead to good implementations.

```bash
# 1. Create track
/conductor-newtrack "Add feature"

# 2. Review generated spec
cat conductor/tracks/feature_20251227/spec.md

# 3. Edit if needed
vim conductor/tracks/feature_20251227/spec.md

# 4. Then implement
/conductor-implement
```

### 4. Commit Frequently

Conductor commits after each task. Don't interrupt this.

```bash
# During /conductor-implement, each task creates a commit:
# - conductor(track): Write tests for login form
# - conductor(track): Implement login form
# - conductor(track): Write tests for validation
# - conductor(track): Implement validation

# This makes reverting easy
```

### 5. Check Status Often

Know where you are in the project.

```bash
# Before starting work
/conductor-status

# After completing work
/conductor-status

# When resuming work
/conductor-status
```

## Troubleshooting

### "Conductor is not set up"

**Problem**: You ran a command before running setup.

**Solution**:
```bash
/conductor-setup
```

### "setup_state.json corrupted"

**Problem**: Setup state file is invalid.

**Solution**:
```bash
# Remove the state file
rm conductor/setup_state.json

# Run setup again
/conductor-setup
```

### "No current track found"

**Problem**: No tracks exist or tracks.md is empty.

**Solution**:
```bash
# Create a track first
/conductor-newtrack "Your track description"
```

### "Git commit failed"

**Problem**: Uncommitted changes or merge conflict.

**Solution**:
```bash
# Check git status
git status

# Commit or stash changes
git commit -am "WIP"
# or
git stash

# Retry command
/conductor-implement
```

### Command not found in Pi

**Problem**: Commands not installed correctly.

**Solution**:
```bash
# Verify installation
ls ~/.pi/agent/commands/conductor-*

# Reinstall if needed
cp pi-output/commands/* ~/.pi/agent/commands/
cp -r pi-output/skill/conductor ~/.pi/agent/skills/

# Restart Pi
```

## Advanced Usage

### Customizing Workflow

Edit `conductor/workflow.md` to customize:

```markdown
# Change test coverage from 80% to 90%
Required Test Coverage: >90%

# Change commit frequency
Commit: After each phase (instead of each task)

# Use commit messages instead of git notes
Task Summary: Commit Message (instead of Git Notes)
```

### Adding Style Guides

```bash
# Copy custom style guide
cp my-style.md conductor/code_styleguides/

# Re-run setup to select it
/conductor-setup
```

### Manual Track Creation

```bash
# Create directory
mkdir -p conductor/tracks/custom_20251227

# Create spec.md
vim conductor/tracks/custom_20251227/spec.md

# Create plan.md
vim conductor/tracks/custom_20251227/plan.md

# Create metadata.json
cat > conductor/tracks/custom_20251227/metadata.json << EOF
{
  "track_id": "custom_20251227",
  "type": "feature",
  "status": "new",
  "created_at": "2025-12-27T09:00:00Z",
  "updated_at": "2025-12-27T09:00:00Z",
  "description": "Custom track"
}
EOF

# Update tracks.md
echo "- [ ] Track: Custom" >> conductor/tracks.md
```

## Getting Help

- **Skill docs**: `~/.pi/agent/skills/conductor/SKILL.md`
- **Templates**: `~/.pi/agent/skills/conductor/templates/`
- **Project README**: `conductor/README.md`
- **Original extension**: [Gemini CLI Conductor](https://github.com/yourusername/conductor)
