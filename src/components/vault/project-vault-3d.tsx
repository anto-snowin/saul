"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { StartupProject } from "@/types/saul";
import { formatINR } from "@/lib/utils";

export function ProjectVault3D({ project }: { project: StartupProject }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglReady, setWebglReady] = useState(true);

  const v = project.vault;
  const target = Math.max(project.fundingTarget, 1);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      Promise.resolve().then(() => setWebglReady(false));
      return;
    }

    const w = container.clientWidth || 460;
    const h = container.clientHeight || 320;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 80);
    camera.position.set(4.2, 2.3, 4.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed = v.isPaused ? 0.15 : 0.7;

    scene.add(new THREE.AmbientLight(0xdbeafe, 0.75));
    const keyLight = new THREE.DirectionalLight(
      v.isPaused ? 0xf43f5e : 0x10b981,
      2.2,
    );
    keyLight.position.set(5, 7, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.5);
    rimLight.position.set(-5, 2, -4);
    scene.add(rimLight);

    const group = new THREE.Group();
    scene.add(group);

    // Outer hexagonal containment glass
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(1.42, 1.42, 2.6, 8, 1, true),
      new THREE.MeshPhysicalMaterial({
        color: v.isPaused ? 0x260912 : 0x071b22,
        roughness: 0.14,
        metalness: 0.08,
        transmission: 0.55,
        transparent: true,
        opacity: 0.42,
        clearcoat: 1.0,
        side: THREE.DoubleSide,
      }),
    );
    group.add(shell);

    const shellWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.CylinderGeometry(1.45, 1.45, 2.62, 8)),
      new THREE.LineBasicMaterial({
        color: v.isPaused ? 0xf43f5e : 0x10b981,
        transparent: true,
        opacity: 0.35,
      }),
    );
    group.add(shellWire);

    // Dynamic proportional capital discs stacked inside the chamber
    const slices = [
      {
        label: "Available Initial",
        value: v.availableVaultBalance,
        color: 0x10b981,
        emissive: 0x059669,
      },
      {
        label: "Reserved Milestone",
        value: v.reservedMilestoneCapital,
        color: 0x38bdf8,
        emissive: 0x0284c7,
      },
      {
        label: "Disbursed",
        value: v.disbursedInitialFinancing + v.disbursedMilestoneCapital,
        color: 0xa3e635,
        emissive: 0x4d7c0f,
      },
      {
        label: "Refunded",
        value: v.refundedCapital,
        color: 0xf59e0b,
        emissive: 0xb45309,
      },
    ].filter((s) => s.value > 0);

    const maxColumnH = 2.15;
    let cursorY = -maxColumnH / 2;
    const animatedSlices: THREE.Mesh[] = [];

    slices.forEach((slice) => {
      const ratio = Math.max(0.06, slice.value / target);
      const hSlice = ratio * maxColumnH;
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(1.06, 1.06, hSlice * 0.88, 8),
        new THREE.MeshStandardMaterial({
          color: slice.color,
          emissive: slice.emissive,
          emissiveIntensity: 0.72,
          metalness: 0.4,
          roughness: 0.25,
          transparent: true,
          opacity: 0.92,
        }),
      );
      mesh.position.y = cursorY + hSlice / 2;
      cursorY += hSlice;
      group.add(mesh);
      animatedSlices.push(mesh);
    });

    // Security / Pause Gimbal Ring
    const lockRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.88, 0.032, 16, 90),
      new THREE.MeshStandardMaterial({
        color: v.isPaused ? 0xf43f5e : 0x38bdf8,
        emissive: v.isPaused ? 0xe11d48 : 0x0284c7,
        emissiveIntensity: v.isPaused ? 1.1 : 0.45,
        metalness: 0.82,
        roughness: 0.22,
      }),
    );
    lockRing.rotation.x = Math.PI / 3;
    group.add(lockRing);

    const handleResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 460;
      const nh = container.clientHeight || 320;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener("resize", handleResize);

    let animId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      lockRing.rotation.z = t * (v.isPaused ? 0.08 : 0.35);
      lockRing.rotation.y = Math.sin(t * 0.4) * 0.3;
      animatedSlices.forEach((m, i) => {
        m.rotation.y = t * 0.16 * (i % 2 === 0 ? 1 : -1);
      });
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      controls.dispose();
      renderer.dispose();
    };
  }, [
    v.availableVaultBalance,
    v.reservedMilestoneCapital,
    v.disbursedInitialFinancing,
    v.disbursedMilestoneCapital,
    v.refundedCapital,
    v.isPaused,
    target,
  ]);

  return (
    <div className="relative">
      <div className="h-[290px] sm:h-[320px] w-full relative">
        <div
          className="pointer-events-none absolute inset-0 rounded-full opacity-50 blur-3xl"
          style={{
            background: v.isPaused
              ? "radial-gradient(circle, rgba(244,63,94,0.18) 0%, transparent 70%)"
              : "radial-gradient(circle, rgba(16,185,129,0.18) 0%, transparent 70%)",
          }}
        />
        {webglReady ? (
          <div
            ref={containerRef}
            className="h-full w-full cursor-grab active:cursor-grabbing"
            aria-label={`3D Vault visualization for ${project.startupName}`}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-slate-400 font-mono">
            {project.startupName} • {formatINR(v.depositedCapital)} Deposited
          </div>
        )}
      </div>

      {/* Clean Legend Strip */}
      <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2 border-t border-white/10 pt-3 text-[11px]">
        <div>
          <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 mr-1.5" />
          <span className="text-slate-400">Available</span>
          <p className="font-mono text-white mt-0.5">
            {formatINR(v.availableVaultBalance)}
          </p>
        </div>
        <div>
          <span className="inline-block h-2 w-2 rounded-full bg-sky-400 mr-1.5" />
          <span className="text-slate-400">Reserved MS</span>
          <p className="font-mono text-white mt-0.5">
            {formatINR(v.reservedMilestoneCapital)}
          </p>
        </div>
        <div>
          <span className="inline-block h-2 w-2 rounded-full bg-lime-400 mr-1.5" />
          <span className="text-slate-400">Disbursed</span>
          <p className="font-mono text-white mt-0.5">
            {formatINR(v.disbursedInitialFinancing + v.disbursedMilestoneCapital)}
          </p>
        </div>
        <div>
          <span className="inline-block h-2 w-2 rounded-full bg-amber-400 mr-1.5" />
          <span className="text-slate-400">Refunded</span>
          <p className="font-mono text-white mt-0.5">
            {formatINR(v.refundedCapital)}
          </p>
        </div>
      </div>
    </div>
  );
}
