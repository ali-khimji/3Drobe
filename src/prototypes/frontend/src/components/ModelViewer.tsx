import React, { useEffect, useRef, useState } from 'react';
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

interface ModelViewerProps {
  avatarAssetModule?: number;
  suitAssetModule?: number;
  avatarUrl?: string;
  suitUrl?: string;
  height?: number;
  onError?: (error: string) => void;
  onGestureActive?: (active: boolean) => void;
}

const SENSITIVITY = 0.005;
const FRICTION = 0.9;
const AUTO_ROTATE_SPEED = 0.003;
const MAX_PITCH = Math.PI / 3;
const SUIT_VIEW_SCALE = 1;

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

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

async function loadSuitFromSource(uri: string): Promise<THREE.Object3D> {
  if (uri.toLowerCase().includes('.obj')) {
    return loadObjFromUri(uri, 'fitted suit OBJ');
  }
  return loadGltfFromUri(uri, 'fitted suit GLB');
}

type ViewportTransform = {
  scale: number;
  centerOffset: THREE.Vector3;
  liftY: number;
};

function normalizeAvatarToViewport(avatar: THREE.Object3D): ViewportTransform {
  const box = new THREE.Box3().setFromObject(avatar);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z);

  if (!Number.isFinite(maxDim) || maxDim <= 0) {
    throw new Error('Avatar geometry is empty or invalid');
  }

  const scale = 2 / maxDim;
  avatar.scale.setScalar(scale);
  const centerOffset = center.multiplyScalar(scale);
  avatar.position.sub(centerOffset);
  avatar.position.y += 0.8;
  return { scale, centerOffset, liftY: 0.8 };
}

function applyViewportTransform(root: THREE.Object3D, transform: ViewportTransform): void {
  root.scale.multiplyScalar(transform.scale);
  root.position.sub(transform.centerOffset);
  root.position.y += transform.liftY;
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

  useEffect(() => {
    setSceneKey((v) => v + 1);
  }, [avatarAssetModule, suitAssetModule, avatarUrl, suitUrl]);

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
      const avatarUri = avatarUrl || (await resolveAssetUri(avatarAssetModule));
      if (!avatarUri) {
        throw new Error('Missing avatar source (bodyMeshUrl or avatar asset module)');
      }
      const avatar = await loadAvatarFromSource(avatarUri);
      tintMesh(avatar, 0x4aa8ff, 0.72);
      const viewportTransform = normalizeAvatarToViewport(avatar);
      scene.add(avatar);

      let suitLoadError: string | null = null;
      const remoteSuitUri = suitUrl || null;

      if (remoteSuitUri) {
        try {
          const suit = await loadSuitFromSource(remoteSuitUri);
          tintMesh(suit, 0x1e2a38, 0.95);
          applyViewportTransform(suit, viewportTransform);
          suit.scale.multiplyScalar(SUIT_VIEW_SCALE);
          scene.add(suit);
        } catch (err: any) {
          suitLoadError = err?.message || 'Failed to load suit model';
        }
      }

      if (suitLoadError) {
        console.warn('[ModelViewer] Suit overlay unavailable:', suitLoadError);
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
