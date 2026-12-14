"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Eye, EyeOff, Pause, Play, RotateCcw } from "lucide-react";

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
  const onSelectStageRef = useRef(onSelectStage);
  const scrollRef = useRef(0);

  const [webglReady, setWebglReady] = useState(true);
  const [xrayMode, setXrayMode] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [hoveredStratum, setHoveredStratum] = useState<VaultStageIndex | null>(null);

  const xrayRef = useRef(xrayMode);
  const autoRotateRef = useRef(autoRotate);
  const resetRequestedRef = useRef(false);

  useEffect(() => {
    stageRef.current = activeStage;
  }, [activeStage]);

  useEffect(() => {
    onSelectStageRef.current = onSelectStage;
  }, [onSelectStage]);

  useEffect(() => {
    xrayRef.current = xrayMode;
  }, [xrayMode]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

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
    renderer.toneMappingExposure = 1.24;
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
    controls.autoRotateSpeed = 0.58;
    controls.minPolarAngle = Math.PI / 4.2;
    controls.maxPolarAngle = Math.PI / 1.85;

    // Corporate Platinum & Navy Studio Lighting
    const ambientLight = new THREE.AmbientLight(0xf5f7fa, 0.78);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xf5f7fa, 2.5);
    keyLight.position.set(6, 8, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xb8c2cc, 1.9);
    rimLight.position.set(-7, 3, -5);
    scene.add(rimLight);

    const coreLight = new THREE.PointLight(0xb8c2cc, 2.8, 12);
    coreLight.position.set(0, 0.2, 0);
    scene.add(coreLight);

    const vaultGroup = new THREE.Group();
    scene.add(vaultGroup);

    // 1. Deep Steel Navy Plinth & Platinum Calibration Rings
    const navyMetalMat = new THREE.MeshStandardMaterial({
      color: 0x17243a,
      metalness: 0.88,
      roughness: 0.24,
    });
    const platinumTrimMat = new THREE.MeshStandardMaterial({
      color: 0xb8c2cc,
      emissive: 0x64748b,
      emissiveIntensity: 0.45,
      metalness: 0.92,
      roughness: 0.16,
    });

    const basePlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(2.15, 2.35, 0.16, 48),
      navyMetalMat,
    );
    basePlinth.position.y = -1.7;
    vaultGroup.add(basePlinth);

    const baseGlowRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.22, 0.022, 16, 96),
      platinumTrimMat,
    );
    baseGlowRing.rotation.x = Math.PI / 2;
    baseGlowRing.position.y = -1.61;
    vaultGroup.add(baseGlowRing);

    const outerCalibrationRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.85, 0.014, 12, 120),
      new THREE.MeshBasicMaterial({
        color: 0x64748b,
        transparent: true,
        opacity: 0.48,
      }),
    );
    outerCalibrationRing.rotation.x = Math.PI / 2;
    outerCalibrationRing.position.y = -1.65;
    vaultGroup.add(outerCalibrationRing);

    // 2. Translucent Midnight Navy Architectural Glass Chamber
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b1426,
      metalness: 0.18,
      roughness: 0.12,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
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

    const shellEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.CylinderGeometry(1.58, 1.58, 3.08, 8)),
      new THREE.LineBasicMaterial({
        color: 0xb8c2cc,
        transparent: true,
        opacity: 0.34,
      }),
    );
    shellEdges.position.y = -0.05;
    vaultGroup.add(shellEdges);

    // 3. Brushed Platinum & Steel Gimbal Locks
    const gimbalRingA = new THREE.Mesh(
      new THREE.TorusGeometry(2.25, 0.036, 16, 100),
      new THREE.MeshStandardMaterial({
        color: 0xb8c2cc,
        metalness: 0.94,
        roughness: 0.16,
      }),
    );
    gimbalRingA.rotation.x = Math.PI / 3;
    vaultGroup.add(gimbalRingA);

    const gimbalRingB = new THREE.Mesh(
      new THREE.TorusGeometry(2.48, 0.025, 16, 100),
      new THREE.MeshStandardMaterial({
        color: 0x64748b,
        emissive: 0x17243a,
        emissiveIntensity: 0.5,
        metalness: 0.85,
        roughness: 0.22,
      }),
    );
    gimbalRingB.rotation.y = Math.PI / 4;
    vaultGroup.add(gimbalRingB);

    // 4. Four Interactive Internal Capital Strata
    const strataSpecs: Array<{
      stage: VaultStageIndex;
      y: number;
      radius: number;
      height: number;
      color: number;
      emissive: number;
    }> = [
      { stage: 0, y: -1.0, radius: 1.12, height: 0.34, color: 0xf5f7fa, emissive: 0x64748b },
      { stage: 1, y: -0.3, radius: 0.98, height: 0.28, color: 0xb8c2cc, emissive: 0x475569 },
      { stage: 2, y: 0.36, radius: 0.92, height: 0.34, color: 0xb8c2cc, emissive: 0x334155 },
      { stage: 3, y: 1.02, radius: 0.84, height: 0.34, color: 0xf5f7fa, emissive: 0x64748b },
    ];
    const strataMeshes: THREE.Mesh[] = [];
    const strataMats: THREE.MeshStandardMaterial[] = [];

    strataSpecs.forEach((spec) => {
      const mat = new THREE.MeshStandardMaterial({
        color: spec.color,
        emissive: spec.emissive,
        emissiveIntensity: 0.45,
        metalness: 0.72,
        roughness: 0.2,
        transparent: true,
        opacity: 0.94,
      });
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(spec.radius, spec.radius, spec.height, 8),
        mat,
      );
      mesh.position.y = spec.y;
      mesh.userData.stageIndex = spec.stage;
      vaultGroup.add(mesh);
      strataMeshes.push(mesh);
      strataMats.push(mat);
    });

    // 4 Orbiting Budget Cubes (Dev, Infra, Testing, Ops)
    const budgetOrbitGroup = new THREE.Group();
    budgetOrbitGroup.position.y = -1.0;
    vaultGroup.add(budgetOrbitGroup);

    const budgetCubeMat = new THREE.MeshStandardMaterial({
      color: 0xf5f7fa,
      emissive: 0x64748b,
      emissiveIntensity: 0.55,
      metalness: 0.85,
      roughness: 0.16,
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

    // 5. Platinum & Steel Conduits
    const curveSpecs = [
      {
        points: [
          new THREE.Vector3(-4.2, 0.8, 1.4),
          new THREE.Vector3(-2.6, 0.4, 0.9),
          new THREE.Vector3(-1.3, -0.2, 0.2),
        ],
        color: 0xf5f7fa,
      },
      {
        points: [
          new THREE.Vector3(1.1, -1.0, 0.2),
          new THREE.Vector3(2.4, -1.1, 0.9),
          new THREE.Vector3(3.8, -0.7, 1.5),
        ],
        color: 0xb8c2cc,
      },
      {
        points: [
          new THREE.Vector3(0.95, 0.4, -0.3),
          new THREE.Vector3(2.5, 0.8, -0.9),
          new THREE.Vector3(4.0, 1.2, -1.2),
        ],
        color: 0xf5f7fa,
      },
      {
        points: [
          new THREE.Vector3(0.0, 1.35, 0.5),
          new THREE.Vector3(-1.9, 1.85, 1.2),
          new THREE.Vector3(-3.9, 1.1, 1.4),
        ],
        color: 0x64748b,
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
        opacity: 0.25,
      });
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 36, 0.018, 8, false),
        tubeMat,
      );
      vaultGroup.add(tube);
      tubeMats.push(tubeMat);

      for (let j = 0; j < 3; j++) {
        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(0.056, 12, 12),
          new THREE.MeshBasicMaterial({ color: spec.color }),
        );
        vaultGroup.add(orb);
        flowOrbs.push({ mesh: orb, curveIdx: idx, offset: j / 3 });
      }
    });

    // 6. Smooth Bokeh Platinum Spatial Dust
    const starCount = 180;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 14;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 9;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    const starGeom = new THREE.BufferGeometry();
    starGeom.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));

    const particleCanvas = document.createElement("canvas");
    particleCanvas.width = 48;
    particleCanvas.height = 48;
    const pCtx = particleCanvas.getContext("2d");
    if (pCtx) {
      const grad = pCtx.createRadialGradient(24, 24, 0, 24, 24, 24);
      grad.addColorStop(0, "rgba(245, 247, 250, 1)");
      grad.addColorStop(0.35, "rgba(184, 194, 204, 0.7)");
      grad.addColorStop(1, "rgba(11, 20, 38, 0)");
      pCtx.fillStyle = grad;
      pCtx.fillRect(0, 0, 48, 48);
    }
    const starSprite = new THREE.CanvasTexture(particleCanvas);

    const starField = new THREE.Points(
      starGeom,
      new THREE.PointsMaterial({
        color: 0xf5f7fa,
        map: starSprite,
        size: 0.14,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    scene.add(starField);

    // 7. Interactive Raycaster & Pointer Parallax
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const pointerParallax = { x: 0, y: 0 };
    let hoveredIdx: VaultStageIndex | null = null;
    let downX = 0;
    let downY = 0;

    const pickStratum = (clientX: number, clientY: number): VaultStageIndex | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      pointerParallax.x = pointerNdc.x;
      pointerParallax.y = pointerNdc.y;

      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(strataMeshes, false);
      const hitStage = hits[0]?.object.userData.stageIndex;
      return typeof hitStage === "number" ? (hitStage as VaultStageIndex) : null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const hit = pickStratum(e.clientX, e.clientY);
      if (hit !== hoveredIdx) {
        hoveredIdx = hit;
        setHoveredStratum(hit);
      }
      renderer.domElement.style.cursor = hit !== null ? "pointer" : "grab";
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return;
      const hit = pickStratum(e.clientX, e.clientY);
      if (hit !== null) {
        onSelectStageRef.current(hit);
      }
    };

    const onPointerLeave = () => {
      pointerParallax.x = 0;
      pointerParallax.y = 0;
      if (hoveredIdx !== null) {
        hoveredIdx = null;
        setHoveredStratum(null);
      }
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);

    const handleScroll = () => {
      scrollRef.current = Math.min(1, Math.max(0, window.scrollY / 680));
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const stage = stageRef.current;
      const sProg = scrollRef.current;

      controls.autoRotate = autoRotateRef.current;

      if (resetRequestedRef.current) {
        camera.position.lerp(new THREE.Vector3(5.4, 2.8, 6.2), 0.12);
        if (camera.position.distanceTo(new THREE.Vector3(5.4, 2.8, 6.2)) < 0.05) {
          camera.position.set(5.4, 2.8, 6.2);
          resetRequestedRef.current = false;
        }
      }

      // Scroll-linked elevation + gentle pointer parallax
      const targetGroupY = -sProg * 0.45;
      const targetTiltX = pointerParallax.y * 0.08 + sProg * 0.2;
      const targetTiltZ = -pointerParallax.x * 0.08;
      vaultGroup.position.y += (targetGroupY - vaultGroup.position.y) * 0.08;
      vaultGroup.rotation.x += (targetTiltX - vaultGroup.rotation.x) * 0.07;
      vaultGroup.rotation.z += (targetTiltZ - vaultGroup.rotation.z) * 0.07;
      vaultGroup.rotation.y += ((sProg * 0.9) - vaultGroup.rotation.y) * 0.06;

      // X-Ray glass transparency interpolation
      const targetGlassOpacity = xrayRef.current ? 0.1 : 0.34;
      glassMat.opacity += (targetGlassOpacity - glassMat.opacity) * 0.1;

      gimbalRingA.rotation.z = t * 0.22;
      gimbalRingB.rotation.x = t * 0.17;
      gimbalRingB.rotation.z = -t * 0.12;
      budgetOrbitGroup.rotation.y = t * (stage === 1 ? 1.0 : 0.4);
      starField.rotation.y = t * 0.022;

      strataMeshes.forEach((mesh, idx) => {
        const baseSpec = strataSpecs[idx]!;
        const isHovered = hoveredIdx === idx;
        const isFocused =
          isHovered ||
          (stage === 0 && idx >= 0) ||
          (stage === 1 && idx === 0) ||
          (stage === 2 && idx >= 1) ||
          (stage === 3 && idx === 3);

        const targetScale = isHovered ? 1.12 : isFocused ? 1.06 : 0.94;
        mesh.scale.x += (targetScale - mesh.scale.x) * 0.1;
        mesh.scale.z += (targetScale - mesh.scale.z) * 0.1;
        mesh.position.y =
          baseSpec.y +
          (xrayRef.current ? (idx - 1.5) * 0.16 : 0) +
          Math.sin(t * 1.4 + idx * 0.9) * 0.04;
        mesh.rotation.y = t * 0.14 * (idx % 2 === 0 ? 1 : -1);

        const mat = strataMats[idx]!;
        const targetIntensity = isHovered ? 1.15 : isFocused ? 0.85 : 0.25;
        mat.emissiveIntensity += (targetIntensity - mat.emissiveIntensity) * 0.08;
      });

      tubeMats.forEach((mat, idx) => {
        const targetOp = idx === stage ? 0.78 : 0.15;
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
      window.removeEventListener("scroll", handleScroll);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      controls.dispose();
      starGeom.dispose();
      starSprite.dispose();
      renderer.dispose();
    };
  }, []);

  const currentStage = VAULT_STAGES[activeStage] ?? VAULT_STAGES[0]!;
  const hoveredMeta =
    hoveredStratum !== null ? VAULT_STAGES[hoveredStratum] ?? null : null;

  return (
    <div className="relative flex flex-col">
      <div className="relative h-[420px] sm:h-[500px] lg:h-[560px] w-full">
        <div
          className="pointer-events-none absolute inset-0 rounded-full opacity-60 blur-3xl"
          style={{
            background:
              "radial-gradient(circle at 55% 48%, rgba(184,194,204,0.16) 0%, rgba(23,36,58,0.45) 45%, transparent 74%)",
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
              <p className="font-mono text-xs uppercase tracking-widest text-[#B8C2CC]">
                3D Vault Architecture
              </p>
              <p className="text-2xl font-bold text-[#F5F7FA]">{currentStage.amount}</p>
              <p className="text-sm text-[#B8C2CC] max-w-sm">
                {currentStage.caption}
              </p>
            </div>
          </div>
        )}

        {/* Top-Left 3D Chamber Viewport Controls */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setXrayMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-mono transition-colors cursor-pointer ${
              xrayMode
                ? "border-[#F5F7FA]/60 bg-[#F5F7FA] text-[#0B1426] font-semibold"
                : "border-[#64748B]/40 bg-[#0B1426]/80 text-[#B8C2CC] hover:border-[#B8C2CC] hover:text-[#F5F7FA]"
            }`}
          >
            {xrayMode ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
            {xrayMode ? "Exploded X-Ray" : "X-Ray View"}
          </button>

          <button
            type="button"
            onClick={() => setAutoRotate((r) => !r)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#64748B]/40 bg-[#0B1426]/80 px-2.5 py-1 text-[11px] font-mono text-[#B8C2CC] hover:border-[#B8C2CC] hover:text-[#F5F7FA] transition-colors cursor-pointer"
            aria-label={autoRotate ? "Pause 3D orbit" : "Resume 3D orbit"}
          >
            {autoRotate ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            {autoRotate ? "Orbit On" : "Paused"}
          </button>

          <button
            type="button"
            onClick={() => {
              resetRequestedRef.current = true;
            }}
            className="inline-flex items-center gap-1 rounded-full border border-[#64748B]/40 bg-[#0B1426]/80 px-2.5 py-1 text-[11px] font-mono text-[#B8C2CC] hover:border-[#B8C2CC] hover:text-[#F5F7FA] transition-colors cursor-pointer"
            aria-label="Reset 3D camera"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>

        {/* Top-Right Interactive Stratum Hover HUD */}
        <div className="pointer-events-none absolute top-3 right-3 flex items-center gap-2 rounded-full border border-[#64748B]/30 bg-[#0B1426]/75 px-3 py-1 text-[11px] font-mono text-[#B8C2CC]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#F5F7FA]" />
          {hoveredMeta
            ? `Click layer [${hoveredMeta.code}] ${hoveredMeta.label}`
            : "Drag to orbit • Click 3D layers"}
        </div>
      </div>

      <div className="mt-2 border-t border-[#64748B]/30 pt-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {VAULT_STAGES.map((stage) => {
            const active = stage.id === activeStage;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => onSelectStage(stage.id)}
                className={`group text-left py-2.5 px-3 rounded-lg transition-colors cursor-pointer ${
                  active
                    ? "bg-[#17243A] text-[#F5F7FA] border border-[#B8C2CC]/30"
                    : "text-[#64748B] hover:text-[#F5F7FA] hover:bg-[#17243A]/50"
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className={active ? "text-[#B8C2CC]" : "text-[#64748B]"}>
                    {stage.code}
                  </span>
                  <span className={active ? "text-[#F5F7FA]" : "text-[#64748B]"}>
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
        <p className="mt-3 text-xs text-[#B8C2CC] leading-relaxed">
          <span className="font-mono text-[#F5F7FA] mr-2">
            [{currentStage.code}]
          </span>
          {currentStage.caption}
        </p>
      </div>
    </div>
  );
}
