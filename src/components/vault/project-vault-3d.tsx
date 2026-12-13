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
    renderer.toneMappingExposure = 1.2;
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
    controls.autoRotateSpeed = v.isPaused ? 0.15 : 0.65;

    scene.add(new THREE.AmbientLight(0xf5f7fa, 0.8));
    const keyLight = new THREE.DirectionalLight(
      v.isPaused ? 0xe11d48 : 0xf5f7fa,
      2.3,
    );
    keyLight.position.set(5, 7, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xb8c2cc, 1.6);
    rimLight.position.set(-5, 2, -4);
    scene.add(rimLight);

    const group = new THREE.Group();
    scene.add(group);

    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(1.42, 1.42, 2.6, 8, 1, true),
      new THREE.MeshPhysicalMaterial({
        color: v.isPaused ? 0x260912 : 0x0b1426,
        roughness: 0.12,
        metalness: 0.1,
        transmission: 0.55,
        transparent: true,
        opacity: 0.44,
        clearcoat: 1.0,
        side: THREE.DoubleSide,
      }),
    );
    group.add(shell);

    const shellWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.CylinderGeometry(1.45, 1.45, 2.62, 8)),
      new THREE.LineBasicMaterial({
        color: v.isPaused ? 0xe11d48 : 0xb8c2cc,
        transparent: true,
        opacity: 0.36,
      }),
    );
    group.add(shellWire);

    const slices = [
      {
        label: "Available Initial",
        value: v.availableVaultBalance,
        color: 0xf5f7fa,
        emissive: 0x64748b,
      },
      {
        label: "Reserved Milestone",
        value: v.reservedMilestoneCapital,
        color: 0xb8c2cc,
        emissive: 0x475569,
      },
      {
        label: "Disbursed",
        value: v.disbursedInitialFinancing + v.disbursedMilestoneCapital,
        color: 0x64748b,
        emissive: 0x17243a,
      },
      {
        label: "Refunded",
        value: v.refundedCapital,
        color: 0xd97706,
        emissive: 0x92400e,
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
          emissiveIntensity: 0.45,
          metalness: 0.65,
          roughness: 0.22,
          transparent: true,
          opacity: 0.94,
        }),
      );
      mesh.position.y = cursorY + hSlice / 2;
      cursorY += hSlice;
      group.add(mesh);
      animatedSlices.push(mesh);
    });

    const lockRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.88, 0.032, 16, 90),
      new THREE.MeshStandardMaterial({
        color: v.isPaused ? 0xe11d48 : 0xb8c2cc,
        emissive: v.isPaused ? 0x9f1239 : 0x64748b,
        emissiveIntensity: v.isPaused ? 0.9 : 0.35,
        metalness: 0.9,
        roughness: 0.18,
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
      lockRing.rotation.z = t * (v.isPaused ? 0.08 : 0.32);
      lockRing.rotation.y = Math.sin(t * 0.4) * 0.25;
      animatedSlices.forEach((m, i) => {
        m.rotation.y = t * 0.15 * (i % 2 === 0 ? 1 : -1);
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
              ? "radial-gradient(circle, rgba(225,29,72,0.18) 0%, transparent 70%)"
              : "radial-gradient(circle, rgba(184,194,204,0.16) 0%, transparent 70%)",
          }}
        />
        {webglReady ? (
          <div
            ref={containerRef}
            className="h-full w-full cursor-grab active:cursor-grabbing"
            aria-label={`3D Vault visualization for ${project.startupName}`}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-[#B8C2CC] font-mono">
            {project.startupName} • {formatINR(v.depositedCapital)} Deposited
          </div>
        )}
      </div>

      <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2 border-t border-[#64748B]/30 pt-3 text-[11px]">
        <div>
          <span className="inline-block h-2 w-2 rounded-full bg-[#F5F7FA] mr-1.5" />
          <span className="text-[#64748B]">Available</span>
          <p className="font-mono text-[#F5F7FA] mt-0.5">
            {formatINR(v.availableVaultBalance)}
          </p>
        </div>
        <div>
          <span className="inline-block h-2 w-2 rounded-full bg-[#B8C2CC] mr-1.5" />
          <span className="text-[#64748B]">Reserved MS</span>
          <p className="font-mono text-[#F5F7FA] mt-0.5">
            {formatINR(v.reservedMilestoneCapital)}
          </p>
        </div>
        <div>
          <span className="inline-block h-2 w-2 rounded-full bg-[#64748B] mr-1.5" />
          <span className="text-[#64748B]">Disbursed</span>
          <p className="font-mono text-[#F5F7FA] mt-0.5">
            {formatINR(v.disbursedInitialFinancing + v.disbursedMilestoneCapital)}
          </p>
        </div>
        <div>
          <span className="inline-block h-2 w-2 rounded-full bg-amber-400 mr-1.5" />
          <span className="text-[#64748B]">Refunded</span>
          <p className="font-mono text-[#F5F7FA] mt-0.5">
            {formatINR(v.refundedCapital)}
          </p>
        </div>
      </div>
    </div>
  );
}
