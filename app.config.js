// Lets the same project build for the claude.ai preview (served at "/") and for GitHub Pages
// (served at "/<repo>"): set EXPO_BASE_URL=/stocksense-ai when building for Pages.
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...(config.experiments ?? {}), baseUrl: process.env.EXPO_BASE_URL || undefined },
});
