import { useEffect, useRef } from "react";

const VERT = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_cta;
uniform float u_glow;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = p * 2.07 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

float sdSphere(vec3 p, float r) {
  return length(p) - r;
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
  vec2 mouse = (u_mouse - 0.5) * vec2(0.22, 0.12);
  float t = u_time * mix(0.18, 0.12, u_cta);
  vec3 bg = vec3(0.027, 0.035, 0.063);
  vec3 col = bg;

  vec3 ro = vec3(mouse.x, 0.08 + mouse.y, -2.55);
  vec3 rd = normalize(vec3(p.x, p.y + mix(0.1, 0.02, u_cta), 1.4));
  vec3 orbShift = mix(vec3(0.0, -0.22, 0.12), vec3(0.0, -0.08, 0.12), u_cta);

  float travel = 0.0;
  float glow = 0.0;
  vec3 hit = vec3(0.0);
  float hitMask = 0.0;

  for (int i = 0; i < 42; i++) {
    vec3 pos = ro + rd * travel;
    vec3 q = pos - orbShift;
    float tilt = 0.28;
    q.yz = mat2(cos(tilt), -sin(tilt), sin(tilt), cos(tilt)) * q.yz;
    float spin = t * 0.35;
    q.xz = mat2(cos(spin), -sin(spin), sin(spin), cos(spin)) * q.xz;
    float n = fbm(q.xy * 1.6 + q.z + t);
    float d = sdSphere(q, 0.54 + n * 0.07);
    glow += 0.014 / (0.05 + d * d * 10.0);
    if (d < 0.002) {
      hit = q;
      hitMask = 1.0;
      break;
    }
    travel += max(d * 0.72, 0.03);
    if (travel > 6.0) break;
  }

  if (hitMask > 0.5) {
    vec3 nrm = normalize(hit);
    float fres = pow(1.0 - max(dot(nrm, -rd), 0.0), 2.4);
    float shade = 0.22 + 0.62 * max(dot(nrm, normalize(vec3(-0.4, 0.7, -0.5))), 0.0);
    vec3 orb = mix(vec3(0.12, 0.10, 0.28), vec3(0.42, 0.36, 0.86), shade);
    orb += vec3(0.70, 0.66, 1.0) * fres * 0.38;
    col = mix(col, orb, mix(0.78 * u_glow, 0.48, u_cta));
  }

  float heroGlow = min(glow, 2.0) * 0.48 * u_glow;
  col += vec3(0.42, 0.36, 0.95) * mix(heroGlow, glow * 0.26, u_cta);

  float horizon = mix(-0.28, -0.08, u_cta) + mouse.y * 0.06;
  if (p.y < horizon) {
    float z = 0.42 / max(horizon - p.y, 0.001);
    vec2 gp = vec2((p.x + mouse.x * 0.6) * z, z + t * 1.4);
    vec2 gv = abs(fract(gp * 1.35) - 0.5);
    float line = 1.0 - smoothstep(0.0, 0.035, min(gv.x, gv.y));
    float fade = exp(-z * 0.16);
    col += vec3(0.46, 0.40, 0.98) * line * fade * 0.48;
    col += vec3(0.10, 0.09, 0.20) * fade * 0.28;
  } else {
    vec2 aq = p * 1.35 + mouse;
    float n1 = fbm(aq + vec2(t * 0.35, -t * 0.22));
    float n2 = fbm(aq * 1.8 - vec2(t * 0.18, t * 0.12) + n1);
    float aurora = smoothstep(0.42, 0.88, n2);
    col += vec3(0.28, 0.24, 0.68) * aurora * 0.16;
    col += vec3(0.58, 0.50, 1.0) * pow(aurora, 2.2) * 0.08;
  }

  float copySafe = smoothstep(0.02, 0.18, p.y) * (1.0 - u_cta);
  col = mix(col, bg, copySafe * 0.9);
  float ctaSafe = (1.0 - smoothstep(0.18, 0.62, length(p * vec2(0.9, 1.15)))) * u_cta;
  col = mix(col, bg, ctaSafe * 0.38);

  float vig = smoothstep(1.22, 0.22, length(p * vec2(0.82, 1.05)));
  col *= mix(0.58, 1.0, vig);

  gl_FragColor = vec4(col, 1.0);
}
`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function LandingHeroScene({
  variant = "hero",
}: {
  variant?: "hero" | "cta";
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      powerPreference: "low-power",
    });
    if (!gl) {
      canvas.dataset.state = "fallback";
      return;
    }

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) {
      canvas.dataset.state = "fallback";
      return;
    }

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      canvas.dataset.state = "fallback";
      return;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const loc = gl.getAttribLocation(program, "a_pos");
    const uRes = gl.getUniformLocation(program, "u_res");
    const uTime = gl.getUniformLocation(program, "u_time");
    const uMouse = gl.getUniformLocation(program, "u_mouse");
    const uCta = gl.getUniformLocation(program, "u_cta");
    const uGlow = gl.getUniformLocation(program, "u_glow");
    if (loc < 0 || !uRes || !uTime || !uMouse || !uCta || !uGlow) {
      canvas.dataset.state = "fallback";
      return;
    }

    const mouse = { x: 0.5, y: 0.5 };
    const target = { x: 0.5, y: 0.5 };
    let frame = 0;
    let running = true;
    let visible = true;
    const start = performance.now();
    const compact = window.matchMedia("(max-width: 767px)");
    let glowStrength = 0.35;

    const resize = () => {
      const parent = canvas.parentElement ?? canvas;
      glowStrength = compact.matches ? 0.25 : 0.35;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.floor(parent.clientWidth * dpr));
      const height = Math.max(1, Math.floor(parent.clientHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const draw = (now: number) => {
      mouse.x += (target.x - mouse.x) * 0.06;
      mouse.y += (target.y - mouse.y) * 0.06;
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, reduced ? 0 : (now - start) / 1000);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.uniform1f(uCta, variant === "cta" ? 1 : 0);
      gl.uniform1f(uGlow, glowStrength);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      canvas.dataset.state = "ready";
    };

    const loop = (now: number) => {
      if (!running) return;
      if (visible && !document.hidden) draw(now);
      if (!reduced) frame = requestAnimationFrame(loop);
    };

    const onPointer = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      target.x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      target.y = Math.min(1, Math.max(0, 1 - (event.clientY - rect.top) / rect.height));
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { threshold: 0.05 },
    );

    resize();
    draw(performance.now());
    observer.observe(canvas);
    const onResize = () => {
      resize();
      if (reduced) draw(performance.now());
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointer, { passive: true });
    if (!reduced) frame = requestAnimationFrame(loop);

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [variant]);

  return (
    <canvas
      ref={canvasRef}
      className={"stt-hero-scene stt-hero-scene-" + variant}
      aria-hidden="true"
    />
  );
}
