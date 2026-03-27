import React, { useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  Text,
  PanResponder,
} from 'react-native';
import { GLView } from 'expo-gl';
import { Renderer } from 'expo-three';
import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { colors } from '../styles/theme';

interface ModelViewerProps {
  meshUrl: string;
  height?: number;
  onError?: (error: string) => void;
  /** Called with true when the user starts dragging, false when they stop.
   *  Use this to disable parent ScrollView scrolling during model rotation. */
  onGestureActive?: (active: boolean) => void;
}

// Rotation speed per pixel dragged
const SENSITIVITY = 0.005;
// Momentum decay — model coasts briefly after a flick then stops
const FRICTION = 0.90;
// Gentle idle spin so the model feels alive
const AUTO_ROTATE_SPEED = 0.003;
// Prevent the model from flipping upside-down (±60°)
const MAX_PITCH = Math.PI / 3;

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

export default function ModelViewer({
  meshUrl,
  height = 400,
  onError,
  onGestureActive,
}: ModelViewerProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const rotationRef = useRef({ x: 0, y: 0 });
  const velocityRef = useRef({ x: 0, y: 0 });
  const lastTouchRef = useRef({ x: 0, y: 0 });
  const touchingRef = useRef(false);

  // Keep a stable ref so the PanResponder closure can call the latest callback
  const gestureCallbackRef = useRef(onGestureActive);
  gestureCallbackRef.current = onGestureActive;

  const panResponder = useRef(
    PanResponder.create({
      // Capture phase — intercept before ScrollView can claim the gesture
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

        // Store velocity so we can coast on release
        velocityRef.current = { x: deltaY * SENSITIVITY, y: deltaX * SENSITIVITY };

        lastTouchRef.current = {
          x: gestureState.moveX,
          y: gestureState.moveY,
        };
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
    const renderer = new Renderer({ gl });
    renderer.setSize(gl.drawingBufferWidth, gl.drawingBufferHeight);
    renderer.setClearColor(0x0b1623, 1); // matches backgroundDark

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      45,
      gl.drawingBufferWidth / gl.drawingBufferHeight,
      0.1,
      1000,
    );
    camera.position.set(0, 1, 3);
    camera.lookAt(0, 0.8, 0);

    // Three-point lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(2, 3, 2);
    scene.add(directionalLight);

    const backLight = new THREE.DirectionalLight(0xffffff, 0.3);
    backLight.position.set(-2, 1, -2);
    scene.add(backLight);

    try {
      // Fetch OBJ from pre-signed S3 URL
      const response = await fetch(meshUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch mesh: ${response.status}`);
      }
      const objText = await response.text();

      const loader = new OBJLoader();
      const obj = loader.parse(objText);

      let meshCount = 0;
      obj.traverse((child: any) => {
        if (child.isMesh) {
          meshCount += 1;
        }
      });

      if (meshCount === 0) {
        throw new Error('Model file contains no renderable mesh data');
      }

      // Center and scale the model to fit viewport
      const box = new THREE.Box3().setFromObject(obj);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z);
      if (!Number.isFinite(maxDim) || maxDim <= 0) {
        throw new Error('Model geometry is empty or invalid');
      }
      const scale = 2 / maxDim;

      obj.scale.setScalar(scale);
      obj.position.sub(center.multiplyScalar(scale));
      obj.position.y += 0.8;

      // Apply material matching the app's blue accent
      obj.traverse((child: any) => {
        if (child.isMesh) {
          child.material = new THREE.MeshStandardMaterial({
            color: 0x4aa8ff,
            roughness: 0.7,
            metalness: 0.1,
          });
        }
      });

      scene.add(obj);
      setLoading(false);

      // Render loop — auto-rotate when idle, coast with momentum after drag
      const render = () => {
        requestAnimationFrame(render);

        if (!touchingRef.current) {
          const vx = velocityRef.current.x;
          const vy = velocityRef.current.y;

          if (Math.abs(vx) > 0.0002 || Math.abs(vy) > 0.0002) {
            // Momentum phase: coast to a stop
            rotationRef.current.x = clamp(
              rotationRef.current.x + vx,
              -MAX_PITCH,
              MAX_PITCH,
            );
            rotationRef.current.y += vy;
            velocityRef.current.x *= FRICTION;
            velocityRef.current.y *= FRICTION;
          } else {
            // Idle: gentle auto-spin
            velocityRef.current = { x: 0, y: 0 };
            rotationRef.current.y += AUTO_ROTATE_SPEED;
          }
        }

        obj.rotation.y = rotationRef.current.y;
        obj.rotation.x = rotationRef.current.x;
        renderer.render(scene, camera);
        gl.endFrameEXP();
      };
      render();
    } catch (err: any) {
      const msg = err.message || 'Failed to load 3D model';
      setError(msg);
      setLoading(false);
      if (onError) onError(msg);
    }
  };

  return (
    <View style={[styles.container, { height }]}>
      <GLView style={styles.glView} onContextCreate={onContextCreate} />
      {/* Transparent overlay captures touch for rotation without interfering with GLView */}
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
