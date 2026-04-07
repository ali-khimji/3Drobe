/**
 * @format
 */

// Patch: expo-three's @expo/browser-polyfill creates a partial `document` global
// (with `body` but no `head`) and sets `navigator.maxTouchPoints = 5`.
// @react-navigation/stack's CardContent.js checks `typeof document !== 'undefined'`
// then accesses `document.head.contains(...)`, which crashes on native because
// the polyfilled Document never defines `head`. Fix by ensuring `document.head`
// exists and Node-like objects support `.contains()`.
if (typeof document !== 'undefined') {
  if (!document.head) {
    // Create a minimal head element mirroring the body polyfill
    document.head = document.createElement
      ? document.createElement('head')
      : { contains: () => false, appendChild: () => {}, childNodes: [] };
  }
  // Ensure the head element has a contains() method (the Node polyfill lacks it)
  if (document.head && typeof document.head.contains !== 'function') {
    document.head.contains = () => false;
  }
}

import { registerRootComponent } from 'expo';
import App from './App';

registerRootComponent(App);
