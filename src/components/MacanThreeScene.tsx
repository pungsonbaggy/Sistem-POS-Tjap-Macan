import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RotateCw } from 'lucide-react';
import tjapMacanLogo from '../assets/tjap-macan-logo.jpg';

interface MacanThreeSceneProps {
  variant?: 'banner' | 'hero' | 'compact';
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

/**
 * Interactive 3D Tjap Macan Showcase built directly from the original logo artwork:
 * upright sculpted 3D emblem with warm orange-caramel rim lighting, floating golden-amber
 * ambient specks, smooth pointer parallax, and 360-degree spin on click.
 */
export function MacanThreeScene({ variant = 'hero', className = '' }: MacanThreeSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(() => !checkWebGLSupport());
  const spinTargetRef = useRef(0);
  const spinCurrentRef = useRef(0);

  useEffect(() => {
    if (webglFailed) return;
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let animationId = 0;

    try {
      const width = container.clientWidth || 360;
      const height = container.clientHeight || 240;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
      camera.position.set(0, 0, variant === 'banner' ? 4.35 : variant === 'hero' ? 4.65 : 4.4);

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

      // Warm amber/espresso studio lighting preserving original logo clarity
      const ambientLight = new THREE.AmbientLight(0xffffff, 2.25);
      scene.add(ambientLight);

      const keyLight = new THREE.DirectionalLight(0xfff3de, 1.0);
      keyLight.position.set(2.8, 3.6, 5);
      scene.add(keyLight);

      const orangeRim = new THREE.PointLight(0xd97724, 1.8, 12);
      orangeRim.position.set(2.6, -1.2, 3.2);
      scene.add(orangeRim);

      const crimsonRim = new THREE.PointLight(0xc81d1d, 1.2, 10);
      crimsonRim.position.set(-2.6, 1.8, 3);
      scene.add(crimsonRim);

      // Sculpted 3D Original Tjap Macan Logo Medallion
      const badgeGroup = new THREE.Group();
      scene.add(badgeGroup);

      const textureLoader = new THREE.TextureLoader();
      const logoTexture = textureLoader.load(tjapMacanLogo);
      logoTexture.colorSpace = THREE.SRGBColorSpace;
      logoTexture.anisotropy = 8;

      const radius = variant === 'banner' ? 1.28 : variant === 'hero' ? 1.38 : 1.22;
      const depth = 0.16;

      // Burnt-orange metallic beveled body
      const bodyGeo = new THREE.CylinderGeometry(radius, radius, depth, 72);
      bodyGeo.rotateX(Math.PI / 2);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0xc86a19,
        metalness: 0.55,
        roughness: 0.3,
      });
      const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
      badgeGroup.add(bodyMesh);

      // Upright front & back faces displaying the exact uploaded logo
      const faceGeo = new THREE.CircleGeometry(radius - 0.035, 72);
      const faceMat = new THREE.MeshStandardMaterial({
        map: logoTexture,
        roughness: 0.42,
        metalness: 0.02,
      });

      const frontFace = new THREE.Mesh(faceGeo, faceMat);
      frontFace.position.z = depth / 2 + 0.002;
      badgeGroup.add(frontFace);

      const backFace = new THREE.Mesh(faceGeo, faceMat);
      backFace.position.z = -(depth / 2 + 0.002);
      backFace.rotation.y = Math.PI;
      badgeGroup.add(backFace);

      // Signature Tjap Macan crimson outer seal ring
      const crimsonRingGeo = new THREE.TorusGeometry(radius + 0.035, 0.026, 24, 96);
      const crimsonRingMat = new THREE.MeshStandardMaterial({
        color: 0xc81d1d,
        roughness: 0.3,
        metalness: 0.22,
      });
      const crimsonRing = new THREE.Mesh(crimsonRingGeo, crimsonRingMat);
      badgeGroup.add(crimsonRing);

      // Floating warm golden-orange heritage halo ring
      const haloRingGeo = new THREE.TorusGeometry(radius + 0.32, 0.014, 16, 96);
      const haloRingMat = new THREE.MeshStandardMaterial({
        color: 0xeca036,
        metalness: 0.72,
        roughness: 0.25,
        transparent: true,
        opacity: 0.68,
      });
      const haloRing = new THREE.Mesh(haloRingGeo, haloRingMat);
      haloRing.rotation.x = Math.PI * 0.36;
      haloRing.rotation.y = Math.PI * 0.14;
      badgeGroup.add(haloRing);

      // Ambient warm amber floating particles across the scene
      const particleCount = variant === 'banner' ? 56 : variant === 'hero' ? 44 : 26;
      const positions = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount; i++) {
        const angle = (i / particleCount) * Math.PI * 2;
        const spreadX = variant === 'banner' ? 2.6 : 1.9;
        const r = radius + 0.35 + (i % 4) * 0.32;
        positions[i * 3] = Math.cos(angle) * r * (spreadX / 1.9);
        positions[i * 3 + 1] = Math.sin(angle) * (r * 0.62);
        positions[i * 3 + 2] = (Math.random() - 0.5) * 1.1 - 0.3;
      }
      const particlesGeo = new THREE.BufferGeometry();
      particlesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const particlesMat = new THREE.PointsMaterial({
        color: 0xd97724,
        size: 0.055,
        transparent: true,
        opacity: 0.65,
      });
      const particles = new THREE.Points(particlesGeo, particlesMat);
      scene.add(particles);

      let targetX = 0;
      let targetY = 0;
      let currentX = 0;
      let currentY = 0;

      const handlePointerMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        targetX = nx * 0.45;
        targetY = -ny * 0.32;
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
        const h = container.clientHeight || 220;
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

        currentX += (targetX - currentX) * 0.08;
        currentY += (targetY - currentY) * 0.08;
        spinCurrentRef.current += (spinTargetRef.current - spinCurrentRef.current) * 0.08;

        badgeGroup.position.y = Math.sin(t * 1.45) * 0.075;
        badgeGroup.rotation.y = Math.sin(t * 0.7) * 0.24 + currentX + spinCurrentRef.current;
        badgeGroup.rotation.x = Math.cos(t * 0.6) * 0.06 - currentY;

        haloRing.rotation.z = t * 0.42;
        particles.rotation.z = t * 0.05;

        renderer?.render(scene, camera);
      };

      animate();

      return () => {
        cancelAnimationFrame(animationId);
        container.removeEventListener('pointermove', handlePointerMove);
        container.removeEventListener('pointerleave', handlePointerLeave);
        resizeObserver.disconnect();
        bodyGeo.dispose();
        bodyMat.dispose();
        faceGeo.dispose();
        faceMat.dispose();
        logoTexture.dispose();
        crimsonRingGeo.dispose();
        crimsonRingMat.dispose();
        haloRingGeo.dispose();
        haloRingMat.dispose();
        particlesGeo.dispose();
        particlesMat.dispose();
        renderer?.dispose();
      };
    } catch {
      queueMicrotask(() => setWebglFailed(true));
    }
  }, [variant, webglFailed]);

  const handleSpin = () => {
    spinTargetRef.current += Math.PI * 2;
  };

  if (webglFailed) {
    return (
      <div
        onClick={handleSpin}
        className={`relative flex flex-col items-center justify-center rounded-2xl bg-leopard-subtle p-4 cursor-pointer ${className}`}
      >
        <img
          src={tjapMacanLogo}
          alt="Logo Tjap Macan"
          className="h-36 w-36 rounded-full object-cover border-2 border-[#C81D1D]/45 shadow-md"
        />
      </div>
    );
  }

  return (
    <div className={`relative group ${className}`}>
      <div
        ref={containerRef}
        onClick={handleSpin}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleSpin();
          }
        }}
        aria-label="Logo 3D Kafe Tjap Macan interaktif, klik untuk memutar"
        className="h-full w-full cursor-pointer select-none outline-none"
      />
      <button
        type="button"
        onClick={handleSpin}
        className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#D97724]/30 bg-white/92 px-3 py-1 text-[11px] font-bold text-[#1D140E] shadow-xs backdrop-blur-md transition hover:border-[#D97724] hover:bg-white active:scale-95"
      >
        <RotateCw className="h-3 w-3 text-[#D97724]" />
        <span>Putar 3D</span>
      </button>
    </div>
  );
}
