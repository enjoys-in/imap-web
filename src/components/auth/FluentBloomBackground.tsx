'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useResolvedTheme } from '@/hooks/useResolvedTheme';

const VERT_SRC = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// Domain-warped ridge field with 4x4 ordered Bayer dithering,
// inspired by https://naust.email/ and Paper Shaders (Apache-2.0).
const FRAG_SRC = `
precision mediump float;
uniform vec2 u_resolution;
uniform float u_time;
uniform float u_dpr;
uniform vec3 u_base;
uniform vec3 u_glow;
uniform vec3 u_vein;

float bayer4x4(vec2 p) {
  vec2 m = mod(p, 4.0);
  float idx = m.y * 4.0 + m.x;
  if (idx < 0.5) return 0.0 / 16.0;
  if (idx < 1.5) return 8.0 / 16.0;
  if (idx < 2.5) return 2.0 / 16.0;
  if (idx < 3.5) return 10.0 / 16.0;
  if (idx < 4.5) return 12.0 / 16.0;
  if (idx < 5.5) return 4.0 / 16.0;
  if (idx < 6.5) return 14.0 / 16.0;
  if (idx < 7.5) return 6.0 / 16.0;
  if (idx < 8.5) return 3.0 / 16.0;
  if (idx < 9.5) return 11.0 / 16.0;
  if (idx < 10.5) return 1.0 / 16.0;
  if (idx < 11.5) return 9.0 / 16.0;
  if (idx < 12.5) return 15.0 / 16.0;
  if (idx < 13.5) return 7.0 / 16.0;
  if (idx < 14.5) return 13.0 / 16.0;
  return 5.0 / 16.0;
}

void main() {
  float worldScale = 300.0;
  float pixelScale = 2.0;

  vec2 auv = (gl_FragCoord.xy - u_resolution * 0.5) / (worldScale * u_dpr);
  float t = u_time * 0.06;

  // Soft undulating background glow
  vec2 gp = auv * 1.1;
  for (float i = 1.0; i < 4.0; i++) {
    gp.x += 0.4 / i * cos(i * 1.6 * gp.y + t * 0.6);
    gp.y += 0.4 / i * cos(i * 1.1 * gp.x + t * 0.5);
  }
  float glow = smoothstep(0.55, 1.0, 0.5 + 0.5 * sin(gp.x * 1.3 + gp.y * 0.9));

  // Snapped cell index for crisp retro-modern Bayer dithering
  vec2 cell = floor(gl_FragCoord.xy / pixelScale);
  vec2 px = cell * pixelScale;
  vec2 wp = ((px - u_resolution * 0.5) / (worldScale * u_dpr)) * 1.4;
  for (float i = 1.0; i < 6.0; i++) {
    wp.x += 0.6 / i * cos(i * 2.5 * wp.y + t);
    wp.y += 0.6 / i * cos(i * 1.5 * wp.x + t);
  }
  float ridge = smoothstep(0.02, 1.0, 0.15 / max(0.001, abs(sin(t - wp.x - wp.y))));
  float mask = step(0.5, ridge + (bayer4x4(cell) - 0.5));

  vec3 col = mix(u_base, u_glow, glow * 0.55);
  col = mix(col, u_vein, mask);
  gl_FragColor = vec4(col, 1.0);
}
`;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) / 255,
      parseInt(clean[1] + clean[1], 16) / 255,
      parseInt(clean[2] + clean[2], 16) / 255,
    ];
  }
  if (clean.length !== 6) return [0.39, 0.4, 0.95];
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/**
 * Moving domain-warped dithered WebGL background inspired by naust.email.
 * Supports light and dark modes, harmonizes with the active --accent color,
 * pauses when hidden, and falls back smoothly to a static tinted surface.
 */
export function FluentBloomBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const { isDark, accentColor } = useResolvedTheme();

  const paletteRef = useRef({ isDark, accentColor });
  const repaintRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    paletteRef.current = { isDark, accentColor };
    repaintRef.current?.();
  }, [isDark, accentColor]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      antialias: false,
      alpha: false,
      powerPreference: 'low-power',
    });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vert = compile(gl.VERTEX_SHADER, VERT_SRC);
    const frag = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vert || !frag) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }
    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const posLoc = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const resLoc = gl.getUniformLocation(program, 'u_resolution');
    const timeLoc = gl.getUniformLocation(program, 'u_time');
    const dprLoc = gl.getUniformLocation(program, 'u_dpr');
    const baseLoc = gl.getUniformLocation(program, 'u_base');
    const glowLoc = gl.getUniformLocation(program, 'u_glow');
    const veinLoc = gl.getUniformLocation(program, 'u_vein');

    let timerId: number | null = null;
    const startMs = performance.now();
    let announced = false;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const applyPalette = () => {
      const { isDark: dark, accentColor: accentHex } = paletteRef.current;
      const accent = hexToRgb(accentHex);
      if (dark) {
        const base: [number, number, number] = [0.043, 0.043, 0.052]; // #0b0b0d
        const glow = mixRgb([0.075, 0.068, 0.175], accent, 0.2);
        const vein = mixRgb([0.145, 0.138, 0.345], accent, 0.22);
        gl.uniform3f(baseLoc, base[0], base[1], base[2]);
        gl.uniform3f(glowLoc, glow[0], glow[1], glow[2]);
        gl.uniform3f(veinLoc, vein[0], vein[1], vein[2]);
      } else {
        const base: [number, number, number] = [0.968, 0.972, 0.982]; // #f7f8fb
        const glow = mixRgb([0.92, 0.935, 0.975], accent, 0.1);
        const vein = mixRgb([0.855, 0.875, 0.945], accent, 0.16);
        gl.uniform3f(baseLoc, base[0], base[1], base[2]);
        gl.uniform3f(glowLoc, glow[0], glow[1], glow[2]);
        gl.uniform3f(veinLoc, vein[0], vein[1], vein[2]);
      }
    };

    const draw = () => {
      const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
      applyPalette();
      gl.uniform1f(dprLoc, dpr);
      gl.uniform1f(timeLoc, (performance.now() - startMs) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (!announced) {
        announced = true;
        setReady(true);
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(resLoc, w, h);
      draw();
    };

    const startLoop = () => {
      if (reducedMotion || timerId !== null) return;
      timerId = window.setInterval(draw, 1000 / 12);
    };

    const stopLoop = () => {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        draw();
        startLoop();
      } else {
        stopLoop();
      }
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    document.addEventListener('visibilitychange', onVisibility);
    repaintRef.current = draw;
    resize();
    if (document.visibilityState === 'visible') startLoop();

    return () => {
      repaintRef.current = null;
      stopLoop();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
    };
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none select-none z-0 overflow-hidden bg-[#f7f8fb] dark:bg-[#0b0b0d]" aria-hidden="true">
      {/* Static fallback tinted gradients (pure CSS dark: classes avoid SSR hydration mismatches) */}
      <div
        className="absolute inset-0 dark:hidden"
        style={{
          background:
            'radial-gradient(ellipse 70% 55% at 35% 12%, color-mix(in srgb, var(--accent) 16%, transparent), transparent), #f7f8fb',
        }}
      />
      <div
        className="absolute inset-0 hidden dark:block"
        style={{
          background:
            'radial-gradient(ellipse 65% 50% at 30% 15%, rgba(61,51,133,0.35), transparent), #0b0b0d',
        }}
      />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full transition-opacity duration-500"
        style={{ opacity: ready ? 1 : 0 }}
      />
      {/* Soft matte scrims so centered text, buttons, and footer stay high-contrast */}
      <div
        className="absolute inset-0 dark:hidden"
        style={{
          background:
            'radial-gradient(ellipse 56% 52% at 50% 50%, rgba(247,248,251,0.86) 0%, rgba(247,248,251,0.52) 58%, rgba(247,248,251,0.18) 100%)',
        }}
      />
      <div
        className="absolute inset-0 hidden dark:block"
        style={{
          background:
            'radial-gradient(ellipse 56% 52% at 50% 50%, rgba(11,11,13,0.82) 0%, rgba(11,11,13,0.48) 58%, rgba(11,11,13,0.18) 100%)',
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-20 dark:hidden"
        style={{ background: 'linear-gradient(to top, rgba(247,248,251,0.78), transparent)' }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-20 hidden dark:block"
        style={{ background: 'linear-gradient(to top, rgba(11,11,13,0.72), transparent)' }}
      />
    </div>
  );
}
