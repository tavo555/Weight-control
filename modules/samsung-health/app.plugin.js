const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = '// @samsung-health-sdk';

/**
 * Packages the Samsung Health SDK from vendor/samsung-health into the app. The
 * module only compiles against it: a library cannot package a local AAR.
 */
function withSamsungHealthSdk(config) {
  return withAppBuildGradle(config, (mod) => {
    if (!mod.modResults.contents.includes(MARKER)) {
      mod.modResults.contents += `
${MARKER}
dependencies {
    implementation fileTree(dir: "\${rootDir}/../vendor/samsung-health", include: ["*.aar"])
}
`;
    }
    return mod;
  });
}

module.exports = withSamsungHealthSdk;
