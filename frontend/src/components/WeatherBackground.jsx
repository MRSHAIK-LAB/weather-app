import React, { useEffect, useRef, useState } from "react";

function CloudSvg({ className, variant = "light" }) {
  const fill =
    variant === "storm"
      ? "rgba(51, 65, 85, 0.72)"
      : variant === "dark"
      ? "rgba(100, 116, 139, 0.55)"
      : "rgba(255, 255, 255, 0.72)";
  return (
    <svg
      className={className}
      viewBox="0 0 240 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M48 84H196C213.673 84 228 69.6731 228 52C228 35.6762 215.764 22.2121 199.927 20.2444C193.249 8.1518 180.371 0 165.5 0C147.829 0 132.87 11.5356 127.717 27.4931C122.411 23.4178 115.774 21 108.5 21C91.103 21 77 35.103 77 52.5C77 53.6815 77.0651 54.8481 77.1921 55.9963C73.7989 54.7069 70.119 54 66.2727 54C49.5535 54 36 67.4315 36 84H48Z"
        fill={fill}
      />
    </svg>
  );
}

export default function WeatherBackground({ scene = "home" }) {
  const canvasRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const needsParticles = ["clear-night", "rain", "storm", "snow"].includes(scene);
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    let rafId = null;
    let width = 0;
    let height = 0;
    let particles = [];

    const setup = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isMobile = width < 768;
      particles = [];

      if (scene === "clear-night") {
        const count = isMobile ? 42 : 95;
        for (let i = 0; i < count; i += 1) {
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height * 0.78,
            r: 0.7 + Math.random() * 1.7,
            phase: Math.random() * Math.PI * 2,
            speed: 0.015 + Math.random() * 0.025,
          });
        }
      } else if (scene === "rain" || scene === "storm") {
        const count = isMobile ? 42 : scene === "storm" ? 110 : 85;
        for (let i = 0; i < count; i += 1) {
          particles.push({
            x: Math.random() * (width + 80) - 40,
            y: Math.random() * height,
            len: 12 + Math.random() * 14,
            speed: (scene === "storm" ? 13 : 10) + Math.random() * 5,
            wind: scene === "storm" ? -2.2 : -1.1,
            alpha: 0.25 + Math.random() * 0.38,
          });
        }
      } else if (scene === "snow") {
        const count = isMobile ? 32 : 75;
        for (let i = 0; i < count; i += 1) {
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            r: 1.5 + Math.random() * 2.8,
            speedY: 0.9 + Math.random() * 1.4,
            swayAmp: 0.4 + Math.random() * 0.8,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.45 + Math.random() * 0.45,
          });
        }
      }
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      if (!needsParticles) return;

      if (scene === "clear-night") {
        for (const s of particles) {
          if (!reducedMotion) s.phase += s.speed;
          const opacity = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(s.phase));
          ctx.fillStyle = `rgba(248, 250, 252, ${opacity.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (scene === "rain" || scene === "storm") {
        ctx.lineWidth = 1.3;
        ctx.lineCap = "round";
        for (const d of particles) {
          ctx.strokeStyle = `rgba(186, 230, 253, ${d.alpha})`;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x + d.wind * 1.6, d.y + d.len);
          ctx.stroke();
          if (!reducedMotion) {
            d.x += d.wind;
            d.y += d.speed;
            if (d.y > height + 20) {
              d.y = -20;
              d.x = Math.random() * (width + 80) - 40;
            }
          }
        }
      } else if (scene === "snow") {
        for (const f of particles) {
          ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
          if (!reducedMotion) {
            f.phase += 0.025;
            f.y += f.speedY;
            f.x += Math.sin(f.phase) * f.swayAmp;
            if (f.y > height + 10) {
              f.y = -10;
              f.x = Math.random() * width;
            }
          }
        }
      }
    };

    setup();
    drawFrame();

    const loop = () => {
      drawFrame();
      rafId = requestAnimationFrame(loop);
    };

    if (needsParticles && !reducedMotion) {
      rafId = requestAnimationFrame(loop);
    }

    const handleResize = () => {
      setup();
      drawFrame();
    };
    window.addEventListener("resize", handleResize);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
    };
  }, [scene, reducedMotion]);

  const showSun = scene === "home" || scene === "clear-day";
  const showMoon = scene === "clear-night";
  const showLightClouds = scene === "home" || scene === "clear-day";
  const showDenseClouds = scene === "cloudy" || scene === "rain" || scene === "storm";
  const showFog = scene === "fog";
  const showStormFlash = scene === "storm";
  const cloudVariant = scene === "storm" ? "storm" : scene === "rain" ? "dark" : "light";

  return (
    <div className={`weather-bg scene-${scene}`} aria-hidden="true">
      <div className="weather-bg-sky" />

      {/* Sun & Rays */}
      <div className={`bg-layer ${showSun ? "is-visible" : ""}`}>
        <div className="bg-sun-wrap">
          <div className="bg-sun-halo" />
          <div className="bg-sun-rays" />
          <div className="bg-sun-core" />
        </div>
      </div>

      {/* Moon */}
      <div className={`bg-layer ${showMoon ? "is-visible" : ""}`}>
        <div className="bg-moon-wrap">
          <div className="bg-moon-halo" />
          <div className="bg-moon-core" />
        </div>
      </div>

      {/* Light Drifting Clouds (Home & Clear Day) */}
      <div className={`bg-layer ${showLightClouds ? "is-visible" : ""}`}>
        <CloudSvg className="bg-cloud cloud-1" variant="light" />
        <CloudSvg className="bg-cloud cloud-2" variant="light" />
        <CloudSvg className="bg-cloud cloud-3" variant="light" />
      </div>

      {/* Layered Overcast / Rain / Storm Clouds */}
      <div className={`bg-layer ${showDenseClouds ? "is-visible" : ""}`}>
        <CloudSvg className="bg-cloud cloud-dense-1" variant={cloudVariant} />
        <CloudSvg className="bg-cloud cloud-dense-2" variant={cloudVariant} />
        <CloudSvg className="bg-cloud cloud-dense-3" variant={cloudVariant} />
        <CloudSvg className="bg-cloud cloud-dense-4" variant={cloudVariant} />
      </div>

      {/* Fog / Mist Layers */}
      <div className={`bg-layer ${showFog ? "is-visible" : ""}`}>
        <div className="bg-fog-band fog-band-1" />
        <div className="bg-fog-band fog-band-2" />
        <div className="bg-fog-band fog-band-3" />
      </div>

      {/* Lightning Flash */}
      <div className={`bg-layer bg-lightning ${showStormFlash ? "is-visible" : ""}`} />

      {/* 60fps Canvas Particles (Stars, Rain, Snow) */}
      <canvas ref={canvasRef} className="bg-canvas" />
    </div>
  );
}
