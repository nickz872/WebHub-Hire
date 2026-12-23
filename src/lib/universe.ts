// Port of the approved shader adapter: original durations, progression, colors and easing.
import { VS, FS } from "./shader";

type Origin = { x: number; y: number };
type PlayOptions = { reverse?: boolean; commit: () => void; origin?: Origin };
type Universe = { play(options: PlayOptions): Promise<void>; dispose(): void };

const ease = (x: number) => x * x * (3 - 2 * x);
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const uniformNames = ["Z", "uH", "uA", "uC", "uK", "uDc", "uP", "uT", "uD"] as const;
type Uniforms = Record<(typeof uniformNames)[number], WebGLUniformLocation | null>;

export function createUniverse(canvas: HTMLCanvasElement): Universe {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  let gl: WebGLRenderingContext | null = null;
  let program: WebGLProgram | null = null;
  let buffer: WebGLBuffer | null = null;
  const textures: WebGLTexture[] = [];
  const shaders: WebGLShader[] = [];
  let uniforms: Uniforms | null = null;
  let lost = false;
  let disposed = false;

  try {
    const context = canvas.getContext("webgl", {
      alpha: false, antialias: false, powerPreference: "high-performance",
    });
    if (context) {
      gl = context;
      const compile = (type: number, source: string): WebGLShader => {
        const shader = context.createShader(type);
        if (!shader) throw new Error("Shader unavailable");
        shaders.push(shader);
        context.shaderSource(shader, source);
        context.compileShader(shader);
        if (!context.getShaderParameter(shader, context.COMPILE_STATUS)) throw new Error("Shader compile failed");
        return shader;
      };
      program = context.createProgram();
      if (!program) throw new Error("Program unavailable");
      context.attachShader(program, compile(context.VERTEX_SHADER, VS));
      context.attachShader(program, compile(context.FRAGMENT_SHADER, FS));
      context.linkProgram(program);
      if (!context.getProgramParameter(program, context.LINK_STATUS)) throw new Error("Program link failed");
      context.useProgram(program);
      buffer = context.createBuffer();
      if (!buffer) throw new Error("Buffer unavailable");
      context.bindBuffer(context.ARRAY_BUFFER, buffer);
      context.bufferData(context.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), context.STATIC_DRAW);
      const attr = context.getAttribLocation(program, "a");
      if (attr < 0) throw new Error("Vertex attribute unavailable");
      context.enableVertexAttribArray(attr);
      context.vertexAttribPointer(attr, 2, context.FLOAT, false, 0, 0);
      const linked = program;
      uniforms = Object.fromEntries(uniformNames.map((name) => [name, context.getUniformLocation(linked, name)])) as Uniforms;
      const colors = [[17, 28, 54, 255], [247, 248, 250, 255]];
      colors.forEach((color, i) => {
        const texture = context.createTexture();
        if (!texture) throw new Error("Texture unavailable");
        textures.push(texture);
        context.activeTexture(context.TEXTURE0 + i);
        context.bindTexture(context.TEXTURE_2D, texture);
        for (const [p, v] of [[context.TEXTURE_WRAP_S, context.CLAMP_TO_EDGE], [context.TEXTURE_WRAP_T, context.CLAMP_TO_EDGE], [context.TEXTURE_MIN_FILTER, context.LINEAR], [context.TEXTURE_MAG_FILTER, context.LINEAR]]) {
          context.texParameteri(context.TEXTURE_2D, p, v);
        }
        context.texImage2D(context.TEXTURE_2D, 0, context.RGBA, 1, 1, 0, context.RGBA, context.UNSIGNED_BYTE, new Uint8Array(color));
      });
      context.uniform1i(uniforms.uH, 0);
      context.uniform1i(uniforms.uA, 1);
      context.uniform3f(uniforms.uK, .22, .43, .96);
      context.uniform1f(uniforms.uD, 1);
    }
  } catch {
    // A failed context or shader is a supported instant-navigation fallback.
    lost = true;
  }

  const contextLost = (event: Event) => { event.preventDefault(); lost = true; };
  canvas.addEventListener("webglcontextlost", contextLost);
  const reset = () => {
    canvas.style.opacity = "0";
    canvas.hidden = true;
    document.body.classList.remove("transitioning");
  };
  const size = (): [number, number] => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const long = Math.max(w, h, 1);
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5, 1400 / long);
    canvas.width = Math.max(1, Math.round(w * ratio));
    canvas.height = Math.max(1, Math.round(h * ratio));
    return [844 * w / long, 844 * h / long];
  };

  return {
    async play({ reverse = false, commit, origin }) {
      if (disposed || reduce.matches || !gl || !uniforms || lost || gl.isContextLost()) { commit(); return; }
      const context: WebGLRenderingContext = gl;
      const u: Uniforms = uniforms;
      const duration = reverse ? 3200 : 4200;
      canvas.hidden = false;
      document.body.classList.add("transitioning");
      let committed = false;
      const swap = () => { if (!committed && !disposed) { committed = true; commit(); } };
      try {
        const z = size();
        const x = origin ? origin.x / window.innerWidth * z[0] : z[0] / 2;
        const y = origin ? origin.y / window.innerHeight * z[1] : z[1] / 2;
        context.uniform2f(u.Z, ...z);
        context.uniform2f(u.uC, x, y);
        context.uniform2f(u.uDc, z[0] / 2, z[1] / 2);
        const start = performance.now();
        await new Promise<void>((resolve) => {
          function frame(now: number) {
            if (disposed || lost || reduce.matches || context.isContextLost()) { resolve(); return; }
            const t = clamp((now - start) / duration);
            if (t >= .53) swap();
            context.viewport(0, 0, canvas.width, canvas.height);
            context.uniform1f(u.uP, reverse ? 1 - t : t);
            context.uniform1f(u.uT, (now - start) / 1000);
            context.drawArrays(context.TRIANGLES, 0, 3);
            canvas.style.opacity = String(ease(clamp(t / .13)) * ease(clamp((1 - t) / .13)));
            if (t < 1) requestAnimationFrame(frame); else resolve();
          }
          requestAnimationFrame(frame);
        });
      } finally {
        swap();
        reset();
      }
    },
    dispose() {
      disposed = true;
      reset();
      canvas.removeEventListener("webglcontextlost", contextLost);
      if (gl) {
        for (const texture of textures) gl.deleteTexture(texture);
        for (const shader of shaders) gl.deleteShader(shader);
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
      }
    },
  };
}
