import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * app.json plus the Gemini key, which lives in .env so it never reaches git.
 * Expo loads .env before evaluating this file, on this computer and on EAS.
 */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...(config as ExpoConfig),
  extra: { ...config.extra, geminiApiKey: process.env.GEMINI_API_KEY },
});
