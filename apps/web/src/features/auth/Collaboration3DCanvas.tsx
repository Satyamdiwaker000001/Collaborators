import React, { useEffect, useRef } from 'react';

interface Node3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  role: 'admin' | 'mentor' | 'developer' | 'hub';
  pulse: number;
}

/**
 * High-performance, canvas-accelerated 3D connected-collaboration visual.
 * Renders an orbital structure with depth-projected nodes, dynamic perspective lighting,
 * and mouse-responsive 3D parallax. Fully responsive and respects prefers-reduced-motion.
 */
export const Collaboration3DCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = canvas.parentElement?.clientWidth || 800);
    let height = (canvas.height = canvas.parentElement?.clientHeight || 600);

    const handleResize = () => {
      if (!canvas.parentElement) return;
      width = canvas.width = canvas.parentElement.clientWidth;
      height = canvas.height = canvas.parentElement.clientHeight;
    };
    window.addEventListener('resize', handleResize);

    // Parallax target and smooth current state
    const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / width - 0.5;
      const ny = (e.clientY - rect.top) / height - 0.5;
      mouse.targetX = nx * 1.2;
      mouse.targetY = ny * 1.2;
    };
    window.addEventListener('mousemove', handleMouseMove);

    // Check prefers-reduced-motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Generate 3D nodes
    const nodeCount = 38;
    const nodes: Node3D[] = [];
    const roles: ('admin' | 'mentor' | 'developer')[] = ['admin', 'mentor', 'developer'];

    // Center hub node
    nodes.push({
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      radius: 7,
      role: 'hub',
      pulse: 0,
    });

    for (let i = 1; i < nodeCount; i++) {
      const radius = 120 + Math.random() * 220;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI;

      nodes.push({
        x: radius * Math.cos(theta) * Math.cos(phi),
        y: radius * Math.sin(phi),
        z: radius * Math.sin(theta) * Math.cos(phi),
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        vz: (Math.random() - 0.5) * 0.4,
        radius: 3 + Math.random() * 3,
        role: roles[i % 3]!,
        pulse: Math.random() * Math.PI * 2,
      });
    }

    let angleY = 0;
    let angleX = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Smooth mouse damping
      mouse.x += (mouse.targetX - mouse.x) * 0.05;
      mouse.y += (mouse.targetY - mouse.y) * 0.05;

      if (!prefersReducedMotion) {
        angleY += 0.003;
        angleX = Math.sin(angleY * 0.5) * 0.15;
      }

      const totalAngleY = angleY + mouse.x * 0.8;
      const totalAngleX = angleX - mouse.y * 0.8;

      const cosY = Math.cos(totalAngleY);
      const sinY = Math.sin(totalAngleY);
      const cosX = Math.cos(totalAngleX);
      const sinX = Math.sin(totalAngleX);

      const fov = 420;
      const centerX = width / 2;
      const centerY = height / 2;

      // Project nodes with 3D rotation
      const projected = nodes.map((node) => {
        // Rotate around Y
        let x1 = node.x * cosY - node.z * sinY;
        let z1 = node.z * cosY + node.x * sinY;

        // Rotate around X
        let y2 = node.y * cosX - z1 * sinX;
        let z2 = z1 * cosX + node.y * sinX;

        // Perspective scale
        const scale = fov / (fov + z2 + 300);
        const px = centerX + x1 * scale;
        const py = centerY + y2 * scale;
        const alpha = Math.max(0.12, Math.min(1, (z2 + 300) / 450));

        node.pulse += 0.03;

        return {
          node,
          px,
          py,
          scale,
          alpha,
          z2,
        };
      });

      // Sort by depth (painters algorithm)
      projected.sort((a, b) => b.z2 - a.z2);

      // Draw connection lines
      for (let i = 0; i < projected.length; i++) {
        const p1 = projected[i]!;
        for (let j = i + 1; j < projected.length; j++) {
          const p2 = projected[j]!;
          const dx = p1.px - p2.px;
          const dy = p1.py - p2.py;
          const dist = Math.sqrt(dx * dx + dy * dy);

          const maxDist = 140 * ((p1.scale + p2.scale) / 2);
          if (dist < maxDist) {
            const lineAlpha = (1 - dist / maxDist) * 0.28 * Math.min(p1.alpha, p2.alpha);
            ctx.beginPath();
            ctx.moveTo(p1.px, p1.py);
            ctx.lineTo(p2.px, p2.py);

            // Dynamic gradient between nodes
            const gradient = ctx.createLinearGradient(p1.px, p1.py, p2.px, p2.py);
            gradient.addColorStop(0, `rgba(56, 189, 248, ${lineAlpha})`);
            gradient.addColorStop(0.5, `rgba(129, 140, 248, ${lineAlpha * 1.2})`);
            gradient.addColorStop(1, `rgba(168, 85, 247, ${lineAlpha})`);

            ctx.strokeStyle = gradient;
            ctx.lineWidth = 1 * ((p1.scale + p2.scale) / 2);
            ctx.stroke();
          }
        }
      }

      // Draw 3D nodes
      for (const p of projected) {
        const r = p.node.radius * p.scale;
        const pulseEffect = Math.sin(p.node.pulse) * 1.5;

        // Ambient outer glow
        const glowRadius = Math.max(r * 2.5 + pulseEffect, 1);
        const glow = ctx.createRadialGradient(p.px, p.py, 0, p.px, p.py, glowRadius);

        let coreColor = 'rgba(56, 189, 248, ';
        if (p.node.role === 'admin') coreColor = 'rgba(129, 140, 248, ';
        if (p.node.role === 'mentor') coreColor = 'rgba(168, 85, 247, ';
        if (p.node.role === 'developer') coreColor = 'rgba(34, 211, 238, ';
        if (p.node.role === 'hub') coreColor = 'rgba(99, 102, 241, ';

        glow.addColorStop(0, `${coreColor}${0.6 * p.alpha})`);
        glow.addColorStop(1, `${coreColor}0)`);

        ctx.beginPath();
        ctx.arc(p.px, p.py, glowRadius, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.fill();

        // Node core sphere
        ctx.beginPath();
        ctx.arc(p.px, p.py, Math.max(r, 0.5), 0, Math.PI * 2);
        ctx.fillStyle = `${coreColor}${p.alpha})`;
        ctx.shadowColor = `${coreColor}0.8)`;
        ctx.shadowBlur = 10 * p.scale;
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none opacity-80"
      aria-hidden="true"
    />
  );
};
