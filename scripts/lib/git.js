/**
 * Git utilities for update automation
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

/**
 * Get the current git branch
 */
function getCurrentBranch(cwd = './conductor') {
  try {
    return execSync('git rev-parse --abbrev-ref HEAD', { cwd, encoding: 'utf8' }).trim();
  } catch (error) {
    return null;
  }
}

/**
 * Get the current commit hash
 */
function getCurrentCommit(cwd = './conductor') {
  try {
    return execSync('git rev-parse HEAD', { cwd, encoding: 'utf8' }).trim();
  } catch (error) {
    return null;
  }
}

/**
 * Pull latest changes from remote
 * Returns { hasChanges: boolean, filesChanged: string[], currentCommit: string }
 */
function pullChanges(cwd = './conductor', remote = 'origin', branch = 'main') {
  try {
    // Get commit before pull
    const beforeCommit = getCurrentCommit(cwd);

    // Pull changes
    execSync(`git pull ${remote} ${branch}`, { cwd, stdio: 'pipe' });

    // Get commit after pull
    const afterCommit = getCurrentCommit(cwd);

    // Check if anything changed
    const hasChanges = beforeCommit !== afterCommit;

    if (!hasChanges) {
      return { hasChanges: false, filesChanged: [], currentCommit: afterCommit };
    }

    // Get list of changed files
    const changedFiles = execSync(
      `git diff --name-only ${beforeCommit} ${afterCommit}`,
      { cwd, encoding: 'utf8' }
    ).trim().split('\n').filter(Boolean);

    return {
      hasChanges: true,
      filesChanged: changedFiles,
      previousCommit: beforeCommit,
      currentCommit: afterCommit
    };
  } catch (error) {
    throw new Error(`Git pull failed: ${error.message}`);
  }
}

/**
 * Get changed files since a specific commit
 */
function getChangedFilesSince(commit, cwd = './conductor') {
  try {
    const files = execSync(
      `git diff --name-only ${commit} HEAD`,
      { cwd, encoding: 'utf8' }
    ).trim();
    return files.split('\n').filter(Boolean);
  } catch (error) {
    return [];
  }
}

/**
 * Get diff for a specific file
 */
function getFileDiff(filePath, fromCommit, toCommit = 'HEAD', cwd = './conductor') {
  try {
    return execSync(
      `git diff ${fromCommit} ${toCommit} -- "${filePath}"`,
      { cwd, encoding: 'utf8' }
    );
  } catch (error) {
    return '';
  }
}

/**
 * Count added and removed lines in a diff
 */
function countDiffLines(diff) {
  let added = 0;
  let removed = 0;

  const lines = diff.split('\n');
  for (const line of lines) {
    if (line.startsWith('+') && !line.startsWith('+++')) {
      added++;
    } else if (line.startsWith('-') && !line.startsWith('---')) {
      removed++;
    }
  }

  return { added, removed };
}

/**
 * Get last update commit from state file
 */
function getLastUpdateCommit(statePath = './pi-output/.conversion-state.json') {
  try {
    if (fs.existsSync(statePath)) {
      const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
      return state.lastCommit || state.currentCommit;
    }
  } catch (error) {
    // State file doesn't exist or is invalid
  }
  return null;
}

/**
 * Check if conductor/ directory has uncommitted changes
 */
function hasUncommittedChanges(cwd = './conductor') {
  try {
    const status = execSync('git status --porcelain', { cwd, encoding: 'utf8' });
    return status.trim().length > 0;
  } catch (error) {
    return false;
  }
}

/**
 * Check if conductor/ is a git repository
 */
function isGitRepository(cwd = './conductor') {
  try {
    execSync('git rev-parse --git-dir', { cwd, stdio: 'pipe' });
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * Get remote URL for information
 */
function getRemoteUrl(cwd = './conductor', remote = 'origin') {
  try {
    return execSync(`git remote get-url ${remote}`, { cwd, encoding: 'utf8' }).trim();
  } catch (error) {
    return null;
  }
}

/**
 * Get git log for changes
 */
function getCommitHistory(sinceCommit, cwd = './conductor', limit = 10) {
  try {
    const commits = execSync(
      `git log ${sinceCommit}..HEAD --oneline --format="%H|%s|%an|%ad" --date=iso -${limit}`,
      { cwd, encoding: 'utf8' }
    ).trim().split('\n').filter(Boolean);

    return commits.map(line => {
      const [hash, subject, author, date] = line.split('|');
      return { hash, subject, author, date };
    });
  } catch (error) {
    return [];
  }
}

module.exports = {
  getCurrentBranch,
  getCurrentCommit,
  pullChanges,
  getChangedFilesSince,
  getFileDiff,
  countDiffLines,
  getLastUpdateCommit,
  hasUncommittedChanges,
  isGitRepository,
  getRemoteUrl,
  getCommitHistory
};
