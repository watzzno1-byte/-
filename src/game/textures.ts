import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  anisotropy: number,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export interface ProceduralTextureLibrary {
  sandGround: THREE.CanvasTexture;
  sandBump: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  dirtRoad: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  plasterOchre: THREE.CanvasTexture;
  plasterCream: THREE.CanvasTexture;
  plasterTerracotta: THREE.CanvasTexture;
  redBrick: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  corrugatedMetal: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  makeArabicSign: (text: string, bgColor?: string, textColor?: string) => THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureLibrary {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));
  const created: THREE.Texture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    created.push(t);
    return t;
  };

  // 1. Khartoum sunlit sandy ground
  const [sgC, sg] = createCanvas(256, 256);
  const rand1 = seededRand(101);
  sg.fillStyle = '#cfa97a';
  sg.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const x = rand1() * 256;
    const y = rand1() * 256;
    const r = 0.8 + rand1() * 2.6;
    sg.fillStyle = rand1() > 0.5 ? 'rgba(176, 134, 86, 0.28)' : 'rgba(228, 198, 152, 0.28)';
    sg.fillRect(x, y, r, r);
  }
  const sandGround = track(finalizeTexture(sgC, 42, 42, aniso, true));

  // Sand bump (linear)
  const [sbC, sb] = createCanvas(128, 128);
  const randB = seededRand(202);
  sb.fillStyle = '#808080';
  sb.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1800; i++) {
    const v = Math.floor(95 + randB() * 65);
    sb.fillStyle = `rgb(${v},${v},${v})`;
    sb.fillRect(randB() * 128, randB() * 128, 2, 2);
  }
  const sandBump = track(finalizeTexture(sbC, 42, 42, aniso, false));

  // 2. Sun-faded Khartoum asphalt with lane dashes
  const [asC, as] = createCanvas(256, 256);
  const rand2 = seededRand(303);
  as.fillStyle = '#474542';
  as.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3600; i++) {
    const v = Math.floor(54 + rand2() * 34);
    as.fillStyle = `rgba(${v},${v - 1},${v - 2},0.45)`;
    as.fillRect(rand2() * 256, rand2() * 256, 2, 2);
  }
  // Dust accumulation near road edges
  const gradL = as.createLinearGradient(0, 0, 44, 0);
  gradL.addColorStop(0, 'rgba(196, 158, 112, 0.65)');
  gradL.addColorStop(1, 'rgba(196, 158, 112, 0)');
  as.fillStyle = gradL;
  as.fillRect(0, 0, 44, 256);
  const gradR = as.createLinearGradient(256, 0, 212, 0);
  gradR.addColorStop(0, 'rgba(196, 158, 112, 0.65)');
  gradR.addColorStop(1, 'rgba(196, 158, 112, 0)');
  as.fillStyle = gradR;
  as.fillRect(212, 0, 44, 256);
  // Subtle center lane stripe
  as.fillStyle = 'rgba(232, 215, 165, 0.72)';
  as.fillRect(124, 18, 8, 86);
  as.fillRect(124, 146, 8, 86);
  const asphalt = track(finalizeTexture(asC, 1, 1, aniso, true));

  // 3. Packed Khartoum dirt lane
  const [drC, dr] = createCanvas(256, 256);
  const rand3 = seededRand(404);
  dr.fillStyle = '#bc9264';
  dr.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    dr.fillStyle = rand3() > 0.48 ? 'rgba(155,112,72,0.28)' : 'rgba(218,184,138,0.25)';
    dr.fillRect(rand3() * 256, rand3() * 256, 3, 2);
  }
  // Faint tire ruts
  dr.fillStyle = 'rgba(130, 96, 64, 0.25)';
  dr.fillRect(58, 0, 26, 256);
  dr.fillRect(172, 0, 26, 256);
  const dirtRoad = track(finalizeTexture(drC, 1, 1, aniso, true));

  // 4. Sidewalk interlocking concrete tiles
  const [swC, sw] = createCanvas(128, 128);
  sw.fillStyle = '#c4b39b';
  sw.fillRect(0, 0, 128, 128);
  sw.strokeStyle = 'rgba(92, 78, 62, 0.35)';
  sw.lineWidth = 2;
  for (let y = 0; y <= 128; y += 32) {
    sw.beginPath();
    sw.moveTo(0, y);
    sw.lineTo(128, y);
    sw.stroke();
  }
  for (let x = 0; x <= 128; x += 32) {
    sw.beginPath();
    sw.moveTo(x, 0);
    sw.lineTo(x, 128);
    sw.stroke();
  }
  const sidewalk = track(finalizeTexture(swC, 1, 1, aniso, true));

  // 5. Plaster wall helper (subtle weathering + anime-clean look)
  const makePlaster = (baseHex: string, darkRgba: string, lightRgba: string, seed: number) => {
    const [c, ctx] = createCanvas(256, 256);
    const r = seededRand(seed);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = r() > 0.5 ? darkRgba : lightRgba;
      ctx.fillRect(r() * 256, r() * 256, 6 + r() * 16, 4 + r() * 10);
    }
    // Lower dusty splash gradient near ground
    const g = ctx.createLinearGradient(0, 200, 0, 256);
    g.addColorStop(0, 'rgba(130, 92, 56, 0)');
    g.addColorStop(1, 'rgba(130, 92, 56, 0.34)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 200, 256, 56);
    return track(finalizeTexture(c, 1, 1, aniso, true));
  };

  const plasterOchre = makePlaster('#dfbd8a', 'rgba(176,134,82,0.16)', 'rgba(245,228,196,0.18)', 501);
  const plasterCream = makePlaster('#ebe2cf', 'rgba(182,165,140,0.15)', 'rgba(255,252,244,0.2)', 502);
  const plasterTerracotta = makePlaster('#cf8c68', 'rgba(155,88,58,0.18)', 'rgba(232,174,136,0.16)', 503);

  // 6. Authentic Sudanese Red Brick (طوب أحمر)
  const [brC, br] = createCanvas(256, 256);
  const [bbC, bb] = createCanvas(256, 256);
  const randBr = seededRand(606);
  br.fillStyle = '#c8b49b'; // sandy mortar
  br.fillRect(0, 0, 256, 256);
  bb.fillStyle = '#555555';
  bb.fillRect(0, 0, 256, 256);
  const rowH = 16;
  const brickW = 32;
  for (let row = 0; row < 256 / rowH; row++) {
    const offset = row % 2 === 0 ? 0 : brickW / 2;
    for (let col = -1; col < 256 / brickW + 1; col++) {
      const bx = col * brickW + offset;
      const by = row * rowH;
      const shade = randBr();
      const rr = Math.floor(156 + shade * 38);
      const gg = Math.floor(78 + shade * 24);
      const bl = Math.floor(54 + shade * 18);
      br.fillStyle = `rgb(${rr},${gg},${bl})`;
      br.fillRect(bx + 2, by + 2, brickW - 4, rowH - 3);
      const bv = Math.floor(180 + shade * 50);
      bb.fillStyle = `rgb(${bv},${bv},${bv})`;
      bb.fillRect(bx + 2, by + 2, brickW - 4, rowH - 3);
    }
  }
  const redBrick = track(finalizeTexture(brC, 2, 1, aniso, true));
  const brickBump = track(finalizeTexture(bbC, 2, 1, aniso, false));

  // 7. Corrugated zinc sheet awning (صاج)
  const [cmC, cm] = createCanvas(128, 128);
  for (let x = 0; x < 128; x++) {
    const v = Math.floor(155 + Math.sin((x / 128) * Math.PI * 16) * 42);
    cm.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
    cm.fillRect(x, 0, 1, 128);
  }
  const corrugatedMetal = track(finalizeTexture(cmC, 2, 1, aniso, true));

  // 8. Soft radial contact shadow decal
  const [csC, cs] = createCanvas(128, 128);
  const csGrad = cs.createRadialGradient(64, 64, 8, 64, 64, 60);
  csGrad.addColorStop(0, 'rgba(20, 12, 6, 0.55)');
  csGrad.addColorStop(0.55, 'rgba(20, 12, 6, 0.24)');
  csGrad.addColorStop(1, 'rgba(20, 12, 6, 0)');
  cs.fillStyle = csGrad;
  cs.fillRect(0, 0, 128, 128);
  const contactShadow = track(new THREE.CanvasTexture(csC));
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  // 9. Dynamic Arabic Shop / Street Sign Generator
  const makeArabicSign = (text: string, bgColor = '#1e5166', textColor = '#fff7e6') => {
    const [sc, sctx] = createCanvas(512, 128);
    sctx.fillStyle = bgColor;
    sctx.fillRect(0, 0, 512, 128);
    sctx.strokeStyle = '#e5be7a';
    sctx.lineWidth = 8;
    sctx.strokeRect(8, 8, 496, 112);
    sctx.fillStyle = textColor;
    sctx.font = 'bold 46px Cairo, Tajawal, sans-serif';
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.direction = 'rtl';
    sctx.fillText(text, 256, 66, 464);
    const tex = new THREE.CanvasTexture(sc);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = aniso;
    tex.needsUpdate = true;
    created.push(tex);
    return tex;
  };

  return {
    sandGround,
    sandBump,
    asphalt,
    dirtRoad,
    sidewalk,
    plasterOchre,
    plasterCream,
    plasterTerracotta,
    redBrick,
    brickBump,
    corrugatedMetal,
    contactShadow,
    makeArabicSign,
    dispose: () => {
      created.forEach((t) => t.dispose());
    },
  };
}
