const { defineConfig } = require('eslint/config');
const sonar = require('./eslint-sonar.config.cjs');

const IGNORED_FOLDERS = ['dist/', 'dist-test/', 'dist-integration/', 'node_modules/', 'coverage/', '.scannerwork/'];

module.exports = defineConfig(
  {
    ignores: IGNORED_FOLDERS,
  },
  ...sonar,
);
