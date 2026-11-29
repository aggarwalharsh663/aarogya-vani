import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Lazy-loaded Three.js 3D Microphone Orb (Layer 2 Progressive Enhancement)
 * - Single matte clay-like microphone object + one soft key light
 * - No glow, no neon, no particles, no floating blobs
 * - Reacts to status: idle | listening | speaking | urgent
 * - Caps devicePixelRatio at 1.5, pauses on document.hidden, disposes cleanly on unmount
 */
export default function MicOrb3DCanvas({ status = 'idle', voiceLevel = 0.5, onContextLost }) {
  const containerRef = useRef(null);
  const statusRef = useRef(status);
  const voiceLevelRef = useRef(voiceLevel);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    voiceLevelRef.current = voiceLevel;
  }, [voiceLevel]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      onContextLost?.();
      return;
    }

    const width = 164;
    const height = 164;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
    camera.position.set(0, 0.4, 4.2);

    // One soft key light + gentle warm fill
    const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.85);
    keyLight.position.set(-2.2, 3.2, 3.5);
    scene.add(keyLight);

    const ambient = new THREE.AmbientLight(0xf7f3ec, 0.75);
    scene.add(ambient);

    // Single matte clay-like microphone object (capsule head + collar ring + base)
    const micGroup = new THREE.Group();

    const headGeo = new THREE.CapsuleGeometry(0.52, 0.62, 12, 24);
    const headMat = new THREE.MeshStandardMaterial({
      color: 0x0f6e6e,
      roughness: 0.88,
      metalness: 0.04
    });
    const headMesh = new THREE.Mesh(headGeo, headMat);
    headMesh.position.y = 0.28;
    micGroup.add(headMesh);

    const ringGeo = new THREE.TorusGeometry(0.68, 0.075, 12, 32, Math.PI);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x57534e,
      roughness: 0.82,
      metalness: 0.08
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.z = Math.PI;
    ringMesh.position.y = 0.16;
    micGroup.add(ringMesh);

    const stemGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.42, 16);
    const stemMesh = new THREE.Mesh(stemGeo, ringMat);
    stemMesh.position.y = -0.7;
    micGroup.add(stemMesh);

    const baseGeo = new THREE.CylinderGeometry(0.45, 0.5, 0.14, 24);
    const baseMesh = new THREE.Mesh(baseGeo, ringMat);
    baseMesh.position.y = -0.94;
    micGroup.add(baseMesh);

    scene.add(micGroup);

    const COLOR_TEAL = new THREE.Color(0x0f6e6e);
    const COLOR_ACTIVE = new THREE.Color(0x1e6b43);
    const COLOR_URGENT = new THREE.Color(0xb91c1c);

    let rafId = null;
    const clock = new THREE.Clock();

    const renderFrame = () => {
      if (document.hidden) return;
      const t = clock.getElapsedTime();
      const currentStatus = statusRef.current;

      if (currentStatus === 'urgent') {
        headMat.color.lerp(COLOR_URGENT, 0.18);
        // Stop-and-alert sharp oscillation
        micGroup.position.y = 0;
        micGroup.rotation.z = Math.sin(t * 10) * 0.14;
        const s = 1.06 + Math.sin(t * 8) * 0.04;
        micGroup.scale.set(s, s, s);
      } else if (currentStatus === 'listening') {
        headMat.color.lerp(COLOR_ACTIVE, 0.15);
        const levelBoost = (voiceLevelRef.current || 0.5) * 0.08;
        const pulse = 1 + Math.sin(t * 5) * (0.04 + levelBoost);
        micGroup.scale.set(pulse, pulse, pulse);
        micGroup.position.y = Math.sin(t * 2.4) * 0.05;
        micGroup.rotation.z = 0;
      } else if (currentStatus === 'speaking') {
        headMat.color.lerp(COLOR_TEAL, 0.15);
        micGroup.scale.set(1, 1, 1);
        micGroup.rotation.x = Math.sin(t * 2.2) * 0.08;
        micGroup.rotation.z = 0;
        micGroup.position.y = Math.sin(t * 1.8) * 0.04;
      } else {
        // idle / thinking / confirming
        headMat.color.lerp(COLOR_TEAL, 0.15);
        micGroup.scale.set(1, 1, 1);
        micGroup.rotation.x = 0;
        micGroup.rotation.z = 0;
        micGroup.position.y = Math.sin(t * 1.2) * 0.06;
        micGroup.rotation.y = Math.sin(t * 0.6) * 0.15;
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderFrame);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!rafId) {
        clock.getDelta();
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    rafId = requestAnimationFrame(renderFrame);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      if (rafId) cancelAnimationFrame(rafId);
      headGeo.dispose();
      headMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      stemGeo.dispose();
      baseGeo.dispose();
      renderer.dispose();
      if (container) container.innerHTML = '';
    };
  }, [onContextLost]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      style={{ width: '164px', height: '164px', pointerEvents: 'none' }}
    />
  );
}
