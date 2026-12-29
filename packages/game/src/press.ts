import { hash } from './pen.ts';
/**
 * The press. A small WebGL2 renderer for cards standing in space: it gathers
 * every card into one picture of three ink plates, then prints that picture on
 * paper, each plate a little out of register and screened into dots.
 */
export type M4 = Float32Array;
export const mul = (a: M4, b: M4): M4 => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r]! * b[c * 4 + k]!; o[c * 4 + r] = s; } return o; };
export const ident = (): M4 => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
export const shift = (x: number, y: number, z = 0): M4 => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
export const size = (x: number, y = x): M4 => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
export const turn = (a: number): M4 => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); };
/** Swings like a door on its upright edge. */
export const hinge = (a: number): M4 => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
/** Tips backwards: a quarter turn lies flat on the ground. */
export const tip = (a: number): M4 => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, 0, 0, 1]); };
export const chain = (...m: M4[]): M4 => m.reduce(mul);

export interface Camera { eye: [number, number, number]; look: [number, number, number]; fov: number; roll?: number }
export function view(c: Camera, aspect: number): M4 {
  const sub = (a: number[], b: number[]) => a.map((x, i) => x - b[i]!), nrm = (a: number[]) => { const l = Math.hypot(...a); return a.map((x) => x / l); }, crs = (a: number[], b: number[]) => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!], dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i]!, 0);
  const z = nrm(sub(c.eye, c.look)), x = nrm(crs([Math.sin(c.roll ?? 0), Math.cos(c.roll ?? 0), 0], z)), y = crs(z, x), f = 1 / Math.tan((c.fov * Math.PI) / 360), n = 0.1, r = 200;
  const V = new Float32Array([x[0]!, y[0]!, z[0]!, 0, x[1]!, y[1]!, z[1]!, 0, x[2]!, y[2]!, z[2]!, 0, -dot(x, c.eye), -dot(y, c.eye), -dot(z, c.eye), 1]);
  return mul(new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, (2 * r * n) / (n - r), 0]), V);
}

/** The ground flat between `front` and `back`, then curling: up behind by `up` radians, down in front by `down`. */
export interface Bend { back: number; front: number; radius: number; up: number; down: number }
export interface Sheet { tex: WebGLTexture; w: number; h: number; ox: number; oy: number; seed: number }
export interface Look { swap?: number; dark?: number; fade?: number; wave?: [amp: number, freq: number, phase: number]; curl?: number; boil?: number; pale?: number; clip?: number; /** Width of the scissored paper edge left round it. */ cut?: number }
/** How the printed page looks: ink colours, paper, and how badly the plates line up. */
export interface Print { paper: [number, number, number]; black: [number, number, number]; coral: [number, number, number]; green: [number, number, number]; slip: number; negative: number; vignette: number; shut: number }

const VS = `#version 300 es
in vec2 a; uniform mat4 M, V; uniform vec4 box; uniform vec3 wave, roll; uniform vec2 lie; uniform float curl; out vec2 uv; out vec2 px;
void main() { uv = a; px = a * box.xy; vec2 p = vec2(a.x * box.x - box.z, box.w - a.y * box.y) / 100.0; float l = box.y / 100.0;
  p.x += sin(p.y * wave.y + wave.z) * wave.x * smoothstep(0.0, 1.0, abs(p.y) / l * 1.6);
  if (abs(curl) > 0.0001) { float t = p.y * curl; float r = 1.0 / curl; p = vec2(r * (1.0 - cos(t)) + p.x * cos(t), r * sin(t) - p.x * sin(t)); }
  vec4 w = M * vec4(p, 0.0, 1.0); // the ground may curl up behind, and away in front, taking whatever stands on it along
  float s = max(lie.x - w.z, 0.0), f = max(w.z - lie.y, 0.0);
  if (s > 0.0 && roll.y > 0.0) { float t = min(s / roll.x, roll.y), e = s - roll.x * t; w.yz = vec2(roll.x * (1.0 - cos(t)) + e * sin(t), lie.x - roll.x * sin(t) - e * cos(t)) + w.y * vec2(cos(t), sin(t)); }
  else if (f > 0.0 && roll.z > 0.0) { float t = min(f / roll.x, roll.z), e = f - roll.x * t; w.yz = vec2(-roll.x * (1.0 - cos(t)) - e * sin(t), lie.y + roll.x * sin(t) + e * cos(t)) + w.y * vec2(cos(t), sin(t)); }
  gl_Position = V * w; }`;
const N = `float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.0), f.x), f.y); }`;
const FS = `#version 300 es
precision highp float; in vec2 uv; in vec2 px; uniform sampler2D t; uniform vec4 box; uniform float tick, seed, boil, swap, dark, fade, pale, clipY, cut; out vec4 o; ${N}
void main() { vec2 q = px / 34.0 + seed * 7.0; vec2 k = tick * vec2(3.7, 9.1); vec2 d = vec2(vn(q + k), vn(q + k + 31.0)) - 0.5; vec2 e = vec2(vn(px / 9.0 + k), vn(px / 9.0 + k + 17.0)) - 0.5;
  vec2 at = uv + (d * 4.2 + e * 1.4) * boil / box.xy; vec4 c = texture(t, at); if (uv.y < clipY) discard;
  if (cut > 0.0 && c.a < 0.99) { float a = c.a; vec2 r = cut / box.xy, s = r * 0.707; a = max(a, max(texture(t, at + vec2(r.x, 0)).a, texture(t, at - vec2(r.x, 0)).a)); a = max(a, max(texture(t, at + vec2(0, r.y)).a, texture(t, at - vec2(0, r.y)).a)); a = max(a, max(texture(t, at + s).a, texture(t, at - s).a)); a = max(a, max(texture(t, at + vec2(s.x, -s.y)).a, texture(t, at - vec2(s.x, -s.y)).a)); c.a = max(c.a, smoothstep(0.25, 0.75, a)); }
  c.rgb = mix(c.rgb, c.rbg, swap); c.rgb *= 1.0 - pale; c.r = mix(c.r, c.a, dark); c.gb *= 1.0 - dark * 0.7; o = c * fade; }`;
const PV = `#version 300 es
in vec2 a; out vec2 uv; void main() { uv = a; gl_Position = vec4(a * 2.0 - 1.0, 0.0, 1.0); }`;
const PS = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D t; uniform vec2 res; uniform float dpr, tick, slip, neg, vig, shut; uniform vec3 paper, inkK, inkR, inkG; out vec4 o; ${N}
float screen(vec2 p, float a, float g) { float c = cos(a), s = sin(a); p = mat2(c, -s, s, c) * p / g; vec2 f = fract(p) - 0.5; return 1.0 - length(f) * 1.35; }
float plate(float v, vec2 p, float a, float g) { float d = screen(p, a, g); float w = 0.16; return v < 0.02 ? 0.0 : v > 0.97 ? 1.0 : smoothstep(1.0 - v - w, 1.0 - v + w, d * 0.92 + 0.02); }
void main() { vec2 p = gl_FragCoord.xy / dpr; vec2 u = 1.0 / res * dpr; vec2 drift = (vec2(vn(p / 420.0), vn(p / 420.0 + 40.0)) - 0.5) * 2.0;
  vec2 s1 = (vec2(1.7, -1.1) + drift * 1.4) * slip * u, s2 = (vec2(-1.5, -1.6) - drift.yx * 1.3) * slip * u;
  float K = texture(t, uv).r, C = texture(t, uv + s1).g, G = texture(t, uv + s2).b; vec2 c = uv - 0.5; float v = smoothstep(0.35, 0.95, length(c * vec2(1.0, 0.9)) * 1.25);
  K = max(K, v * vig); if (neg > 0.5) { float x = K; K = 1.0 - K; C = max(C, x); G *= x; }
  float dry = 0.86 + 0.20 * vn(p / 2.1) * vn(p / 61.0 + 5.0) + 0.05 * vn(p / 1.1); float spk = step(0.985, h2(floor(p / 1.3)) * (0.75 + 0.3 * vn(p / 90.0)));
  float k = plate(K, p, 0.78, 4.6), r = plate(C, p, 0.26, 4.6), g = plate(G, p, 1.31, 4.6);
  vec3 col = paper * (0.955 + 0.045 * vn(p / 3.0) + 0.03 * vn(p * vec2(0.02, 0.9)) - 0.03 * vn(p / 130.0));
  col *= mix(vec3(1.0), inkG, g * dry * (1.0 - spk * 0.8)); col *= mix(vec3(1.0), inkR, r * dry * (1.0 - spk * 0.7)); col = mix(col, inkK * (0.8 + 0.9 * (1.0 - dry)), k * (0.97 - 0.5 * spk) );
  float fold = smoothstep(1.6, 0.0, abs(p.x - res.x / dpr * 0.5)) * 0.10; col *= 1.0 - fold; o = vec4(mix(col, inkK * 0.6, shut), 1.0); }`;

export class Press {
  readonly gl: WebGL2RenderingContext; private readonly card: WebGLProgram; private readonly page: WebGLProgram; private readonly u = new Map<WebGLProgram, Map<string, WebGLUniformLocation>>();
  private readonly grid: WebGLVertexArrayObject; private readonly count: number; private fbo: WebGLFramebuffer | null = null; private plate: WebGLTexture | null = null; private ms: WebGLRenderbuffer | null = null; private rfbo: WebGLFramebuffer | null = null;
  tick = 0; w = 1; h = 1; dpr = 1; VP: M4 = ident(); drawn = 0; /** The paper edge everything gets unless it says otherwise. */ cut = 0; bend: Bend | null = null;
  constructor(readonly el: HTMLCanvasElement) {
    const gl = el.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('This browser has no WebGL 2.'); this.gl = gl;
    const make = (v: string, f: string) => { const p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); } gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return p; };
    this.card = make(VS, FS); this.page = make(PV, PS); gl.getExtension('KHR_parallel_shader_compile');
    const n = 14, v: number[] = []; for (let j = 0; j < n; j++) { for (let i = 0; i <= n; i++) v.push(i / n, j / n, i / n, (j + 1) / n); v.push(1, (j + 1) / n, 0, (j + 1) / n); } this.count = v.length / 2;
    this.grid = gl.createVertexArray()!; gl.bindVertexArray(this.grid); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }
  /** The driver builds the shaders by itself while the drawing goes on; asking after them too early would make everything wait. */
  ready(): boolean {
    if (this.u.size) return true; const gl = this.gl, x = gl.getExtension('KHR_parallel_shader_compile'); if (x && ![this.card, this.page].every((p) => gl.getProgramParameter(p, x.COMPLETION_STATUS_KHR))) return false;
    for (const p of [this.card, this.page]) { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error((gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join('\n')); const m = new Map<string, WebGLUniformLocation>(); for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i)!.name; m.set(n, gl.getUniformLocation(p, n)!); } this.u.set(p, m); } return true;
  }
  private U(p: WebGLProgram, n: string): WebGLUniformLocation | null { return this.u.get(p)!.get(n) ?? null; }
  resize(): void {
    const gl = this.gl; this.dpr = Math.min(devicePixelRatio, 2); const w = Math.round(innerWidth * this.dpr), h = Math.round(innerHeight * this.dpr); if (w === this.w && h === this.h) return; this.w = this.el.width = w; this.h = this.el.height = h;
    gl.deleteTexture(this.plate); gl.deleteFramebuffer(this.fbo); gl.deleteFramebuffer(this.rfbo); gl.deleteRenderbuffer(this.ms);
    this.plate = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.plate); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, x);
    this.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.plate, 0);
    this.ms = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.ms); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.RGBA8, w, h); this.rfbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.rfbo); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.ms);
  }
  /** Takes a drawing to the press. (ox, oy) is the point it stands or turns on, in drawing units of a hundredth. */
  sheet(c: HTMLCanvasElement | OffscreenCanvas | ImageBitmap, w: number, h: number, ox: number, oy: number): Sheet {
    const gl = this.gl, tex = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return { tex, w, h, ox, oy, seed: hash(w, h + ox) };
  }
  begin(cam: Camera, ground: [number, number, number]): void {
    const gl = this.gl; this.VP = view(cam, this.w / this.h); gl.bindFramebuffer(gl.FRAMEBUFFER, this.rfbo); gl.viewport(0, 0, this.w, this.h); gl.clearColor(...ground, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(this.card); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.grid); gl.uniform1f(this.U(this.card, 'tick'), this.tick); gl.activeTexture(gl.TEXTURE0); this.drawn = 0; this.at ??= Object.fromEntries(this.u.get(this.card)!); this.tex = null;
  }
  draw(s: Sheet | null, m: M4, o: Look = {}): void {
    const fade = o.fade ?? 1; if (!s || fade <= 0.003) return; const gl = this.gl, L = this.at!, b = this.bend, wv = o.wave;
    if (this.tex !== s.tex) { this.tex = s.tex; gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.uniform4f(L['box']!, s.w, s.h, s.ox, s.oy); gl.uniform1f(L['seed']!, s.seed); } gl.uniformMatrix4fv(L['M']!, false, m); if (this.sentVP !== this.VP) { this.sentVP = this.VP; gl.uniformMatrix4fv(L['V']!, false, this.VP); }
    if (this.sentBend !== b) { this.sentBend = b; if (b) { gl.uniform2f(L['lie']!, b.back, b.front); gl.uniform3f(L['roll']!, b.radius, b.up, b.down); } else { gl.uniform2f(L['lie']!, -1e6, 1e6); gl.uniform3f(L['roll']!, 1, 0, 0); } }
    if (wv || this.waved) { gl.uniform3f(L['wave']!, wv?.[0] ?? 0, wv?.[1] ?? 0, wv?.[2] ?? 0); this.waved = !!wv; }
    this.one(0, 'curl', o.curl ?? 0); this.one(1, 'boil', o.boil ?? 1); this.one(2, 'swap', o.swap ?? 0); this.one(3, 'dark', o.dark ?? 0); this.one(4, 'fade', fade); this.one(5, 'pale', o.pale ?? 0); this.one(6, 'clipY', o.clip ?? -1); this.one(7, 'cut', o.cut ?? this.cut); gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.count); this.drawn++;
  }
  // What the card program was last told, so that nothing is said twice.
  private at: Record<string, WebGLUniformLocation> | null = null; private tex: WebGLTexture | null = null; private sentVP: M4 | null = null; private sentBend: Bend | null | undefined = undefined; private waved = true; private readonly sent = new Float64Array(8).fill(NaN);
  private one(i: number, n: string, v: number): void { if (this.sent[i] !== v) { this.sent[i] = v; this.gl.uniform1f(this.at![n]!, v); } }
  print(q: Print): void {
    const gl = this.gl, p = this.page, U = (n: string) => this.U(p, n); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.rfbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fbo); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(p); gl.disable(gl.BLEND); gl.bindTexture(gl.TEXTURE_2D, this.plate);
    gl.uniform2f(U('res'), this.w, this.h); gl.uniform1f(U('dpr'), this.dpr); gl.uniform1f(U('tick'), this.tick); gl.uniform1f(U('slip'), q.slip); gl.uniform1f(U('neg'), q.negative); gl.uniform1f(U('vig'), q.vignette); gl.uniform1f(U('shut'), q.shut); gl.uniform3f(U('paper'), ...q.paper); gl.uniform3f(U('inkK'), ...q.black); gl.uniform3f(U('inkR'), ...q.coral); gl.uniform3f(U('inkG'), ...q.green); gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.count);
  }
  /** Where a point in the world falls on the page, in CSS pixels. */
  project(x: number, y: number, z: number): [number, number] { const m = this.VP, w = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!; return [((m[0]! * x + m[4]! * y + m[8]! * z + m[12]!) / w + 1) / 2 * innerWidth, (1 - (m[1]! * x + m[5]! * y + m[9]! * z + m[13]!) / w) / 2 * innerHeight]; }
}
export const PRINT: Print = { paper: [0.945, 0.895, 0.795], black: [0.105, 0.055, 0.135], coral: [0.965, 0.265, 0.215], green: [0.735, 0.835, 0.115], slip: 1, negative: 0, vignette: 0, shut: 0 };
