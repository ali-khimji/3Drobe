const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

if (!config.resolver.assetExts.includes('glb')) {
  config.resolver.assetExts.push('glb');
}

// Fix expo-three importing three/examples/jsm loaders without .js extension.
// The three package "exports" map points to extensionless paths that don't exist
// on disk, so Metro falls back to file-based resolution with warnings.
// This resolver silently appends ".js" for those imports.
const originalResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (
    moduleName.startsWith('three/examples/jsm/') &&
    !moduleName.endsWith('.js')
  ) {
    return context.resolveRequest(context, moduleName + '.js', platform);
  }
  if (originalResolveRequest) {
    return originalResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
