'use client';

import { useEffect, useRef } from 'react';

/**
 * Lightweight canvas particle field — soft glowing dots drifting slowly,
 * with faint connecting lines when nodes are near each other. Sits behind
 * all page content (z-index -1, above .app-bg's mesh gradient at -2).
 * Respects prefers-reduced-motion by rendering a single static frame.
 */
export default function ParticleField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const PALETTE = [
      'rgba(255,255,255,', // white
      'rgba(200,200,205,', // light gray
      'rgba(150,150,158,', // mid gray
    ];

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    type Node = { x: number; y: number; vx: number; vy: number; r: number; color: string };
    let nodes: Node[] = [];

    function initNodes() {
      const count = Math.max(24, Math.min(60, Math.floor((width * height) / 28000)));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.18,
        vy: (Math.random() - 0.5) * 0.18,
        r: Math.random() * 1.6 + 0.6,
        color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
      }));
    }

    function resize() {
      width = canvas.width = window.innerWidth * dpr;
      height = canvas.height = window.innerHeight * dpr;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.scale(dpr, dpr);
      initNodes();
    }

    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.width = window.innerWidth * dpr;
    height = canvas.height = window.innerHeight * dpr;
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    ctx.scale(dpr, dpr);
    initNodes();

    const logicalW = () => window.innerWidth;
    const logicalH = () => window.innerHeight;

    let raf = 0;
    const LINK_DIST = 130;

    function frame() {
      ctx.clearRect(0, 0, logicalW(), logicalH());

      for (const n of nodes) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > logicalW()) n.vx *= -1;
        if (n.y < 0 || n.y > logicalH()) n.vy *= -1;
      }

      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < LINK_DIST) {
            const opacity = (1 - dist / LINK_DIST) * 0.12;
            ctx.strokeStyle = `rgba(255,255,255,${opacity})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      for (const n of nodes) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = `${n.color}0.55)`;
        ctx.shadowColor = `${n.color}0.8)`;
        ctx.shadowBlur = 6;
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        raf = requestAnimationFrame(frame);
      }
    }

    frame();

    function handleResize() {
      resize();
      if (prefersReducedMotion) frame();
    }
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: -1, opacity: 0.55 }}
    />
  );
}
