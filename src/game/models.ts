import * as THREE from 'three';
import type { BuildingFootprint, PropSpot, VehicleKindDef } from './types';
import type { ProceduralTextureLibrary } from './textures';

export interface CharacterRig {
  group: THREE.Group;
  body: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  head: THREE.Mesh;
  garmentExtra?: THREE.Mesh;
  updateOutfit: (topHex: string, bottomHex: string, isJalabiya: boolean, accentHex?: string) => void;
}

const _sharedWindowMat = new THREE.MeshStandardMaterial({
  color: 0x263948,
  emissive: 0x000000,
  emissiveIntensity: 0,
  roughness: 0.18,
  metalness: 0.35,
});

export function getSharedWindowMaterial(): THREE.MeshStandardMaterial {
  return _sharedWindowMat;
}

const _sharedLampGlowMat = new THREE.MeshStandardMaterial({
  color: 0xfff0c4,
  emissive: 0xffc86b,
  emissiveIntensity: 0.15,
  roughness: 0.2,
  metalness: 0.1,
});

export function getSharedLampGlowMaterial(): THREE.MeshStandardMaterial {
  return _sharedLampGlowMat;
}

const DARK_TRIM = new THREE.MeshStandardMaterial({ color: 0x2f2924, roughness: 0.82, metalness: 0.08 });
const DOOR_BLUE = new THREE.MeshStandardMaterial({ color: 0x2a6c82, roughness: 0.55, metalness: 0.12 });
const DOOR_GREEN = new THREE.MeshStandardMaterial({ color: 0x316e4c, roughness: 0.55, metalness: 0.12 });
const DOOR_WOOD = new THREE.MeshStandardMaterial({ color: 0x6b452c, roughness: 0.72, metalness: 0.05 });
const TANK_MAT = new THREE.MeshStandardMaterial({ color: 0x2c4b66, roughness: 0.38, metalness: 0.22 });
const TANK_BLACK = new THREE.MeshStandardMaterial({ color: 0x242629, roughness: 0.42, metalness: 0.15 });
const METAL_POLE = new THREE.MeshStandardMaterial({ color: 0x5c6063, roughness: 0.42, metalness: 0.72 });
const TIRE_MAT = new THREE.MeshStandardMaterial({ color: 0x1e1e1e, roughness: 0.9, metalness: 0.05 });
const RIM_MAT = new THREE.MeshStandardMaterial({ color: 0xd0d4d6, roughness: 0.28, metalness: 0.82 });
const GLASS_MAT = new THREE.MeshStandardMaterial({ color: 0x2a4558, roughness: 0.12, metalness: 0.45, transparent: true, opacity: 0.76 });

export function createContactShadowDisc(texLib: ProceduralTextureLibrary, rx: number, rz: number): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: texLib.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.68,
  });
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2), mat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.045;
  return disc;
}

/**
 * Builds a composite multi-part Sudanese building (hosh wall, parapet, windows, doors,
 * roof water tank, awning, Arabic shop sign, laundry line, mosque dome & minaret).
 * Pivoted at bottom-center (y = 0).
 */
export function buildSudaneseBuilding(
  b: BuildingFootprint,
  texLib: ProceduralTextureLibrary,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(b.x, 0, b.z);
  g.rotation.y = b.rotY;

  // Choose authentic Sudanese wall material
  const wallMats = [
    new THREE.MeshStandardMaterial({ map: texLib.plasterOchre, roughness: 0.88, metalness: 0.02 }),
    new THREE.MeshStandardMaterial({ map: texLib.plasterCream, roughness: 0.86, metalness: 0.02 }),
    new THREE.MeshStandardMaterial({ map: texLib.plasterTerracotta, roughness: 0.88, metalness: 0.02 }),
    new THREE.MeshStandardMaterial({ map: texLib.redBrick, bumpMap: texLib.brickBump, bumpScale: 0.04, roughness: 0.92, metalness: 0.02 }),
  ];
  const wallMat =
    b.kind === 'house_brick'
      ? wallMats[3]
      : b.kind === 'mosque'
        ? wallMats[1]
        : b.kind === 'clinic'
          ? new THREE.MeshStandardMaterial({ color: 0xf0ece0, roughness: 0.8, metalness: 0.02 })
          : wallMats[b.colorVariant % 3];

  const doorMat = b.colorVariant % 3 === 0 ? DOOR_BLUE : b.colorVariant % 3 === 1 ? DOOR_GREEN : DOOR_WOOD;

  // 1. Special iconic building: Mosque (مسجد الإمام مالك / مسجد الديم العتيق)
  if (b.kind === 'mosque') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(b.width, b.height, b.depth), wallMat);
    base.position.y = b.height * 0.5;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    // Cream & turquoise decorative cornice band
    const accentBand = new THREE.Mesh(
      new THREE.BoxGeometry(b.width + 0.35, 0.55, b.depth + 0.35),
      new THREE.MeshStandardMaterial({ color: 0x2a7a62, roughness: 0.6, metalness: 0.08 }),
    );
    accentBand.position.y = b.height - 0.3;
    g.add(accentBand);

    // Parapet crown
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(b.width + 0.2, 0.85, b.depth + 0.2), wallMat);
    parapet.position.y = b.height + 0.4;
    g.add(parapet);

    // Central dome (Lathe profile for authentic silhouette)
    const domePts = [
      new THREE.Vector2(0.01, 3.6),
      new THREE.Vector2(1.4, 3.1),
      new THREE.Vector2(2.6, 2.1),
      new THREE.Vector2(3.15, 0.8),
      new THREE.Vector2(3.0, 0),
    ];
    const domeMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e4, roughness: 0.42, metalness: 0.1 });
    const dome = new THREE.Mesh(new THREE.LatheGeometry(domePts, 20), domeMat);
    dome.position.y = b.height + 0.8;
    dome.castShadow = true;
    g.add(dome);

    // Crescent finial on dome
    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.3, 8), new THREE.MeshStandardMaterial({ color: 0xd9a841, roughness: 0.28, metalness: 0.85 }));
    finial.position.y = b.height + 4.9;
    g.add(finial);

    // Tall minaret tower (landmark visible across neighborhoods!)
    const minX = b.width * 0.38;
    const minZ = b.depth * 0.34;
    const towerBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 7.5, 2.6), wallMat);
    towerBase.position.set(minX, 3.75, minZ);
    towerBase.castShadow = true;
    g.add(towerBase);

    const towerShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.22, 11.5, 10), wallMat);
    towerShaft.position.set(minX, 13.0, minZ);
    towerShaft.castShadow = true;
    g.add(towerShaft);

    const balcony = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.3, 0.55, 10), new THREE.MeshStandardMaterial({ color: 0x2a7a62, roughness: 0.55, metalness: 0.1 }));
    balcony.position.set(minX, 15.8, minZ);
    g.add(balcony);

    const minCap = new THREE.Mesh(new THREE.ConeGeometry(1.12, 3.4, 10), domeMat);
    minCap.position.set(minX, 20.4, minZ);
    g.add(minCap);

    const minSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.6, 8), new THREE.MeshStandardMaterial({ color: 0xd9a841, roughness: 0.25, metalness: 0.88 }));
    minSpire.position.set(minX, 22.8, minZ);
    g.add(minSpire);

    // Arched entrance portal facing +Z
    const portal = new THREE.Mesh(new THREE.BoxGeometry(3.8, 4.2, 0.7), DOOR_GREEN);
    portal.position.set(0, 2.1, b.depth * 0.5 + 0.12);
    g.add(portal);

    if (b.signText) {
      const sTex = texLib.makeArabicSign(b.signText, '#1d5948', '#f5e4bc');
      const sign = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.15, 0.18), new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.5 }));
      sign.position.set(0, 5.2, b.depth * 0.5 + 0.35);
      g.add(sign);
    }

    // Side arched windows
    for (let i = -1; i <= 1; i++) {
      if (i === 0) continue;
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.2, 0.18), _sharedWindowMat);
      win.position.set(i * 4.8, 3.6, b.depth * 0.5 + 0.08);
      g.add(win);
    }
    return g;
  }

  // 2. Bus shelter (موقف باشدار)
  if (b.kind === 'bus_shelter') {
    const pillarGeo = new THREE.CylinderGeometry(0.11, 0.11, 2.8, 8);
    [-b.width * 0.44, 0, b.width * 0.44].forEach((px) => {
      const p = new THREE.Mesh(pillarGeo, METAL_POLE);
      p.position.set(px, 1.4, -b.depth * 0.3);
      g.add(p);
    });
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(b.width, 0.18, b.depth),
      new THREE.MeshStandardMaterial({ map: texLib.corrugatedMetal, color: 0x3b6e8c, roughness: 0.48, metalness: 0.55 }),
    );
    roof.position.set(0, 2.85, 0);
    roof.rotation.x = 0.08;
    roof.castShadow = true;
    g.add(roof);

    const bench = new THREE.Mesh(new THREE.BoxGeometry(b.width * 0.72, 0.16, 0.55), DOOR_WOOD);
    bench.position.set(0, 0.52, -0.45);
    g.add(bench);

    if (b.signText) {
      const sTex = texLib.makeArabicSign(b.signText, '#b85c3a', '#fff5de');
      const sign = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.9, 0.16), new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.5 }));
      sign.position.set(0, 3.42, b.depth * 0.4);
      g.add(sign);
    }
    return g;
  }

  // 3. Standard & Commercial Sudanese Buildings
  const bodyHeight = b.hasHosh ? b.height * 0.94 : b.height;
  const isHouse = b.kind === 'house_traditional' || b.kind === 'house_modern' || b.kind === 'house_brick';

  // Perimeter Hosh wall for traditional Sudanese houses
  if (b.hasHosh) {
    const hoshH = 2.35;
    const hoshWall = new THREE.Mesh(new THREE.BoxGeometry(b.width, hoshH, b.depth), wallMat);
    hoshWall.position.y = hoshH * 0.5;
    hoshWall.castShadow = true;
    hoshWall.receiveShadow = true;
    g.add(hoshWall);

    // Coping trim along top of hosh wall
    const coping = new THREE.Mesh(new THREE.BoxGeometry(b.width + 0.18, 0.16, b.depth + 0.18), DARK_TRIM);
    coping.position.y = hoshH + 0.06;
    g.add(coping);

    // Recessed inner house block rising behind courtyard
    const innerW = b.width * 0.84;
    const innerD = b.depth * 0.62;
    const innerHouse = new THREE.Mesh(new THREE.BoxGeometry(innerW, bodyHeight, innerD), wallMat);
    innerHouse.position.set(0, bodyHeight * 0.5, -b.depth * 0.14);
    innerHouse.castShadow = true;
    innerHouse.receiveShadow = true;
    g.add(innerHouse);

    // Courtyard gate facing +Z
    const gate = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.05, 0.18), doorMat);
    gate.position.set(-b.width * 0.18, 1.025, b.depth * 0.5 + 0.06);
    g.add(gate);

    // Roof parapet trim
    const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(innerW + 0.2, 0.45, innerD + 0.2), DARK_TRIM);
    roofTrim.position.set(0, bodyHeight + 0.2, -b.depth * 0.14);
    g.add(roofTrim);

    // Optional laundry line inside/above courtyard edge with real poles & wire
    if (b.hasLaundry) {
      const lineY = 3.55;
      const lineZ = b.depth * 0.22;
      const poleL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 1.35, 6), METAL_POLE);
      poleL.position.set(-2.3, 2.95, lineZ);
      const poleR = poleL.clone();
      poleR.position.x = 2.1;
      const wire = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.035, 0.035), DARK_TRIM);
      wire.position.set(-0.1, lineY, lineZ);
      g.add(poleL, poleR, wire);

      const clothColors = [0x3c7ea6, 0xd45b4a, 0xf2ede2, 0xe0a94f];
      clothColors.forEach((cc, i) => {
        const cloth = new THREE.Mesh(
          new THREE.BoxGeometry(0.62, 0.78, 0.05),
          new THREE.MeshStandardMaterial({ color: cc, roughness: 0.92 }),
        );
        cloth.position.set(-1.5 + i * 0.95, lineY - 0.4, lineZ);
        cloth.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.05;
        g.add(cloth);
      });
    }
  } else {
    // Solid full footprint building (modern house, shop, bakery, workshop, school, clinic)
    const main = new THREE.Mesh(new THREE.BoxGeometry(b.width, bodyHeight, b.depth), wallMat);
    main.position.y = bodyHeight * 0.5;
    main.castShadow = true;
    main.receiveShadow = true;
    g.add(main);

    // Parapet cornice
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(b.width + 0.24, 0.55, b.depth + 0.24), wallMat);
    parapet.position.y = bodyHeight + 0.25;
    g.add(parapet);

    // Painted Sudanese facade accent band on multi-story or civic buildings
    const bandColor =
      b.kind === 'clinic'
        ? 0x2a7a5c
        : b.kind === 'school'
          ? 0x2b5f8c
          : b.colorVariant % 2 === 0
            ? 0xa86f3e
            : 0x3b6c6e;
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(b.width + 0.16, 0.34, b.depth + 0.16),
      new THREE.MeshStandardMaterial({ color: bandColor, roughness: 0.65 }),
    );
    band.position.y = bodyHeight - 0.18;
    g.add(band);

    // Balcony overhang for 2-floor modern houses
    if (b.floors >= 2 && isHouse) {
      const bal = new THREE.Mesh(new THREE.BoxGeometry(b.width * 0.52, 0.22, 1.4), wallMat);
      bal.position.set(0, 3.7, b.depth * 0.5 + 0.7);
      bal.castShadow = true;
      g.add(bal);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(b.width * 0.52, 0.82, 0.12), DARK_TRIM);
      rail.position.set(0, 4.18, b.depth * 0.5 + 1.32);
      g.add(rail);
    }

    // Front door / shop shutter
    const doorW = isHouse ? 1.5 : Math.min(4.6, b.width * 0.44);
    const doorH = isHouse ? 2.25 : 2.75;
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(doorW, doorH, 0.18),
      isHouse ? doorMat : new THREE.MeshStandardMaterial({ map: texLib.corrugatedMetal, color: 0x7b868c, roughness: 0.42, metalness: 0.65 }),
    );
    door.position.set(0, doorH * 0.5, b.depth * 0.5 + 0.06);
    g.add(door);
  }

  // Windows across floors
  const winCount = Math.max(2, Math.floor(b.width / 5.2));
  for (let floor = 0; floor < b.floors; floor++) {
    const wy = floor === 0 ? 2.0 : 5.2;
    if (wy > bodyHeight - 0.7) continue;
    for (let i = 0; i < winCount; i++) {
      if (floor === 0 && !isHouse && i === Math.floor(winCount / 2)) continue;
      const wx = ((i / (winCount - 1)) - 0.5) * (b.width - 3.6);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.16, 0.14), DARK_TRIM);
      frame.position.set(wx, wy, (b.hasHosh ? -b.depth * 0.14 + b.depth * 0.31 : b.depth * 0.5) + 0.05);
      g.add(frame);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.92, 0.18), _sharedWindowMat);
      pane.position.set(wx, wy, (b.hasHosh ? -b.depth * 0.14 + b.depth * 0.31 : b.depth * 0.5) + 0.07);
      g.add(pane);
    }
  }

  // Roof water tank (خزان موية فوق السطح — authentic Khartoum staple!)
  if (b.hasWaterTank) {
    const tankGroup = new THREE.Group();
    tankGroup.position.set(b.width * 0.24, bodyHeight + (b.hasHosh ? 0.38 : 0.42), -b.depth * 0.16);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.75, 1.4), METAL_POLE);
    stand.position.y = 0.375;
    tankGroup.add(stand);
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.76, 1.45, 12),
      b.colorVariant % 2 === 0 ? TANK_MAT : TANK_BLACK,
    );
    tank.position.y = 1.45;
    tank.castShadow = true;
    tankGroup.add(tank);
    g.add(tankGroup);
  }

  // Corrugated metal / cloth awning (مظلة صاج أو قماش) for shops & tea stalls
  if (b.hasAwning) {
    const awnMat = new THREE.MeshStandardMaterial({
      map: texLib.corrugatedMetal,
      color: new THREE.Color(b.awningColor ?? '#2c6b82'),
      roughness: 0.52,
      metalness: 0.35,
    });
    const awn = new THREE.Mesh(new THREE.BoxGeometry(b.width * 0.94, 0.14, 2.7), awnMat);
    awn.position.set(0, 3.15, b.depth * 0.5 + 1.25);
    awn.rotation.x = 0.22;
    awn.castShadow = true;
    g.add(awn);
    [-b.width * 0.42, b.width * 0.42].forEach((px) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.9, 6), METAL_POLE);
      pole.position.set(px, 1.45, b.depth * 0.5 + 2.4);
      g.add(pole);
    });
  }

  // Arabic signboard
  if (b.signText) {
    const sTex = texLib.makeArabicSign(b.signText, b.awningColor ?? '#1e5166', '#fff6e0');
    const signW = Math.min(b.width * 0.85, 6.2);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(signW, 1.05, 0.18),
      new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.46, metalness: 0.06 }),
    );
    sign.position.set(0, bodyHeight - 0.15, b.depth * 0.5 + (b.hasAwning ? 0.32 : 0.18));
    g.add(sign);
  }

  return g;
}

/**
 * Builds composite Sudanese vehicles (Amjad, Raksha, Hafila, Taxi, Pickup, Sedan).
 * Forward direction is +Z.
 */
export function buildVehicle(
  def: VehicleKindDef,
  bodyColorHex: string,
  texLib: ProceduralTextureLibrary,
): { group: THREE.Group; wheels: THREE.Mesh[]; headlights: THREE.Mesh } {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(bodyColorHex),
    roughness: 0.32,
    metalness: 0.28,
  });

  // Ground contact shadow
  g.add(createContactShadowDisc(texLib, def.width * 0.65, def.length * 0.6));

  const wheelGeo = new THREE.CylinderGeometry(def.kind === 'raksha' ? 0.23 : 0.34, def.kind === 'raksha' ? 0.23 : 0.34, 0.22, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(def.kind === 'raksha' ? 0.12 : 0.19, def.kind === 'raksha' ? 0.12 : 0.19, 0.24, 10);
  rimGeo.rotateZ(Math.PI / 2);
  const wheels: THREE.Mesh[] = [];

  const addWheel = (wx: number, wy: number, wz: number) => {
    const w = new THREE.Mesh(wheelGeo, TIRE_MAT);
    w.position.set(wx, wy, wz);
    const rim = new THREE.Mesh(rimGeo, RIM_MAT);
    w.add(rim);
    g.add(w);
    wheels.push(w);
  };

  if (def.kind === 'raksha') {
    // Authentic 3-wheel green/yellow Sudanese Raksha (ركشة)
    addWheel(0, 0.23, def.length * 0.4);
    addWheel(-def.width * 0.45, 0.23, -def.length * 0.3);
    addWheel(def.width * 0.45, 0.23, -def.length * 0.3);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(def.width * 0.94, 0.56, def.length * 0.85), bodyMat);
    chassis.position.set(0, 0.52, -0.05);
    chassis.castShadow = true;
    g.add(chassis);

    const frontNose = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.68, 0.62), bodyMat);
    frontNose.position.set(0, 0.62, def.length * 0.32);
    g.add(frontNose);

    // Yellow canopy top
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(def.width * 0.96, 0.32, def.length * 0.82),
      new THREE.MeshStandardMaterial({ color: 0xe6b635, roughness: 0.68, metalness: 0.05 }),
    );
    canopy.position.set(0, 1.56, -0.08);
    canopy.castShadow = true;
    g.add(canopy);

    // Supports
    [-0.55, 0.55].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.8, 6), METAL_POLE);
      post.position.set(px, 1.12, -0.82);
      g.add(post);
      const postF = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 6), METAL_POLE);
      postF.position.set(px * 0.78, 1.16, 0.68);
      g.add(postF);
    });

    const wind = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.48, 0.08), GLASS_MAT);
    wind.position.set(0, 1.18, 0.74);
    g.add(wind);
  } else if (def.kind === 'hafila') {
    // Khartoum public transport bus (حافلة مواصلات)
    addWheel(-def.width * 0.48, 0.36, def.length * 0.3);
    addWheel(def.width * 0.48, 0.36, def.length * 0.3);
    addWheel(-def.width * 0.48, 0.36, -def.length * 0.3);
    addWheel(def.width * 0.48, 0.36, -def.length * 0.3);

    const lower = new THREE.Mesh(new THREE.BoxGeometry(def.width, 1.2, def.length), bodyMat);
    lower.position.y = 0.96;
    lower.castShadow = true;
    g.add(lower);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(def.width + 0.04, 0.24, def.length + 0.02),
      new THREE.MeshStandardMaterial({ color: 0xb8382c, roughness: 0.45 }),
    );
    stripe.position.y = 1.15;
    g.add(stripe);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(def.width - 0.04, 1.0, def.length - 0.12), GLASS_MAT);
    upper.position.y = 1.98;
    g.add(upper);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(def.width + 0.02, 0.22, def.length - 0.05),
      new THREE.MeshStandardMaterial({ color: 0xf4efe3, roughness: 0.52 }),
    );
    roof.position.y = 2.52;
    roof.castShadow = true;
    g.add(roof);
  } else if (def.kind === 'amjad') {
    // Tall boxy yellow/white Amjad minivan (أمجاد)
    addWheel(-def.width * 0.48, 0.32, def.length * 0.32);
    addWheel(def.width * 0.48, 0.32, def.length * 0.32);
    addWheel(-def.width * 0.48, 0.32, -def.length * 0.32);
    addWheel(def.width * 0.48, 0.32, -def.length * 0.32);

    const hull = new THREE.Mesh(new THREE.BoxGeometry(def.width, 0.92, def.length), bodyMat);
    hull.position.y = 0.78;
    hull.castShadow = true;
    g.add(hull);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(def.width - 0.06, 0.72, def.length * 0.88), GLASS_MAT);
    cabin.position.set(0, 1.5, -0.1);
    g.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(def.width - 0.04, 0.16, def.length * 0.9), bodyMat);
    roof.position.set(0, 1.88, -0.1);
    roof.castShadow = true;
    g.add(roof);
  } else {
    // Sedan / Taxi / Pickup
    addWheel(-def.width * 0.48, 0.34, def.length * 0.32);
    addWheel(def.width * 0.48, 0.34, def.length * 0.32);
    addWheel(-def.width * 0.48, 0.34, -def.length * 0.32);
    addWheel(def.width * 0.48, 0.34, -def.length * 0.32);

    const hull = new THREE.Mesh(new THREE.BoxGeometry(def.width, 0.62, def.length), bodyMat);
    hull.position.y = 0.64;
    hull.castShadow = true;
    g.add(hull);

    const cabLen = def.kind === 'pickup' ? def.length * 0.42 : def.length * 0.56;
    const cabZ = def.kind === 'pickup' ? def.length * 0.06 : -0.15;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(def.width * 0.88, 0.54, cabLen), GLASS_MAT);
    cabin.position.set(0, 1.18, cabZ);
    g.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(def.width * 0.86, 0.12, cabLen * 0.96), bodyMat);
    roof.position.set(0, 1.48, cabZ);
    g.add(roof);
  }

  // Headlights bar facing +Z
  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d0,
    emissive: 0xffd573,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  const headlights = new THREE.Mesh(new THREE.BoxGeometry(def.width * 0.72, 0.18, 0.08), hlMat);
  headlights.position.set(0, 0.62, def.length * 0.49);
  g.add(headlights);

  return { group: g, wheels, headlights };
}

/**
 * Builds stylized semi-realistic anime-proportioned Sudanese character rig.
 */
export function buildCharacterRig(
  topHex: string,
  bottomHex: string,
  skinHex: string,
  isJalabiya: boolean,
  isFemale: boolean,
  texLib: ProceduralTextureLibrary,
): CharacterRig {
  const g = new THREE.Group();
  g.add(createContactShadowDisc(texLib, 0.52, 0.52));

  const skinMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(skinHex), roughness: 0.65, metalness: 0.02 });
  const topMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(topHex), roughness: 0.8, metalness: 0.02 });
  const botMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(bottomHex), roughness: 0.84, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1c1714, roughness: 0.92 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x26201c, roughness: 0.72 });

  const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.52, 4, 8), botMat);
  leftLeg.position.set(-0.13, 0.36, 0);
  leftLeg.castShadow = true;
  const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.25), shoeMat);
  shoeL.position.set(0, -0.31, 0.05);
  leftLeg.add(shoeL);
  g.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.52, 4, 8), botMat);
  rightLeg.position.set(0.13, 0.36, 0);
  rightLeg.castShadow = true;
  const shoeR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.25), shoeMat);
  shoeR.position.set(0, -0.31, 0.05);
  rightLeg.add(shoeR);
  g.add(rightLeg);

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.36, 6, 10), topMat);
  body.scale.set(1.06, 1.0, 0.68);
  body.position.set(0, 1.05, 0);
  body.castShadow = true;
  g.add(body);

  // Neck for clean anime silhouette
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.075, 0.14, 8), skinMat);
  neck.position.set(0, 1.38, 0);
  g.add(neck);

  // Jalabiya or Sudanese Toub wrap lower skirt
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.33, 0.76, 10), topMat);
  skirt.position.set(0, 0.44, 0);
  skirt.visible = isJalabiya || isFemale;
  skirt.castShadow = true;
  g.add(skirt);

  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.42, 4, 8), topMat);
  leftArm.position.set(-0.31, 1.02, 0);
  g.add(leftArm);

  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.42, 4, 8), topMat);
  rightArm.position.set(0.31, 1.02, 0);
  g.add(rightArm);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.215, 16, 12), skinMat);
  head.position.set(0, 1.59, 0);
  head.castShadow = true;
  g.add(head);

  // Hair cap / Toub headscarf
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.228, 14, 10, 0, Math.PI * 2, 0, Math.PI * (isFemale ? 0.66 : 0.52)),
    isFemale ? topMat : hairMat,
  );
  hair.position.set(0, 0.02, -0.01);
  head.add(hair);

  // Crisp subtle eyes on +Z front face for readability
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x161210 });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.032, 0.02), eyeMat);
  eyeL.position.set(-0.07, 0.02, 0.205);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.07;
  head.add(eyeL, eyeR);

  const updateOutfit = (tHex: string, bHex: string, jala: boolean) => {
    topMat.color.set(tHex);
    botMat.color.set(bHex);
    skirt.visible = jala || isFemale;
  };

  return { group: g, body, leftLeg, rightLeg, leftArm, rightArm, head, garmentExtra: skirt, updateOutfit };
}

/**
 * Builds Sudanese urban street props (neem/palm/acacia trees, street lamps, carts, plastic chairs, barrels, goals).
 */
export function buildProp(p: PropSpot, texLib: ProceduralTextureLibrary): THREE.Group {
  const g = new THREE.Group();
  g.position.set(p.x, 0, p.z);
  g.rotation.y = p.rotY ?? 0;
  const s = p.scale ?? 1;
  g.scale.setScalar(s);

  const barkMat = new THREE.MeshStandardMaterial({ color: 0x614833, roughness: 0.92 });

  if (p.kind === 'tree_neem') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 3.2, 8), barkMat);
    trunk.position.y = 1.6;
    trunk.castShadow = true;
    g.add(trunk);

    const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x3b6e3c, roughness: 0.85 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x4b8244, roughness: 0.84 });
    const puffs = [
      { x: 0, y: 4.3, z: 0, r: 2.05, m: leafMat1 },
      { x: 1.2, y: 3.7, z: 0.7, r: 1.4, m: leafMat2 },
      { x: -1.1, y: 3.8, z: -0.6, r: 1.35, m: leafMat2 },
      { x: 0.3, y: 4.8, z: -0.9, r: 1.3, m: leafMat1 },
    ];
    for (const pf of puffs) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(pf.r, 1), pf.m);
      m.position.set(pf.x, pf.y, pf.z);
      m.scale.y = 0.72;
      m.castShadow = true;
      g.add(m);
    }
    return g;
  }

  if (p.kind === 'tree_palm') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 6.2, 8), barkMat);
    trunk.position.y = 3.1;
    trunk.castShadow = true;
    g.add(trunk);
    const frondMat = new THREE.MeshStandardMaterial({ color: 0x487d3c, roughness: 0.82 });
    for (let i = 0; i < 7; i++) {
      const frond = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 3.0), frondMat);
      const ang = (i / 7) * Math.PI * 2;
      frond.position.set(Math.sin(ang) * 1.25, 6.0, Math.cos(ang) * 1.25);
      frond.rotation.y = ang;
      frond.rotation.x = 0.48;
      frond.castShadow = true;
      g.add(frond);
    }
    return g;
  }

  if (p.kind === 'tree_acacia') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 3.4, 7), barkMat);
    trunk.position.y = 1.7;
    trunk.castShadow = true;
    g.add(trunk);
    const canopy = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 1.5, 0.9, 9),
      new THREE.MeshStandardMaterial({ color: 0x5c7d41, roughness: 0.88 }),
    );
    canopy.position.y = 3.7;
    canopy.castShadow = true;
    g.add(canopy);
    return g;
  }

  if (p.kind === 'lamp') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 6.6, 7), METAL_POLE);
    pole.position.y = 3.3;
    g.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.08), METAL_POLE);
    arm.position.set(0.65, 6.5, 0);
    g.add(arm);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.26), _sharedLampGlowMat);
    bulb.position.set(1.25, 6.42, 0);
    g.add(bulb);
    return g;
  }

  if (p.kind === 'chairs') {
    // Classic red/white/blue Sudanese plastic street chairs around low table
    const cColors = [0xb8382e, 0x2c6a8c, 0xdfd8cb];
    [-0.9, 0.9].forEach((cx, i) => {
      const ch = new THREE.Group();
      ch.position.set(cx, 0, 0);
      const seatMat = new THREE.MeshStandardMaterial({ color: cColors[i % cColors.length], roughness: 0.35 });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.5), seatMat);
      seat.position.y = 0.44;
      ch.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.46, 0.07), seatMat);
      back.position.set(0, 0.68, -0.22);
      ch.add(back);
      [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.06), seatMat);
        leg.position.set(lx, 0.22, lz);
        ch.add(leg);
      });
      g.add(ch);
    });
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.52, 0.55), new THREE.MeshStandardMaterial({ color: 0xdfd8cb, roughness: 0.4 }));
    tbl.position.set(0, 0.26, 0);
    g.add(tbl);
    return g;
  }

  if (p.kind === 'cart') {
    // Street vendor wooden handcart (درداقة / عربة بيع)
    const wood = DOOR_WOOD;
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 1.9), wood);
    bed.position.y = 0.72;
    bed.castShadow = true;
    g.add(bed);
    const fruitPile = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.3, 1.55),
      new THREE.MeshStandardMaterial({ color: 0xd87a32, roughness: 0.75 }),
    );
    fruitPile.position.y = 0.92;
    g.add(fruitPile);
    const shade = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.08, 2.2),
      new THREE.MeshStandardMaterial({ map: texLib.corrugatedMetal, color: 0x2f7d4d, roughness: 0.55 }),
    );
    shade.position.y = 2.05;
    g.add(shade);
    [-0.75, 0.75].forEach((wx) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.1, 10), TIRE_MAT);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.35, 0);
      g.add(wheel);
      const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 6), METAL_POLE);
      p1.position.set(wx * 0.85, 1.4, 0.8);
      g.add(p1);
      const p2 = p1.clone();
      p2.position.z = -0.8;
      g.add(p2);
    });
    return g;
  }

  if (p.kind === 'barrel') {
    const b1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.96, 10),
      new THREE.MeshStandardMaterial({ color: 0x2c6591, roughness: 0.42, metalness: 0.45 }),
    );
    b1.position.y = 0.48;
    b1.castShadow = true;
    g.add(b1);
    return g;
  }

  if (p.kind === 'bench') {
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.55), DOOR_WOOD);
    b.position.y = 0.48;
    g.add(b);
    [-0.85, 0.85].forEach((lx) => {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.5), METAL_POLE);
      l.position.set(lx, 0.24, 0);
      g.add(l);
    });
    return g;
  }

  if (p.kind === 'goal') {
    const postMat = new THREE.MeshStandardMaterial({ color: 0xf2f0e8, roughness: 0.4, metalness: 0.35 });
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.5, 8), postMat);
    postL.position.set(-2.6, 1.25, 0);
    const postR = postL.clone();
    postR.position.x = 2.6;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 5.36, 8), postMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 2.5, 0);
    g.add(postL, postR, bar);
    // Subtle translucent net backplane
    const net = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 2.45),
      new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.35 }),
    );
    net.position.set(0, 1.25, -0.7);
    g.add(net);
    return g;
  }

  return g;
}
