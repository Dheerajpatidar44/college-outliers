"use client";

import React, { useEffect, useRef, useState } from "react";
import { Sparkles, Trophy } from "lucide-react";

const COLORS = [
  "#03EF62",
  "#00D1FF",
  "#7933FF",
  "#FFB800",
  "#FF3B6B",
  "#FF6B00",
  "#FFFFFF",
];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  rotation: number;
  vr: number;
  alpha: number;
  shape: "rect" | "circle";
}

export interface CelebrationEvent {
  id: number;
  points: number;
  label?: string;
}

export function ConfettiBurst({
  event,
}: {
  event: CelebrationEvent | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [visible, setVisible] = useState(false);

  // Preload SFX so it fires at 0ms right alongside the confetti pop
  useEffect(() => {
    const audio = new Audio("/sounds/partypopsfx.mp3");
    audio.preload = "auto";
    audio.volume = 0.85;
    audioRef.current = audio;
  }, []);

  useEffect(() => {
    if (!event || event.id <= 0) return;
    setVisible(true);

    const audio = audioRef.current;
    if (audio) {
      audio.currentTime = 0;
      audio.play().catch(() => {
        // Ignore browser autoplay restrictions silently
      });
    }

    const hideTimer = window.setTimeout(() => {
      setVisible(false);
    }, 2000);

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    let rafId = 0;

    if (canvas && ctx) {
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;

      const particles: Particle[] = [];
      const spawnBurst = (
        originX: number,
        originY: number,
        angleBase: number,
        count: number
      ) => {
        for (let i = 0; i < count; i++) {
          const angle = angleBase + (Math.random() - 0.5) * 1.05;
          const speed = 10 + Math.random() * 14;
          particles.push({
            x: originX,
            y: originY,
            vx: Math.cos(angle) * speed,
            vy: -Math.abs(Math.sin(angle) * speed) - (2 + Math.random() * 5),
            w: 7 + Math.random() * 7,
            h: 5 + Math.random() * 6,
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
            rotation: Math.random() * Math.PI * 2,
            vr: (Math.random() - 0.5) * 0.3,
            alpha: 1,
            shape: Math.random() > 0.3 ? "rect" : "circle",
          });
        }
      };

      // Triple vibrant party-popper burst for instant pop!
      spawnBurst(width * 0.14, height * 0.78, -Math.PI / 3.1, 60);
      spawnBurst(width * 0.86, height * 0.78, -Math.PI + Math.PI / 3.1, 60);
      spawnBurst(width * 0.5, height * 0.56, -Math.PI / 2, 40);

      const start = performance.now();
      const duration = 2000;

      const frame = (now: number) => {
        const elapsed = now - start;
        ctx.clearRect(0, 0, width, height);

        for (const p of particles) {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.36;
          p.vx *= 0.985;
          p.rotation += p.vr;
          p.alpha = Math.max(0, 1 - Math.pow(elapsed / duration, 2));

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          if (p.shape === "circle") {
            ctx.beginPath();
            ctx.arc(0, 0, p.w / 2.6, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          }
          ctx.restore();
        }

        if (elapsed < duration) {
          rafId = requestAnimationFrame(frame);
        } else {
          ctx.clearRect(0, 0, width, height);
        }
      };

      rafId = requestAnimationFrame(frame);
    }

    return () => {
      window.clearTimeout(hideTimer);
      if (rafId) cancelAnimationFrame(rafId);
      if (canvas && ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };
  }, [event]);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[70]"
      />
      {visible && event && (
        <div className="pointer-events-none fixed inset-0 z-[65] flex items-center justify-center bg-[#05192D]/20 backdrop-blur-[1px]">
          <div className="animate-bounce rounded-2xl border-2 border-[#03EF62] bg-[#05192D] px-8 py-6 text-center text-white shadow-[0_20px_60px_rgba(3,239,98,0.28)]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#03EF62] text-[#05192D] shadow-lg">
              <Trophy className="h-7 w-7" />
            </div>
            <p className="mt-3 inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#03EF62]">
              <Sparkles className="h-3.5 w-3.5" />
              {event.label || "Points Earned"}
            </p>
            <p className="mt-1 font-headline text-[40px] font-extrabold leading-none tracking-[-0.03em] text-white tabular-nums">
              +{event.points} <span className="text-[20px] text-[#03EF62]">pts</span>
            </p>
          </div>
        </div>
      )}
    </>
  );
}
