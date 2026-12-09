import React, { useEffect, useRef, useState } from "react";

function CloudSvg({ className, variant = "light" }) {
  const fill =
    variant === "storm"
      ? "rgba(30, 41, 59, 0.86)"
      : variant === "dark"
      ? "rgba(71, 85, 105, 0.76)"
      : "rgba(255, 255, 255, 0.84)";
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

function drawSnowflakeCrystal(ctx, x, y, radius, angle, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Subtle icy halo so flakes stay visible even on bright winter skies
  ctx.strokeStyle = `rgba(56, 189, 248, ${(alpha * 0.45).toFixed(2)})`;
  ctx.lineWidth = Math.max(2.2, radius * 0.28);
  ctx.lineCap = "round";
  for (let i = 0; i < 6; i += 1) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius);
    ctx.stroke();
  }

  ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
  ctx.lineWidth = Math.max(1.2, radius * 0.16);
  for (let i = 0; i < 6; i += 1) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius);
    ctx.moveTo(0, -radius * 0.55);
    ctx.lineTo(-radius * 0.26, -radius * 0.8);
    ctx.moveTo(0, -radius * 0.55);
    ctx.lineTo(radius * 0.26, -radius * 0.8);
    ctx.stroke();
  }
  ctx.restore();
}

export default function WeatherBackground({
  scene = "clear-day",
  season = "summer",
  windSpeed = 14,
  windDirection = 220,
  intensity = 0.7,
}) {
  const canvasRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const clampedWind = Math.max(0, Math.min(80, Number(windSpeed || 0)));
  const clampedIntensity = Math.max(0.2, Math.min(1, Number(intensity || 0.7)));
  const isWindy = clampedWind >= 28;
  const isSnow = scene === "snow";
  const isStorm = scene === "storm";
  const isRain = scene === "rain" || isStorm;
  const isNight = scene === "clear-night";
  const isFog = scene === "fog";
  const isCloudy = scene === "cloudy" || isRain;
  const isClearDay = scene === "clear-day";

  // Wind-driven CSS animation tuning
  const windRatio = clampedWind / 80;
  const swayDeg = (0.8 + windRatio * 6.5).toFixed(2);
  const swayDur = (7.2 - windRatio * 4.8).toFixed(2);
  const cloudDurationScale = Math.max(0.32, 1 - windRatio * 0.65);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const needsParticles = isNight || isRain || isSnow || isWindy;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    let rafId = null;
    let width = 0;
    let height = 0;
    let stars = [];
    let shootingStars = [];
    let fireflies = [];
    let drops = [];
    let splashes = [];
    let flakes = [];
    let leaves = [];
    let shootTimer = 0;

    // Slant rain based on wind speed & wind direction (-1 left, +1 right)
    const dirSign = Math.sin((Number(windDirection || 220) * Math.PI) / 180) >= 0 ? 1 : -1;
    const rainWindX = dirSign * (0.8 + windRatio * 4.5);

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
      stars = [];
      shootingStars = [];
      fireflies = [];
      drops = [];
      splashes = [];
      flakes = [];
      leaves = [];

      if (isNight) {
        const starCount = Math.round((isMobile ? 42 : 95) * (0.6 + clampedIntensity * 0.4));
        for (let i = 0; i < starCount; i += 1) {
          stars.push({
            x: Math.random() * width,
            y: Math.random() * height * 0.66,
            r: 0.7 + Math.random() * 1.7,
            phase: Math.random() * Math.PI * 2,
            speed: 0.015 + Math.random() * 0.025,
          });
        }
        const flyCount = isMobile ? 10 : 22;
        for (let i = 0; i < flyCount; i += 1) {
          fireflies.push({
            x: Math.random() * width,
            y: height * 0.66 + Math.random() * (height * 0.28),
            vx: (Math.random() - 0.5) * 0.45,
            vy: (Math.random() - 0.5) * 0.3,
            phase: Math.random() * Math.PI * 2,
            r: 1.6 + Math.random() * 1.6,
          });
        }
      }

      if (isRain) {
        const baseCount = isMobile ? (isStorm ? 52 : 38) : isStorm ? 130 : 90;
        const count = Math.round(baseCount * (0.45 + clampedIntensity * 0.65));
        for (let i = 0; i < count; i += 1) {
          drops.push({
            x: Math.random() * (width + 140) - 70,
            y: Math.random() * height,
            len: 14 + Math.random() * 16,
            speed: (isStorm ? 14 : 10.5) + Math.random() * 5,
            alpha: 0.38 + Math.random() * 0.4,
          });
        }
      }

      if (isSnow) {
        const baseCount = isMobile ? 36 : 85;
        const count = Math.round(baseCount * (0.45 + clampedIntensity * 0.65));
        for (let i = 0; i < count; i += 1) {
          flakes.push({
            x: Math.random() * width,
            y: Math.random() * height,
            r: 4 + Math.random() * 6.5,
            speedY: 0.8 + Math.random() * 1.4,
            swayAmp: 0.45 + Math.random() * 0.9,
            phase: Math.random() * Math.PI * 2,
            angle: Math.random() * Math.PI,
            spin: (Math.random() - 0.5) * 0.022,
            alpha: 0.65 + Math.random() * 0.32,
          });
        }
      }

      if (isWindy && !isSnow) {
        const leafCount = isMobile ? 10 : 22;
        for (let i = 0; i < leafCount; i += 1) {
          leaves.push({
            x: Math.random() * width,
            y: height * 0.25 + Math.random() * (height * 0.65),
            vx: (2.8 + windRatio * 4.5) * dirSign,
            vy: -0.3 + Math.random() * 0.9,
            size: 4 + Math.random() * 4.2,
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.09,
            color:
              season === "autumn"
                ? "rgba(234, 88, 12, 0.78)"
                : season === "winter"
                ? "rgba(148, 163, 184, 0.75)"
                : "rgba(34, 197, 94, 0.72)",
          });
        }
      }
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      if (!needsParticles) return;

      if (isNight) {
        for (const s of stars) {
          if (!reducedMotion) s.phase += s.speed;
          const opacity = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(s.phase));
          ctx.fillStyle = `rgba(248, 250, 252, ${opacity.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }

        if (!reducedMotion) {
          shootTimer += 1;
          if (shootTimer > 210 && shootingStars.length < 1 && Math.random() < 0.03) {
            shootTimer = 0;
            shootingStars.push({
              x: width * (0.2 + Math.random() * 0.6),
              y: height * (0.05 + Math.random() * 0.22),
              vx: 9,
              vy: 4.5,
              life: 1,
            });
          }
          for (let i = shootingStars.length - 1; i >= 0; i -= 1) {
            const st = shootingStars[i];
            ctx.strokeStyle = `rgba(248, 250, 252, ${st.life.toFixed(2)})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(st.x, st.y);
            ctx.lineTo(st.x - st.vx * 5, st.y - st.vy * 5);
            ctx.stroke();
            st.x += st.vx;
            st.y += st.vy;
            st.life -= 0.03;
            if (st.life <= 0) shootingStars.splice(i, 1);
          }
        }

        for (const f of fireflies) {
          if (!reducedMotion) {
            f.phase += 0.05;
            f.x += f.vx;
            f.y += f.vy + Math.sin(f.phase) * 0.15;
            if (f.x < 0) f.x = width;
            if (f.x > width) f.x = 0;
            if (f.y < height * 0.64) f.y = height * 0.92;
            if (f.y > height * 0.96) f.y = height * 0.66;
          }
          const glow = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(f.phase));
          ctx.fillStyle = `rgba(253, 224, 71, ${(glow * 0.85).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (isRain) {
        ctx.lineWidth = 1.45;
        ctx.lineCap = "round";
        const groundY = height - 22;
        for (const d of drops) {
          ctx.strokeStyle = `rgba(224, 242, 254, ${d.alpha})`;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x + rainWindX * 1.7, d.y + d.len);
          ctx.stroke();

          if (!reducedMotion) {
            d.x += rainWindX;
            d.y += d.speed;
            if (d.y > groundY) {
              if (splashes.length < 40 && Math.random() < 0.38) {
                splashes.push({
                  x: d.x,
                  y: groundY - Math.random() * 24,
                  r: 1.5,
                  alpha: 0.65,
                });
              }
              d.y = -20;
              d.x = Math.random() * (width + 140) - 70;
            }
          }
        }

        for (let i = splashes.length - 1; i >= 0; i -= 1) {
          const sp = splashes[i];
          ctx.strokeStyle = `rgba(224, 242, 254, ${sp.alpha.toFixed(2)})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r, Math.PI, 0);
          ctx.stroke();
          sp.r += 0.75;
          sp.alpha -= 0.045;
          if (sp.alpha <= 0) splashes.splice(i, 1);
        }
      }

      if (isSnow) {
        for (const f of flakes) {
          drawSnowflakeCrystal(ctx, f.x, f.y, f.r, f.angle, f.alpha);
          if (!reducedMotion) {
            f.phase += 0.025;
            f.angle += f.spin;
            f.y += f.speedY;
            f.x += Math.sin(f.phase) * f.swayAmp + rainWindX * 0.32;
            if (f.y > height + 14) {
              f.y = -14;
              f.x = Math.random() * width;
            }
            if (f.x > width + 14) f.x = -14;
            if (f.x < -14) f.x = width + 14;
          }
        }
      }

      if (isWindy && leaves.length > 0) {
        for (const lf of leaves) {
          ctx.save();
          ctx.translate(lf.x, lf.y);
          ctx.rotate(lf.angle);
          ctx.fillStyle = lf.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, lf.size, lf.size * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          if (!reducedMotion) {
            lf.x += lf.vx;
            lf.y += lf.vy + Math.sin(lf.x * 0.02) * 0.4;
            lf.angle += lf.spin;
            if (lf.x > width + 24) lf.x = -24;
            if (lf.x < -24) lf.x = width + 24;
          }
        }
      }
    };

    setup();
    drawFrame();

    const loop = () => {
      if (document.visibilityState === "visible") {
        drawFrame();
        rafId = requestAnimationFrame(loop);
      } else {
        rafId = null;
      }
    };

    const startIfVisible = () => {
      if (needsParticles && !reducedMotion && document.visibilityState === "visible" && rafId === null) {
        rafId = requestAnimationFrame(loop);
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else {
        startIfVisible();
      }
    };

    const handleResize = () => {
      setup();
      drawFrame();
    };

    startIfVisible();
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("resize", handleResize);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("resize", handleResize);
    };
  }, [scene, season, isNight, isRain, isStorm, isSnow, isWindy, windDirection, windRatio, clampedIntensity, reducedMotion]);

  const cloudVariant = isStorm ? "storm" : isRain ? "dark" : "light";
  const showBareTrees = season === "winter";

  const rootClasses = [
    "weather-bg",
    `scene-${scene}`,
    `season-${season}`,
    isWindy ? "is-windy" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={rootClasses}
      aria-hidden="true"
      style={{
        "--sway-deg": `${swayDeg}deg`,
        "--sway-dur": `${swayDur}s`,
        "--cloud-scale": cloudDurationScale,
        "--fog-opacity": (0.45 + clampedIntensity * 0.45).toFixed(2),
      }}
    >
      <div className="weather-bg-sky" />

      {/* Sun & Rays */}
      <div className={`bg-layer ${isClearDay ? "is-visible" : ""}`}>
        <div className="bg-sun-wrap">
          <div className="bg-sun-halo" />
          <div className="bg-sun-rays" />
          <div className="bg-sun-core" />
        </div>
      </div>

      {/* Moon */}
      <div className={`bg-layer ${isNight ? "is-visible" : ""}`}>
        <div className="bg-moon-wrap">
          <div className="bg-moon-halo" />
          <div className="bg-moon-core" />
        </div>
      </div>

      {/* Light Drifting Clouds */}
      <div className={`bg-layer ${isClearDay ? "is-visible" : ""}`}>
        <CloudSvg className="bg-cloud cloud-1" variant="light" />
        <CloudSvg className="bg-cloud cloud-2" variant="light" />
        <CloudSvg className="bg-cloud cloud-3" variant="light" />
      </div>

      {/* Layered Overcast / Rain / Storm Clouds */}
      <div className={`bg-layer ${isCloudy ? "is-visible" : ""} ${isStorm ? "storm-clouds-lit" : ""}`}>
        <CloudSvg className="bg-cloud cloud-dense-1" variant={cloudVariant} />
        <CloudSvg className="bg-cloud cloud-dense-2" variant={cloudVariant} />
        <CloudSvg className="bg-cloud cloud-dense-3" variant={cloudVariant} />
        <CloudSvg className="bg-cloud cloud-dense-4" variant={cloudVariant} />
      </div>

      {/* Clear Day Flying Birds */}
      <div className={`bg-layer ${isClearDay ? "is-visible" : ""}`}>
        <svg className="bg-birds birds-1" viewBox="0 0 120 40" fill="none" aria-hidden="true">
          <path d="M5 20 Q12 12 18 20 Q24 12 31 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M46 12 Q52 6 57 12 Q62 6 68 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M78 24 Q83 18 88 24 Q93 18 98 24" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <svg className="bg-birds birds-2" viewBox="0 0 90 30" fill="none" aria-hidden="true">
          <path d="M8 16 Q14 10 20 16 Q26 10 32 16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M48 10 Q53 5 58 10 Q63 5 68 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </div>

      {/* Lightning Flash */}
      <div className={`bg-layer bg-lightning ${isStorm ? "is-visible" : ""}`} />

      {/* 60fps Canvas Particles */}
      <canvas ref={canvasRef} className="bg-canvas" />

      {/* ALWAYS-VISIBLE Parallax Landscape (3 Rolling Hills, Trees, Bushes, Grass, Windmill, House) */}
      <div className="bg-landscape">
        {/* Far Hill */}
        <svg className="hill-svg hill-far" viewBox="0 0 1440 240" preserveAspectRatio="none">
          <path
            d="M0,145 C220,70 420,175 700,110 C980,45 1200,155 1440,90 L1440,240 L0,240 Z"
            fill="var(--hill-far)"
          />
          {isSnow && (
            <path
              d="M0,145 C220,70 420,175 700,110 C980,45 1200,155 1440,90 L1440,112 C1200,174 980,68 700,130 C420,192 220,90 0,162 Z"
              fill="rgba(248, 250, 252, 0.85)"
            />
          )}
        </svg>

        {/* Mid Hill */}
        <svg className="hill-svg hill-mid" viewBox="0 0 1440 210" preserveAspectRatio="none">
          <path
            d="M0,118 C280,175 490,62 780,122 C1070,182 1230,82 1440,128 L1440,210 L0,210 Z"
            fill="var(--hill-mid)"
          />
          {isSnow && (
            <path
              d="M0,118 C280,175 490,62 780,122 C1070,182 1230,82 1440,128 L1440,146 C1230,100 1070,198 780,140 C490,82 280,192 0,135 Z"
              fill="rgba(248, 250, 252, 0.9)"
            />
          )}
        </svg>

        {/* Distant Windmill */}
        <svg className="landmark-windmill" viewBox="0 0 80 120" fill="none">
          <path d="M33 115 L37 45 L43 45 L47 115 Z" fill="var(--tree-color)" />
          <g className="windmill-blades">
            <line x1="40" y1="45" x2="40" y2="12" stroke="var(--tree-color)" strokeWidth="3" strokeLinecap="round" />
            <line x1="40" y1="45" x2="40" y2="78" stroke="var(--tree-color)" strokeWidth="3" strokeLinecap="round" />
            <line x1="40" y1="45" x2="8" y2="45" stroke="var(--tree-color)" strokeWidth="3" strokeLinecap="round" />
            <line x1="40" y1="45" x2="72" y2="45" stroke="var(--tree-color)" strokeWidth="3" strokeLinecap="round" />
          </g>
          <circle cx="40" cy="45" r="3.5" fill="var(--tree-color)" />
        </svg>

        {/* Distant Cottage */}
        <svg className="landmark-house" viewBox="0 0 70 55" fill="none">
          <polygon points="10,28 35,8 60,28" fill="var(--tree-color)" />
          <rect x="16" y="28" width="38" height="24" fill="var(--tree-color)" />
          <rect x="28" y="34" width="12" height="10" rx="1.5" fill="var(--house-window)" />
        </svg>

        {/* Swaying Trees */}
        <div className="trees-row">
          <svg className="tree-svg tree-sway sway-1" style={{ left: "3%" }} viewBox="0 0 80 140">
            <rect x="36" y="106" width="8" height="34" fill="var(--trunk-color)" />
            <polygon points="40,10 14,62 66,62" fill="var(--tree-color)" />
            <polygon points="40,36 10,92 70,92" fill="var(--tree-color)" />
            <polygon points="40,64 6,118 74,118" fill="var(--tree-color)" />
            {isSnow && <polygon points="40,10 27,36 53,36" fill="#ffffff" />}
          </svg>

          <svg className="tree-svg tree-sway sway-2" style={{ left: "11%" }} viewBox="0 0 90 130">
            <path d="M42 128 L42 66 M42 84 L28 68 M42 78 L58 64" stroke="var(--trunk-color)" strokeWidth="6" strokeLinecap="round" />
            {!showBareTrees && (
              <>
                <circle cx="45" cy="46" r="24" fill="var(--tree-color)" />
                <circle cx="29" cy="56" r="17" fill="var(--tree-color)" />
                <circle cx="60" cy="56" r="17" fill="var(--tree-color)" />
                {isSnow && <path d="M24 38 Q45 20 66 38 Q45 28 24 38 Z" fill="#ffffff" />}
              </>
            )}
          </svg>

          <svg className="tree-svg tree-sway sway-3" style={{ left: "24%" }} viewBox="0 0 70 120">
            <rect x="32" y="92" width="6" height="28" fill="var(--trunk-color)" />
            <polygon points="35,12 12,56 58,56" fill="var(--tree-color)" />
            <polygon points="35,38 8,96 62,96" fill="var(--tree-color)" />
            {isSnow && <polygon points="35,12 24,33 46,33" fill="#ffffff" />}
          </svg>

          <svg className="tree-svg tree-sway sway-2" style={{ right: "13%" }} viewBox="0 0 80 140">
            <rect x="36" y="106" width="8" height="34" fill="var(--trunk-color)" />
            <polygon points="40,12 14,64 66,64" fill="var(--tree-color)" />
            <polygon points="40,38 10,94 70,94" fill="var(--tree-color)" />
            <polygon points="40,66 6,118 74,118" fill="var(--tree-color)" />
            {isSnow && <polygon points="40,12 27,37 53,37" fill="#ffffff" />}
          </svg>

          <svg className="tree-svg tree-sway sway-1" style={{ right: "4%" }} viewBox="0 0 90 130">
            <path d="M42 128 L42 66 M42 84 L28 68 M42 78 L58 64" stroke="var(--trunk-color)" strokeWidth="6" strokeLinecap="round" />
            {!showBareTrees && (
              <>
                <circle cx="45" cy="46" r="24" fill="var(--tree-color)" />
                <circle cx="29" cy="56" r="17" fill="var(--tree-color)" />
                <circle cx="60" cy="56" r="17" fill="var(--tree-color)" />
                {isSnow && <path d="M24 38 Q45 20 66 38 Q45 28 24 38 Z" fill="#ffffff" />}
              </>
            )}
          </svg>
        </div>

        {/* Near Foreground Hill + Bushes + Tall Grass + Snowdrift */}
        <svg className="hill-svg hill-near" viewBox="0 0 1440 135" preserveAspectRatio="none">
          <path
            d="M0,76 C240,32 510,100 790,56 C1080,14 1270,80 1440,46 L1440,135 L0,135 Z"
            fill="var(--hill-near)"
          />
          <circle cx="195" cy="76" r="22" fill="var(--hill-near)" />
          <circle cx="222" cy="80" r="17" fill="var(--hill-near)" />
          <circle cx="1180" cy="72" r="24" fill="var(--hill-near)" />
          <circle cx="1210" cy="78" r="18" fill="var(--hill-near)" />
          <path
            d="M80,82 Q84,54 92,48 Q88,65 94,82 M96,82 Q102,52 108,45 Q104,64 110,82 M640,74 Q645,46 654,40 Q648,60 656,74 M1330,68 Q1336,42 1344,36 Q1338,56 1346,68"
            stroke="var(--grass-color)"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />
          {isSnow && (
            <path
              d="M0,114 Q360,92 720,110 T1440,104 L1440,135 L0,135 Z"
              fill="rgba(248, 250, 252, 0.95)"
            />
          )}
        </svg>
      </div>

      {/* Fog Banks across the hills */}
      <div className={`bg-layer ${isFog ? "is-visible" : ""}`} style={{ opacity: isFog ? "var(--fog-opacity)" : 0 }}>
        <div className="bg-fog-band fog-band-1" />
        <div className="bg-fog-band fog-band-2" />
        <div className="bg-fog-band fog-band-3" />
      </div>
    </div>
  );
}
