/**
 * Version tracking utilities
 */

const fs = require('fs');
const path = require('path');
const { getCurrentCommit } = require('./git');

/**
 * Get conductor version from gemini-extension.json
 */
function getConductorVersion(conductorDir = './conductor') {
  try {
    const manifestPath = path.join(conductorDir, 'gemini-extension.json');
    if (fs.existsSync(manifestPath)) {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      return manifest.version || null;
    }
  } catch (error) {
    // Manifest doesn't exist or is invalid
  }
  return null;
}

/**
 * Get conductor name from gemini-extension.json
 */
function getConductorName(conductorDir = './conductor') {
  try {
    const manifestPath = path.join(conductorDir, 'gemini-extension.json');
    if (fs.existsSync(manifestPath)) {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      return manifest.name || null;
    }
  } catch (error) {
    // Manifest doesn't exist or is invalid
  }
  return null;
}

/**
 * Load conversion state from pi-output/.conversion-state.json
 */
function loadConversionState(outputDir = './pi-output') {
  const statePath = path.join(outputDir, '.conversion-state.json');

  try {
    if (fs.existsSync(statePath)) {
      return JSON.parse(fs.readFileSync(statePath, 'utf8'));
    }
  } catch (error) {
    // State file doesn't exist or is invalid
  }

  return null;
}

/**
 * Save conversion state to pi-output/.conversion-state.json
 */
function saveConversionState(state, outputDir = './pi-output') {
  const statePath = path.join(outputDir, '.conversion-state.json');
  const stateDir = path.dirname(statePath);

  // Ensure directory exists
  if (!fs.existsSync(stateDir)) {
    fs.mkdirSync(stateDir, { recursive: true });
  }

  const stateWithTimestamp = {
    ...state,
    lastUpdated: new Date().toISOString()
  };

  fs.writeFileSync(statePath, JSON.stringify(stateWithTimestamp, null, 2));
  return stateWithTimestamp;
}

/**
 * Create conversion state object
 */
function createConversionState(options) {
  const {
    conductorDir = './conductor',
    outputDir = './pi-output',
    filesChanged = [],
    convertedFiles = [],
    previousCommit = null,
    currentCommit = null
  } = options;

  return {
    conductorVersion: getConductorVersion(conductorDir),
    conductorName: getConductorName(conductorDir),
    conductorCommit: currentCommit || getCurrentCommit(conductorDir),
    previousCommit: previousCommit,
    filesChanged: filesChanged,
    convertedFiles: convertedFiles,
    piConductorVersion: getPiConductorVersion(),
    conversionDate: new Date().toISOString()
  };
}

/**
 * Get pi-conductor version from package.json
 */
function getPiConductorVersion(projectDir = '.') {
  try {
    const packagePath = path.join(projectDir, 'package.json');
    if (fs.existsSync(packagePath)) {
      const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
      return pkg.version || null;
    }
  } catch (error) {
    // package.json doesn't exist or is invalid
  }
  return null;
}

/**
 * Compare two versions (simple semver comparison)
 * Returns: -1 if v1 < v2, 0 if v1 == v2, 1 if v1 > v2
 */
function compareVersions(v1, v2) {
  if (!v1 || !v2) return 0;

  const parts1 = v1.split('.').map(Number);
  const parts2 = v2.split('.').map(Number);

  for (let i = 0; i < 3; i++) {
    const p1 = parts1[i] || 0;
    const p2 = parts2[i] || 0;

    if (p1 < p2) return -1;
    if (p1 > p2) return 1;
  }

  return 0;
}

/**
 * Check if update is available
 */
function isUpdateAvailable(conductorDir = './conductor', outputDir = './pi-output') {
  const currentState = loadConversionState(outputDir);
  const currentVersion = getConductorVersion(conductorDir);
  const currentCommit = getCurrentCommit(conductorDir);

  if (!currentState) {
    // No previous state, this is a fresh install
    return { available: true, reason: 'No previous installation found' };
  }

  // Check commit hash
  if (currentState.conductorCommit && currentState.conductorCommit !== currentCommit) {
    return { available: true, reason: 'Conductor source has been updated' };
  }

  // Check version number
  if (currentState.conductorVersion && currentVersion) {
    const comparison = compareVersions(currentVersion, currentState.conductorVersion);
    if (comparison > 0) {
      return {
        available: true,
        reason: `Version ${currentState.conductorVersion} → ${currentVersion}`
      };
    }
  }

  return { available: false, reason: 'Already up to date' };
}

/**
 * Format version for display
 */
function formatVersion(state) {
  if (!state) return 'unknown';

  const version = state.conductorVersion || 'unknown';
  const commit = state.conductorCommit ? ` (${state.conductorCommit.substring(0, 7)})` : '';
  const date = state.conversionDate ? ` - ${new Date(state.conversionDate).toLocaleDateString()}` : '';

  return `${version}${commit}${date}`;
}

/**
 * List generated files in output directory
 */
function listGeneratedFiles(outputDir = './pi-output') {
  const files = [];

  // List commands
  const commandsDir = path.join(outputDir, 'commands');
  if (fs.existsSync(commandsDir)) {
    const commands = fs.readdirSync(commandsDir)
      .filter(f => f.endsWith('.md'))
      .map(f => path.join('commands', f));
    files.push(...commands);
  }

  // List skill files
  const skillDir = path.join(outputDir, 'skill/conductor');
  if (fs.existsSync(skillDir)) {
    const skillFiles = fs.readdirSync(skillDir, { recursive: true })
      .filter(f => f.endsWith('.md') || f.endsWith('.json'))
      .map(f => path.join('skill/conductor', f));
    files.push(...skillFiles);
  }

  return files;
}

module.exports = {
  getConductorVersion,
  getConductorName,
  loadConversionState,
  saveConversionState,
  createConversionState,
  getPiConductorVersion,
  compareVersions,
  isUpdateAvailable,
  formatVersion,
  listGeneratedFiles
};
