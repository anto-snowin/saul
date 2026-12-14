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
    };
  }
  return {
    camY: 1.6,
    camZ: 8.2,
    ringTilt: 1.2,
    coreScale: 1.0,
    ringScale: 1.0,
    twist: 0,
  };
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
      duration: 1100,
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
      opacity: 0.14,
    });
    const ico = new THREE.Mesh(icoGeom, icoMat);
    rootGroup.add(ico);

    // Nested inner octahedral vault prism
    const octaGeom = new THREE.OctahedronGeometry(1.18, 0);
    const octaMat = new THREE.MeshBasicMaterial({
      color: 0xf5f7fa,
      wireframe: true,
      transparent: true,
      opacity: 0.18,
    });
    const octa = new THREE.Mesh(octaGeom, octaMat);
    rootGroup.add(octa);

    // Twin orbital calibration rings
    const ringAGeom = new THREE.TorusGeometry(3.35, 0.014, 10, 110);
    const ringAMat = new THREE.MeshBasicMaterial({
      color: 0x64748b,
      transparent: true,
      opacity: 0.24,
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

    // Subtle spatial node particles
    const nodeCount = 72;
    const nodePositions = new Float32Array(nodeCount * 3);
    for (let i = 0; i < nodeCount; i++) {
      const phi = (i * 2.39996) % (Math.PI * 2);
      const radius = 3.2 + (i % 5) * 0.75;
      nodePositions[i * 3] = Math.cos(phi) * radius;
      nodePositions[i * 3 + 1] = ((i % 9) - 4) * 0.68;
      nodePositions[i * 3 + 2] = Math.sin(phi) * radius;
    }
    const pointsGeom = new THREE.BufferGeometry();
    pointsGeom.setAttribute(
      "position",
      new THREE.BufferAttribute(nodePositions, 3),
    );
    const pointsMat = new THREE.PointsMaterial({
      color: 0xb8c2cc,
      size: 0.04,
      transparent: true,
      opacity: 0.35,
    });
    const points = new THREE.Points(pointsGeom, pointsMat);
    rootGroup.add(points);

    let scrollOffset = 0;
    const pointerTarget = { x: 0, y: 0 };

    const onScroll = () => {
      scrollOffset = Math.min(1.5, window.scrollY / 900);
    };
    const onPointerMove = (e: PointerEvent) => {
      pointerTarget.x = (e.clientX / (window.innerWidth || 1) - 0.5) * 0.45;
      pointerTarget.y = (e.clientY / (window.innerHeight || 1) - 0.5) * 0.35;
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

      camera.position.y += (p.camY - scrollOffset * 0.35 - camera.position.y) * 0.08;
      camera.position.z += (p.camZ - camera.position.z) * 0.08;
      camera.lookAt(0, 0, 0);

      rootGroup.rotation.y = p.twist + t * 0.045 + pointerTarget.x + scrollOffset * 0.55;
      rootGroup.rotation.x += (pointerTarget.y * 0.35 - rootGroup.rotation.x) * 0.06;

      ico.scale.setScalar(p.coreScale);
      ico.rotation.y = t * 0.08;
      octa.rotation.y = -t * 0.14;
      octa.rotation.x = t * 0.09;

      ringA.rotation.x = p.ringTilt;
      ringA.rotation.z = t * 0.06;
      ringA.scale.setScalar(p.ringScale);

      ringB.rotation.z = -t * 0.05;
      points.rotation.y = -t * 0.03;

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
      pointsGeom.dispose();
      pointsMat.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-75"
    />
  );
}
