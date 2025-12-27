/**
 * Changelog generation utilities
 */

const fs = require('fs');
const path = require('path');
const { getFileDiff, countDiffLines, getCommitHistory } = require('./git');

/**
 * Determine change type from diff
 */
function determineChangeType(filePath, diff) {
  const lowerDiff = diff.toLowerCase();

  // Check for breaking changes
  if (lowerDiff.includes('deprecated') ||
      lowerDiff.includes('removed') ||
      lowerDiff.includes('breaking')) {
    return 'breaking';
  }

  // Check for new features
  if (lowerDiff.includes('new') ||
      lowerDiff.includes('added') ||
      lowerDiff.includes('create')) {
    return 'feature';
  }

  // Check for bug fixes
  if (lowerDiff.includes('fix') ||
      lowerDiff.includes('bug') ||
      lowerDiff.includes('correct')) {
    return 'fix';
  }

  return 'update';
}

/**
 * Generate human-readable summary from diff
 */
function generateDiffSummary(filePath, diff) {
  const lines = diff.split('\n');

  // Find first substantive change
  for (const line of lines) {
    // Skip file headers
    if (line.startsWith('+++') || line.startsWith('---') || line.startsWith('@@') || line.startsWith('index')) {
      continue;
    }

    // Look for added lines
    if (line.startsWith('+') && !line.startsWith('++')) {
      const content = line.substring(1).trim();
      if (content.length > 0) {
        // Check for special patterns
        if (content.toLowerCase().startsWith('# ') || content.toLowerCase().startsWith('## ')) {
          return `Added heading: ${content}`;
        }
        if (content.toLowerCase().includes('description')) {
          return `Updated description`;
        }
        return `Added: ${content.substring(0, 60)}${content.length > 60 ? '...' : ''}`;
      }
    }

    // Look for removed lines
    if (line.startsWith('-') && !line.startsWith('--')) {
      const content = line.substring(1).trim();
      if (content.length > 0) {
        if (content.toLowerCase().startsWith('# ') || content.toLowerCase().startsWith('## ')) {
          return `Removed heading: ${content}`;
        }
        return `Removed: ${content.substring(0, 60)}${content.length > 60 ? '...' : ''}`;
      }
    }
  }

  // No clear summary from diff
  const basename = path.basename(filePath);

  if (basename.endsWith('.toml')) {
    return 'Command definition updated';
  } else if (basename.endsWith('.md')) {
    return 'Documentation updated';
  }

  return 'File updated';
}

/**
 * Generate detailed changelog from changes
 */
function generateChangelog(options) {
  const {
    fromCommit,
    toCommit = 'HEAD',
    changedFiles = [],
    conductorDir = './conductor'
  } = options;

  const changelog = {
    fromCommit,
    toCommit,
    changes: [],
    summary: {
      breaking: 0,
      feature: 0,
      fix: 0,
      update: 0
    }
  };

  for (const file of changedFiles) {
    const diff = getFileDiff(file, fromCommit, toCommit, conductorDir);

    if (!diff || diff.trim().length === 0) {
      continue;
    }

    const { added, removed } = countDiffLines(diff);
    const type = determineChangeType(file, diff);
    const summary = generateDiffSummary(file, diff);

    changelog.changes.push({
      file,
      type,
      summary,
      linesAdded: added,
      linesRemoved: removed,
      size: diff.length
    });

    changelog.summary[type]++;
  }

  // Add commit history
  changelog.commits = getCommitHistory(fromCommit, conductorDir);

  return changelog;
}

/**
 * Format changelog as markdown
 */
function formatChangelogMarkdown(changelog, version) {
  let md = '';

  // Header
  md += `## ${version || 'Update'} - ${new Date().toISOString().split('T')[0]}\n\n`;

  // Summary stats
  if (changelog.summary.breaking > 0) {
    md += `⚠️ **${changelog.summary.breaking} breaking change${changelog.summary.breaking > 1 ? 's' : ''}**\n\n`;
  }
  if (changelog.summary.feature > 0) {
    md += `✨ **${changelog.summary.feature} new feature${changelog.summary.feature > 1 ? 's' : ''}**\n\n`;
  }
  if (changelog.summary.fix > 0) {
    md += `🐛 **${changelog.summary.fix} bug fix${changelog.summary.fix > 1 ? 'es' : ''}**\n\n`;
  }
  if (changelog.summary.update > 0) {
    md += `📝 **${changelog.summary.update} update${changelog.summary.update > 1 ? 's' : ''}**\n\n`;
  }

  // Detailed changes
  if (changelog.changes.length > 0) {
    md += '### Changed Files\n\n';

    // Group by type
    const byType = {
      breaking: changelog.changes.filter(c => c.type === 'breaking'),
      feature: changelog.changes.filter(c => c.type === 'feature'),
      fix: changelog.changes.filter(c => c.type === 'fix'),
      update: changelog.changes.filter(c => c.type === 'update')
    };

    const typeEmoji = {
      breaking: '⚠️',
      feature: '✨',
      fix: '🐛',
      update: '📝'
    };

    for (const [type, changes] of Object.entries(byType)) {
      if (changes.length === 0) continue;

      md += `#### ${typeEmoji[type]} ${type.charAt(0).toUpperCase() + type.slice(1)}\n\n`;

      for (const change of changes) {
        md += `**${change.file}**\n`;
        md += `- ${change.summary}\n`;
        md += `- +${change.linesAdded} / -${change.linesRemoved} lines\n\n`;
      }
    }
  }

  // Commit history
  if (changelog.commits && changelog.commits.length > 0) {
    md += '### Commits\n\n';
    for (const commit of changelog.commits) {
      md += `- **${commit.hash.substring(0, 7)}** ${commit.subject}`;
      md += ` (${commit.author}, ${new Date(commit.date).toLocaleDateString()})\n`;
    }
    md += '\n';
  }

  return md;
}

/**
 * Append changelog to CHANGELOG.md file
 */
function appendToChangelog(markdown, outputPath = './pi-output/CHANGELOG.md') {
  const outputDir = path.dirname(outputPath);

  // Ensure directory exists
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // Read existing changelog
  let existingContent = '';
  if (fs.existsSync(outputPath)) {
    existingContent = fs.readFileSync(outputPath, 'utf8');
  }

  // Write header if new file
  if (existingContent.length === 0) {
    existingContent = '# Pi-Conductor Changelog\n\n';
    existingContent += 'This file is automatically generated during updates.\n\n';
  }

  // Insert new entry at the top (after header)
  const headerEnd = existingContent.indexOf('\n\n', 0);
  const header = existingContent.substring(0, headerEnd + 2);
  const oldContent = existingContent.substring(headerEnd + 2);

  const newContent = header + markdown + '\n' + oldContent;

  fs.writeFileSync(outputPath, newContent);

  return outputPath;
}

/**
 * Display changelog summary to console
 */
function displayChangelogSummary(changelog) {
  console.log('\n📊 Changes detected:\n');

  if (changelog.summary.breaking > 0) {
    console.log(`   ⚠️  Breaking changes: ${changelog.summary.breaking}`);
    for (const change of changelog.changes.filter(c => c.type === 'breaking')) {
      console.log(`      - ${change.file}: ${change.summary}`);
    }
  }

  if (changelog.summary.feature > 0) {
    console.log(`   ✨ New features: ${changelog.summary.feature}`);
    for (const change of changelog.changes.filter(c => c.type === 'feature')) {
      console.log(`      - ${change.file}: ${change.summary}`);
    }
  }

  if (changelog.summary.fix > 0) {
    console.log(`   🐛 Bug fixes: ${changelog.summary.fix}`);
    for (const change of changelog.changes.filter(c => c.type === 'fix')) {
      console.log(`      - ${change.file}: ${change.summary}`);
    }
  }

  if (changelog.summary.update > 0) {
    console.log(`   📝 Updates: ${changelog.summary.update}`);
  }

  console.log('');
}

module.exports = {
  determineChangeType,
  generateDiffSummary,
  generateChangelog,
  formatChangelogMarkdown,
  appendToChangelog,
  displayChangelogSummary
};
