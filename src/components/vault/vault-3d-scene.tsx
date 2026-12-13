"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export type VaultStageIndex = 0 | 1 | 2 | 3;

interface VaultStageMeta {
  id: VaultStageIndex;
  code: string;
  label: string;
  amount: string;
  caption: string;
}

export const VAULT_STAGES: VaultStageMeta[] = [
  {
    id: 0,
    code: "01",
    label: "Escrow Deposit",
    amount: "₹10,00,000",
    caption: "Investor capital enters an isolated, startup-specific vault contract.",
  },
  {
    id: 1,
    code: "02",
    label: "Conditional Loan",
    amount: "₹2,00,000",
    caption: "Dev ₹80k • Infra ₹50k • Testing ₹40k • Ops ₹30k enforced by category caps.",
  },
  {
    id: 2,
    code: "03",
    label: "Milestone Gates",
    amount: "₹8,00,000",
    caption: "M1 ₹2L • M2 ₹3L • M3 ₹3L unlock only via evaluator proof + investor quorum.",
  },
  {
    id: 3,
    code: "04",
    label: "Settlement & Refund",
    amount: "3 Outcomes",
    caption: "Success settles loan; genuine failure refunds unused reserve; misuse freezes.",
  },
];

export function Vault3DScene({
  activeStage,
  onSelectStage,
}: {
  activeStage: VaultStageIndex;
  onSelectStage: (stage: VaultStageIndex) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<VaultStageIndex>(activeStage);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    stageRef.current = activeStage;
  }, [activeStage]);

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

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 520;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(5.4, 2.8, 6.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.65;
    controls.minPolarAngle = Math.PI / 4.2;
    controls.maxPolarAngle = Math.PI / 1.85;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xdbeafe, 0.7);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0x10b981, 2.4);
    keyLight.position.set(6, 8, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.8);
    rimLight.position.set(-7, 3, -5);
    scene.add(rimLight);

    const coreLight = new THREE.PointLight(0xa3e635, 3.2, 12);
    coreLight.position.set(0, 0.2, 0);
    scene.add(coreLight);

    // Master Sculpture Group
    const vaultGroup = new THREE.Group();
    scene.add(vaultGroup);

    // 1. Base Architectural Plinth Rings
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.88,
      roughness: 0.24,
    });
    const trimEmeraldMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.85,
      metalness: 0.7,
      roughness: 0.2,
    });

    const basePlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(2.15, 2.35, 0.16, 48),
      darkMetalMat,
    );
    basePlinth.position.y = -1.7;
    vaultGroup.add(basePlinth);

    const baseGlowRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.22, 0.022, 16, 96),
      trimEmeraldMat,
    );
    baseGlowRing.rotation.x = Math.PI / 2;
    baseGlowRing.position.y = -1.61;
    vaultGroup.add(baseGlowRing);

    const outerCalibrationRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.85, 0.014, 12, 120),
      new THREE.MeshBasicMaterial({
        color: 0x334155,
        transparent: true,
        opacity: 0.55,
      }),
    );
    outerCalibrationRing.rotation.x = Math.PI / 2;
    outerCalibrationRing.position.y = -1.65;
    vaultGroup.add(outerCalibrationRing);

    // 2. Translucent Octagonal Glass Containment Chamber
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b1f24,
      metalness: 0.08,
      roughness: 0.12,
      transmission: 0.58,
      transparent: true,
      opacity: 0.42,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      side: THREE.DoubleSide,
    });
    const vaultShell = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.55, 3.05, 8, 1, true),
      glassMat,
    );
    vaultShell.position.y = -0.05;
    vaultGroup.add(vaultShell);

    // Wireframe architectural ribs on chamber
    const shellEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.CylinderGeometry(1.58, 1.58, 3.08, 8)),
      new THREE.LineBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.28,
      }),
    );
    shellEdges.position.y = -0.05;
    vaultGroup.add(shellEdges);

    // 3. Dual Gimbal Security Rings (Accountability Locks)
    const gimbalMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.9,
      roughness: 0.18,
    });
    const gimbalRingA = new THREE.Mesh(
      new THREE.TorusGeometry(2.25, 0.036, 16, 100),
      gimbalMat,
    );
    gimbalRingA.rotation.x = Math.PI / 3;
    vaultGroup.add(gimbalRingA);

    const gimbalRingB = new THREE.Mesh(
      new THREE.TorusGeometry(2.48, 0.025, 16, 100),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.5,
        metalness: 0.8,
        roughness: 0.25,
      }),
    );
    gimbalRingB.rotation.y = Math.PI / 4;
    vaultGroup.add(gimbalRingB);

    // 4. Four Internal Capital Strata (Conditional ₹2L + M1 ₹2L + M2 ₹3L + M3 ₹3L)
    const strataSpecs = [
      { y: -1.0, radius: 1.12, height: 0.34, color: 0x10b981, emissive: 0x059669 }, // Conditional 2L
      { y: -0.3, radius: 0.98, height: 0.28, color: 0x38bdf8, emissive: 0x0284c7 }, // M1 2L
      { y: 0.36, radius: 0.92, height: 0.34, color: 0x38bdf8, emissive: 0x0369a1 }, // M2 3L
      { y: 1.02, radius: 0.84, height: 0.34, color: 0xa3e635, emissive: 0x65a30d }, // M3 3L
    ];
    const strataMeshes: THREE.Mesh[] = [];
    const strataMats: THREE.MeshStandardMaterial[] = [];

    strataSpecs.forEach((spec) => {
      const mat = new THREE.MeshStandardMaterial({
        color: spec.color,
        emissive: spec.emissive,
        emissiveIntensity: 0.65,
        metalness: 0.45,
        roughness: 0.22,
        transparent: true,
        opacity: 0.92,
      });
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(spec.radius, spec.radius, spec.height, 8),
        mat,
      );
      mesh.position.y = spec.y;
      vaultGroup.add(mesh);
      strataMeshes.push(mesh);
      strataMats.push(mat);
    });

    // 4 Orbiting Budget Cubes around Conditional Loan layer (Dev, Infra, Testing, Ops)
    const budgetOrbitGroup = new THREE.Group();
    budgetOrbitGroup.position.y = -1.0;
    vaultGroup.add(budgetOrbitGroup);

    const budgetCubeMat = new THREE.MeshStandardMaterial({
      color: 0xa3e635,
      emissive: 0x4d7c0f,
      emissiveIntensity: 0.9,
      metalness: 0.6,
      roughness: 0.2,
    });
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2;
      const cube = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.16, 0.16),
        budgetCubeMat,
      );
      cube.position.set(Math.cos(angle) * 1.45, 0, Math.sin(angle) * 1.45);
      budgetOrbitGroup.add(cube);
    }

    // 5. Curved Capital Flow Conduits & Flowing Energy Particles
    const curveSpecs = [
      {
        // Investor inbound -> Vault
        points: [
          new THREE.Vector3(-4.2, 0.8, 1.4),
          new THREE.Vector3(-2.6, 0.4, 0.9),
          new THREE.Vector3(-1.3, -0.2, 0.2),
        ],
        color: 0x10b981,
      },
      {
        // Conditional 2L -> Approved Vendor execution
        points: [
          new THREE.Vector3(1.1, -1.0, 0.2),
          new THREE.Vector3(2.4, -1.1, 0.9),
          new THREE.Vector3(3.8, -0.7, 1.5),
        ],
        color: 0xa3e635,
      },
      {
        // Milestone gated release -> Startup Growth
        points: [
          new THREE.Vector3(0.95, 0.4, -0.3),
          new THREE.Vector3(2.5, 0.8, -0.9),
          new THREE.Vector3(4.0, 1.2, -1.2),
        ],
        color: 0x38bdf8,
      },
      {
        // Failure Refund / Settlement Return Arc
        points: [
          new THREE.Vector3(0.0, 1.35, 0.5),
          new THREE.Vector3(-1.9, 1.85, 1.2),
          new THREE.Vector3(-3.9, 1.1, 1.4),
        ],
        color: 0xf59e0b,
      },
    ];

    const curves: THREE.CatmullRomCurve3[] = [];
    const tubeMats: THREE.MeshBasicMaterial[] = [];
    const flowOrbs: Array<{ mesh: THREE.Mesh; curveIdx: number; offset: number }> = [];

    curveSpecs.forEach((spec, idx) => {
      const curve = new THREE.CatmullRomCurve3(spec.points);
      curves.push(curve);

      const tubeMat = new THREE.MeshBasicMaterial({
        color: spec.color,
        transparent: true,
        opacity: 0.28,
      });
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 36, 0.018, 8, false),
        tubeMat,
      );
      vaultGroup.add(tube);
      tubeMats.push(tubeMat);

      for (let j = 0; j < 3; j++) {
        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(0.058, 12, 12),
          new THREE.MeshBasicMaterial({ color: spec.color }),
        );
        vaultGroup.add(orb);
        flowOrbs.push({ mesh: orb, curveIdx: idx, offset: j / 3 });
      }
    });

    // 6. Subtle Ambient Spatial Particles
    const starCount = 180;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 14;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 9;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    const starGeom = new THREE.BufferGeometry();
    starGeom.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starField = new THREE.Points(
      starGeom,
      new THREE.PointsMaterial({
        color: 0x6ee7b7,
        size: 0.038,
        transparent: true,
        opacity: 0.45,
      }),
    );
    scene.add(starField);

    // Resize observer
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    // Animation loop
    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const stage = stageRef.current;

      // Gentle architectural gimbal motion
      gimbalRingA.rotation.z = t * 0.24;
      gimbalRingB.rotation.x = t * 0.19;
      gimbalRingB.rotation.z = -t * 0.14;
      budgetOrbitGroup.rotation.y = t * (stage === 1 ? 1.05 : 0.42);
      starField.rotation.y = t * 0.025;

      // Stage-specific levitation & glow emphasis
      strataMeshes.forEach((mesh, idx) => {
        const baseSpec = strataSpecs[idx]!;
        const isFocused =
          (stage === 0 && idx >= 0) ||
          (stage === 1 && idx === 0) ||
          (stage === 2 && idx >= 1) ||
          (stage === 3 && idx === 3);

        const targetScale = isFocused ? 1.06 : 0.94;
        mesh.scale.x += (targetScale - mesh.scale.x) * 0.08;
        mesh.scale.z += (targetScale - mesh.scale.z) * 0.08;
        mesh.position.y =
          baseSpec.y + Math.sin(t * 1.4 + idx * 0.9) * 0.045;
        mesh.rotation.y = t * 0.15 * (idx % 2 === 0 ? 1 : -1);

        const mat = strataMats[idx]!;
        const targetIntensity = isFocused ? 1.15 : 0.3;
        mat.emissiveIntensity += (targetIntensity - mat.emissiveIntensity) * 0.08;
      });

      // Conduit highlight & orb flow along 3D curves
      tubeMats.forEach((mat, idx) => {
        const targetOp = idx === stage ? 0.78 : 0.16;
        mat.opacity += (targetOp - mat.opacity) * 0.08;
      });

      flowOrbs.forEach((orb) => {
        const speed = orb.curveIdx === stage ? 0.34 : 0.14;
        const progress = (t * speed + orb.offset) % 1;
        const pt = curves[orb.curveIdx]!.getPointAt(progress);
        orb.mesh.position.copy(pt);
        const s = orb.curveIdx === stage ? 1.25 : 0.65;
        orb.mesh.scale.setScalar(s);
      });

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      controls.dispose();
      starGeom.dispose();
      renderer.dispose();
    };
  }, []);

  const currentStage = VAULT_STAGES[activeStage] ?? VAULT_STAGES[0]!;

  return (
    <div className="relative flex flex-col">
      {/* Open 3D Canvas — Zero boxed card borders */}
      <div className="relative h-[420px] sm:h-[500px] lg:h-[560px] w-full">
        {/* Radial ambient backdrop behind 3D sculpture */}
        <div
          className="pointer-events-none absolute inset-0 rounded-full opacity-60 blur-3xl"
          style={{
            background:
              "radial-gradient(circle at 55% 48%, rgba(16,185,129,0.18) 0%, rgba(56,189,248,0.08) 42%, transparent 72%)",
          }}
        />

        {webglReady ? (
          <div
            ref={containerRef}
            className="h-full w-full cursor-grab active:cursor-grabbing"
            aria-label="Interactive 3D SAUL Escrow Vault"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-center px-6">
            <div className="space-y-2">
              <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
                3D Vault Architecture
              </p>
              <p className="text-2xl font-bold text-white">{currentStage.amount}</p>
              <p className="text-sm text-slate-400 max-w-sm">
                {currentStage.caption}
              </p>
            </div>
          </div>
        )}

        {/* Minimalist HUD interaction hint */}
        <div className="pointer-events-none absolute top-3 right-3 flex items-center gap-2 text-[11px] font-mono text-slate-400/80">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          Drag to orbit 3D vault
        </div>
      </div>

      {/* Minimalist Stage Controller Strip */}
      <div className="mt-2 border-t border-white/10 pt-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {VAULT_STAGES.map((stage) => {
            const active = stage.id === activeStage;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => onSelectStage(stage.id)}
                className={`group text-left py-2 px-2.5 rounded-lg transition-colors cursor-pointer ${
                  active
                    ? "bg-white/[0.06] text-white"
                    : "text-slate-400 hover:text-slate-200 hover:bg-white/[0.03]"
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className={active ? "text-emerald-400" : "text-slate-500"}>
                    {stage.code}
                  </span>
                  <span className={active ? "text-lime-300" : "text-slate-500"}>
                    {stage.amount}
                  </span>
                </div>
                <p className="mt-0.5 text-xs font-medium truncate">
                  {stage.label}
                </p>
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-slate-400 leading-relaxed">
          <span className="font-mono text-emerald-400 mr-2">
            [{currentStage.code}]
          </span>
          {currentStage.caption}
        </p>
      </div>
    </div>
  );
}
