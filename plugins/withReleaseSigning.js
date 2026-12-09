const { withAppBuildGradle } = require('expo/config-plugins');

const RELEASE_BLOCK = `
        release {
            if (project.hasProperty('AGRISS_STORE_FILE')) {
                storeFile file(AGRISS_STORE_FILE)
                storePassword AGRISS_STORE_PASSWORD
                keyAlias AGRISS_KEY_ALIAS
                keyPassword AGRISS_KEY_PASSWORD
            }
        }`;

module.exports = function withReleaseSigning(config) {
    return withAppBuildGradle(config, (cfg) => {
        let g = cfg.modResults.contents;
        if (g.includes('AGRISS_STORE_FILE')) return cfg;

        const withSigning = g.replace(/signingConfigs\s*\{/, (m) => m + RELEASE_BLOCK);
        if (withSigning === g) throw new Error('withReleaseSigning: signingConfigs block not found');

        const withType = withSigning.replace(
            /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/,
            "$1signingConfig project.hasProperty('AGRISS_STORE_FILE') ? signingConfigs.release : signingConfigs.debug"
        );
        if (withType === withSigning) throw new Error('withReleaseSigning: release build type not found');

        cfg.modResults.contents = withType;
        return cfg;
    });
};