/**
 * Scan Configuration
 * Defines min/max image counts and other scanning parameters
 */

export const SCAN_CONFIG = {
  // Image capture settings
  IMAGE_COUNT: {
    MIN: 50,     // Minimum images for acceptable 3D reconstruction
    MAX: 300,    // Maximum images to prevent excessive uploads
    DEFAULT: 150, // Optimal default value for good quality/speed balance
    STEP: 10,    // Increment/decrement step for UI controls
  },

  // Camera settings
  CAMERA: {
    QUALITY: 0.5,        // Image quality (0-1)
    SKIP_PROCESSING: true, // Skip local processing, upload directly
  },

  // Upload settings
  UPLOAD: {
    MIN_SUCCESS_RATE: 0.8, // Require 80% of images to upload successfully
    CONCURRENCY: 5,        // Number of concurrent uploads
    TIMEOUT_MS: 60000,     // Timeout per image upload
  },

  // Recording settings
  RECORDING: {
    IMAGE_INTERVAL_MS: 45, // Milliseconds between captures (for testing)
    SPEECH_RATE: 0.9,      // Speech rate for audio guidance
    SPEECH_PITCH: 1,       // Speech pitch
  },

  // Height validation
  HEIGHT: {
    MIN_CM: 100,
    MAX_CM: 250,
  },
} as const;

export type ScanConfig = typeof SCAN_CONFIG;
