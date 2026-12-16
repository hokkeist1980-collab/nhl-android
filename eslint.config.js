// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // The backend has its own ESLint config and dependencies (`cd backend && npm run lint`).
    ignores: ['dist/*', 'backend/**'],
  },
]);
