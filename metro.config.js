const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Bundled binary model pack (assets/models/snappio_models.bin).
config.resolver.assetExts.push('bin');

module.exports = config;
