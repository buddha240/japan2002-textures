// Painted surfaces for the long drives: the faces cut into the mountain, hillsides, house walls and tiled roofs.
// Each is a small picture that repeats, the way a 2002 console did it, and the vertex colour tints it.
import { THREE, uni, Batch, canvasTex, rng, LAMPS } from './common.js';

// metres of road per picture, then metres up the face
const SIZE = {
  lattice: [6, 6],
  concrete: [8, 8],
  paddy: [9, 9],
  stone: [4, 4],
  grass: [7, 7],
  siding: [3, 3],
  tiles: [2.4, 2.4],
};

const speckle = (c, r, n, w, h, inks, s) => {
  for (let i = 0; i < n; i++) {
    c.fillStyle = inks[Math.floor(r() * inks.length)];
    c.fillRect(r() * w, r() * h, 1 + r() * s, 1 + r() * s);
  }
};
const DRAW = {
  // a concrete frame pinned over the slope, with weeds coming up in the squares
  lattice(c, w, h, r, k = 1) {
    c.fillStyle = '#5d5749';
    c.fillRect(0, 0, w, h);
    speckle(c, r, 900, w, h, ['#3f5232', '#4d6138', '#6e6450', '#3b362c'], 4);
    c.fillStyle = '#a8a69c';
    for (let i = 0; i < 2; i++) {
      c.fillRect(0, i * 64, w, 11);
      c.fillRect(i * 64, 0, 11, h);
    }
    c.fillStyle = '#6f6d66';
    for (let i = 0; i < 2; i++) {
      c.fillRect(0, i * 64 + 11, w, 3);
      c.fillRect(i * 64 + 11, 0, 3, h);
    }
    speckle(c, r, 260, w, h, ['#8c8a80', '#55524a'], 2);
    if (k >= 2) {
      c.fillStyle = 'rgba(255,255,245,0.16)';
      for (let i = 0; i < 2; i++) {
        c.fillRect(0, i * 64, w, 1);
        c.fillRect(i * 64, 0, 1, h);
      }
      for (let ix = 0; ix < 2; ix++)
        for (let iy = 0; iy < 2; iy++) {
          c.fillStyle = '#4e4d48';
          c.fillRect(ix * 64 + 3, iy * 64 + 3, 5, 5);
          c.fillStyle = '#2e2c28';
          c.fillRect(ix * 64 + 4.75, iy * 64 + 4.75, 1.5, 1.5);
        }
      for (let i = 0; i < 2; i++) {
        for (let x = 0; x < w; x += 4) {
          c.fillStyle = `rgba(42,56,34,${0.18 + r() * 0.22})`;
          c.fillRect(x, i * 64 + 14, 1.5, 3 + r() * 14);
        }
      }
    }
  },
  // a rice field: planted rows with water between, and a grass bank round each plot
  paddy(c, w, h, r, k = 1) {
    c.fillStyle = '#6a7466';
    c.fillRect(0, 0, w, h);
    for (let x = 6; x < w - 4; x += 9)
      for (let y = 5; y < h - 3; y += 4) {
        c.fillStyle = ['#dfeab0', '#b9d08a', '#eef4c8'][Math.floor(r() * 3)];
        c.fillRect(x + r() * 2, y + r() * 2, 4, 3);
      }
    c.fillStyle = '#b0a888';
    c.fillRect(0, 0, w, 4);
    c.fillRect(0, 0, 4, h);
    speckle(c, r, 90, w, h, ['#8c9468', '#4c5444'], 2);
    if (k >= 2) {
      c.fillStyle = 'rgba(220,235,245,0.16)';
      for (let x = 10.5; x < w - 4; x += 9) c.fillRect(x, 5, 1, h - 7);
      c.fillStyle = 'rgba(38,42,32,0.35)';
      c.fillRect(4, 4, w - 4, 1.5);
      c.fillRect(4, 4, 1.5, h - 4);
      for (let i = 0; i < 180; i++) {
        c.fillStyle = r() < 0.5 ? 'rgba(238,244,200,0.35)' : 'rgba(92,118,64,0.35)';
        c.fillRect(5 + r() * (w - 8), 5 + r() * (h - 8), 0.8, 2.2);
      }
    }
  },
  // poured concrete: one joint every few metres, a faint pour line, rain run down it
  concrete(c, w, h, r, k = 1) {
    c.fillStyle = '#c9c6bd';
    c.fillRect(0, 0, w, h);
    speckle(c, r, 700, w, h, ['#bcb9b0', '#d4d1c8', '#c2bfb6'], 2);
    for (let i = 0; i < 16; i++) {
      const g = c.createLinearGradient(0, 0, 0, 30 + r() * 80);
      g.addColorStop(0, `rgba(70,60,45,${0.08 + r() * 0.14})`);
      g.addColorStop(1, 'rgba(70,60,45,0)');
      c.fillStyle = g;
      c.fillRect(r() * w, 0, 2 + r() * 6, h);
    }
    c.fillStyle = 'rgba(60,56,48,0.55)';
    c.fillRect(0, 0, 1.5, h);
    c.fillStyle = 'rgba(60,56,48,0.2)';
    c.fillRect(0, h / 2, w, 1);
    if (k >= 2) {
      c.fillStyle = 'rgba(255,252,244,0.22)';
      c.fillRect(1.5, 0, 0.8, h);
      c.fillRect(0, h / 2 + 1, w, 0.8);
      for (let x = 22; x < w; x += 42)
        for (let y = 20; y < h; y += 64) {
          c.fillStyle = 'rgba(55,52,46,0.45)';
          c.fillRect(x, y, 2, 2);
          c.fillStyle = 'rgba(255,252,244,0.25)';
          c.fillRect(x, y + 2, 2, 0.7);
        }
    }
  },
  stone(c, w, h, r, k = 1) {
    // (old stone blocks, every other row shifted along)
    c.fillStyle = '#3c3a34';
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < 6; j++)
      for (let i = -1; i < 5; i++) {
        const v = 118 + Math.floor(r() * 56),
          x = i * 32 + (j % 2) * 16,
          y = (j * h) / 6;
        c.fillStyle = `rgb(${v},${v - 4},${v - 14})`;
        c.fillRect(x + 1.5, y + 1.5, 29, h / 6 - 3);
        if (k >= 2) {
          c.fillStyle = 'rgba(255,252,240,0.16)';
          c.fillRect(x + 1.5, y + 1.5, 29, 1);
          c.fillStyle = 'rgba(20,18,14,0.26)';
          c.fillRect(x + 1.5, y + h / 6 - 2.5, 29, 1);
        }
      }
    speckle(c, r, 220, w, h, ['#6a665c', '#a8a293'], 2);
    if (k >= 2) {
      for (let j = 0; j < 6; j++) {
        const y = (j * h) / 6;
        for (let x = 0; x < w; x += 6) {
          if (r() < 0.38) {
            c.fillStyle = 'rgba(62,78,44,0.28)';
            c.fillRect(x, y, 2.5, 1.8);
          }
        }
      }
    }
  },
  grass(c, w, h, r, k = 1) {
    c.fillStyle = '#b9bfae';
    c.fillRect(0, 0, w, h);
    speckle(c, r, 1100, w, h, ['#747c66', '#eef4da', '#949c82', '#5e6650', '#d8d2b4'], 4);
    if (k >= 2) {
      for (let i = 0; i < 420; i++) {
        c.fillStyle = r() < 0.5 ? 'rgba(84,96,66,0.32)' : 'rgba(226,232,196,0.26)';
        c.fillRect(r() * w, r() * h, 0.8, 2.4 + r() * 2.5);
      }
    }
  },
  // boards, a seam here and there, a bit of rain streaking
  siding(c, w, h, r, k = 1) {
    c.fillStyle = '#e6e3da';
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) {
      c.fillStyle = '#8f8c84';
      c.fillRect(0, y, w, 1.5);
      c.fillStyle = '#f8f6ee';
      c.fillRect(0, y + 1.5, w, 1);
    }
    c.fillStyle = '#a5a299';
    for (let i = 0; i < 2; i++) c.fillRect(i * 64 + 20, 0, 1.5, h);
    speckle(c, r, 60, w, h, ['#d6d2c6', '#cbc6ba'], 2);
    if (k >= 2) {
      for (let y = 0; y < h; y += 8) {
        c.fillStyle = 'rgba(40,32,24,0.12)';
        c.fillRect(0, y + 6.8, w, 1.2);
        for (let g = 0; g < 3; g++) {
          c.fillStyle = g % 2 ? 'rgba(90,74,56,0.08)' : 'rgba(255,250,238,0.1)';
          c.fillRect(0, y + 2.4 + g * 1.6, w, 0.7);
        }
        for (let i = 0; i < 2; i++) {
          c.fillStyle = 'rgba(56,42,32,0.55)';
          c.fillRect(i * 64 + 22, y + 3.2, 1.2, 1.2);
          c.fillRect(i * 64 + 17.5, y + 3.2, 1.2, 1.2);
        }
      }
    }
  },
  // kawara: round ridges running down the slope, overlapping in rows
  tiles(c, w, h, r, k = 1) {
    for (let x = 0; x < w; x += 16) {
      const g = c.createLinearGradient(x, 0, x + 16, 0);
      g.addColorStop(0, '#4c4e54');
      g.addColorStop(0.45, '#e8eaf0');
      g.addColorStop(1, '#4c4e54');
      c.fillStyle = g;
      c.fillRect(x, 0, 16, h);
    }
    c.fillStyle = 'rgba(0,0,0,0.45)';
    for (let y = 0; y < h; y += 21.4) c.fillRect(0, y, w, 3);
    if (k >= 2) {
      for (let x = 0; x < w; x += 16) {
        c.fillStyle = 'rgba(255,255,255,0.22)';
        c.fillRect(x + 6.5, 0, 1.4, h);
        c.fillStyle = 'rgba(24,26,30,0.26)';
        c.fillRect(x, 0, 1.2, h);
      }
      for (let y = 0; y < h; y += 21.4) {
        c.fillStyle = 'rgba(255,255,255,0.14)';
        c.fillRect(0, y + 3, w, 0.9);
        for (let x = 0; x < w; x += 16) {
          if (r() < 0.35) {
            c.fillStyle = 'rgba(72,92,52,0.28)';
            c.fillRect(x + 1, y + 0.5, 2.5, 4);
          }
        }
      }
    }
  },
};

const mats = {};
function mat(kind) {
  if (mats[kind]) return mats[kind];
  const t = canvasTex(128, 128, (c, w, h, k) => {
    DRAW[kind](c, w, h, rng(kind.length * 977), k);
    if (k < 2) return;
    // painted larger: room for pores, grain and chips finer than the old picture could hold
    const r = rng(kind.length * 131);
    for (let i = 0; i < 2600 * k; i++) {
      c.fillStyle = r() < 0.55 ? `rgba(20,16,10,${0.05 + r() * 0.16})` : `rgba(255,250,235,${0.04 + r() * 0.1})`;
      const s = (0.5 + r() * 1.6) / k;
      c.fillRect(r() * w, r() * h, kind === 'siding' ? s * 9 : s, kind === 'tiles' ? s * 4 : s);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return (mats[kind] = new THREE.ShaderMaterial({
    uniforms: { ...uni, uT: { value: t } },
    side: THREE.DoubleSide,
    vertexShader: `attribute vec3 color; varying vec3 vC, vW, vN; varying vec2 vU;
    void main(){ vC = color; vU = uv; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader:
      LAMPS +
      `varying vec3 vC, vW, vN; varying vec2 vU; uniform sampler2D uT;
    void main(){ vec3 n = normalize(vN); if (dot(n, cameraPosition - vW) < 0.0) n = -n;
    vec3 base = vC * pow(texture2D(uT, vU).rgb, vec3(2.2));
    base = mix(base, vec3(0.62, 0.65, 0.70), (under(vW) ? 0.0 : uSnow) * smoothstep(0.45, 0.8, abs(vN.y)));
    gl_FragColor = vec4(fog(base * (uAmb + lampLight(vW, n)), distance(cameraPosition, vW), 0.004), 1.0); }`,
  }));
}

// collects painted faces for one stretch of road
export function skins() {
  const sets = {};
  const set = (k) => (sets[k] ||= { b: new Batch(), uv: [] });
  const quad = (k, p, uv, col) => {
    const s = set(k);
    s.b.quad(...p, col, 0);
    for (const i of [0, 1, 2, 0, 2, 3]) s.uv.push(uv[i][0] / SIZE[k][0], uv[i][1] / SIZE[k][1]);
  };
  return {
    quad,
    // a house standing at p: walls, gable ends and a tiled roof with its ridge along the road
    house(p, w, ht, dp, wall, roof) {
      const c = Math.cos(p.h),
        s = Math.sin(p.h),
        P = (x, y, z) => [p.x + x * c - z * s, y, p.z + x * s + z * c],
        a = w / 2 + 0.02,
        d = dp / 2 + 0.02,
        e = a + 0.5,
        f = d + 0.4,
        top = ht + 0.35 + w * 0.16,
        rise = Math.hypot(e, top - ht);
      for (const m of [-1, 1]) {
        quad('siding', [P(m * a, 0, -d), P(m * a, 0, d), P(m * a, ht, d), P(m * a, ht, -d)], box(dp, ht), wall);
        quad('siding', [P(-a, 0, m * d), P(a, 0, m * d), P(a, ht, m * d), P(-a, ht, m * d)], box(w, ht), wall);
        const g = [P(-a, ht, m * d), P(a, ht, m * d), P(0, top, m * d), P(0, top, m * d)];
        quad(
          'siding',
          g,
          [
            [0, ht],
            [w, ht],
            [w / 2, top],
            [w / 2, top],
          ],
          wall,
        );
        const slope = [P(m * e, ht, -f), P(m * e, ht, f), P(0, top, f), P(0, top, -f)];
        quad('tiles', slope, box(dp + 0.8, rise), roof);
      }
    },
    meshes() {
      return Object.entries(sets).map(([k, { b, uv }]) => {
        const m = b.mesh(mat(k));
        m.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        return m;
      });
    },
  };
}
const box = (w, h) => [
  [0, 0],
  [w, 0],
  [w, h],
  [0, h],
];
