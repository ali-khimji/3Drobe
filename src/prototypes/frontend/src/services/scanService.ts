import AsyncStorage from '@react-native-async-storage/async-storage';
import { getBaseUrl } from './authService';
import { ApiResult, apiRequest } from './apiService';

// ============================================================
// Types
// ============================================================

export interface ScanQuality {
  grade: 'good' | 'borderline' | 'bad';
  notes: string[];
  numFrames?: number;
  fracWithBbox?: number;
  meanMaskCoverage?: number;
}

export interface BodyMeasurements {
  height?: number;
  chest?: number;
  waist?: number;
  hips?: number;
  shoulders?: number;
  sleeveLength?: number;
  inseam?: number;
  neck?: number;
  armLength?: number;
}

export interface FitMeta {
  status?: string;
  solver?: string;
  version?: string;
  quality_score?: number | null;
  measurement_snapshot_mm?: Record<string, number>;
}

export interface Scan {
  id: string;
  userId: string;
  status: 'pending_upload' | 'uploading' | 'uploaded' | 'processing' | 'completed' | 'failed';
  userHeightCm: number;
  expectedImageCount: number;
  uploadedImageCount: number;
  scanQuality?: ScanQuality;
  measurements?: BodyMeasurements;
  // Legacy key kept for compatibility with old API responses.
  meshUrl?: string;
  bodyMeshUrl?: string;
  fittedSuitUrl?: string;
  fitMeta?: FitMeta;
  errorMessage?: string;
  createdAt: string;
  completedAt?: string;
}

export interface InitiateScanResponse {
  scanId: string;
  status: string;
  uploadUrls: Array<{
    index: number;
    key: string;
    uploadUrl: string;
  }>;
  expiresIn: number;
}

export interface CompleteScanResponse {
  scanId: string;
  status: string;
  message: string;
}

export interface ScanListResponse {
  scans: Scan[];
  total: number;
}

export interface UploadProgress {
  uploaded: number;
  total: number;
  percentage: number;
  currentIndex: number;
}

export type UploadProgressCallback = (progress: UploadProgress) => void;

// ============================================================
// API Functions
// ============================================================

/**
 * Initiate a new body scan
 * Returns pre-signed URLs for uploading images directly to S3
 */
export async function initiateScan(
  userHeightCm: number,
  expectedImageCount: number = 150
): Promise<ApiResult<InitiateScanResponse>> {
  return apiRequest<InitiateScanResponse>('/scans/initiate', {
    method: 'POST',
    body: { userHeightCm, expectedImageCount },
    requiresAuth: true,
  });
}

/**
 * Mark scan upload as complete and trigger processing
 */
export async function completeScanUpload(
  scanId: string,
  uploadedCount: number
): Promise<ApiResult<CompleteScanResponse>> {
  return apiRequest<CompleteScanResponse>(`/scans/${scanId}/complete`, {
    method: 'POST',
    body: { uploadedCount },
    requiresAuth: true,
  });
}

/**
 * Get all scans for the current user
 */
export async function getMyScans(): Promise<ApiResult<ScanListResponse>> {
  return apiRequest<ScanListResponse>('/scans/my-scans', {
    method: 'GET',
    requiresAuth: true,
  });
}

/**
 * Get the active (most recent completed) scan
 */
export async function getActiveScan(): Promise<ApiResult<Scan | null>> {
  return apiRequest<Scan | null>('/scans/active', {
    method: 'GET',
    requiresAuth: true,
  });
}

/**
 * Get scan details by ID
 */
export async function getScanById(scanId: string): Promise<ApiResult<Scan>> {
  return apiRequest<Scan>(`/scans/${scanId}`, {
    method: 'GET',
    requiresAuth: true,
  });
}

/**
 * Delete a scan
 */
export async function deleteScan(scanId: string): Promise<ApiResult<void>> {
  return apiRequest<void>(`/scans/${scanId}`, {
    method: 'DELETE',
    requiresAuth: true,
  });
}

// ============================================================
// S3 Upload Functions
// ============================================================

/**
 * Upload a single image to S3 using a pre-signed URL
 */
export async function uploadImageToS3(
  uploadUrl: string,
  imageUri: string,
  signal?: AbortSignal
): Promise<boolean> {
  try {
    // Read the image as a blob
    const response = await fetch(imageUri, { signal });
    const blob = await response.blob();

    // Upload to S3 using the pre-signed URL
    const uploadResponse = await fetch(uploadUrl, {
      method: 'PUT',
      body: blob,
      signal,
      headers: {
        'Content-Type': 'image/jpeg',
      },
    });

    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text().catch(() => 'Unknown error');
      console.error(`S3 upload failed (${uploadResponse.status}): ${errorText}`);
    }

    return uploadResponse.ok;
  } catch (error) {
    console.error('Failed to upload image to S3:', error);
    return false;
  }
}

/**
 * Upload multiple images to S3 with progress tracking
 * @param uploadUrls - Array of { index, key, uploadUrl } from initiateScan
 * @param images - Array of image objects with uri property (from camera)
 * @param onProgress - Callback for progress updates
 * @param concurrency - Number of concurrent uploads (default: 5)
 * @returns Number of successfully uploaded images
 */
export async function uploadImagesToS3(
  uploadUrls: Array<{ index: number; key: string; uploadUrl: string }>,
  images: Array<{ uri: string }>,
  onProgress?: UploadProgressCallback,
  concurrency: number = 5,
  signal?: AbortSignal
): Promise<number> {
  const total = Math.min(uploadUrls.length, images.length);
  let uploaded = 0;
  let failed = 0;
  let nextIndex = 0;

  // Create upload tasks
  const uploadTask = async (index: number): Promise<boolean> => {
    if (index >= total) return true;
    if (signal?.aborted) return false;

    const uploadInfo = uploadUrls[index];
    const image = images[index];

    if (!uploadInfo || !image) return false;

    const success = await uploadImageToS3(uploadInfo.uploadUrl, image.uri, signal);

    if (success) {
      uploaded++;
    } else {
      failed++;
      console.warn(`Failed to upload image ${index}`);
    }

    // Report progress
    if (onProgress) {
      onProgress({
        uploaded,
        total,
        percentage: Math.round((uploaded / total) * 100),
        currentIndex: index,
      });
    }

    return success;
  };

  const worker = async () => {
    while (true) {
      if (signal?.aborted) return;
      const index = nextIndex;
      nextIndex += 1;
      if (index >= total) return;
      await uploadTask(index);
    }
  };

  const workerCount = Math.max(1, Math.min(concurrency, total || 1));
  const workers = Array.from({ length: workerCount }, worker);
  await Promise.allSettled(workers);

  return uploaded;
}

/**
 * Complete scan workflow: initiate, upload images, mark complete
 * This is a convenience function that handles the entire upload flow
 */
export async function performScanUpload(
  userHeightCm: number,
  images: Array<{ uri: string }>,
  onProgress?: UploadProgressCallback,
  signal?: AbortSignal
): Promise<ApiResult<{ scanId: string; uploadedCount: number }>> {
  // Step 1: Initiate the scan
  const initiateResult = await initiateScan(userHeightCm, images.length);

  if (!initiateResult.success || !initiateResult.data) {
    return {
      success: false,
      error: initiateResult.error || { message: 'Failed to initiate scan', statusCode: 0 },
    };
  }

  const { scanId, uploadUrls } = initiateResult.data;

  // Step 2: Upload images to S3
  const uploadedCount = await uploadImagesToS3(
    uploadUrls,
    images,
    onProgress,
    5,
    signal
  );

  if (signal?.aborted) {
    return {
      success: false,
      error: { message: 'Upload cancelled', statusCode: 0 },
    };
  }

  // Check if enough images were uploaded (at least 80%)
  const minRequired = Math.floor(images.length * 0.8);
  if (uploadedCount < minRequired) {
    return {
      success: false,
      error: {
        message: `Only ${uploadedCount} of ${images.length} images uploaded. Please try again.`,
        statusCode: 0,
      },
    };
  }

  // Step 3: Mark upload as complete
  const completeResult = await completeScanUpload(scanId, uploadedCount);

  if (!completeResult.success) {
    return {
      success: false,
      error: completeResult.error || { message: 'Failed to complete scan upload', statusCode: 0 },
    };
  }

  return {
    success: true,
    data: { scanId, uploadedCount },
  };
}

// ============================================================
// Polling for scan completion
// ============================================================

/**
 * Poll for scan completion status
 * @param scanId - The scan ID to check
 * @param intervalMs - Polling interval in milliseconds (default: 5000)
 * @param maxAttempts - Maximum polling attempts (default: 60 = 5 minutes)
 * @param onStatusChange - Callback when status changes
 * @returns Final scan result or error
 */
export async function pollScanStatus(
  scanId: string,
  intervalMs: number = 5000,
  maxAttempts: number = 60,
  onStatusChange?: (scan: Scan) => void,
  signal?: AbortSignal
): Promise<ApiResult<Scan>> {
  let attempts = 0;
  let lastStatus = '';

  while (attempts < maxAttempts) {
    if (signal?.aborted) {
      return {
        success: false,
        error: {
          message: 'Polling cancelled',
          statusCode: 0,
        },
      };
    }
    const result = await getScanById(scanId);

    if (!result.success || !result.data) {
      return result as ApiResult<Scan>;
    }

    const scan = result.data;

    // Notify if status changed
    if (scan.status !== lastStatus) {
      lastStatus = scan.status;
      if (onStatusChange) {
        onStatusChange(scan);
      }
    }

    // Check for terminal states
    if (scan.status === 'completed' || scan.status === 'failed') {
      return { success: true, data: scan };
    }

    // Wait before next poll
    await new Promise(resolve => setTimeout(resolve, intervalMs));
    attempts++;
  }

  return {
    success: false,
    error: {
      message: 'Scan processing timed out. Please check back later.',
      statusCode: 0,
    },
  };
}

// ============================================================
// Export all functions
// ============================================================

export const scanService = {
  initiateScan,
  completeScanUpload,
  getMyScans,
  getActiveScan,
  getScanById,
  deleteScan,
  uploadImageToS3,
  uploadImagesToS3,
  performScanUpload,
  pollScanStatus,
};

export default scanService;
