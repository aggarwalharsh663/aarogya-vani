import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Lazy-loaded Three.js 3D Microphone Orb (Layer 2 Progressive Enhancement)
 * - Single matte clay-like microphone object + one soft key light
 * - No glow, no neon, no particles, no floating blobs
 * - Reacts to status: idle | listening | speaking | urgent
 * - Caps devicePixelRatio at 1.5, pauses on document.hidden, disposes cleanly on unmount
 */
export default function MicOrb3DCanvas({
  status = 'idle',
  voiceLevel = 0.5,
  heightStyle = 'clamp(240px, 43vh, 344px)',
  onContextLost
}) {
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
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'low-power' });
    } catch {
      onContextLost?.();
      return;
    }

    const handleContextLost = (e) => {
      e.preventDefault();
      onContextLost?.();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

    const width = 280;
    const height = 310;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    renderer.domElement.style.height = heightStyle;
    renderer.domElement.style.width = 'auto';
    renderer.domElement.style.maxWidth = '100%';
    renderer.domElement.style.display = 'block';
    container.replaceChildren();
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 50);
    // Positioned slightly further back so full base + hard shadow disc have clean bottom padding
    camera.position.set(0, 0.04, 4.35);

    // Crisp studio lighting so brighter teal and ink stand read cleanly
    const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.95);
    keyLight.position.set(-2.0, 3.2, 3.8);
    scene.add(keyLight);

    const ambient = new THREE.AmbientLight(0xffffff, 1.1);
    scene.add(ambient);

    const micGroup = new THREE.Group();

    const headGeo = new THREE.CapsuleGeometry(0.54, 0.64, 6, 14);
    const headMat = new THREE.MeshStandardMaterial({
      color: 0x149a95,
      roughness: 0.65,
      metalness: 0.04
    });
    const headMesh = new THREE.Mesh(headGeo, headMat);
    headMesh.position.y = 0.28;
    micGroup.add(headMesh);

    // One hard sticker highlight stripe along front-left of capsule
    const stripeGeo = new THREE.CapsuleGeometry(0.075, 0.5, 4, 8);
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0x9df4ef });
    const stripeMesh = new THREE.Mesh(stripeGeo, stripeMat);
    stripeMesh.position.set(-0.22, 0.34, 0.45);
    stripeMesh.scale.set(0.85, 1, 0.45);
    micGroup.add(stripeMesh);

    // Cradle, stem, and flat base in near-black ink (#13221C)
    const inkMat = new THREE.MeshStandardMaterial({
      color: 0x13221c,
      roughness: 0.55,
      metalness: 0.05
    });

    const ringGeo = new THREE.TorusGeometry(0.7, 0.08, 8, 22, Math.PI);
    const ringMesh = new THREE.Mesh(ringGeo, inkMat);
    ringMesh.rotation.z = Math.PI;
    ringMesh.position.y = 0.16;
    micGroup.add(ringMesh);

    // Rounded end-caps on both cradle arms (tube radius = 0.08)
    const capGeo = new THREE.SphereGeometry(0.08, 10, 10);
    const leftCap = new THREE.Mesh(capGeo, inkMat);
    leftCap.position.set(-0.7, 0.16, 0);
    const rightCap = new THREE.Mesh(capGeo, inkMat);
    rightCap.position.set(0.7, 0.16, 0);
    micGroup.add(leftCap, rightCap);

    const stemGeo = new THREE.CylinderGeometry(0.085, 0.095, 0.44, 10);
    const stemMesh = new THREE.Mesh(stemGeo, inkMat);
    stemMesh.position.y = -0.7;
    micGroup.add(stemMesh);

    const baseGeo = new THREE.CylinderGeometry(0.48, 0.52, 0.14, 16);
    const baseMesh = new THREE.Mesh(baseGeo, inkMat);
    baseMesh.position.y = -0.94;
    micGroup.add(baseMesh);

    // Hard offset floor shadow beneath base (zero blur)
    const shadowGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.04, 18);
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x13221c });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.position.set(0.16, -1.03, -0.14);
    micGroup.add(shadowMesh);

    scene.add(micGroup);

    const COLOR_TEAL = new THREE.Color(0x149a95);
    const COLOR_ACTIVE = new THREE.Color(0xf4c430);
    const COLOR_URGENT = new THREE.Color(0xba381d);

    let rafId = null;
    let lastFrameTime = 0;
    const FRAME_INTERVAL_MS = 33; // ~30 fps cap to keep 4x/6x CPU-throttled phones smooth
    const clock = new THREE.Clock();

    const renderFrame = (now = 0) => {
      if (document.hidden) return;
      rafId = requestAnimationFrame(renderFrame);
      if (now - lastFrameTime < FRAME_INTERVAL_MS) return;
      lastFrameTime = now;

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
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost, false);
      if (rafId) cancelAnimationFrame(rafId);
      headGeo.dispose();
      headMat.dispose();
      stripeGeo.dispose();
      stripeMat.dispose();
      ringGeo.dispose();
      capGeo.dispose();
      inkMat.dispose();
      stemGeo.dispose();
      baseGeo.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      renderer.dispose();
      if (container) container.replaceChildren();
    };
  }, [heightStyle, onContextLost]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      style={{
        width: '100%',
        height: heightStyle,
        margin: '0 auto',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    />
  );
}
