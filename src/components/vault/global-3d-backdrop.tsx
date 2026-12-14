"use client";

import React, { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import * as THREE from "three";
import { animate } from "animejs";

interface Route3DPose {
  camY: number;
  camZ: number;
  ringTilt: number;
  coreScale: number;
  ringScale: number;
  twist: number;
  particleSpread: number;
}

function getPoseForRoute(pathname: string): Route3DPose {
  if (pathname.startsWith("/investor")) {
    return {
      camY: 2.1,
      camZ: 7.4,
      ringTilt: 1.05,
      coreScale: 1.08,
      ringScale: 1.06,
      twist: 0.7,
      particleSpread: 1.08,
    };
  }
  if (pathname.startsWith("/startup")) {
    return {
      camY: 1.5,
      camZ: 7.8,
      ringTilt: 1.35,
      coreScale: 0.96,
      ringScale: 1.12,
      twist: 1.4,
      particleSpread: 1.14,
    };
  }
  if (pathname.startsWith("/evaluator")) {
    return {
      camY: 2.4,
      camZ: 8.0,
      ringTilt: 0.85,
      coreScale: 1.04,
      ringScale: 0.98,
      twist: 2.1,
      particleSpread: 1.02,
    };
  }
  if (pathname.startsWith("/admin")) {
    return {
      camY: 1.9,
      camZ: 8.4,
      ringTilt: 1.48,
      coreScale: 1.12,
      ringScale: 1.02,
      twist: 2.8,
      particleSpread: 1.1,
    };
  }
  if (pathname.startsWith("/login") || pathname.startsWith("/register")) {
    return {
      camY: 1.4,
      camZ: 6.9,
      ringTilt: 1.15,
      coreScale: 1.14,
      ringScale: 0.94,
      twist: 0.35,
      particleSpread: 0.96,
    };
  }
  return {
    camY: 1.6,
    camZ: 8.2,
    ringTilt: 1.2,
    coreScale: 1.0,
    ringScale: 1.0,
    twist: 0,
    particleSpread: 1.0,
  };
}

function createSoftParticleTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2,
  );
  grad.addColorStop(0, "rgba(245, 247, 250, 1)");
  grad.addColorStop(0.28, "rgba(184, 194, 204, 0.72)");
  grad.addColorStop(0.62, "rgba(100, 116, 139, 0.22)");
  grad.addColorStop(1, "rgba(11, 20, 38, 0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function Global3DBackdrop() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pathname = usePathname() || "/";
  const poseRef = useRef<Route3DPose>(getPoseForRoute(pathname));

  useEffect(() => {
    const targetPose = getPoseForRoute(pathname);
    const anim = animate(poseRef.current, {
      camY: targetPose.camY,
      camZ: targetPose.camZ,
      ringTilt: targetPose.ringTilt,
      coreScale: targetPose.coreScale,
      ringScale: targetPose.ringScale,
      twist: targetPose.twist,
      particleSpread: [
        targetPose.particleSpread * 1.18,
        targetPose.particleSpread,
      ],
      duration: 1150,
      ease: "outExpo",
    });

    return () => {
      anim.revert();
    };
  }, [pathname]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      });
    } catch {
      return;
    }

    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(w, h);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 100);
    camera.position.set(0, poseRef.current.camY, poseRef.current.camZ);

    const rootGroup = new THREE.Group();
    rootGroup.position.set(1.6, -0.1, 0);
    scene.add(rootGroup);

    // Subtle corporate platinum geodesic polyhedron
    const icoGeom = new THREE.IcosahedronGeometry(2.35, 1);
    const icoMat = new THREE.MeshBasicMaterial({
      color: 0xb8c2cc,
      wireframe: true,
      transparent: true,
      opacity: 0.13,
    });
    const ico = new THREE.Mesh(icoGeom, icoMat);
    rootGroup.add(ico);

    // Nested inner octahedral vault prism
    const octaGeom = new THREE.OctahedronGeometry(1.18, 0);
    const octaMat = new THREE.MeshBasicMaterial({
      color: 0xf5f7fa,
      wireframe: true,
      transparent: true,
      opacity: 0.16,
    });
    const octa = new THREE.Mesh(octaGeom, octaMat);
    rootGroup.add(octa);

    // Twin orbital calibration rings
    const ringAGeom = new THREE.TorusGeometry(3.35, 0.014, 10, 110);
    const ringAMat = new THREE.MeshBasicMaterial({
      color: 0x64748b,
      transparent: true,
      opacity: 0.22,
    });
    const ringA = new THREE.Mesh(ringAGeom, ringAMat);
    rootGroup.add(ringA);

    const ringBGeom = new THREE.TorusGeometry(4.15, 0.01, 8, 120);
    const ringBMat = new THREE.MeshBasicMaterial({
      color: 0xb8c2cc,
      transparent: true,
      opacity: 0.14,
    });
    const ringB = new THREE.Mesh(ringBGeom, ringBMat);
    ringB.rotation.y = Math.PI / 3;
    rootGroup.add(ringB);

    // Dual-layer Smooth Bokeh & Starlight Particle System
    const softTexture = createSoftParticleTexture();

    const nearCount = 190;
    const nearBase = new Float32Array(nearCount * 3);
    const nearPositions = new Float32Array(nearCount * 3);
    const nearPhases = new Float32Array(nearCount);

    for (let i = 0; i < nearCount; i++) {
      const angle = (i * 2.39996) % (Math.PI * 2);
      const radius = 2.6 + (i % 7) * 0.92;
      const x = Math.cos(angle) * radius;
      const y = ((i % 13) - 6) * 0.65;
      const z = Math.sin(angle) * radius;
      nearBase[i * 3] = x;
      nearBase[i * 3 + 1] = y;
      nearBase[i * 3 + 2] = z;
      nearPositions[i * 3] = x;
      nearPositions[i * 3 + 1] = y;
      nearPositions[i * 3 + 2] = z;
      nearPhases[i] = i * 0.37;
    }

    const nearGeom = new THREE.BufferGeometry();
    const nearAttr = new THREE.BufferAttribute(nearPositions, 3);
    nearAttr.setUsage(THREE.DynamicDrawUsage);
    nearGeom.setAttribute("position", nearAttr);

    const nearMat = new THREE.PointsMaterial({
      color: 0xf5f7fa,
      map: softTexture ?? undefined,
      size: softTexture ? 0.19 : 0.055,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const nearParticles = new THREE.Points(nearGeom, nearMat);
    scene.add(nearParticles);

    const farCount = 150;
    const farPositions = new Float32Array(farCount * 3);
    for (let i = 0; i < farCount; i++) {
      const theta = (i * 1.913) % (Math.PI * 2);
      const r = 6.5 + (i % 9) * 0.85;
      farPositions[i * 3] = Math.cos(theta) * r;
      farPositions[i * 3 + 1] = ((i % 15) - 7) * 0.95;
      farPositions[i * 3 + 2] = Math.sin(theta) * r - 2.0;
    }
    const farGeom = new THREE.BufferGeometry();
    farGeom.setAttribute(
      "position",
      new THREE.BufferAttribute(farPositions, 3),
    );
    const farMat = new THREE.PointsMaterial({
      color: 0x64748b,
      map: softTexture ?? undefined,
      size: softTexture ? 0.11 : 0.035,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const farParticles = new THREE.Points(farGeom, farMat);
    scene.add(farParticles);

    let scrollOffset = 0;
    let lastScrollY = window.scrollY;
    let scrollVelocity = 0;
    const pointerTarget = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };

    const onScroll = () => {
      const currentY = window.scrollY;
      scrollVelocity = Math.min(0.6, Math.abs(currentY - lastScrollY) * 0.004);
      lastScrollY = currentY;
      scrollOffset = Math.min(1.5, currentY / 900);
    };
    const onPointerMove = (e: PointerEvent) => {
      pointerTarget.x = (e.clientX / (window.innerWidth || 1) - 0.5) * 0.55;
      pointerTarget.y = (e.clientY / (window.innerHeight || 1) - 0.5) * 0.42;
    };
    const onResize = () => {
      const nw = window.innerWidth || 1280;
      const nh = window.innerHeight || 720;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("resize", onResize);

    let animId = 0;
    const clock = new THREE.Clock();

    const loop = () => {
      animId = requestAnimationFrame(loop);
      if (document.hidden) return;

      const t = clock.getElapsedTime();
      const p = poseRef.current;

      scrollVelocity *= 0.92;
      pointerSmooth.x += (pointerTarget.x - pointerSmooth.x) * 0.06;
      pointerSmooth.y += (pointerTarget.y - pointerSmooth.y) * 0.06;

      camera.position.y +=
        (p.camY - scrollOffset * 0.35 - camera.position.y) * 0.08;
      camera.position.z += (p.camZ - camera.position.z) * 0.08;
      camera.lookAt(0, 0, 0);

      rootGroup.rotation.y =
        p.twist + t * 0.045 + pointerSmooth.x + scrollOffset * 0.55;
      rootGroup.rotation.x +=
        (pointerSmooth.y * 0.35 - rootGroup.rotation.x) * 0.06;

      ico.scale.setScalar(p.coreScale);
      ico.rotation.y = t * 0.08;
      octa.rotation.y = -t * 0.14;
      octa.rotation.x = t * 0.09;

      ringA.rotation.x = p.ringTilt;
      ringA.rotation.z = t * 0.06;
      ringA.scale.setScalar(p.ringScale);

      ringB.rotation.z = -t * 0.05;

      // Smooth organic harmonic particle drift + pointer parallax
      const arr = nearAttr.array as Float32Array;
      const spread = p.particleSpread;
      for (let i = 0; i < nearCount; i++) {
        const phase = nearPhases[i] ?? 0;
        const bx = nearBase[i * 3] ?? 0;
        const by = nearBase[i * 3 + 1] ?? 0;
        const bz = nearBase[i * 3 + 2] ?? 0;
        const drift = t * (0.38 + scrollVelocity) + phase;

        arr[i * 3] = bx * spread + Math.sin(drift * 0.65) * 0.18 + pointerSmooth.x * 0.85;
        arr[i * 3 + 1] = by + Math.cos(drift * 0.55) * 0.24 - scrollOffset * 0.25;
        arr[i * 3 + 2] = bz * spread + Math.sin(drift * 0.45) * 0.16;
      }
      nearAttr.needsUpdate = true;

      nearParticles.rotation.y = t * 0.025 + pointerSmooth.x * 0.3;
      farParticles.rotation.y = -t * 0.015 - pointerSmooth.x * 0.15;
      farParticles.rotation.x = pointerSmooth.y * 0.12;

      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      icoGeom.dispose();
      icoMat.dispose();
      octaGeom.dispose();
      octaMat.dispose();
      ringAGeom.dispose();
      ringAMat.dispose();
      ringBGeom.dispose();
      ringBMat.dispose();
      nearGeom.dispose();
      nearMat.dispose();
      farGeom.dispose();
      farMat.dispose();
      softTexture?.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-85"
    />
  );
}
