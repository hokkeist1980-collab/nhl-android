// Reuses the repository-level ESLint flat config so backend files follow the
// same baseline rules. Run from the backend folder: `npm run lint`.
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
]);
