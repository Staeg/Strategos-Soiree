import * as THREE from 'three';

/**
 * The one material. Colour, occlusion and wear are in each model's vertices;
 * `uv.x` says what the surface is made of and `uv.y` how much it glows. The
 * shader adds brushwork from a shared tiling texture, laid on in the model's
 * own rest space so it never swims, and works with that texture still missing
 * (`dress` 0), which is how the board can be played before it arrives.
 */
//                 metal rough layer scale bump
const KINDS: Record<string, [number, number, number, number, number]> = {
  wax: [0, 0.36, 0, 0.55, 0.12], metal: [1, 0.27, 1, 0.8, 0.035], stone: [0, 0.82, 0, 0.7, 0.9], brick: [0, 0.85, 2, 0.35, 1.1],
  cloth: [0, 0.78, 3, 2.2, 0.55], leaf: [0, 0.80, 3, 0.6, 1.6], glass: [0.1, 0.08, 0, 0.6, 0.05], flame: [0, 1, 0, 1, 0],
  floor: [0, 0.30, 0, 0.35, 0.25], water: [0.2, 0.08, 0, 0.12, 0.5], ground: [0, 0.95, 3, 0.25, 0.9], roof: [0.1, 0.62, 2, 0.8, 0.9],
  skin: [0, 0.40, 0, 0.9, 0.03], cobble: [0, 0.66, 2, 0.55, 1.2], glow: [0, 1, 0, 1, 0], iron: [0.75, 0.42, 1, 0.9, 0.25],
};
const ORDER = ['wax', 'metal', 'stone', 'brick', 'cloth', 'leaf', 'glass', 'flame', 'floor', 'water', 'ground', 'roof', 'skin', 'cobble', 'glow', 'iron'];
const f = (x: number) => x.toFixed(3);
const TABLE = `const vec4 KIND[16] = vec4[16](${ORDER.map((k) => `vec4(${KINDS[k]!.slice(0, 4).map((x) => f(x)).join(',')})`).join(',')});
const float BUMP[16] = float[16](${ORDER.map((k) => f(KINDS[k]![4])).join(',')});`;

/** Board cells, for the map fog: how seen each one is, 0..1, by axial (q, r) offset by 8. */
export const FOG_N = 17;

export const shared = {
  uDetail: { value: null as THREE.Texture | null },
  uDress: { value: 0 },
  uTime: { value: 0 },
  uRim: { value: new THREE.Color(0, 0, 0) },
  uSeen: { value: null as THREE.Texture | null },
  uMirror: { value: null as THREE.Texture | null },
  /** 1 while drawing the floor's reflection, when the floor itself must be out of the way. */
  uFlip: { value: 0 },
  uScreen: { value: new THREE.Vector2(1, 1) },
};

export interface SurfaceOptions {
  /** The vertices already hold baked light: how much of it to show. */
  baked?: number;
  /** Sinks into an engraved paper map where a cell is unseen. */
  mapped?: boolean;
  /** The wet floor reflects the scene. */
  mirror?: boolean;
}

export type Surface = THREE.MeshStandardMaterial & { own: { uFlash: { value: number }; uBaked: { value: number }; uDissolve: { value: number }; uTeam: { value: number } } };

export function surface(o: SurfaceOptions = {}): Surface {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 }) as Surface;
  m.own = { uFlash: { value: 0 }, uBaked: { value: o.baked ?? 0 }, uDissolve: { value: 0 }, uTeam: { value: 0 } };
  m.defines = { ...m.defines, ...(o.mapped && { MAPPED: '' }), ...(o.mirror && { MIRROR: '' }), ...(o.baked !== undefined && { BAKED: '' }) };
  m.customProgramCacheKey = () => `surface${o.mapped ? 'M' : ''}${o.mirror ? 'R' : ''}${o.baked !== undefined ? 'B' : ''}`;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, m.own);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        #ifndef USE_UV
          attribute vec2 uvKind;
        #endif
        centroid varying vec3 vRest; centroid varying vec3 vRestN; centroid varying vec2 vKind; centroid varying vec3 vAt; uniform float uTime;
        ${SEEN}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vRest = position; vRestN = normal; vKind = uv;
        int kv = int(uv.x * 16.0);
        if (kv == 7) { // flames lean and lick, more towards the tip
          float up = fract(position.y * 1.7) ; float p = position.y * 9.0 - uTime * 7.0;
          float k = smoothstep(2.05, 2.55, position.y);
          transformed.x += (sin(p) * 0.035 + sin(p * 0.47 + 2.0) * 0.05) * k; transformed.z += cos(p * 0.8) * 0.04 * k;
          transformed.y += sin(uTime * 11.0 + position.x * 30.0) * 0.03 * k + up * 0.0;
        }`)
      .replace('#include <project_vertex>', `
        #ifdef MAPPED
          vec4 wpos = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            wpos = instanceMatrix * wpos;
          #endif
          wpos = modelMatrix * wpos;
          #ifdef USE_INSTANCING
            vec4 centre = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
            float sv = seenAt(centre.xz);
          #else
            float sv = seenAt(wpos.xz);
          #endif
          transformed.y *= mix(0.015, 1.0, smoothstep(0.0, 1.0, sv));
        #endif
        #include <project_vertex>
        vAt = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #ifdef USE_INSTANCING
          vAt = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        #endif`)
      .replace('attribute vec2 uvKind;', '')
      // A strong tint is a livery: it dyes only what was left white for it, not faces, brass or boots.
      .replace('#include <color_vertex>', `#include <color_vertex>
        #ifdef USE_INSTANCING_COLOR
          { vec3 ic = instanceColor.rgb; float strong = step(0.2, max(ic.r, max(ic.g, ic.b)) - min(ic.r, min(ic.g, ic.b)));
            float white = smoothstep(0.80, 0.86, color.b / max(color.r, 0.01)); vColor.rgb = color.rgb * mix(ic, vec3(1.0), strong * (1.0 - white)); }
        #endif`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        precision highp sampler2DArray;
        centroid varying vec3 vRest; centroid varying vec3 vRestN; centroid varying vec2 vKind; centroid varying vec3 vAt;
        uniform sampler2DArray uDetail; uniform float uDress, uTime, uFlash, uBaked, uDissolve, uTeam, uFlip; uniform vec3 uRim; uniform sampler2D uMirror; uniform vec2 uScreen;
        ${TABLE}
        ${SEEN}
        float brush(vec3 p, vec3 n, float layer, float scale) {
          vec3 w = pow(abs(normalize(n)), vec3(5.0)); w /= w.x + w.y + w.z; p *= scale;
          return texture(uDetail, vec3(p.zy, layer)).r * w.x + texture(uDetail, vec3(p.xz, layer)).r * w.y + texture(uDetail, vec3(p.xy, layer)).r * w.z;
        }
        vec3 bumped(vec3 n, vec3 pos, float h, float k) {
          vec3 dx = dFdx(pos), dy = dFdy(pos); vec3 r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1);
          vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
          vec3 v = abs(det) * n - k * g; float l = dot(v, v); return l > 1e-24 ? v / sqrt(l) : n;
        }
        int kind; float tone; float wet; float gSeen; float hWave;`)
      .replace('#include <color_fragment>', `
        kind = int(vKind.x * 16.0); vec4 K = KIND[kind];
        tone = mix(0.5, brush(vRest, vRestN, K.z, K.w), uDress);
        vec3 paint = vColor.rgb * vColor.rgb; wet = 0.0; gSeen = 1.0;
        #ifdef BAKED
          vec3 bakedLight = paint * 2.0;
        #endif
        if (kind == 8) { // chequered marble, seams and puddles
          vec2 t = vRest.xz / 1.25; t = mat2(0.7071, -0.7071, 0.7071, 0.7071) * t; vec2 c = floor(t), e = abs(fract(t) - 0.5); float aa = fwidth(t.x) + 0.004;
          vec2 q = (abs(fract(t * 0.5) - 0.5) - 0.25) * 2.0 / vec2(aa * 2.0); float chk = 0.5 - 0.5 * clamp(q.x, -1.0, 1.0) * clamp(q.y, -1.0, 1.0);
          float vein = pow(max(0.0, 1.0 - abs(2.0 * mix(0.5, brush(vRest + vec3(c.x, 0.0, c.y) * 3.7, vRestN, 0.0, 0.16), uDress) - 1.0)), 6.0);
          vec3 marble = mix(vec3(0.62, 0.56, 0.46), vec3(0.045, 0.05, 0.055), chk) * (0.8 + 0.4 * fract(sin(dot(c, vec2(12.9, 78.2))) * 43758.5));
          marble = mix(marble, mix(vec3(0.30, 0.24, 0.17), vec3(0.42, 0.33, 0.18), chk), vein * 0.5);
          float seam = smoothstep(0.5 - 0.012 - aa, 0.5 - 0.012, max(e.x, e.y)); marble = mix(marble, vec3(0.32, 0.20, 0.07), seam * 0.8);
          paint *= marble * 1.4;
          #ifdef BAKED
            bakedLight *= marble * 1.4;
          #endif
          wet = smoothstep(0.44, 0.62, mix(0.5, texture(uDetail, vec3(vRest.xz * 0.035, 0.0)).r * 0.6 + texture(uDetail, vec3(vRest.zx * 0.09 + 0.3, 3.0)).r * 0.4, uDress));
        }
        if (uTeam > 0.5 && paint.g > paint.r * 1.7 && paint.b > paint.r * 1.7) paint = vec3(paint.g * 1.25 + 0.02, paint.r * 0.6 + paint.g * 0.12, paint.b * 0.48);
        if (uFlip > 0.5 && kind == 8) discard;
        paint *= kind == 12 ? mix(0.95, 1.05, tone) : kind == 1 ? mix(0.93, 1.07, tone) : kind == 0 ? mix(0.86, 1.14, tone) : mix(0.66, 1.34, tone);
        // Leaves and ground wander in hue, as a painter's greens do.
        if (kind == 5 || kind == 10) paint = mix(paint, paint * vec3(1.35, 1.05, 0.6), smoothstep(0.45, 0.8, tone) * 0.7);
        diffuseColor.rgb = paint;
        #ifdef BAKED
          diffuseColor.rgb = min(diffuseColor.rgb * 1.6, vec3(0.8));
        #endif`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp(KIND[kind].y + (0.5 - tone) * 0.35, 0.05, 1.0);
        if (kind == 8) roughnessFactor = mix(0.42 + tone * 0.2, 0.06, wet);`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = KIND[kind].x;')
      .replace('#include <normal_fragment_maps>', `
        float bumpK = BUMP[kind] * 0.02 / KIND[kind].w * uDress;
        if (kind == 8) bumpK *= 1.0 - wet;
        bumpK *= clamp(1.4 - length(fwidth(vRest)) * KIND[kind].w * 26.0, 0.0, 1.0); // brushwork too fine to see would only sparkle
        hWave = tone;
        if (kind == 9) { hWave = sin(vRest.x * 2.1 + uTime * 1.3 + tone * 5.0) * 0.5 + sin(vRest.z * 2.7 - uTime * 0.9) * 0.5; bumpK = 0.05; }
        { float spread = length(fwidth(normal)); roughnessFactor = min(1.0, roughnessFactor + min(0.25, spread * 0.5)); }
        normal = bumped(normal, -vViewPosition, hWave, bumpK);`)
      .replace('#include <emissivemap_fragment>', `
        vec3 V = normalize(vViewPosition); float fres = pow(1.0 - clamp(dot(normal, V), 0.0, 1.0), 3.0);
        if (kind == 7 || kind == 14) { totalEmissiveRadiance += vColor.rgb * vColor.rgb * (1.0 + vKind.y * 5.0) * (kind == 7 ? 0.75 + 0.6 * vKind.y : 1.0); diffuseColor.rgb = vec3(0.0); }
        else {
          totalEmissiveRadiance += diffuseColor.rgb * vKind.y * 0.9 + uRim * fres * (kind == 8 ? 0.0 : 1.0);
          if (kind == 0) totalEmissiveRadiance += diffuseColor.rgb * vec3(0.16, 0.05, 0.01) * (0.25 + fres); // light held inside wax
        }
        #ifdef BAKED
          totalEmissiveRadiance += bakedLight * mix(0.78, 1.22, tone) * uBaked * (1.0 - 0.7 * wet) * (kind == 7 || kind == 14 ? 0.0 : 1.0);
        #endif
        totalEmissiveRadiance += vec3(1.0, 0.82, 0.55) * uFlash;
        if (uDissolve > 0.0) { float dq = brush(vRest, vRestN, 0.0, 0.5) * 0.7 + tone * 0.3; if (dq < uDissolve * 1.1) discard; totalEmissiveRadiance += vec3(3.0, 1.1, 0.25) * smoothstep(0.12, 0.0, dq - uDissolve * 1.1); }`)
      .replace('#include <opaque_fragment>', `
        #ifdef MIRROR
          if (kind == 8) {
            vec2 suv = gl_FragCoord.xy / uScreen; suv.y += (tone - 0.5) * 0.015 * (1.0 - wet); suv.x += (tone - 0.5) * 0.01;
            float f0 = 0.07 + 0.80 * pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
            outgoingLight += textureLod(uMirror, suv, mix(3.2, 0.6, wet)).rgb * f0 * mix(0.55, 1.15, wet);
          }
        #endif
        #ifdef MAPPED
          { // engraved paper: hatching laid over the light the scene would have had
            gSeen = seenAt(vAt.xz); float edge = gSeen + (tone - 0.5) * 0.35 * step(0.02, gSeen) * step(gSeen, 0.98); float k = smoothstep(0.35, 0.62, edge);
            float lum = clamp(pow(dot(vColor.rgb * vColor.rgb, vec3(0.5, 0.45, 0.2)), 0.6) * 2.6 + 0.05, 0.0, 1.0); if (kind == 10) lum = max(lum, 0.86); vec2 q = vAt.xz * 5.0;
            float aa = clamp(fwidth(q.x) * 0.7, 0.03, 0.5); float wob = tone * 0.8;
            float l1 = abs(fract((q.x + q.y) * 0.5 + wob) - 0.5) * 2.0, l2 = abs(fract((q.x - q.y) * 0.5 + wob) - 0.5) * 2.0;
            float ink = smoothstep(0.62 - lum * 0.75 + aa, 0.62 - lum * 0.75 - aa, l1) + smoothstep(0.30 - lum * 0.75 + aa, 0.30 - lum * 0.75 - aa, l2);
            float edges = smoothstep(0.03, 0.12, fwidth(lum)) * 0.75; float hx = hexEdge(vAt.xz); edges = max(edges, smoothstep(0.972 - fwidth(hx), 0.972, hx) * step(0.4, fract((vAt.x + vAt.z * 1.7) * 0.8)) * 0.6);
            float stain = mix(0.5, texture(uDetail, vec3(vAt.xz * 0.012, 0.0)).r, uDress); vec3 paper = vec3(0.66, 0.485, 0.265) * (0.70 + 0.42 * stain + 0.08 * tone); vec3 inkC = vec3(0.10, 0.055, 0.03);
            outgoingLight = mix(mix(paper, inkC, clamp(ink * 0.55 + edges, 0.0, 0.85)), outgoingLight, k);
            outgoingLight += vec3(1.6, 0.75, 0.2) * smoothstep(0.10, 0.0, abs(edge - 0.48)) * step(0.02, gSeen) * step(gSeen, 0.98) * 0.35;
          }
        #endif
        #include <opaque_fragment>`);
  };
  return m;
}

/** How seen the cell under a world point is, blended across cell edges. Cells are 10 units in radius. */
const SEEN = /* glsl */`
  #ifdef MAPPED
  uniform sampler2D uSeen;
  float hexEdge(vec2 p) { vec2 h = vec2(p.x * 0.0577350269 - p.y / 30.0, p.y / 15.0); vec3 c = vec3(h.x, h.y, -h.x - h.y), r = floor(c + 0.5), d = abs(r - c); if (d.x > d.y && d.x > d.z) r.x = -r.y - r.z; else if (d.y > d.z) r.y = -r.x - r.z; vec2 o = p - vec2(17.3205 * (r.x + r.y * 0.5), 15.0 * r.y); return max(abs(o.x), max(abs(o.x * 0.5 + o.y * 0.8660254), abs(o.x * 0.5 - o.y * 0.8660254))) / 8.6603; }
  float cellSeen(vec2 h) { return texelFetch(uSeen, ivec2(h + 8.0), 0).r; }
  float seenAt(vec2 p) {
    vec2 h = vec2(p.x * 0.0577350269 - p.y / 30.0, p.y / 15.0);
    vec3 c = vec3(h.x, h.y, -h.x - h.y); vec3 r = floor(c + 0.5); vec3 d = abs(r - c);
    if (d.x > d.y && d.x > d.z) r.x = -r.y - r.z; else if (d.y > d.z) r.y = -r.x - r.z;
    return cellSeen(clamp(r.xy, -8.0, 8.0));
  }
  #endif`;
