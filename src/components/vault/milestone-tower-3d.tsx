"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { StartupProject } from "@/types/saul";
import { formatINR } from "@/lib/utils";

export function MilestoneTower3D({ project }: { project: StartupProject }) {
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

    const w = container.clientWidth || 520;
    const h = container.clientHeight || 310;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 80);
    camera.position.set(4.5, 2.5, 5.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.55;

    scene.add(new THREE.AmbientLight(0xdbeafe, 0.8));
    const keyLight = new THREE.DirectionalLight(0x10b981, 2.1);
    keyLight.position.set(5, 8, 5);
    scene.add(keyLight);
    const skyLight = new THREE.DirectionalLight(0x38bdf8, 1.5);
    skyLight.position.set(-5, 4, -4);
    scene.add(skyLight);

    const tower = new THREE.Group();
    scene.add(tower);

    // Central verification spine
    const spine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 3.2, 16),
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.9,
        roughness: 0.2,
      }),
    );
    tower.add(spine);

    // Base stratum: Conditional Initial Loan
    const baseDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.25, 1.32, 0.28, 8),
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.65,
        metalness: 0.5,
        roughness: 0.25,
      }),
    );
    baseDisc.position.y = -1.15;
    tower.add(baseDisc);

    // Ascending Milestone Plates + Security Gate Rings
    const gates: Array<{ ring: THREE.Mesh; plate: THREE.Mesh; speed: number }> = [];
    const msCount = Math.max(project.milestones.length, 1);

    project.milestones.forEach((ms, idx) => {
      const y = -0.35 + idx * (2.0 / Math.max(msCount, 1));
      const released = ms.status === "approved_released";
      const voting = ms.status === "voting_open";
      const disputed =
        ms.status === "disputed" || ms.status === "evaluator_rejected";

      const color = released
        ? 0xa3e635
        : voting
          ? 0x10b981
          : disputed
            ? 0xf43f5e
            : 0x38bdf8;

      const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(1.05 - idx * 0.1, 1.05 - idx * 0.1, 0.22, 8),
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: released || voting ? 0.8 : 0.25,
          metalness: 0.5,
          roughness: 0.22,
          transparent: true,
          opacity: released || voting ? 0.95 : 0.65,
        }),
      );
      plate.position.y = y;
      tower.add(plate);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.38 - idx * 0.08, 0.024, 12, 72),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: released ? 0.85 : 0.35,
        }),
      );
      ring.position.y = y;
      ring.rotation.x = Math.PI / 2 + (released ? 0 : 0.25);
      tower.add(ring);

      gates.push({
        ring,
        plate,
        speed: voting ? 0.9 : released ? 0.25 : 0.45,
      });
    });

    const handleResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 520;
      const nh = container.clientHeight || 310;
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
      baseDisc.rotation.y = t * 0.18;
      gates.forEach((g, idx) => {
        g.plate.rotation.y = t * 0.2 * (idx % 2 === 0 ? 1 : -1);
        g.ring.rotation.z = t * g.speed;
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
  }, [project]);

  return (
    <div className="rounded-2xl border border-white/10 bg-[#080c15] p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-sky-400">
            3D Milestone Gate Tower
          </p>
          <p className="text-sm font-semibold text-white">
            {project.startupName} Tranche Progression
          </p>
        </div>
        <span className="font-mono text-[11px] text-slate-400">
          Target: {formatINR(project.fundingTarget)}
        </span>
      </div>

      <div className="h-[270px] w-full">
        {webglReady ? (
          <div
            ref={containerRef}
            className="h-full w-full cursor-grab active:cursor-grabbing"
            aria-label="3D Milestone Gate Tower"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-slate-400">
            Milestone Gate Tower ({project.milestones.length} Tranches)
          </div>
        )}
      </div>

      <div className="mt-2 flex flex-wrap gap-3 border-t border-white/10 pt-3 text-[11px] text-slate-400">
        {project.milestones.map((m) => (
          <span key={m.id} className="font-mono">
            M{m.sequenceNumber}:{" "}
            <strong className="text-slate-200">
              {formatINR(m.budgetAllocation, { compact: true })}
            </strong>{" "}
            ({m.status.replace(/_/g, " ")})
          </span>
        ))}
      </div>
    </div>
  );
}
