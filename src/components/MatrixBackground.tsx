import React, { useEffect, useRef } from 'react';

interface MatrixProps {
  color?: string;
  className?: string;
}

export const MatrixBackground: React.FC<MatrixProps> = ({ color = '#8DB600', className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Resize canvas
    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // Matrix characters
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%^&*()_+{}|:"<>?~`-=[]\',./\\';
    const letters = chars.split('');

    const fontSize = 14;
    const columns = Math.ceil(canvas.width / fontSize);

    // Initial y positions
    const drops = Array.from({ length: columns }).fill(1) as number[];

    const draw = () => {
      // Semi-transparent black background to create trail effect
      ctx.fillStyle = 'rgba(0, 5, 0, 0.08)'; 
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = color; // Apple Green / Neon Green
      ctx.font = `${fontSize}px JetBrains Mono, monospace`;
      ctx.textAlign = 'center';

      for (let i = 0; i < drops.length; i++) {
        const text = letters[Math.floor(Math.random() * letters.length)];
        const x = i * fontSize + fontSize / 2;
        const y = drops[i] * fontSize;

        // Add glow effect to the leading character occasionally
        if (Math.random() > 0.95) {
          ctx.shadowBlur = 5;
          ctx.shadowColor = color;
          ctx.fillStyle = '#FFFFFF';
        } else {
          ctx.shadowBlur = 0;
          ctx.fillStyle = color;
        }

        ctx.fillText(text, x, y);

        // Reset drop occasionally to stagger them
        if (y > canvas.height && Math.random() > 0.975) {
          drops[i] = 0;
        }

        drops[i]++;
      }
    };

    const interval = setInterval(draw, 33); // ~30fps

    return () => {
      clearInterval(interval);
      window.removeEventListener('resize', resize);
    };
  }, [color]);

  return (
    <canvas 
      ref={canvasRef} 
      className={`absolute inset-0 w-full h-full object-cover opacity-30 ${className}`} 
      style={{ mixBlendMode: 'screen' }}
    />
  );
};
