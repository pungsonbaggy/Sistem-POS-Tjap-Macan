import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import tjapMacanLogo from '../assets/tjap-macan-logo.jpg';

interface ThreeMacanBadgeProps {
  size?: number;
  className?: string;
}

export function ThreeMacanBadge({ size = 220, className = '' }: ThreeMacanBadgeProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let rafId = 0;

    try {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
      camera.position.z = 4.6;

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(size, size);
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const ambient = new THREE.AmbientLight(0xfff5e4, 1.35);
      scene.add(ambient);

      const keyLight = new THREE.DirectionalLight(0xffd28a, 1.8);
      keyLight.position.set(3, 4, 5);
      scene.add(keyLight);

      const rimLight = new THREE.PointLight(0xc81d1d, 2.2, 12);
      rimLight.position.set(-3, -2, 3);
      scene.add(rimLight);

      const group = new THREE.Group();
      scene.add(group);

      const loader = new THREE.TextureLoader();
      const logoTex = loader.load(tjapMacanLogo);
      logoTex.colorSpace = THREE.SRGBColorSpace;

      const rimMat = new THREE.MeshStandardMaterial({
        color: 0xd97724,
        metalness: 0.72,
        roughness: 0.24,
      });

      const faceMat = new THREE.MeshStandardMaterial({
        map: logoTex,
        metalness: 0.08,
        roughness: 0.35,
      });

      const coinGeo = new THREE.CylinderGeometry(1.32, 1.32, 0.16, 64);
      const coinMesh = new THREE.Mesh(coinGeo, rimMat);
      coinMesh.rotation.x = Math.PI / 2;
      group.add(coinMesh);

      // Upright front & back medallion faces using CircleGeometry
      const faceGeo = new THREE.CircleGeometry(1.31, 64);
      const frontFace = new THREE.Mesh(faceGeo, faceMat);
      frontFace.position.z = 0.085;
      group.add(frontFace);

      const backFace = new THREE.Mesh(faceGeo, faceMat);
      backFace.position.z = -0.085;
      backFace.rotation.y = Math.PI;
      group.add(backFace);

      const ringGeo = new THREE.TorusGeometry(1.46, 0.045, 20, 72);
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0xeca036,
        metalness: 0.85,
        roughness: 0.2,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      group.add(ringMesh);

      // Subtle floating golden particles
      const particleCount = 28;
      const positions = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount; i++) {
        const angle = (i / particleCount) * Math.PI * 2;
        const radius = 1.65 + (i % 3) * 0.22;
        positions[i * 3] = Math.cos(angle) * radius;
        positions[i * 3 + 1] = Math.sin(angle) * radius;
        positions[i * 3 + 2] = ((i % 5) - 2) * 0.18;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const pMat = new THREE.PointsMaterial({
        color: 0xeca036,
        size: 0.06,
        transparent: true,
        opacity: 0.85,
      });
      const particles = new THREE.Points(pGeo, pMat);
      scene.add(particles);

      let targetX = 0;
      let targetY = 0;

      const onMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        targetY = nx * 0.45;
        targetX = -ny * 0.35;
      };

      const onLeave = () => {
        targetX = 0;
        targetY = 0;
      };

      container.addEventListener('pointermove', onMove);
      container.addEventListener('pointerleave', onLeave);

      let t = 0;
      const animate = () => {
        t += 0.015;
        group.rotation.y += (Math.sin(t * 0.7) * 0.32 + targetY - group.rotation.y) * 0.06;
        group.rotation.x += (Math.cos(t * 0.5) * 0.1 + targetX - group.rotation.x) * 0.06;
        group.position.y = Math.sin(t * 1.4) * 0.06;
        particles.rotation.z = t * 0.25;
        renderer?.render(scene, camera);
        rafId = requestAnimationFrame(animate);
      };
      animate();

      return () => {
        cancelAnimationFrame(rafId);
        container.removeEventListener('pointermove', onMove);
        container.removeEventListener('pointerleave', onLeave);
        coinGeo.dispose();
        faceGeo.dispose();
        ringGeo.dispose();
        pGeo.dispose();
        rimMat.dispose();
        faceMat.dispose();
        ringMat.dispose();
        pMat.dispose();
        logoTex.dispose();
        renderer?.dispose();
      };
    } catch {
      queueMicrotask(() => setWebglFailed(true));
      return () => {
        cancelAnimationFrame(rafId);
        renderer?.dispose();
      };
    }
  }, [size]);

  if (webglFailed) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`flex items-center justify-center rounded-full border-4 border-[#ECA036] bg-[#1D140E] p-2 shadow-xl ${className}`}
      >
        <img
          src={tjapMacanLogo}
          alt="Logo Tjap Macan"
          className="h-full w-full rounded-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      style={{ width: size, height: size }}
      aria-label="Logo 3D Interaktif Tjap Macan"
      className={`cursor-grab active:cursor-grabbing select-none ${className}`}
    />
  );
}
