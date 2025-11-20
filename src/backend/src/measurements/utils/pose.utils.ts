import * as tf from '@tensorflow/tfjs-node';
import * as posedetection from '@tensorflow-models/pose-detection';

export interface KeypointMap {
  [key: string]: { x: number; y: number };
}

/**
 * Detect keypoints using TensorFlow.js MoveNet (Node-compatible)
 */
export async function detectPose(buffer: Buffer) {
  // Decode image to Tensor3D
  const imageTensor = tf.node.decodeImage(buffer) as tf.Tensor3D;

  // Create MoveNet detector
  const detector = await posedetection.createDetector(
    posedetection.SupportedModels.MoveNet,
    {
      modelType: posedetection.movenet.modelType.SINGLEPOSE_LIGHTNING, // fast, accurate
    }
  );

  const poses = await detector.estimatePoses(imageTensor);
  return poses[0] ?? null;
}

/**
 * Convert keypoints array to a map for easier access
 */
export function normalizeLandmarks(keypoints: any[]): KeypointMap {
  const map: KeypointMap = {};
  keypoints.forEach((kp) => {
    if (kp.name && kp.x !== undefined && kp.y !== undefined) {
      map[kp.name] = { x: kp.x, y: kp.y };
    }
  });
  return map;
}

/**
 * Euclidean distance between two points
 */
export const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);

/**
 * Compute body measurements from MoveNet landmarks
 */
export function computeMeasurements(lmk: KeypointMap, userHeightCm: number) {
  if (!lmk.nose || !lmk.left_ankle || !lmk.right_ankle)
    throw new Error('Missing required landmarks (nose or ankles)');

  const top = lmk.nose.y;
  const bottom = Math.max(lmk.left_ankle.y, lmk.right_ankle.y);

  const heightPx = bottom - top;
  const scale = userHeightCm / heightPx;

  const shoulderWidth = lmk.left_shoulder && lmk.right_shoulder ? dist(lmk.left_shoulder, lmk.right_shoulder) * scale : 0;
  const chestWidth = shoulderWidth * 0.8;
  const chestCirc = chestWidth * Math.PI * 1.35;

  const hipWidth = lmk.left_hip && lmk.right_hip ? dist(lmk.left_hip, lmk.right_hip) * scale : 0;
  const hipCirc = hipWidth * Math.PI * 1.3;

  const waistWidth = (chestWidth + hipWidth) / 2;
  const waistCirc = waistWidth * Math.PI * 1.25;

  const neckWidth = shoulderWidth * 0.4;
  const neckCirc = neckWidth * Math.PI * 1.25;

  const armLength =
    lmk.left_shoulder && lmk.left_elbow && lmk.left_wrist
      ? (dist(lmk.left_shoulder, lmk.left_elbow) + dist(lmk.left_elbow, lmk.left_wrist)) * scale
      : 0;

  const shirtLength = lmk.left_shoulder && lmk.left_hip ? dist(lmk.left_shoulder, lmk.left_hip) * scale : 0;
  const trouserLength = lmk.left_hip && lmk.left_ankle ? dist(lmk.left_hip, lmk.left_ankle) * scale : 0;

  const thigh = lmk.left_hip && lmk.left_knee ? dist(lmk.left_hip, lmk.left_knee) * scale * 0.75 : 0;
  const thighCirc = hipCirc * 0.55;

  return {
    shoulder_width: Math.round(shoulderWidth),
    chest_width: Math.round(chestWidth),
    chest_circumference: Math.round(chestCirc),
    waist_width: Math.round(waistWidth),
    waist: Math.round(waistCirc),
    hip_width: Math.round(hipWidth),
    hip: Math.round(hipCirc),
    neck_width: Math.round(neckWidth),
    neck: Math.round(neckCirc),
    arm_length: Math.round(armLength),
    shirt_length: Math.round(shirtLength),
    thigh: Math.round(thigh),
    thigh_circumference: Math.round(thighCirc),
    trouser_length: Math.round(trouserLength),
  };
}
