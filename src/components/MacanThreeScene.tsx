import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Sparkles } from 'lucide-react';
import { TigerEmblem } from './TigerEmblem';

interface MacanThreeSceneProps {
  variant?: 'hero' | 'compact';
  className?: string;
}

function checkWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

export function MacanThreeScene({ variant = 'hero', className = '' }: MacanThreeSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(() => !checkWebGLSupport());
  const [pulseCount, setPulseCount] = useState(0);
  const boostRef = useRef(0);

  useEffect(() => {
    if (webglFailed) return;
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let animationId = 0;

    try {
      const width = container.clientWidth || 320;
      const height = container.clientHeight || 260;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
      camera.position.set(0, 0.15, variant === 'hero' ? 5.6 : 5.1);

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      // Lighting: warm espresso studio lights + crimson rim
      const ambientLight = new THREE.AmbientLight(0xfff4e0, 1.35);
      scene.add(ambientLight);

      const keyLight = new THREE.DirectionalLight(0xfff9ee, 1.8);
      keyLight.position.set(3.5, 4.5, 5);
      scene.add(keyLight);

      const crimsonRim = new THREE.PointLight(0xc81d1d, 2.2, 14);
      crimsonRim.position.set(-3.2, -1.5, 3);
      scene.add(crimsonRim);

      const goldRim = new THREE.PointLight(0xd99b42, 1.8, 14);
      goldRim.position.set(3.2, 2.2, 2.5);
      scene.add(goldRim);

      // Central Heritage Tjap Macan Medallion Group
      const medallionGroup = new THREE.Group();
      scene.add(medallionGroup);

      // Load uploaded logo as medallion texture
      const textureLoader = new THREE.TextureLoader();
      const logoTexture = textureLoader.load('./tjap-macan-logo.jpg');
      logoTexture.colorSpace = THREE.SRGBColorSpace;

      const coinGeo = new THREE.CylinderGeometry(1.36, 1.36, 0.15, 64);
      coinGeo.rotateX(Math.PI / 2);

      const rimMat = new THREE.MeshStandardMaterial({
        color: 0xc88a36,
        metalness: 0.65,
        roughness: 0.28,
      });

      const medallionRim = new THREE.Mesh(coinGeo, rimMat);
      medallionGroup.add(medallionRim);

      const faceGeo = new THREE.CircleGeometry(1.31, 64);
      const faceMat = new THREE.MeshStandardMaterial({
        map: logoTexture,
        roughness: 0.35,
        metalness: 0.06,
      });

      const frontFace = new THREE.Mesh(faceGeo, faceMat);
      frontFace.position.z = 0.078;
      medallionGroup.add(frontFace);

      const backFace = new THREE.Mesh(faceGeo, faceMat);
      backFace.position.z = -0.078;
      backFace.rotation.y = Math.PI;
      medallionGroup.add(backFace);

      // Outer crimson stamp ring
      const outerRingGeo = new THREE.TorusGeometry(1.52, 0.045, 20, 80);
      const outerRingMat = new THREE.MeshStandardMaterial({
        color: 0xc81d1d,
        metalness: 0.35,
        roughness: 0.3,
      });
      const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
      medallionGroup.add(outerRing);

      // Tilted golden orbit ring
      const orbitRingGeo = new THREE.TorusGeometry(1.92, 0.022, 16, 90);
      const orbitRingMat = new THREE.MeshStandardMaterial({
        color: 0xb47427,
        metalness: 0.72,
        roughness: 0.25,
        transparent: true,
        opacity: 0.78,
      });
      const orbitRing = new THREE.Mesh(orbitRingGeo, orbitRingMat);
      orbitRing.rotation.x = Math.PI * 0.34;
      orbitRing.rotation.y = Math.PI * 0.14;
      medallionGroup.add(orbitRing);

      // Floating 3D coffee beans / heritage tokens around the medallion
      const beanGroup = new THREE.Group();
      scene.add(beanGroup);

      const beanGeo = new THREE.SphereGeometry(0.14, 20, 16);
      beanGeo.scale(0.82, 1.35, 0.68);
      const beanMat = new THREE.MeshStandardMaterial({
        color: 0x3b2316,
        roughness: 0.45,
        metalness: 0.18,
      });
      const accentBeadMat = new THREE.MeshStandardMaterial({
        color: 0xc81d1d,
        roughness: 0.3,
        metalness: 0.35,
      });

      const orbitNodes: Array<{
        mesh: THREE.Mesh;
        radius: number;
        speed: number;
        phase: number;
        yAmp: number;
      }> = [];

      const nodeCount = variant === 'hero' ? 12 : 8;
      for (let i = 0; i < nodeCount; i++) {
        const isCrimson = i % 4 === 0;
        const mesh = new THREE.Mesh(beanGeo, isCrimson ? accentBeadMat : beanMat);
        const angle = (i / nodeCount) * Math.PI * 2;
        const radius = 2.05 + (i % 3) * 0.28;
        mesh.position.set(Math.cos(angle) * radius, Math.sin(angle) * 0.7, Math.sin(angle) * radius);
        mesh.rotation.set(i * 0.6, i * 0.8, i * 0.3);
        const s = isCrimson ? 0.72 : 0.9 + (i % 3) * 0.14;
        mesh.scale.setScalar(s);
        beanGroup.add(mesh);
        orbitNodes.push({
          mesh,
          radius,
          speed: 0.35 + (i % 3) * 0.12,
          phase: angle,
          yAmp: 0.35 + (i % 2) * 0.25,
        });
      }

      // Soft floating spice/gold particles
      const particleCount = variant === 'hero' ? 90 : 50;
      const positions = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 7.5;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 4.5;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 3.5 - 0.8;
      }
      const particlesGeo = new THREE.BufferGeometry();
      particlesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const particlesMat = new THREE.PointsMaterial({
        color: 0xc88a36,
        size: 0.055,
        transparent: true,
        opacity: 0.55,
      });
      const particles = new THREE.Points(particlesGeo, particlesMat);
      scene.add(particles);

      // Pointer tracking for smooth interactive tilt
      let targetX = 0;
      let targetY = 0;
      let currentX = 0;
      let currentY = 0;

      const handlePointerMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        targetX = nx * 0.55;
        targetY = -ny * 0.42;
      };

      const handlePointerLeave = () => {
        targetX = 0;
        targetY = 0;
      };

      container.addEventListener('pointermove', handlePointerMove);
      container.addEventListener('pointerleave', handlePointerLeave);

      const handleResize = () => {
        if (!container || !renderer) return;
        const w = container.clientWidth || 320;
        const h = container.clientHeight || 260;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };

      const resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(container);

      const clock = new THREE.Clock();

      const animate = () => {
        animationId = requestAnimationFrame(animate);
        const t = clock.getElapsedTime();

        currentX += (targetX - currentX) * 0.07;
        currentY += (targetY - currentY) * 0.07;
        boostRef.current *= 0.94;

        // Smooth medallion floating + rotation
        medallionGroup.position.y = Math.sin(t * 1.4) * 0.11;
        medallionGroup.rotation.y = Math.sin(t * 0.65) * 0.34 + currentX + boostRef.current;
        medallionGroup.rotation.x = Math.cos(t * 0.55) * 0.09 - currentY;

        const scalePulse = 1 + Math.min(boostRef.current * 0.04, 0.14);
        medallionGroup.scale.setScalar(scalePulse);

        orbitRing.rotation.z = t * 0.45 + boostRef.current * 0.5;
        outerRing.rotation.z = -t * 0.2;

        // Orbiting coffee beans
        for (const node of orbitNodes) {
          const a = node.phase + t * node.speed;
          node.mesh.position.x = Math.cos(a) * node.radius;
          node.mesh.position.z = Math.sin(a) * (node.radius * 0.52);
          node.mesh.position.y = Math.sin(a * 1.4) * node.yAmp;
          node.mesh.rotation.x += 0.012;
          node.mesh.rotation.y += 0.018;
        }

        particles.rotation.y = t * 0.04 + currentX * 0.25;
        particles.position.y = Math.sin(t * 0.5) * 0.08;

        renderer?.render(scene, camera);
      };

      animate();

      return () => {
        cancelAnimationFrame(animationId);
        container.removeEventListener('pointermove', handlePointerMove);
        container.removeEventListener('pointerleave', handlePointerLeave);
        resizeObserver.disconnect();
        coinGeo.dispose();
        faceGeo.dispose();
        rimMat.dispose();
        faceMat.dispose();
        logoTexture.dispose();
        outerRingGeo.dispose();
        outerRingMat.dispose();
        orbitRingGeo.dispose();
        orbitRingMat.dispose();
        beanGeo.dispose();
        beanMat.dispose();
        accentBeadMat.dispose();
        particlesGeo.dispose();
        particlesMat.dispose();
        renderer?.dispose();
      };
    } catch {
      queueMicrotask(() => setWebglFailed(true));
    }
  }, [variant, webglFailed]);

  const triggerSpinBoost = () => {
    boostRef.current += 4.2;
    setPulseCount((c) => c + 1);
  };

  if (webglFailed) {
    return (
      <div
        onClick={triggerSpinBoost}
        className={`relative flex flex-col items-center justify-center rounded-2xl border border-[#785A3C]/15 bg-[#FAF4E6] p-6 cursor-pointer ${className}`}
      >
        <TigerEmblem size={variant === 'hero' ? 120 : 82} className="animate-pulse" />
        <span className="mt-3 text-xs font-semibold text-[#7A6A5C]">Medali Tjap Macan</span>
      </div>
    );
  }

  return (
    <div className={`relative group ${className}`}>
      <div
        ref={containerRef}
        onClick={triggerSpinBoost}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerSpinBoost();
          }
        }}
        aria-label="Model 3D Medali Tjap Macan interaktif, klik untuk memutar"
        className="h-full w-full cursor-pointer select-none outline-none"
      />
      <button
        type="button"
        onClick={triggerSpinBoost}
        className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-[#785A3C]/20 bg-white/85 px-3 py-1 text-[11px] font-semibold text-[#1C1512] shadow-xs backdrop-blur-md transition hover:scale-105 hover:bg-white active:scale-95"
      >
        <Sparkles className="h-3 w-3 text-[#C81D1D]" />
        <span>Putar 3D {pulseCount > 0 ? `(${pulseCount})` : ''}</span>
      </button>
    </div>
  );
}
