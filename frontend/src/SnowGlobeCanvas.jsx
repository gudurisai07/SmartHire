import { useEffect, useRef } from 'react';

/**
 * Interactive 3D Snow Globe & orbital career-intelligence visualization.
 * Lightweight DPR-aware Canvas engine with graceful reduced-motion fallback.
 */
export default function SnowGlobeCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let width = 420;
    let height = 420;
    let frameId = 0;
    let pointerX = 0;
    let pointerY = 0;

    const particles = Array.from({ length: 78 }, (_, index) => {
      const phi = Math.acos(1 - (2 * (index + 0.5)) / 78);
      const theta = Math.PI * (1 + Math.sqrt(5)) * index;
      return {
        phi,
        theta,
        radius: 0.62 + ((index * 17) % 35) / 100,
        size: 1.4 + ((index * 7) % 24) / 12,
        hue: index % 3 === 0 ? '#F38C2B' : index % 3 === 1 ? '#E7D7BA' : '#6C84C9',
      };
    });

    function resize() {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(240, rect.width || 420);
      height = Math.max(240, rect.height || 420);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function onMove(event) {
      const rect = canvas.getBoundingClientRect();
      pointerX = ((event.clientX - rect.left) / rect.width - 0.5) * 0.8;
      pointerY = ((event.clientY - rect.top) / rect.height - 0.5) * 0.8;
    }

    resize();
    window.addEventListener('resize', resize);
    canvas.addEventListener('pointermove', onMove);

    let t = 0;
    function draw() {
      t += prefersReduced ? 0 : 0.0065;
      const cx = width / 2;
      const cy = height / 2;
      const R = Math.min(width, height) * 0.36;

      ctx.clearRect(0, 0, width, height);

      // Inner ambient core glow
      const coreGrad = ctx.createRadialGradient(cx, cy, R * 0.05, cx, cy, R * 1.15);
      coreGrad.addColorStop(0, 'rgba(243, 140, 43, 0.34)');
      coreGrad.addColorStop(0.45, 'rgba(231, 215, 186, 0.16)');
      coreGrad.addColorStop(1, 'rgba(27, 39, 74, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Tilted orbital rings
      ctx.save();
      ctx.translate(cx, cy);
      for (let i = 0; i < 3; i += 1) {
        ctx.save();
        ctx.rotate(t * (i % 2 === 0 ? 0.65 : -0.45) + i * 1.05 + pointerX * 0.35);
        ctx.scale(1, 0.38 + i * 0.12);
        ctx.strokeStyle = i === 0
          ? 'rgba(243, 140, 43, 0.56)'
          : i === 1
            ? 'rgba(231, 215, 186, 0.45)'
            : 'rgba(108, 132, 201, 0.42)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, R * (0.9 + i * 0.14), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // Project 3D Fibonacci sphere nodes
      const projected = particles.map((p) => {
        const angleY = p.theta + t + pointerX;
        const x0 = Math.sin(p.phi) * Math.cos(angleY);
        const y0 = Math.cos(p.phi);
        const z0 = Math.sin(p.phi) * Math.sin(angleY);
        const tilt = 0.25 + pointerY * 0.5;
        const y = y0 * Math.cos(tilt) - z0 * Math.sin(tilt);
        const z = y0 * Math.sin(tilt) + z0 * Math.cos(tilt);
        const depth = (z + 1.4) / 2.4;
        return {
          x: cx + x0 * R * p.radius * (0.85 + depth * 0.28),
          y: cy + y * R * p.radius * (0.85 + depth * 0.28),
          depth,
          size: p.size * (0.65 + depth * 0.8),
          hue: p.hue,
        };
      }).sort((a, b) => a.depth - b.depth);

      // Subtle neural connections between near nodes
      ctx.lineWidth = 0.7;
      for (let i = 0; i < projected.length; i += 2) {
        const a = projected[i];
        for (let j = i + 1; j < Math.min(i + 10, projected.length); j += 1) {
          const b = projected[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < R * 0.58) {
            ctx.strokeStyle = `rgba(146, 152, 255, ${(1 - dist / (R * 0.58)) * 0.26 * a.depth})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Draw glowing particles
      for (const p of projected) {
        ctx.globalAlpha = 0.28 + p.depth * 0.72;
        ctx.fillStyle = p.hue;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Central SmartHire AI emblem
      ctx.save();
      ctx.translate(cx, cy);
      const badgeGrad = ctx.createLinearGradient(-28, -28, 28, 28);
      badgeGrad.addColorStop(0, '#F38C2B');
      badgeGrad.addColorStop(1, '#1B274A');
      ctx.fillStyle = badgeGrad;
      ctx.shadowColor = 'rgba(243, 140, 43, 0.65)';
      ctx.shadowBlur = 26;
      ctx.beginPath();
      ctx.roundRect(-28, -28, 56, 56, 18);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(235, 232, 255, 0.6)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 22px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('AI', 0, 1);
      ctx.restore();

      if (!prefersReduced) frameId = window.requestAnimationFrame(draw);
    }

    draw();
    return () => {
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointermove', onMove);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, []);

  return <canvas ref={canvasRef} aria-label="Interactive 3D SmartHire AI matching sphere" />;
}
