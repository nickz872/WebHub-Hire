// The fragment/vertex shader is extracted from Source Folder/initial Prototype.html.
// Its rotating nebula, expanding central star and dust assembly math are preserved.
// Instead of phone-app textures, this adapter animates between WebHub page colors.
import { VS, FS } from './shader.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const ease = x => x*x*(3-2*x);
const clamp = x => Math.max(0, Math.min(1, x));

export function createUniverse(canvas) {
  let gl, uniforms, program, lost = false;
  const colors = [[17,28,54,255],[247,248,250,255]];
  try {
    gl = canvas.getContext('webgl', { alpha:false, antialias:false, powerPreference:'high-performance' });
    if (gl) {
      const compile = (type, source) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
        return shader;
      };
      program = gl.createProgram();
      gl.attachShader(program, compile(gl.VERTEX_SHADER, VS));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
      const attr = gl.getAttribLocation(program,'a');
      gl.enableVertexAttribArray(attr);
      gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
      uniforms = Object.fromEntries(['Z','uH','uA','uC','uK','uDc','uP','uT','uD'].map(name => [name,gl.getUniformLocation(program,name)]));
      colors.forEach((color,i) => {
        const texture = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0+i);
        gl.bindTexture(gl.TEXTURE_2D,texture);
        for (const [p,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D,p,v);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(color));
      });
      gl.uniform1i(uniforms.uH,0);gl.uniform1i(uniforms.uA,1);
      gl.uniform3f(uniforms.uK,.22,.43,.96);
      gl.uniform1f(uniforms.uD,1);
    }
  } catch { gl = null; }
  canvas.addEventListener('webglcontextlost', e => {e.preventDefault();lost=true;});
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    // Cap raster cost, but preserve aspect ratio in the original shader coordinate space.
    const ratio = Math.min(devicePixelRatio || 1, 1.5, 1400 / Math.max(w,h));
    canvas.width = Math.max(1,Math.round(w*ratio));canvas.height = Math.max(1,Math.round(h*ratio));
    const long = Math.max(w,h), z = [844*w/long,844*h/long];
    return z;
  };
  return {
    async play({reverse=false,commit,origin}) {
      if (reduce.matches || !gl || lost) {commit();return;}
      const duration = reverse ? 3200 : 4200;
      canvas.hidden = false;
      document.body.classList.add('transitioning');
      let done = false;
      try {
        const z = size();
        const x = origin ? (origin.x/innerWidth)*z[0] : z[0]/2;
        const y = origin ? (origin.y/innerHeight)*z[1] : z[1]/2;
        gl.uniform2f(uniforms.Z,...z);
        gl.uniform2f(uniforms.uC,x,y);
        gl.uniform2f(uniforms.uDc,z[0]/2,z[1]/2);
        const start = performance.now();
        await new Promise(resolve => {
          function frame(now) {
            const t = clamp((now-start)/duration);
            if (lost || reduce.matches) {resolve();return;}
            if (t>=.53 && !done) {done=true;commit();}
            gl.viewport(0,0,canvas.width,canvas.height);
            gl.uniform1f(uniforms.uP,reverse ? 1-t : t);
            gl.uniform1f(uniforms.uT,(now-start)/1000);
            gl.drawArrays(gl.TRIANGLES,0,3);
            canvas.style.opacity = String(ease(clamp(t/.13))*ease(clamp((1-t)/.13)));
            if (t<1) requestAnimationFrame(frame);else resolve();
          }
          requestAnimationFrame(frame);
        });
      } finally {
        if (!done) commit();
        canvas.style.opacity='0';canvas.hidden=true;
        document.body.classList.remove('transitioning');
      }
    }
  };
}
