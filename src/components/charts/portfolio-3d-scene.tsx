"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { StartupProject } from "@/types/saul";
import { formatINR } from "@/lib/utils";

export function Portfolio3DScene({
  projects,
  investorId,
}: {
  projects: StartupProject[];
  investorId?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglReady, setWebglReady] = useState(true);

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

    const w = container.clientWidth || 680;
    const h = container.clientHeight || 340;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    camera.position.set(0, 4.4, 7.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.42;

    scene.add(new THREE.AmbientLight(0xf5f7fa, 0.85));
    const keyLight = new THREE.DirectionalLight(0xf5f7fa, 2.2);
    keyLight.position.set(6, 9, 4);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0xb8c2cc, 2.2, 16);
    rimLight.position.set(0, 2, 0);
    scene.add(rimLight);

    const constellation = new THREE.Group();
    scene.add(constellation);

    const baseRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.4, 0.015, 12, 120),
      new THREE.MeshBasicMaterial({
        color: 0x64748b,
        transparent: true,
        opacity: 0.45,
      }),
    );
    baseRing.rotation.x = Math.PI / 2;
    constellation.add(baseRing);

    const centerHub = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.62, 1),
      new THREE.MeshStandardMaterial({
        color: 0xf5f7fa,
        emissive: 0x64748b,
        emissiveIntensity: 0.55,
        metalness: 0.85,
        roughness: 0.16,
      }),
    );
    constellation.add(centerHub);

    const nodes: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];
    const flowOrbs: Array<{
      mesh: THREE.Mesh;
      curve: THREE.CatmullRomCurve3;
      offset: number;
    }> = [];

    const count = Math.max(projects.length, 1);
    projects.forEach((p, idx) => {
      const angle = (idx / count) * Math.PI * 2;
      const radius = 3.4;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      const myStake = investorId
        ? p.deposits
            .filter((d) => d.investorId === investorId)
            .reduce((s, d) => s + d.amount, 0)
        : p.vault.depositedCapital;
      const sizeScale = myStake > 0 ? Math.min(1.45, 0.72 + myStake / 600000) : 0.65;

      const colorHex =
        p.status === "under_investigation" || p.status === "misuse_confirmed"
          ? 0xe11d48
          : p.status === "completed"
            ? 0xf5f7fa
            : p.status === "genuine_failure"
              ? 0x64748b
              : 0xb8c2cc;

      const nodeMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42 * sizeScale, 0.42 * sizeScale, 0.56 * sizeScale, 8),
        new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: 0x17243a,
          emissiveIntensity: myStake > 0 ? 0.55 : 0.2,
          metalness: 0.75,
          roughness: 0.2,
        }),
      );
      nodeMesh.position.set(x, 0, z);
      constellation.add(nodeMesh);
      nodes.push({ mesh: nodeMesh, baseY: 0, phase: idx * 1.1 });

      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.1, 0),
        new THREE.Vector3(x * 0.5, 0.9 + (idx % 2) * 0.35, z * 0.5),
        new THREE.Vector3(x, 0.1, z),
      ]);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 28, myStake > 0 ? 0.022 : 0.01, 6, false),
        new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: myStake > 0 ? 0.55 : 0.18,
        }),
      );
      constellation.add(tube);

      if (myStake > 0) {
        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(0.065, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0xf5f7fa }),
        );
        constellation.add(orb);
        flowOrbs.push({ mesh: orb, curve, offset: idx / count });
      }
    });

    const handleResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 680;
      const nh = container.clientHeight || 340;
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
      centerHub.rotation.y = t * 0.4;
      centerHub.rotation.x = Math.sin(t * 0.6) * 0.15;

      nodes.forEach((n) => {
        n.mesh.position.y = n.baseY + Math.sin(t * 1.4 + n.phase) * 0.12;
        n.mesh.rotation.y = t * 0.25;
      });
      flowOrbs.forEach((o) => {
        const prog = (t * 0.28 + o.offset) % 1;
        o.mesh.position.copy(o.curve.getPointAt(prog));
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
  }, [projects, investorId]);

  return (
    <div className="relative rounded-2xl border border-[#64748B]/30 bg-[#17243A]/60 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#B8C2CC]">
            3D Capital Constellation
          </p>
          <p className="text-sm font-semibold text-[#F5F7FA]">
            Segregated Vault Topology ({projects.length} Protocol Vaults)
          </p>
        </div>
        <span className="font-mono text-[11px] text-[#64748B]">
          Drag to orbit 3D graph
        </span>
      </div>

      <div className="h-[290px] w-full relative">
        {webglReady ? (
          <div
            ref={containerRef}
            className="h-full w-full cursor-grab active:cursor-grabbing"
            aria-label="3D Investor Portfolio Constellation"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-[#B8C2CC]">
            3D Constellation View ({projects.length} Vaults)
          </div>
        )}
      </div>

      <div className="mt-2 flex flex-wrap gap-4 border-t border-[#64748B]/30 pt-3 text-[11px] text-[#B8C2CC]">
        {projects.map((p) => {
          const stake = investorId
            ? p.deposits
                .filter((d) => d.investorId === investorId)
                .reduce((s, d) => s + d.amount, 0)
            : p.vault.depositedCapital;
          return (
            <div key={p.id} className="flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  p.status === "under_investigation"
                    ? "bg-rose-400"
                    : p.status === "completed"
                      ? "bg-[#F5F7FA]"
                      : p.status === "genuine_failure"
                        ? "bg-[#64748B]"
                        : "bg-[#B8C2CC]"
                }`}
              />
              <span className="text-[#F5F7FA]">{p.startupName}</span>
              <span className="font-mono text-[#64748B]">
                ({formatINR(stake, { compact: true })})
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
