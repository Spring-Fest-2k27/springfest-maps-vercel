/** Areas are in the painting's own pixels. */
type Rect = [x: number, y: number, w: number, h: number];
type Point = [x: number, y: number];
type Blob = [x: number, y: number, rx: number, ry: number, strength?: number];
export type SceneMotion = {
  /** falling liquid; the strength (0-1) sets the speed. With `ends` it eases in from and out to still paint, so nothing above or below is dragged along. `shape` limits it to an outline. */
  flow: { rect: Rect; strength: number; ends?: boolean; shape?: Point[] }[];
  /** true when some of the falling liquid is molten gold rather than water */
  gold: boolean;
  /** lanterns and candles that flicker */
  glow: Blob[];
  /** smoke and bubbles that drift */
  sway: Blob[];
  /** still water that ripples: a rectangle, or an outline when rocks stand in front of it */
  pool?: Rect | Point[];
  /** things floating on the water that keep their shape */
  still?: Blob[];
};

const VERTEX = `attribute vec2 p; varying vec2 uv; void main(){ uv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5); gl_Position = vec4(p, 0.0, 1.0); }`;

/* Flowing works on the painting itself: each brush stroke slides down and is cross-faded with a
   second copy half a cycle behind, so the loop has no visible jump. Only pixels coloured like the
   liquid take part, which keeps anything painted in front of it still. */
const FRAGMENT = `precision highp float;
varying vec2 uv; uniform sampler2D art, mask; uniform float t, gold, poolTop, lip;
float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
float liquid(vec3 c){ return max(smoothstep(0.04, 0.2, c.b - c.r), gold * smoothstep(0.38, 0.6, c.g) * step(c.b, c.r)); }
/* water below the lip of a fall is never fed by the lip itself, or its edge would slide down as a ghost */
float up(float y, float by){ float s = y - by; return y > lip && s < lip ? 2.0 * lip - s : max(s, 0.002); }
void main(){
  vec4 m = texture2D(mask, uv);
  float ripple = step(poolTop, uv.y);
  vec2 drift = mix(vec2(sin(uv.y * 34.0 + t * 1.3) * 0.0035, sin(t * 0.9 + uv.x * 60.0) * 0.004), vec2(sin(uv.y * 420.0 - t * 2.2) * 0.0022, 0.0), ripple);
  vec2 q = uv + drift * m.b;
  vec3 c = texture2D(art, q).rgb;
  float wet = liquid(c) * smoothstep(0.02, 0.12, m.r);
  if (wet > 0.01) {
    float d = m.r * 0.13, a = fract(t * 0.55), b = fract(t * 0.55 + 0.5);
    vec3 A = texture2D(art, vec2(q.x, up(q.y, d * a))).rgb, B = texture2D(art, vec2(q.x, up(q.y, d * b))).rgb;
    A = mix(c, A, liquid(A)); B = mix(c, B, liquid(B));
    vec3 f = mix(A, B, abs(a * 2.0 - 1.0));
    f += (smoothstep(0.62, 0.9, n(vec2(uv.x * 150.0, uv.y * 7.0 - t * 3.2))) * 0.34 - smoothstep(0.6, 0.9, n(vec2(uv.x * 110.0 + 9.0, uv.y * 6.0 - t * 2.6))) * 0.16) * f;
    c = mix(c, f, wet);
  }
  float flame = n(vec2(t * 3.0, floor(uv.x * 14.0) * 7.3)) * 0.7 + 0.3 * sin(t * 1.7 + uv.x * 40.0);
  c *= 1.0 + m.g * (flame - 0.35) * 0.55;
  gl_FragColor = vec4(c, 1.0);
}`;

/** The top part of a fall, as a share of its height, that stays as painted. */
const LIP = 0.16;

const isOutline = (pool: SceneMotion["pool"]): pool is Point[] => Array.isArray(pool?.[0]);

function drawMask(motion: SceneMotion, w: number, h: number) {
  const mask = document.createElement("canvas");
  mask.width = 512;
  mask.height = Math.round((512 * h) / w);
  const ctx = mask.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, mask.width, mask.height);
  ctx.scale(mask.width / w, mask.height / h);
  ctx.globalCompositeOperation = "lighter";
  const trace = (points: Point[]) => {
    ctx.beginPath();
    points.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.closePath();
  };
  for (const { rect, strength, ends, shape } of motion.flow) {
    const red = `rgb(${Math.round(strength * 255)},0,0)`;
    const fade = ctx.createLinearGradient(0, rect[1], 0, rect[1] + rect[3]);
    fade.addColorStop(LIP, "#000");
    fade.addColorStop(0.45, red);
    fade.addColorStop(0.7, red);
    fade.addColorStop(1, "#000");
    ctx.fillStyle = ends ? fade : red;
    ctx.save();
    if (shape) { trace(shape); ctx.clip(); }
    ctx.fillRect(...rect);
    ctx.restore();
  }
  ctx.fillStyle = "#00f";
  if (isOutline(motion.pool)) { trace(motion.pool); ctx.fill(); }
  else if (motion.pool) ctx.fillRect(...motion.pool);
  const blob = ([x, y, rx, ry, s = 1]: Blob, color: string) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(${color},${s})`);
    g.addColorStop(0.45, `rgba(${color},${s * 0.8})`);
    g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  };
  ctx.globalCompositeOperation = "source-over";
  motion.still?.forEach((b) => blob(b, "0,0,0"));
  ctx.globalCompositeOperation = "lighter";
  motion.glow.forEach((b) => blob(b, "0,255,0"));
  motion.sway.forEach((b) => blob(b, "0,0,255"));
  return mask;
}

type Prepared = { gl: WebGLRenderingContext; time: WebGLUniformLocation | null; src: string; motion: SceneMotion };
/** Next keeps a visited page's canvas, so a painting that was set up once can simply carry on. */
const prepared = new WeakMap<HTMLCanvasElement, Prepared>();

/** Starts the animation and returns its clean-up. Does nothing for reduced motion or without WebGL. */
export function startSceneMotion(img: HTMLImageElement, canvas: HTMLCanvasElement, motion: SceneMotion): () => void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  let stopped = false;
  let frame = 0;
  let resize: ResizeObserver | undefined;

  const begin = async () => {
    if (stopped) return;
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const src = img.currentSrc;
    const ready = prepared.get(canvas);
    if (ready && ready.src === src && ready.motion === motion && !ready.gl.isContextLost()) return play(ready, w, h);
    // Unpacks the painting in the background, from the copy the browser already has. Handing over the <img> itself,
    // here or to WebGL, would freeze the page while it opens.
    const art = await fetch(src).then((r) => r.blob()).then((file) => createImageBitmap(file)).catch(() => img);
    if (stopped) return;
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
    if (!gl) return;
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    [art, drawMask(motion, w, h)].forEach((source, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
      for (const [key, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) {
        gl.texParameteri(gl.TEXTURE_2D, key, value);
      }
    });
    const at = (name: string) => gl.getUniformLocation(program, name);
    gl.uniform1i(at("art"), 0);
    gl.uniform1i(at("mask"), 1);
    gl.uniform1f(at("gold"), motion.gold ? 1 : 0);
    const { pool } = motion;
    gl.uniform1f(at("poolTop"), !pool ? 2 : (isOutline(pool) ? Math.min(...pool.map(([, y]) => y)) : pool[1]) / h);
    const fall = motion.flow.find((f) => f.ends)?.rect;
    gl.uniform1f(at("lip"), fall ? (fall[1] + fall[3] * LIP) / h : -1);
    if ("close" in art) art.close();
    const scene = { gl, time: at("t"), src, motion };
    prepared.set(canvas, scene);
    play(scene, w, h);
  };

  const play = ({ gl, time }: Prepared, w: number, h: number) => {
    const paint = (now: number) => {
      gl.uniform1f(time, (now / 1000) % 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    // Setting a canvas's size wipes it to black, so only do it when the size is new, and repaint before it is shown.
    resize = new ResizeObserver(() => {
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.min(w, Math.round(Math.max(canvas.clientWidth, (canvas.clientHeight * w) / h) * scale));
      const height = Math.round((width * h) / w);
      if (!width || (canvas.width === width && canvas.height === height)) return;
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
      paint(performance.now());
    });
    resize.observe(canvas);

    let last = 0;
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw); // paused by the browser while the tab is hidden
      if (now - last < 31) return;
      last = now;
      paint(now);
      canvas.style.opacity = "1";
    };
    frame = requestAnimationFrame(draw);
  };

  if (img.complete && img.naturalWidth) void begin();
  else img.addEventListener("load", begin, { once: true });

  return () => {
    stopped = true;
    img.removeEventListener("load", begin);
    cancelAnimationFrame(frame);
    resize?.disconnect();
    canvas.style.opacity = "";
  };
}
