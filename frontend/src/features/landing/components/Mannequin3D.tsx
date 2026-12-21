import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type OutfitPart = 'all' | 'shirt' | 'pants' | 'shoes';

/** Where the camera looks (height) and how far back it stands for each part. */
const FOCUS: Record<OutfitPart, { y: number; dist: number }> = {
  all: { y: 0.9, dist: 4.4 },
  shirt: { y: 1.22, dist: 2.5 },
  pants: { y: 0.52, dist: 3 },
  shoes: { y: 0.1, dist: 1.7 },
};

// Weak / touch devices get an even lighter render (fewer pixels, 30 fps).
const LITE = typeof window !== 'undefined'
  && (window.matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4);
/** Geometry detail multiplier. */
const LOD = LITE ? 0.5 : 0.65;
const lod = (n: number, min = 8) => Math.max(min, Math.round(n * LOD));

// ── Small helpers ──────────────────────────────────────────────────────────

/** Deterministic pseudo-random in [0,1). */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext('2d')! };
}

/** Fine dark strands for the hair. */
function hairTexture() {
  const r = rng(7);
  const { c, ctx } = canvas(512, 512);
  ctx.fillStyle = '#14100e';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) {
    const x = r() * 512, y = r() * 512;
    const l = 20 + r() * 60;
    const g = 25 + r() * 55;
    ctx.strokeStyle = `rgba(${g + 12},${g},${g - 6},${0.25 + r() * 0.4})`;
    ctx.lineWidth = 1 + r() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (r() - 0.5) * 16, y + l * 0.5, x + (r() - 0.5) * 22, y + l);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Painted face. The head sphere's front sits at u = 0.25, v = 0.5, so the
 * features are drawn around (512, 512) on a 2048 x 1024 canvas (~3.3 px per mm).
 */
function faceTexture() {
  const { c, ctx } = canvas(2048, 1024);
  const g = ctx.createLinearGradient(0, 0, 0, 1024);
  g.addColorStop(0, '#a87650');
  g.addColorStop(0.5, '#c28b62');
  g.addColorStop(1, '#ae7a55');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 2048, 1024);

  // Skin grain.
  const r = rng(3);
  for (let i = 0; i < 5000; i++) {
    ctx.fillStyle = `rgba(${r() > 0.5 ? '255,235,215' : '70,40,25'},${0.03 + r() * 0.04})`;
    ctx.fillRect(r() * 2048, r() * 1024, 2 + r() * 3, 2 + r() * 3);
  }

  const cx = 512, cy = 512;
  const blob = (x: number, y: number, rx: number, ry: number, color: string, blur: number) => {
    ctx.save();
    ctx.filter = `blur(${blur}px)`;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Warm cheeks, light forehead and nose bridge, soft shade under the brow.
  blob(cx - 120, cy + 95, 70, 48, 'rgba(210,110,85,0.28)', 22);
  blob(cx + 120, cy + 95, 70, 48, 'rgba(210,110,85,0.28)', 22);
  blob(cx, cy - 150, 150, 70, 'rgba(255,225,190,0.16)', 26);
  blob(cx, cy + 40, 26, 90, 'rgba(255,225,190,0.14)', 14);
  [-1, 1].forEach((s) => blob(cx + s * 104, cy - 22, 64, 20, 'rgba(70,35,20,0.22)', 12));

  // Eyes.
  [-1, 1].forEach((s) => {
    const ex = cx + s * 104, ey = cy + 4;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ex - 46, ey + 2);
    ctx.quadraticCurveTo(ex, ey - 34, ex + 46, ey + 2);
    ctx.quadraticCurveTo(ex, ey + 22, ex - 46, ey + 2);
    ctx.clip();
    ctx.fillStyle = '#f2ece4';
    ctx.fillRect(ex - 50, ey - 40, 100, 70);
    ctx.fillStyle = '#4a2c1c';
    ctx.beginPath(); ctx.arc(ex - s, ey - 3, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0c0705';
    ctx.beginPath(); ctx.arc(ex - s, ey - 3, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(ex + 6, ey - 10, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#1b0f0a';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - 48, ey + 3);
    ctx.quadraticCurveTo(ex, ey - 36, ex + 48, ey + 3);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(60,30,20,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ex - 40, ey + 12);
    ctx.quadraticCurveTo(ex, ey + 26, ex + 40, ey + 12);
    ctx.stroke();
  });

  // Brows: thick, slightly arched, darker at the inner end.
  [-1, 1].forEach((s) => {
    ctx.save();
    ctx.filter = 'blur(1.5px)';
    ctx.strokeStyle = '#17100c';
    ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      ctx.lineWidth = 5 + i * 0.5;
      ctx.beginPath();
      ctx.moveTo(cx + s * 52, cy - 52 + i * 1.5);
      ctx.quadraticCurveTo(cx + s * 100, cy - 74 + i * 1.5, cx + s * 160, cy - 56 + i * 2);
      ctx.stroke();
    }
    ctx.restore();
  });

  // Nostrils and the shade under the nose.
  blob(cx, cy + 112, 40, 12, 'rgba(60,30,20,0.35)', 8);
  [-1, 1].forEach((s) => blob(cx + s * 22, cy + 108, 11, 7, 'rgba(30,12,8,0.7)', 3));

  // Moustache.
  ctx.save();
  ctx.filter = 'blur(5px)';
  ctx.fillStyle = 'rgba(25,16,12,0.7)';
  ctx.beginPath();
  ctx.moveTo(cx - 72, cy + 146);
  ctx.quadraticCurveTo(cx, cy + 118, cx + 72, cy + 146);
  ctx.quadraticCurveTo(cx, cy + 142, cx - 72, cy + 146);
  ctx.fill();
  ctx.restore();

  // Smile with teeth.
  const my = cy + 176;
  ctx.beginPath();
  ctx.moveTo(cx - 84, my - 8);
  ctx.quadraticCurveTo(cx, my + 58, cx + 84, my - 8);
  ctx.quadraticCurveTo(cx, my + 4, cx - 84, my - 8);
  ctx.fillStyle = '#f3ede4';
  ctx.fill();
  ctx.strokeStyle = '#8f4a3c';
  ctx.lineWidth = 9;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120,70,60,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 70, my + 4);
  ctx.quadraticCurveTo(cx, my + 28, cx + 70, my + 4);
  ctx.stroke();
  [-1, 1].forEach((s) => blob(cx + s * 100, my - 10, 10, 16, 'rgba(120,60,45,0.35)', 5));
  blob(cx, my + 80, 52, 18, 'rgba(80,40,25,0.2)', 14);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ── Loft: a smooth skin built from stacked elliptical rings ────────────────

interface Ring { c: [number, number, number]; a: number; b: number }
interface LoftOpts {
  seg?: number;
  /** 2 = ellipse; larger = squarer. */
  power?: number;
  /** 'y': horizontal slices, bottom to top. 'z': slices facing z, back to front. */
  axis?: 'y' | 'z';
  caps?: boolean;
  /** Radial surface variation at angle a (rad) and path position t (0..1). */
  wrinkle?: (a: number, t: number) => number;
}

const spow = (v: number, p: number) => Math.sign(v) * Math.abs(v) ** p;

function loft(rings: Ring[], o: LoftOpts = {}) {
  const seg = lod(o.seg ?? 48, 12);
  const axis = o.axis ?? 'y';
  const p = 2 / (o.power ?? 2);
  const n = rings.length;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];

  rings.forEach((rg, i) => {
    const t = i / (n - 1);
    for (let j = 0; j <= seg; j++) {
      const ang = (j / seg) * Math.PI * 2;
      const k = 1 + (o.wrinkle ? o.wrinkle(ang, t) : 0);
      const cs = spow(Math.cos(ang), p) * k;
      const sn = spow(Math.sin(ang), p) * k;
      if (axis === 'y') pos.push(rg.c[0] + rg.a * cs, rg.c[1], rg.c[2] + rg.b * sn);
      else pos.push(rg.c[0] + rg.a * cs, rg.c[1] + rg.b * sn, rg.c[2]);
      uv.push(j / seg, t);
    }
  });

  const row = seg + 1;
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < seg; j++) {
      const A = i * row + j, B = A + 1, C = A + row, D = C + 1;
      if (axis === 'y') idx.push(A, C, B, B, C, D);
      else idx.push(A, B, C, B, D, C);
    }
  }

  if (o.caps) {
    const cap = (ringIdx: number, otherIdx: number) => {
      const center = rings[ringIdx].c;
      const ci = pos.length / 3;
      pos.push(...center);
      uv.push(0.5, ringIdx === 0 ? 0 : 1);
      const out = new THREE.Vector3(...center).sub(new THREE.Vector3(...rings[otherIdx].c));
      for (let j = 0; j < seg; j++) {
        const A = ringIdx * row + j, B = A + 1;
        const pa = new THREE.Vector3(pos[A * 3], pos[A * 3 + 1], pos[A * 3 + 2]);
        const pb = new THREE.Vector3(pos[B * 3], pos[B * 3 + 1], pos[B * 3 + 2]);
        const pc = new THREE.Vector3(...center);
        const nrm = pb.clone().sub(pa).cross(pc.clone().sub(pa));
        if (nrm.dot(out) >= 0) idx.push(A, B, ci);
        else idx.push(A, ci, B);
      }
    };
    cap(0, n - 1);
    cap(n - 1, 0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  // Make the seam smooth.
  const nor = geo.getAttribute('normal') as THREE.BufferAttribute;
  for (let i = 0; i < n; i++) {
    const a = i * row, b = i * row + seg;
    const x = nor.getX(a) + nor.getX(b), y = nor.getY(a) + nor.getY(b), z = nor.getZ(a) + nor.getZ(b);
    const l = Math.hypot(x, y, z) || 1;
    nor.setXYZ(a, x / l, y / l, z / l);
    nor.setXYZ(b, x / l, y / l, z / l);
  }
  return geo;
}

/** Linear sample of ring size at height y (rings ordered bottom to top). */
function sample(rings: Ring[], y: number) {
  for (let i = 0; i < rings.length - 1; i++) {
    const r0 = rings[i], r1 = rings[i + 1];
    if (y >= r0.c[1] && y <= r1.c[1]) {
      const t = (y - r0.c[1]) / (r1.c[1] - r0.c[1] || 1);
      return { a: r0.a + (r1.a - r0.a) * t, b: r0.b + (r1.b - r0.b) * t, cz: r0.c[2] + (r1.c[2] - r0.c[2]) * t };
    }
  }
  const r = rings[rings.length - 1];
  return { a: r.a, b: r.b, cz: r.c[2] };
}

const ring = (y: number, a: number, b: number, x = 0, z = 0): Ring => ({ c: [x, y, z], a, b });

// ── The figure ─────────────────────────────────────────────────────────────

type PartKey = 'shirt' | 'pants' | 'shoes' | 'body';

function buildFigure() {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(d: T) => { disposables.push(d); return d; };

  const face = track(faceTexture());
  const hairTex = track(hairTexture());

  // MeshStandardMaterial is much cheaper than Physical (no sheen/clearcoat passes).
  const phys = (color: number, rough: number, extra: Record<string, unknown> = {}) => {
    // Drop expensive extras (sheen, clearcoat, bump maps): on a phone they cost more than they add.
    const { sheen, sheenColor, sheenRoughness, clearcoat, clearcoatRoughness, bumpMap, bumpScale, ...rest } = extra;
    void sheen; void sheenColor; void sheenRoughness; void clearcoat; void clearcoatRoughness; void bumpMap; void bumpScale;
    return track(new THREE.MeshStandardMaterial({ color, roughness: rough, transparent: false, ...rest }));
  };
  const m = {
    skin: phys(0xbf8a62, 0.62, { sheen: 0.3, sheenColor: new THREE.Color(0xffb890), sheenRoughness: 0.6 }),
    face: phys(0xffffff, 0.6, { map: face }),
    hair: phys(0x1a1512, 0.55, { map: hairTex,  }),
    shirt: phys(0xfaf9f5, 0.9, { sheen: 0.8, sheenRoughness: 0.7, sheenColor: new THREE.Color(0xffffff) }),
    shirtThin: phys(0xfaf9f5, 0.9, { side: THREE.DoubleSide, }),
    button: phys(0xefe9da, 0.3),
    pants: phys(0xcdb98f, 0.92, { sheen: 0.6, sheenRoughness: 0.8, sheenColor: new THREE.Color(0xf4e6c4) }),
    pantsDark: phys(0xb6a27c, 0.9),
    shoe: phys(0x151515, 0.28, { clearcoat: 0.6, clearcoatRoughness: 0.25 }),
    sole: phys(0x070707, 0.85),
    lace: phys(0x2a2a2a, 0.7),
    inner: phys(0x0a0a0a, 1),
  };

  const groups: Record<PartKey, THREE.Mesh[]> = { shirt: [], pants: [], shoes: [], body: [] };
  const root = new THREE.Group();

  const put = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    material: THREE.Material,
    part: PartKey,
    pos: [number, number, number] = [0, 0, 0],
    scale: [number, number, number] = [1, 1, 1],
    rot: [number, number, number] = [0, 0, 0],
  ) => {
    track(geo);
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(...pos);
    mesh.scale.set(...scale);
    mesh.rotation.set(...rot);
    parent.add(mesh);
    groups[part].push(mesh);
    return mesh;
  };

  // Gentle, deterministic folds.
  const folds = (amp: number, f1: number, f2: number, seed: number) => (a: number, t: number) =>
    amp * (0.55 * Math.sin(a * f1 + t * 9 + seed) + 0.45 * Math.sin(a * f2 - t * 15 + seed * 2.1));

  // ── Head ─────────────────────────────────────────────
  const head = new THREE.Group();
  head.position.set(0, 1.65, 0.004);
  root.add(head);
  {
    const geo = new THREE.SphereGeometry(1, lod(72, 24), lod(56, 18));
    const p = geo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (y < 0) {
        // Narrow the jaw and bring the chin forward.
        const k = 1 + y * 0.34;
        x *= k;
        z *= 1 + y * 0.12;
        z += -y * 0.05 * Math.max(0, z);
      } else {
        x *= 1 - y * y * 0.04;
      }
      p.setXYZ(i, x * 0.086, y * 0.108, z * 0.097);
    }
    geo.computeVertexNormals();
    put(head, geo, m.face, 'body');

    // Nose, ears.
    put(head, new THREE.SphereGeometry(0.012, 20, 16), m.skin, 'body', [0, -0.014, 0.097], [0.85, 1.5, 1.2], [0.2, 0, 0]);
    [-1, 1].forEach((s) => {
      put(head, new THREE.SphereGeometry(0.021, 20, 16), m.skin, 'body', [s * 0.087, -0.006, -0.004], [0.42, 1.0, 0.75], [0, 0, s * -0.12]);
    });

    // Hair: tight sides, volume on top, tousled fringe swept across.
    const cap = new THREE.SphereGeometry(1, lod(64, 24), lod(40, 14), 0, Math.PI * 2, 0, Math.PI * 0.66);
    const hp = cap.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < hp.count; i++) {
      const x = hp.getX(i), z = hp.getZ(i);
      let y = hp.getY(i);
      // Hairline: high on the forehead, level with the ear at the sides, low at the nape.
      const f = z / (Math.hypot(x, z) || 1);
      const rim = f >= 0 ? 0.18 + 0.32 * f : 0.18 + 0.75 * f;
      y = Math.max(y, rim);
      const bump = 1 + 0.05 * Math.sin(x * 9 + z * 7) * Math.max(0, y);
      hp.setXYZ(i, x * 0.094 * bump, y * 0.118 * bump + 0.002, z * 0.106 * bump);
    }
    cap.computeVertexNormals();
    put(head, cap, m.hair, 'body', [0, 0.004, -0.004]);

    const r = rng(41);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const front = Math.max(0, Math.sin(a));
      const rad = 0.045 + r() * 0.025;
      put(
        head,
        new THREE.SphereGeometry(0.03, 14, 10),
        m.hair,
        'body',
        [Math.cos(a) * rad * 0.9 + 0.012, 0.085 + r() * 0.022 - (1 - front) * 0.012, Math.sin(a) * rad * 0.95 + 0.006],
        [0.8 + r() * 0.5, 0.5 + r() * 0.3, 1.1 + r() * 0.6],
        [(r() - 0.5) * 0.6 - front * 0.35, -a + Math.PI / 2 + (r() - 0.5) * 0.5, (r() - 0.5) * 0.6],
      );
    }
  }
  put(root, loft([ring(1.47, 0.05, 0.054), ring(1.54, 0.041, 0.045), ring(1.6, 0.04, 0.045)], { seg: 28, caps: true }), m.skin, 'body');

  // ── Shirt body ───────────────────────────────────────
  const torso: Ring[] = [
    ring(0.88, 0.151, 0.088), ring(0.96, 0.152, 0.089), ring(1.07, 0.147, 0.086), ring(1.18, 0.153, 0.092),
    ring(1.29, 0.167, 0.099), ring(1.37, 0.18, 0.097), ring(1.42, 0.183, 0.088), ring(1.465, 0.152, 0.074),
    ring(1.5, 0.098, 0.062), ring(1.53, 0.062, 0.054),
  ];
  put(root, loft(torso, { power: 2.35, seg: 64, caps: true, wrinkle: folds(0.0045, 7, 11, 1.3) }), m.shirt, 'shirt');

  // Collar: stand + two pointed leaves, placket and buttons.
  put(root, loft([ring(1.525, 0.058, 0.054), ring(1.565, 0.051, 0.05)], { seg: 40 }), m.shirtThin, 'shirt');
  const leaf = new THREE.Shape();
  leaf.moveTo(0, 0.022); leaf.lineTo(0.082, 0.022); leaf.lineTo(0.05, -0.058); leaf.lineTo(0.004, -0.012); leaf.closePath();
  [-1, 1].forEach((s) => {
    const g = new THREE.ExtrudeGeometry(leaf, { depth: 0.004, bevelEnabled: false });
    put(root, g, m.shirtThin, 'shirt', [s * 0.004, 1.551, 0.052], [s, 1, 1], [0.42, s * -0.38, s * -0.1]);
  });
  const front = (y: number) => sample(torso, y);
  put(root, new THREE.BoxGeometry(0.024, 0.55, 0.004), m.shirt, 'shirt', [0, 1.2, front(1.2).b + 0.0005]);
  for (let i = 0; i < 6; i++) {
    const y = 1.455 - i * 0.086;
    put(root, new THREE.CylinderGeometry(0.0085, 0.0085, 0.004, 14), m.button, 'shirt', [0, y, front(y).b + 0.003], [1, 1, 1], [Math.PI / 2, 0, 0]);
  }

  // ── Sleeves, cuffs, hands ────────────────────────────
  [-1, 1].forEach((s) => {
    const path: Ring[] = [
      ring(0.865, 0.04, 0.038, s * 0.228, 0.034),
      ring(0.96, 0.044, 0.042, s * 0.224, 0.03),
      ring(1.06, 0.046, 0.044, s * 0.218, 0.014),
      ring(1.14, 0.048, 0.046, s * 0.214, -0.004),
      ring(1.24, 0.05, 0.048, s * 0.208, -0.008),
      ring(1.33, 0.055, 0.052, s * 0.2, -0.004),
      ring(1.395, 0.062, 0.058, s * 0.19, 0),
      ring(1.44, 0.06, 0.056, s * 0.172, 0),
    ];
    put(root, loft(path, { seg: 36, caps: true, wrinkle: folds(0.007, 5, 9, 2 + s) }), m.shirt, 'shirt');
    put(root, new THREE.CylinderGeometry(0.044, 0.043, 0.07, 28), m.shirt, 'shirt', [s * 0.229, 0.872, 0.035]);
    put(root, new THREE.SphereGeometry(0.006, 10, 10), m.button, 'shirt', [s * 0.229, 0.872, 0.035 + 0.044]);

    const hand = new THREE.Group();
    hand.position.set(s * 0.229, 0.838, 0.036);
    hand.rotation.set(-0.08, s * 0.1, s * 0.04);
    root.add(hand);
    const palm: Ring[] = [
      ring(-0.095, 0.022, 0.011), ring(-0.07, 0.033, 0.0125), ring(-0.03, 0.035, 0.0125), ring(0, 0.028, 0.017),
    ];
    put(hand, loft(palm, { seg: 20, caps: true }), m.skin, 'body');
    for (let f = 0; f < 4; f++) {
      const len = [0.05, 0.058, 0.054, 0.042][f];
      const fx = (f - 1.5) * 0.0165;
      const finger = new THREE.Group();
      finger.position.set(fx, -0.092, 0);
      finger.rotation.x = 0.2 + f * 0.03;
      hand.add(finger);
      put(finger, new THREE.CapsuleGeometry(0.0078, len, 6, 10), m.skin, 'body', [0, -len / 2, 0]);
    }
    const thumb = new THREE.Group();
    thumb.position.set(-s * 0.033, -0.035, 0.004);
    thumb.rotation.set(0.35, 0, s * 0.35);
    hand.add(thumb);
    put(thumb, new THREE.CapsuleGeometry(0.0095, 0.046, 6, 10), m.skin, 'body', [0, -0.025, 0]);
  });

  // ── Trousers ─────────────────────────────────────────
  const pelvis: Ring[] = [
    ring(0.76, 0.16, 0.078), ring(0.8, 0.166, 0.088), ring(0.86, 0.163, 0.096), ring(0.9, 0.158, 0.092), ring(0.945, 0.157, 0.09),
  ];
  put(root, loft(pelvis, { power: 2.2, seg: 56, caps: true, wrinkle: folds(0.003, 6, 10, 0.7) }), m.pants, 'pants');
  // Waistband and belt loops.
  put(root, loft([ring(0.915, 0.1585, 0.0925), ring(0.948, 0.1585, 0.0925)], { power: 2.2, seg: 56 }), m.pantsDark, 'pants');
  const ell = (a: number, b: number, x: number) => b * Math.sqrt(Math.max(0, 1 - (x / a) ** 2));
  put(root, new THREE.CylinderGeometry(0.0095, 0.0095, 0.004, 16), m.button, 'pants', [0, 0.93, 0.0925 + 0.002], [1, 1, 1], [Math.PI / 2, 0, 0]);
  [-0.145, -0.075, 0.075, 0.145].forEach((x) => {
    const z = ell(0.1585, 0.0925, x) + 0.002;
    put(root, new THREE.BoxGeometry(0.012, 0.034, 0.006), m.pantsDark, 'pants', [x, 0.93, z], [1, 1, 1], [0, Math.asin(x / 0.1585) * 0.9, 0]);
  });
  put(root, new THREE.BoxGeometry(0.0025, 0.095, 0.004), m.pantsDark, 'pants', [0, 0.855, 0.099]);
  [-1, 1].forEach((s) => {
    const x = s * 0.118;
    put(root, new THREE.BoxGeometry(0.075, 0.003, 0.004), m.pantsDark, 'pants', [x, 0.855, ell(0.165, 0.1, x) + 0.0015], [1, 1, 1], [0, s * 0.55, s * -0.95]);
  });

  [-1, 1].forEach((s) => {
    const x0 = s * 0.088;
    const leg: Ring[] = [
      ring(0.085, 0.057, 0.067, x0 + s * 0.004, 0.012),
      ring(0.16, 0.058, 0.066, x0 + s * 0.004, 0.008),
      ring(0.3, 0.064, 0.07, x0 + s * 0.003, 0.004),
      ring(0.48, 0.072, 0.078, x0 + s * 0.002, 0.006),
      ring(0.62, 0.082, 0.088, x0, 0.006),
      ring(0.74, 0.088, 0.098, x0, 0),
      ring(0.8, 0.088, 0.099, x0, 0),
    ];
    // A crease down the front of each leg, and stacking at the ankle.
    const crease = (a: number, t: number) =>
      0.0035 * Math.exp(-(((a - Math.PI / 2) / 0.16) ** 2)) +
      0.004 * (0.5 * Math.sin(a * 5 + t * 30) + 0.5 * Math.sin(a * 8 - t * 18)) * Math.exp(-t * 7) +
      0.0035 * Math.sin(a * 6 + t * 13 + s) * Math.exp(-(((t - 0.52) / 0.12) ** 2)) +
      0.002 * Math.sin(a * 9 + t * 10);
    put(root, loft(leg, { seg: 44, caps: true, wrinkle: crease }), m.pants, 'pants');
  });

  // ── Shoes ────────────────────────────────────────────
  [-1, 1].forEach((s) => {
    const shoe = new THREE.Group();
    shoe.position.set(s * 0.092, 0, 0.012);
    shoe.rotation.y = s * 0.2;
    root.add(shoe);
    const upper: Ring[] = [
      { c: [0, 0.05, -0.08], a: 0.032, b: 0.036 },
      { c: [0, 0.052, -0.058], a: 0.042, b: 0.046 },
      { c: [0, 0.052, -0.01], a: 0.047, b: 0.048 },
      { c: [0, 0.042, 0.04], a: 0.05, b: 0.04 },
      { c: [0, 0.034, 0.095], a: 0.05, b: 0.03 },
      { c: [0, 0.027, 0.15], a: 0.043, b: 0.025 },
      { c: [0, 0.021, 0.19], a: 0.026, b: 0.019 },
      { c: [0, 0.02, 0.2], a: 0.01, b: 0.012 },
    ];
    put(shoe, loft(upper, { axis: 'z', seg: 36, caps: true, power: 2.2 }), m.shoe, 'shoes');
    const sole: Ring[] = [
      { c: [0, 0.009, -0.082], a: 0.03, b: 0.009 },
      { c: [0, 0.009, -0.05], a: 0.044, b: 0.011 },
      { c: [0, 0.009, 0.04], a: 0.052, b: 0.011 },
      { c: [0, 0.009, 0.15], a: 0.046, b: 0.01 },
      { c: [0, 0.009, 0.202], a: 0.026, b: 0.009 },
    ];
    put(shoe, loft(sole, { axis: 'z', seg: 30, caps: true, power: 2.6 }), m.sole, 'shoes');
    // Laces and the dark opening.
    for (let i = 0; i < 4; i++) {
      put(shoe, new THREE.BoxGeometry(0.058, 0.004, 0.008), m.lace, 'shoes', [0, 0.073 - i * 0.003, i * 0.026], [1, 1, 1], [0.35, 0, 0]);
    }
    put(shoe, new THREE.SphereGeometry(0.03, 16, 12), m.inner, 'shoes', [0, 0.098, -0.05], [1.05, 0.25, 1.35]);
  });

  // Merge every mesh that shares a material: ~100 draw calls become ~10.
  root.updateMatrixWorld(true);
  const byMat = new Map<THREE.Material, { part: PartKey; meshes: THREE.Mesh[] }>();
  (Object.keys(groups) as PartKey[]).forEach((part) => {
    groups[part].forEach((mesh) => {
      const key = mesh.material as THREE.Material;
      if (!byMat.has(key)) byMat.set(key, { part, meshes: [] });
      byMat.get(key)!.meshes.push(mesh);
    });
  });
  const merged: Record<PartKey, THREE.Mesh[]> = { shirt: [], pants: [], shoes: [], body: [] };
  const mergedRoot = new THREE.Group();
  byMat.forEach(({ part, meshes }, material) => {
    const geos = meshes.map((mesh) => {
      const g = mesh.geometry.clone();
      g.applyMatrix4(mesh.matrixWorld);
      // keep only the attributes every primitive has, so they can be merged
      Object.keys(g.attributes).forEach((name) => { if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name); });
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      return g;
    });
    const mixed = geos.some((g) => !!g.index) && geos.some((g) => !g.index);
    const ready = mixed ? geos.map((g) => (g.index ? g.toNonIndexed() : g)) : geos;
    const geo = mergeGeometries(ready, false);
    geos.forEach((g) => g.dispose());
    if (geo) {
      disposables.push(geo);
      const mesh = new THREE.Mesh(geo, material);
      mergedRoot.add(mesh);
      merged[part].push(mesh);
    } else {
      meshes.forEach((orig) => { // fallback: keep the originals at their world pose
        const c = orig.clone();
        orig.matrixWorld.decompose(c.position, c.quaternion, c.scale);
        mergedRoot.add(c);
        merged[part].push(c);
      });
    }
  });
  const ok = (Object.values(merged) as THREE.Mesh[][]).some((arr) => arr.length);
  return ok ? { root: mergedRoot, groups: merged, disposables } : { root, groups, disposables };
}

/** Opaque when fully shown, so depth sorting stays clean; transparent only while dimmed. */
function setOpacity(o: THREE.Mesh, value: number) {
  const mat = o.material as THREE.Material;
  mat.opacity = value;
  mat.transparent = value < 0.995;
}

export default function Mannequin3D({ active, reduceMotion }: { active: OutfitPart; reduceMotion: boolean }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<OutfitPart>(active);
  activeRef.current = active;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const renderer = new THREE.WebGLRenderer({ antialias: !LITE && window.devicePixelRatio < 2, alpha: true, powerPreference: 'low-power', stencil: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, LITE ? 1 : 1.25));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;
    host.appendChild(renderer.domElement);
    renderer.domElement.style.touchAction = 'pan-y';

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);

    scene.add(new THREE.HemisphereLight(0xfff4e2, 0xb8a98a, 1.5));
    const key = new THREE.DirectionalLight(0xfff1e0, 2.2);
    key.position.set(2.2, 3.6, 3.4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xcfe6ff, 0.7);
    fill.position.set(-3, 1.6, 2.4);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xff9ac8, 0.7);
    rim.position.set(-2.6, 2.4, -3);
    scene.add(rim);

    // Stage: a low round plinth, like a record.
    const stage = new THREE.Group();
    const plinthMat = new THREE.MeshStandardMaterial({ color: 0x170f2e, roughness: 0.4 });
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.06, 48), plinthMat);
    plinth.position.y = -0.03;
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xff4f9a, roughness: 0.4 });
    const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.012, 6, 48), ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = 0.002;
    stage.add(plinth, ringMesh);
    scene.add(stage);

    const figure = buildFigure();
    const pivot = new THREE.Group();
    pivot.add(figure.root);
    scene.add(pivot);

    let yaw = 0.0;
    let velocity = 0;
    let dragging = false;
    let lastX = 0;
    let idleAt = performance.now();
    let camY = FOCUS.all.y;
    let camDist = FOCUS.all.dist;
    const opacity = { shirt: 1, pants: 1, shoes: 1, body: 1 };
    let visible = true;
    let raf = 0;
    let dirty = true;
    let spinUntil = performance.now() + 9000;
    const wake = () => { dirty = true; spinUntil = performance.now() + 9000; };

    const resize = () => {
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      dirty = true;
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    const el = renderer.domElement;
    const down = (e: PointerEvent) => {
      dragging = true;
      wake();
      lastX = e.clientX;
      velocity = 0;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      velocity = dx * 0.012;
      yaw += velocity;
      idleAt = performance.now();
      wake();
    };
    const up = () => { dragging = false; idleAt = performance.now(); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);

    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) wake(); }, { threshold: 0.01 });
    io.observe(host);

    // Render on demand: the GPU only works while something actually changes
    // (drag, zoom, fade, or a short idle spin that stops by itself).
    let lastT = 0;
    const minDt = LITE ? 33 : 16;
    let lastPart: OutfitPart = activeRef.current;
    const frame = (t = 0) => {
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden || t - lastT < minDt) return;
      const now = performance.now();
      const part = activeRef.current;
      if (part !== lastPart) { lastPart = part; wake(); }

      const f = FOCUS[part];
      const camMoving = Math.abs(f.y - camY) > 0.002 || Math.abs(f.dist - camDist) > 0.002;
      const fading = (['shirt', 'pants', 'shoes'] as const).some((k) => Math.abs((part === 'all' || part === k ? 1 : 0.14) - opacity[k]) >= 0.002)
        || Math.abs((part === 'all' ? 1 : 0.3) - opacity.body) >= 0.002;
      const spinning = !reduceMotion && !dragging && now - idleAt > 1800 && now < spinUntil;
      const coasting = !dragging && Math.abs(velocity) > 0.0005;
      if (!(dirty || dragging || spinning || coasting || camMoving || fading)) return;
      dirty = false;
      lastT = t;

      if (!dragging) {
        yaw += velocity;
        velocity *= 0.92;
        if (spinning) yaw += 0.006;
      }
      pivot.rotation.y = yaw;

      camY += (f.y - camY) * 0.07;
      camDist += (f.dist - camDist) * 0.07;
      camera.position.set(0, camY + 0.22 * (camDist / 4.4), camDist);
      camera.lookAt(0, camY, 0);

      (['shirt', 'pants', 'shoes'] as const).forEach((k) => {
        const target = part === 'all' || part === k ? 1 : 0.14;
        if (Math.abs(target - opacity[k]) < 0.002) return;
        opacity[k] += (target - opacity[k]) * 0.12;
        figure.groups[k].forEach((o) => setOpacity(o, opacity[k]));
      });
      const bodyTarget = part === 'all' ? 1 : 0.3;
      if (Math.abs(bodyTarget - opacity.body) >= 0.002) {
        opacity.body += (bodyTarget - opacity.body) * 0.12;
        figure.groups.body.forEach((o) => setOpacity(o, opacity.body));
      }

      renderer.render(scene, camera);
    };
    frame();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      figure.disposables.forEach((d) => d.dispose());
      plinth.geometry.dispose(); ringMesh.geometry.dispose();
      plinthMat.dispose(); ringMat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [reduceMotion]);

  return <div ref={hostRef} className="dress__canvas" role="img" aria-label="Model 3D: baju putih casual, celana krem, sepatu bebas. Geser untuk memutar." />;
}
