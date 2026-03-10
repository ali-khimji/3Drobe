import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  Text,
  PanResponder,
} from 'react-native';
import { GLView } from 'expo-gl';
import { Renderer } from 'expo-three';
import { Asset } from 'expo-asset';
import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { colors } from '../styles/theme';

interface BodyMeasurements {
  height?: number;
  chest?: number;
  waist?: number;
  hips?: number;
  shoulders?: number;
}

interface ModelViewerProps {
  avatarAssetModule?: number;
  suitAssetModule?: number;
  avatarUrl?: string;
  suitUrl?: string;
  height?: number;
  onError?: (error: string) => void;
  onGestureActive?: (active: boolean) => void;
  measurements?: BodyMeasurements;
}

const SENSITIVITY = 0.005;
const FRICTION = 0.9;
const AUTO_ROTATE_SPEED = 0.003;
const MAX_PITCH = Math.PI / 3;

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

function avg(...vals: Array<number | undefined>): number | undefined {
  const filtered = vals.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (filtered.length === 0) return undefined;
  return filtered.reduce((sum, v) => sum + v, 0) / filtered.length;
}

function findFirstSkinnedMesh(root: THREE.Object3D): THREE.SkinnedMesh | null {
  let found: THREE.SkinnedMesh | null = null;
  root.traverse((child) => {
    if (!found && (child as THREE.SkinnedMesh).isSkinnedMesh) {
      found = child as THREE.SkinnedMesh;
    }
  });
  return found;
}

type ScaleFactors = {
  heightScale: number;
  chestScale: number;
  waistScale: number;
  hipsScale: number;
  shouldersScale: number;
};

const DEFAULT_BODY = {
  height: 175,
  chest: 100,
  waist: 85,
  hips: 100,
  shoulders: 48,
};

const SUIT_EASE_CM = {
  chest: 6,
  waist: 5,
  hips: 6,
  shoulders: 2,
};

function getBodyFitScaleFactors(measurements?: BodyMeasurements): ScaleFactors {
  return {
    heightScale: clamp((measurements?.height ?? DEFAULT_BODY.height) / DEFAULT_BODY.height, 0.85, 1.2),
    chestScale: clamp((measurements?.chest ?? DEFAULT_BODY.chest) / DEFAULT_BODY.chest, 0.85, 1.25),
    waistScale: clamp((measurements?.waist ?? DEFAULT_BODY.waist) / DEFAULT_BODY.waist, 0.85, 1.25),
    hipsScale: clamp((measurements?.hips ?? DEFAULT_BODY.hips) / DEFAULT_BODY.hips, 0.85, 1.25),
    shouldersScale: clamp((measurements?.shoulders ?? DEFAULT_BODY.shoulders) / DEFAULT_BODY.shoulders, 0.85, 1.2),
  };
}

function getSuitEaseScaleFactors(measurements?: BodyMeasurements): ScaleFactors {
  const chest = measurements?.chest ?? DEFAULT_BODY.chest;
  const waist = measurements?.waist ?? DEFAULT_BODY.waist;
  const hips = measurements?.hips ?? DEFAULT_BODY.hips;
  const shoulders = measurements?.shoulders ?? DEFAULT_BODY.shoulders;

  return {
    heightScale: 1,
    chestScale: clamp((chest + SUIT_EASE_CM.chest) / chest, 1, 1.12),
    waistScale: clamp((waist + SUIT_EASE_CM.waist) / waist, 1, 1.14),
    hipsScale: clamp((hips + SUIT_EASE_CM.hips) / hips, 1, 1.12),
    shouldersScale: clamp((shoulders + SUIT_EASE_CM.shoulders) / shoulders, 1, 1.1),
  };
}

function applyWarpWithScaleFactors(root: THREE.Object3D, scales: ScaleFactors): void {
  const {
    heightScale,
    chestScale,
    waistScale,
    hipsScale,
    shouldersScale,
  } = scales;

  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry || !(mesh.geometry as THREE.BufferGeometry).attributes?.position) {
      return;
    }

    const geometry = mesh.geometry as THREE.BufferGeometry;
    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    if (!box) return;

    const position = geometry.attributes.position as THREE.BufferAttribute;
    const minY = box.min.y;
    const maxY = box.max.y;
    const minX = box.min.x;
    const maxX = box.max.x;
    const minZ = box.min.z;
    const maxZ = box.max.z;
    const centerX = (minX + maxX) * 0.5;
    const centerZ = (minZ + maxZ) * 0.5;
    const heightRange = Math.max(maxY - minY, 1e-5);

    for (let i = 0; i < position.count; i += 1) {
      const x = position.getX(i);
      const y = position.getY(i);
      const z = position.getZ(i);
      const yNorm = clamp((y - minY) / heightRange, 0, 1);

      let girthScale = hipsScale;
      if (yNorm > 0.76) {
        girthScale = avg(chestScale, shouldersScale) ?? chestScale;
      } else if (yNorm > 0.58) {
        girthScale = waistScale;
      } else if (yNorm > 0.43) {
        girthScale = hipsScale;
      }

      const warpedX = centerX + (x - centerX) * girthScale;
      const warpedY = minY + (y - minY) * heightScale;
      const warpedZ = centerZ + (z - centerZ) * girthScale;

      position.setXYZ(i, warpedX, warpedY, warpedZ);
    }

    position.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
  });
}

function applyBodyMeasurementWarp(root: THREE.Object3D, measurements?: BodyMeasurements): void {
  applyWarpWithScaleFactors(root, getBodyFitScaleFactors(measurements));
}

function applySuitEaseWarp(root: THREE.Object3D, measurements?: BodyMeasurements): void {
  applyWarpWithScaleFactors(root, getSuitEaseScaleFactors(measurements));
}

function alignSuitToAvatar(avatar: THREE.Object3D, suit: THREE.Object3D): void {
  const avatarBox = new THREE.Box3().setFromObject(avatar);
  const suitBox = new THREE.Box3().setFromObject(suit);

  const avatarSize = avatarBox.getSize(new THREE.Vector3());
  const suitSize = suitBox.getSize(new THREE.Vector3());

  if (avatarSize.length() === 0 || suitSize.length() === 0) return;

  const fitScaleX = avatarSize.x / Math.max(suitSize.x, 1e-5);
  const fitScaleY = avatarSize.y / Math.max(suitSize.y, 1e-5);
  const fitScaleZ = avatarSize.z / Math.max(suitSize.z, 1e-5);

  const fitScale = new THREE.Vector3(fitScaleX, fitScaleY, fitScaleZ).multiplyScalar(0.98);
  suit.scale.multiply(fitScale);

  const updatedSuitBox = new THREE.Box3().setFromObject(suit);
  const updatedSuitCenter = updatedSuitBox.getCenter(new THREE.Vector3());
  const avatarCenter = avatarBox.getCenter(new THREE.Vector3());

  suit.position.add(avatarCenter.sub(updatedSuitCenter));
}

function tryAttachSuitToAvatarSkeleton(avatar: THREE.Object3D, suit: THREE.Object3D): boolean {
  const avatarSkinned = findFirstSkinnedMesh(avatar);
  if (!avatarSkinned || !avatarSkinned.skeleton) {
    return false;
  }

  const avatarBonesByName = new Map<string, THREE.Bone>();
  avatarSkinned.skeleton.bones.forEach((bone) => {
    if (bone.name) avatarBonesByName.set(bone.name, bone);
  });

  let reboundAny = false;
  suit.traverse((child) => {
    const suitSkinned = child as THREE.SkinnedMesh;
    if (!suitSkinned.isSkinnedMesh || !suitSkinned.skeleton) return;

    let matched = 0;
    const remappedBones = suitSkinned.skeleton.bones.map((bone) => {
      if (bone.name && avatarBonesByName.has(bone.name)) {
        matched += 1;
        return avatarBonesByName.get(bone.name) as THREE.Bone;
      }
      return bone;
    });

    if (matched > 0) {
      const remappedSkeleton = new THREE.Skeleton(
        remappedBones,
        suitSkinned.skeleton.boneInverses,
      );
      suitSkinned.bind(remappedSkeleton, suitSkinned.bindMatrix);
      reboundAny = true;
    }
  });

  return reboundAny;
}

async function resolveAssetUri(assetModule?: number): Promise<string | null> {
  if (typeof assetModule !== 'number') {
    return null;
  }
  const asset = Asset.fromModule(assetModule);
  if (!asset.localUri) {
    await asset.downloadAsync();
  }
  const uri = asset.localUri || asset.uri;
  if (!uri) {
    throw new Error('Failed to resolve model asset URI');
  }
  return uri;
}

async function loadGltfFromUri(uri: string, label: string): Promise<THREE.Object3D> {
  const response = await fetch(uri);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${label}: ${response.status}`);
  }
  const arrayBuffer = await response.arrayBuffer();

  const loader = new GLTFLoader();
  return new Promise((resolve, reject) => {
    loader.parse(
      arrayBuffer,
      '',
      (gltf) => resolve(gltf.scene),
      (error) => reject(error),
    );
  });
}

async function loadObjFromUri(uri: string, label: string): Promise<THREE.Object3D> {
  const response = await fetch(uri);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${label}: ${response.status}`);
  }
  const objText = await response.text();
  const loader = new OBJLoader();
  return loader.parse(objText);
}

async function loadAvatarFromSource(uri: string): Promise<THREE.Object3D> {
  // Scanner pipeline currently emits OBJ body meshes; support OBJ and GLB for migration.
  if (uri.toLowerCase().includes('.obj')) {
    return loadObjFromUri(uri, 'body mesh OBJ');
  }
  return loadGltfFromUri(uri, 'avatar GLB');
}

function normalizeAvatarToViewport(avatar: THREE.Object3D): void {
  const box = new THREE.Box3().setFromObject(avatar);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z);

  if (!Number.isFinite(maxDim) || maxDim <= 0) {
    throw new Error('Avatar geometry is empty or invalid');
  }

  const scale = 2 / maxDim;
  avatar.scale.setScalar(scale);
  avatar.position.sub(center.multiplyScalar(scale));
  avatar.position.y += 0.8;
}

function tintMesh(root: THREE.Object3D, color: number, opacity = 1): void {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;

    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.65,
      metalness: 0.08,
      transparent: opacity < 1,
      opacity,
      side: THREE.DoubleSide,
    });
  });
}

export default function ModelViewer({
  avatarAssetModule,
  suitAssetModule,
  avatarUrl,
  suitUrl,
  height = 400,
  onError,
  onGestureActive,
  measurements,
}: ModelViewerProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sceneKey, setSceneKey] = useState(0);
  const rotationRef = useRef({ x: 0, y: 0 });
  const velocityRef = useRef({ x: 0, y: 0 });
  const lastTouchRef = useRef({ x: 0, y: 0 });
  const touchingRef = useRef(false);

  const gestureCallbackRef = useRef(onGestureActive);
  gestureCallbackRef.current = onGestureActive;

  const measurementSignature = useMemo(
    () => JSON.stringify(measurements || {}),
    [measurements],
  );

  useEffect(() => {
    setSceneKey((v) => v + 1);
  }, [avatarAssetModule, suitAssetModule, avatarUrl, suitUrl, measurementSignature]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (_, gestureState) => {
        touchingRef.current = true;
        velocityRef.current = { x: 0, y: 0 };
        lastTouchRef.current = { x: gestureState.x0, y: gestureState.y0 };
        gestureCallbackRef.current?.(true);
      },
      onPanResponderMove: (_, gestureState) => {
        const deltaX = gestureState.moveX - lastTouchRef.current.x;
        const deltaY = gestureState.moveY - lastTouchRef.current.y;

        rotationRef.current.y += deltaX * SENSITIVITY;
        rotationRef.current.x = clamp(
          rotationRef.current.x + deltaY * SENSITIVITY,
          -MAX_PITCH,
          MAX_PITCH,
        );

        velocityRef.current = { x: deltaY * SENSITIVITY, y: deltaX * SENSITIVITY };
        lastTouchRef.current = { x: gestureState.moveX, y: gestureState.moveY };
      },
      onPanResponderRelease: () => {
        touchingRef.current = false;
        gestureCallbackRef.current?.(false);
      },
      onPanResponderTerminate: () => {
        touchingRef.current = false;
        gestureCallbackRef.current?.(false);
      },
    }),
  ).current;

  const onContextCreate = async (gl: any) => {
    setLoading(true);
    setError(null);

    const renderer = new Renderer({ gl });
    renderer.setSize(gl.drawingBufferWidth, gl.drawingBufferHeight);
    renderer.setClearColor(0x0b1623, 1);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      45,
      gl.drawingBufferWidth / gl.drawingBufferHeight,
      0.1,
      1000,
    );
    camera.position.set(0, 1, 3);
    camera.lookAt(0, 0.8, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.6));

    const keyLight = new THREE.DirectionalLight(0xffffff, 0.8);
    keyLight.position.set(2, 3, 2);
    scene.add(keyLight);

    const backLight = new THREE.DirectionalLight(0xffffff, 0.3);
    backLight.position.set(-2, 1, -2);
    scene.add(backLight);

    try {
      // Prefer runtime-generated body mesh URL; fall back to bundled avatar asset.
      const usingGeneratedBody = Boolean(avatarUrl);
      const avatarUri = avatarUrl || (await resolveAssetUri(avatarAssetModule));
      if (!avatarUri) {
        throw new Error('Missing avatar source (bodyMeshUrl or avatar asset module)');
      }
      const avatar = await loadAvatarFromSource(avatarUri);
      // Only apply measurement morphing for the local avatar template fallback.
      if (!usingGeneratedBody) {
        applyBodyMeasurementWarp(avatar, measurements);
      }
      tintMesh(avatar, 0x4aa8ff, 0.72);
      normalizeAvatarToViewport(avatar);
      scene.add(avatar);

      // Prefer fitted suit from backend; fall back to bundled suit template.
      const usingGeneratedSuit = Boolean(suitUrl);
      const suitUri = suitUrl || (await resolveAssetUri(suitAssetModule));
      if (!suitUri) {
        throw new Error('Missing suit source (fittedSuitUrl or suit asset module)');
      }
      const suit = await loadGltfFromUri(suitUri, 'Suit_Slim.glb');
      tintMesh(suit, 0x1e2a38, 0.95);
      alignSuitToAvatar(avatar, suit);
      // When no fitted suit artifact is available, apply local ease-only fallback.
      if (!usingGeneratedSuit) {
        applySuitEaseWarp(suit, measurements);
      }
      scene.add(suit);

      const suitHasSkeleton = !!findFirstSkinnedMesh(suit);
      const boundToAvatar = tryAttachSuitToAvatarSkeleton(avatar, suit);
      if (suitHasSkeleton && !boundToAvatar) {
        console.warn(
          '[ModelViewer] Suit includes skinning but avatar skeleton is unavailable or incompatible. Using static fit only.',
        );
      }
      if (!suitHasSkeleton) {
        console.warn(
          '[ModelViewer] Suit_Slim.glb has no skeleton/morph targets, so skinning-based deformation is not possible. Applying measurement-based geometric warp fallback.',
        );
      }

      setLoading(false);

      const render = () => {
        requestAnimationFrame(render);

        if (!touchingRef.current) {
          const vx = velocityRef.current.x;
          const vy = velocityRef.current.y;

          if (Math.abs(vx) > 0.0002 || Math.abs(vy) > 0.0002) {
            rotationRef.current.x = clamp(
              rotationRef.current.x + vx,
              -MAX_PITCH,
              MAX_PITCH,
            );
            rotationRef.current.y += vy;
            velocityRef.current.x *= FRICTION;
            velocityRef.current.y *= FRICTION;
          } else {
            velocityRef.current = { x: 0, y: 0 };
            rotationRef.current.y += AUTO_ROTATE_SPEED;
          }
        }

        scene.rotation.y = rotationRef.current.y;
        scene.rotation.x = rotationRef.current.x;
        renderer.render(scene, camera);
        gl.endFrameEXP();
      };

      render();
    } catch (err: any) {
      const msg = err?.message || 'Failed to load 3D model';
      setError(msg);
      setLoading(false);
      if (onError) onError(msg);
    }
  };

  return (
    <View style={[styles.container, { height }]}>
      <GLView key={sceneKey} style={styles.glView} onContextCreate={onContextCreate} />
      <View style={styles.touchOverlay} {...panResponder.panHandlers} />
      {loading && (
        <View style={styles.overlay}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading 3D model...</Text>
        </View>
      )}
      {error && (
        <View style={styles.overlay}>
          <Text style={styles.errorText}>Could not load model</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#0b1623',
  },
  glView: {
    flex: 1,
  },
  touchOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(11,22,35,0.8)',
  },
  loadingText: {
    color: '#fff',
    marginTop: 10,
  },
  errorText: {
    color: colors.error,
  },
});
