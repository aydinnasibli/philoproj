import * as THREE from "three";

/* The eras as stacked sheets of grid paper (home page, "in layers"). Loaded only on wide screens with WebGL.
 * Progress 0 → 0.3: the era skyline lying flat on the table lifts into sheets whose height is their start
 * date, portrait medallions standing on each. 0.34 → 0.94: the camera moves down through the layers with a
 * year line, and every era alive in that year is outlined. Other traditions' eras sit in side lanes at the
 * same heights, so sheets side by side were alive at the same time. */

export type StrataThinker = { slug: string; name: string; avatarUrl: string };
export type StrataEra = {
  slug: string;
  title: string;
  short: string;
  tradition: string;
  start: number;
  end: number;
  thinkers: StrataThinker[];
};

export type Strata = {
  setProgress: (p: number) => void;
  /** The progress at which the year line sits inside this era. */
  progressFor: (slug: string) => number;
  dispose: () => void;
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const sstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const yl = (y: number) => (y < 0 ? `${-y} BC` : y < 1000 ? `AD ${y}` : `${y}`);
const span = (a: number, b: number) => `${yl(a)} — ${yl(b)}`;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const initial = (n: string) => n.replace(/^The\s+/, "").trim().charAt(0).toUpperCase();

const MED = 128;
const MCOLS = 16;
const HT = 10;
const Y0 = -800;
const YSPAN = 2780;
const yOf = (yr: number) => ((yr - Y0) / YSPAN) * HT;
const yearOf = (y: number) => Math.round((y / HT) * YSPAN + Y0);
const LANE: Record<string, { x: number; w: number }> = {
  Western: { x: 0, w: 9.6 },
  Chinese: { x: 7.7, w: 4.6 },
  Indian: { x: -7.7, w: 4.6 },
};
const DEPTH = 3.6;
const COL_W = 1.5;
const COL_GAP = 1.78;
const RX = -10.9;
const TICKS = [-800, -500, 1, 500, 1000, 1500, 1980];

const imgUrl = (url: string) => `/_next/image?url=${encodeURIComponent(url)}&w=128&q=70`;

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const im = new Image();
    im.decoding = "async";
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });
}

/** One atlas of round medallions: the portrait, or the initial on a paper medal. */
function buildAtlas(people: StrataThinker[], onUpdate: () => void) {
  const atlas = document.createElement("canvas");
  atlas.width = MED * MCOLS;
  atlas.height = MED * Math.max(1, Math.ceil(people.length / MCOLS));
  const g = atlas.getContext("2d")!;
  const serif = getComputedStyle(document.body).getPropertyValue("--font-eb-garamond").trim() || "Georgia";
  const cell = (i: number) => [(i % MCOLS) * MED, Math.floor(i / MCOLS) * MED] as const;
  const paper = (i: number) => {
    const [x0, y0] = cell(i);
    const x = x0 + MED / 2;
    const y = y0 + MED / 2;
    g.fillStyle = "#f1efea";
    g.beginPath();
    g.arc(x, y, 60, 0, 7);
    g.fill();
    g.strokeStyle = "rgba(9,9,11,.16)";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x, y, 52, 0, 7);
    g.stroke();
    g.strokeStyle = "rgba(9,9,11,.4)";
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(x, y, 60, 0, 7);
    g.stroke();
    g.fillStyle = "#3f3f46";
    g.font = `italic 60px ${serif}, Georgia, serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(initial(people[i].name), x, y + 3);
  };
  people.forEach((_, i) => paper(i));
  void Promise.all(
    people.map(async (p, i) => {
      if (!p.avatarUrl) return;
      const im = await loadImg(imgUrl(p.avatarUrl));
      if (!im) return;
      const [x, y] = cell(i);
      g.save();
      g.beginPath();
      g.arc(x + 64, y + 64, 61, 0, 7);
      g.clip();
      g.fillStyle = "#18181b";
      g.fillRect(x, y, MED, MED);
      g.filter = "saturate(.55) contrast(1.02)";
      const s = MED / im.naturalWidth;
      g.drawImage(im, x, y - (im.naturalHeight * s - MED) * 0.18, MED, im.naturalHeight * s);
      g.restore();
      g.strokeStyle = "rgba(9,9,11,.35)";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x + 64, y + 64, 61, 0, 7);
      g.stroke();
      onUpdate();
    }),
  );
  return atlas;
}

export function createStrata(opts: {
  host: HTMLElement;
  labels: HTMLElement;
  eras: StrataEra[];
  reduce: boolean;
  onEra: (slug: string | null) => void;
}): Strata {
  const { host, labels, eras, reduce, onEra } = opts;
  const row = [...eras].sort((a, b) => a.start - b.start);
  const people = row.flatMap((e) => e.thinkers);
  const index = new Map(people.map((p, i) => [p.slug, i]));

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 400);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd6d3d1, 2.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-8, 22, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 });
  sun.shadow.radius = 6;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  let dirty = true;
  const gridTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    g.fillStyle = "#fbfbfa";
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = "rgba(24,24,27,.09)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, 1);
    g.lineTo(128, 1);
    g.moveTo(1, 0);
    g.lineTo(1, 128);
    g.stroke();
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  })();
  // Image loads redraw the atlas; the upload happens once in the next frame.
  let pendingAtlas = false;
  const atlas = buildAtlas(people, () => {
    pendingAtlas = true;
    dirty = true;
  });
  const atlasTex = new THREE.CanvasTexture(atlas);
  atlasTex.colorSpace = THREE.SRGBColorSpace;
  atlasTex.anisotropy = 4;
  const medMat = new THREE.MeshBasicMaterial({ map: atlasTex, transparent: true, alphaTest: 0.5 });

  const disposables: { dispose: () => void }[] = [gridTex, atlasTex, medMat, renderer];
  const sheets = row.map((e, k) => {
    const list = e.thinkers;
    const ghost = list.length === 0;
    const rowsA = Math.max(1, Math.ceil(list.length / 3));
    const dA = ghost ? 0.7 : rowsA * 0.5 + 0.35;
    const L = LANE[e.tradition] ?? LANE.Western;
    const A = { x: (k - (row.length - 1) / 2) * COL_GAP, y: 0, z: 3 - dA / 2, w: COL_W, d: dA };
    const B = { x: L.x, y: yOf(e.start), z: 0, w: L.w, d: DEPTH };
    const tex = ghost ? null : gridTex.clone();
    const top = ghost
      ? new THREE.MeshLambertMaterial({ color: 0xf5f5f4, transparent: true, opacity: 0.38, depthWrite: false })
      : new THREE.MeshLambertMaterial({ map: tex });
    const side = new THREE.MeshLambertMaterial({ color: ghost ? 0xe7e5e4 : 0xe9e6e1, transparent: ghost, opacity: ghost ? 0.3 : 1 });
    const under = new THREE.MeshBasicMaterial({ color: 0xeeece8, transparent: ghost, opacity: ghost ? 0.25 : 1 });
    const geo = new THREE.BoxGeometry(1, 0.05, 1);
    const mesh = new THREE.Mesh(geo, [side, side, top, under, side, side]);
    mesh.castShadow = !ghost;
    mesh.receiveShadow = !ghost;
    scene.add(mesh);
    const edgeGeo = new THREE.EdgesGeometry(geo);
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x18181b, transparent: true, opacity: ghost ? 0.35 : 0 });
    mesh.add(new THREE.LineSegments(edgeGeo, edgeMat));
    disposables.push(geo, edgeGeo, edgeMat, top, side, under, ...(tex ? [tex] : []));

    // Medallions: a flat grid of three per row (A) and rows standing on the raised sheet (B).
    const nR = list.length <= 16 ? 1 : list.length <= 32 ? 2 : 4;
    const nC = Math.ceil(list.length / nR);
    const LZ = 3.1; // the left of each sheet is kept for its printed label
    const sx = Math.min(0.62, (B.w - LZ - 0.3) / Math.max(1, nC));
    const size = Math.min(0.46, sx * 0.9);
    const meds = list.map((t, i) => {
      // One quad per medallion, its UVs on that thinker's cell of the shared atlas; turned to face the camera.
      const ti = index.get(t.slug)!;
      const u0 = (ti % MCOLS) / MCOLS;
      const v1 = 1 - (Math.floor(ti / MCOLS) * MED) / atlas.height;
      const v0 = v1 - MED / atlas.height;
      const quad = new THREE.PlaneGeometry(1, 1);
      quad.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v1, u0 + 1 / MCOLS, v1, u0, v0, u0 + 1 / MCOLS, v0], 2));
      const sp = new THREE.Mesh(quad, medMat);
      scene.add(sp);
      disposables.push(quad);
      const r = Math.floor(i / 3);
      const c = i % 3;
      const pa = new THREE.Vector3(A.x + (c - 1) * 0.5, 0.06, 3 - 0.35 - r * 0.5);
      const br = Math.floor(i / nC);
      const bc = i % nC;
      const pb = new THREE.Vector3(
        B.x - B.w / 2 + LZ + sx / 2 + bc * sx,
        B.y + 0.03 + size / 2,
        -((nR - 1) / 2) * 0.72 + br * 0.72 + 0.2,
      );
      return { sp, pa, pb, sa: 0.44, sb: size };
    });
    const lab = document.createElement("div");
    lab.className = "strata-lab" + (ghost ? " is-ghost" : "");
    labels.append(lab);
    return { e, k, A, B, mesh, top, edgeMat, meds, lab, ghost, n: list.length, t: 0, alive: false, html: "" };
  });

  const inkLine = (pts: THREE.Vector3[]) => {
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    const m = new THREE.LineBasicMaterial({ color: 0x18181b, transparent: true, opacity: 0 });
    const l = new THREE.Line(g, m);
    scene.add(l);
    disposables.push(g, m);
    return { l, m };
  };
  const ruler = inkLine([new THREE.Vector3(RX, 0, 1.8), new THREE.Vector3(RX, HT, 1.8)]);
  const ticks = TICKS.map((y) => {
    const line = inkLine([new THREE.Vector3(RX, yOf(y), 1.8), new THREE.Vector3(RX + 0.3, yOf(y), 1.8)]);
    const d = document.createElement("div");
    d.className = "strata-lab is-tick";
    d.textContent = y === 1 ? "AD 1" : yl(y);
    labels.append(d);
    return { ...line, d, y };
  });
  const needle = inkLine([new THREE.Vector3(-10.2, 0, 1.85), new THREE.Vector3(10.2, 0, 1.85)]);
  const needleLab = document.createElement("div");
  needleLab.className = "strata-lab is-year";
  labels.append(needleLab);

  let W = 1;
  let H = 1;
  const resize = () => {
    const r = host.getBoundingClientRect();
    W = Math.max(1, r.width);
    H = Math.max(1, r.height);
    renderer.setSize(W, H, false);
    cam.aspect = W / H;
    cam.updateProjectionMatrix();
    dirty = true;
  };
  const fitDist = (w: number, h: number) =>
    Math.max(h / 2 / Math.tan((cam.fov * Math.PI) / 360), w / 2 / Math.tan((cam.fov * Math.PI) / 360) / cam.aspect);
  const v = new THREE.Vector3();
  const proj = (x: number, y: number, z: number) => {
    v.set(x, y, z).project(cam);
    return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H, v.z] as const;
  };
  const orbit = (target: THREE.Vector3, dist: number, az: number, el: number) =>
    new THREE.Vector3(
      target.x + dist * Math.cos(el) * Math.sin(az),
      target.y + dist * Math.sin(el),
      target.z + dist * Math.cos(el) * Math.cos(az),
    );

  // Reduced motion starts raised, with the year line at the top; it moves only when an era is chosen.
  let P = reduce ? 0.34 : 0;
  let focus: string | null = null;
  const tgt = new THREE.Vector3();
  const camPos = new THREE.Vector3();

  function layout() {
    const rise = reduce ? 1 : ease(clamp(P / 0.3, 0, 1));
    const desc = clamp((P - 0.34) / 0.6, -1, 1);
    // Camera: straight down on the skyline → three-quarter view of the stack → down through the layers.
    const tA = new THREE.Vector3(0, 0, -2.2);
    const dA = fitDist(row.length * COL_GAP + 1.2, 11.5) * 1.06;
    const pA = new THREE.Vector3(0, dA, tA.z + 0.02);
    const tB = new THREE.Vector3(0.3, 5.0, 0);
    const dB = fitDist(23, 11.4) * 0.92;
    const pB = orbit(tB, dB, 0.5, 0.42);
    tgt.lerpVectors(tA, tB, rise);
    camPos.lerpVectors(pA, pB, rise);
    let ty = -1;
    if (desc >= 0) {
      const d = ease(desc);
      const tC = new THREE.Vector3(0.4, lerp(9.7, 0.6, desc), 0);
      const k = sstep(0, 0.12, desc);
      tgt.lerpVectors(tB, tC, k);
      const zoom = sstep(0, 0.15, desc);
      camPos.copy(orbit(tgt, lerp(dB, dB * 0.8, zoom), 0.5 - 0.18 * d, lerp(0.42, 0.34, zoom)));
      ty = tC.y;
    }
    cam.position.copy(camPos);
    cam.lookAt(tgt);
    cam.updateMatrixWorld();
    const year = ty >= 0 ? yearOf(ty) : null;

    for (const s of sheets) {
      const t = reduce ? 1 : ease(clamp(rise * 1.3 - s.k * 0.028, 0, 1));
      const w = lerp(s.A.w, s.B.w, t);
      const d = lerp(s.A.d, s.B.d, t);
      s.mesh.position.set(lerp(s.A.x, s.B.x, t), lerp(s.A.y, s.B.y, t), lerp(s.A.z, s.B.z, t));
      s.mesh.scale.set(w, 1, d);
      s.top.map?.repeat.set(w / 0.6, d / 0.6);
      const alive = year !== null && s.e.start <= year && s.e.end >= year;
      if (!s.ghost) s.edgeMat.opacity = alive ? 0.85 : 0;
      for (const m of s.meds) {
        m.sp.position.lerpVectors(m.pa, m.pb, t);
        m.sp.quaternion.copy(cam.quaternion);
        const sc = lerp(m.sa, m.sb, t);
        m.sp.scale.set(sc, sc, 1);
      }
      s.t = t;
      s.alive = alive;
    }

    // Labels. While flat: slanted under each column, like a chart axis. Once raised: printed in the empty left
    // strip of each sheet, the short name only, with dates and count for the era under the year line. Placed
    // in order of importance (the year, the era it falls in, then the fullest eras, then the ruler); a label
    // that would overlap one already placed is hidden: the era list beside the scene names every era anyway.
    const placed: [number, number, number, number][] = [];
    const free = (bx: [number, number, number, number]) =>
      !placed.some((o) => bx[0] < o[0] + o[2] + 6 && o[0] < bx[0] + bx[2] + 6 && bx[1] < o[1] + o[3] + 2 && o[1] < bx[1] + bx[3] + 2);
    const put = (el: HTMLElement, x: number, y: number, show: boolean) => {
      const bx: [number, number, number, number] = [x, y, el.offsetWidth, el.offsetHeight];
      const ok = show && x >= 0 && x + bx[2] <= W && free(bx);
      if (ok) placed.push(bx);
      el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
      el.style.opacity = ok ? "1" : "0";
      return ok;
    };

    if (ty >= 0 && year !== null) {
      needle.l.position.y = ty;
      needle.m.opacity = 0.75;
      const [x, y] = proj(-4.9, ty, 1.85);
      needleLab.textContent = yl(year);
      put(needleLab, x - needleLab.offsetWidth - 12, y - 26, true);
    } else {
      needle.m.opacity = 0;
      needleLab.style.opacity = "0";
    }

    const order = [...sheets].sort((a, b) => Number(b.alive) - Number(a.alive) || b.n - a.n || b.e.start - a.e.start);
    for (const s of order) {
      const flat = s.t < 0.5;
      const full = s.alive || reduce;
      const html = flat
        ? `${esc(s.e.short)}<small>${s.ghost ? "coming" : s.n}</small>`
        : full
          ? `${esc(s.e.short)}<small>${span(s.e.start, s.e.end)}</small>`
          : esc(s.e.short);
      if (s.html !== html) {
        s.lab.innerHTML = html;
        s.html = html;
      }
      s.lab.dataset.alive = String(s.alive);
      if (flat) {
        const [x, y, z] = proj(s.A.x - COL_W / 2 + 0.1, 0, 3.12);
        s.lab.style.transformOrigin = "0 0";
        s.lab.style.transform = `translate(${Math.round(x)}px,${Math.round(y + 6)}px) rotate(32deg)`;
        s.lab.style.opacity = z > 1 ? "0" : "0.9";
        continue;
      }
      s.lab.style.transformOrigin = "0 0";
      const [x, y, z] = proj(s.B.x - s.B.w / 2 + 0.2, s.B.y + 0.03, DEPTH / 2 - 0.3);
      put(s.lab, x, y - s.lab.offsetHeight, z <= 1);
    }

    const ro = sstep(0.6, 1, rise);
    ruler.m.opacity = 0.5 * ro;
    for (const tk of ticks) {
      tk.m.opacity = 0.5 * ro;
      const [x, y] = proj(RX + 0.4, yOf(tk.y), 1.8);
      put(tk.d, x + 4, y - 8, ro > 0.05);
      if (tk.d.style.opacity === "1") tk.d.style.opacity = String(ro);
    }

    if (year !== null) {
      const main = sheets
        .filter((s) => !s.ghost && s.e.tradition === "Western" && s.e.start <= year)
        .sort((a, b) => b.e.start - a.e.start)[0];
      const id = main?.e.slug ?? null;
      if (id !== focus) {
        focus = id;
        onEra(id);
      }
    } else if (focus !== null) {
      focus = null;
      onEra(null);
    }
    renderer.render(scene, cam);
  }

  const ro = new ResizeObserver(resize);
  ro.observe(host);
  let raf = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    if (pendingAtlas) {
      pendingAtlas = false;
      atlasTex.needsUpdate = true;
    }
    if (dirty) {
      dirty = false;
      layout();
    }
  };
  resize();
  raf = requestAnimationFrame(loop);
  void document.fonts?.ready.then(() => {
    for (const s of sheets) s.html = "";
    dirty = true;
  });

  return {
    setProgress(p) {
      P = clamp(p, 0, 1);
      dirty = true;
    },
    progressFor(slug) {
      const e = row.find((r) => r.slug === slug);
      if (!e) return 0.34;
      const ty = clamp(yOf(Math.min(e.start + Math.min(60, (e.end - e.start) / 3), e.end)), 0.6, 9.7);
      return 0.34 + ((9.7 - ty) / (9.7 - 0.6)) * 0.6;
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      for (const d of disposables) d.dispose();
      renderer.domElement.remove();
      labels.replaceChildren();
    },
  };
}
