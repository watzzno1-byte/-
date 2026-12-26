import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BUILDINGS,
  DISTRICTS,
  FOOTBALL_PITCH,
  LANDMARKS,
  PLAYER_SPAWN,
  PROP_SPOTS,
  ROAD_NODES,
  ROAD_SEGMENTS,
  getDistrictAt,
  getRoadNode,
  getSegmentMidpointAndBounds,
  getSurfaceAt,
  getTrafficRoutes,
  resolveWorldCollisions,
} from './geography';
import {
  SAVE_STORAGE_KEY,
  advanceMissionProgress,
  applyPurchase,
  clamp,
  createInitialMissions,
  getTimePhase,
  getWeatherLabelAr,
  nextWeatherCycle,
  parseSaveData,
  serializeSaveData,
} from './economy';
import { DIALOGUES, NPCS, OUTFIT_PALETTES, VEHICLE_DEFS } from './data';
import { createProceduralTextures, type ProceduralTextureLibrary } from './textures';
import {
  buildCharacterRig,
  buildProp,
  buildSudaneseBuilding,
  buildVehicle,
  getSharedLampGlowMaterial,
  getSharedWindowMaterial,
  type CharacterRig,
} from './models';
import { SudanAudioEngine } from './audio';
import type {
  DialogueNode,
  DialogueOption,
  DistrictId,
  GameHudSnapshot,
  GameMode,
  InteractPrompt,
  MinimapSnapshot,
  MissionState,
  NpcDef,
  OutfitId,
  QualityPreset,
  VehicleKindDef,
  WeatherId,
} from './types';

interface TrafficAgent {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  headlights: THREE.Mesh;
  route: string[];
  routeIdx: number;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  baseSpeed: number;
  kind: VehicleKindDef['kind'];
  laneOffset: number;
  stopTimer: number;
}

interface ParkedVehicle {
  id: string;
  def: VehicleKindDef;
  group: THREE.Group;
  wheels: THREE.Mesh[];
  headlights: THREE.Mesh;
  x: number;
  z: number;
  yaw: number;
  speed: number;
}

interface NpcActor {
  def: NpcDef;
  rig: CharacterRig;
  x: number;
  z: number;
  baseX: number;
  baseZ: number;
  yaw: number;
  phase: number;
  dir: number;
}

const _tmpVec = new THREE.Vector3();
const _tmpLook = new THREE.Vector3();
const _skyDay = new THREE.Color('#8ec8e8');
const _skyNoon = new THREE.Color('#7dbfe6');
const _skyAfternoon = new THREE.Color('#e0b882');
const _skyMaghreb = new THREE.Color('#d97a54');
const _skyEvening = new THREE.Color('#2c3252');
const _skyNight = new THREE.Color('#141929');
const _skyDusty = new THREE.Color('#cbb18a');
const _skyCloudy = new THREE.Color('#97a4ad');
const _skyRain = new THREE.Color('#5a6773');
const _curSky = new THREE.Color();

export class SudanLifeEngine {
  private container: HTMLElement;
  private onHudUpdate: (snap: GameHudSnapshot) => void;
  private onMinimapUpdate: (snap: MinimapSnapshot) => void;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private texLib!: ProceduralTextureLibrary;
  private audio = new SudanAudioEngine();
  private isSoftwareGl = false;

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private fog!: THREE.FogExp2;

  private playerRig!: CharacterRig;
  private playerX = PLAYER_SPAWN.x;
  private playerZ = PLAYER_SPAWN.z;
  private playerFacingYaw = Math.PI; // Facing North (-Z)
  private playerSpeed = 0;
  private walkCycle = 0;
  private footstepAccum = 0;

  private camYaw = 0;
  private camPitch = 0.28;
  private camDist = 9.5;
  private camCurrentPos = new THREE.Vector3(10, 6, 98);
  private camCurrentLook = new THREE.Vector3(10, 1.5, 86);
  private trauma = 0;

  private mode: GameMode = 'title';
  private minutesOfDay = 9 * 60 + 45;
  private dayNumber = 1;
  private weather: WeatherId = 'clear';
  private weatherTimer = 95;
  private lastPhaseId = 'morning';

  private money = 8500;
  private energy = 92;
  private thirst = 86;
  private mood = 88;
  private outfit: OutfitId = 'casual';
  private goalsScored = 0;
  private completedJobs = 0;
  private discoveredDistricts = new Set<DistrictId>(['sahafa']);
  private missions: MissionState[] = createInitialMissions();
  private quality: QualityPreset = 'high';
  private waypoint: { x: number; z: number; labelAr: string } | null = {
    x: 20,
    z: -44,
    labelAr: 'قعدة ست الشاي — الديم',
  };
  private waypointBeacon!: THREE.Group;

  private activeDialogue: DialogueNode | null = null;
  private activePrompt: InteractPrompt | null = null;
  private toast: { id: number; textAr: string; timer: number } | null = null;
  private toastSeq = 0;

  private traffic: TrafficAgent[] = [];
  private parkedVehicles: ParkedVehicle[] = [];
  private drivenVehicle: ParkedVehicle | null = null;
  private npcs: NpcActor[] = [];

  // Football minigame
  private ballMesh!: THREE.Mesh;
  private ballPos = new THREE.Vector3(FOOTBALL_PITCH.cx, 0.24, FOOTBALL_PITCH.cz);
  private ballVel = new THREE.Vector3();

  // Weather particle pool (reused Points buffer, zero GC)
  private weatherPoints!: THREE.Points;
  private weatherPositions!: Float32Array;
  private readonly weatherCount = 450;

  // Input state
  private keysHeld = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private isDraggingCam = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Loop management
  private frameId = 0;
  private lastTimeMs = 0;
  private elapsedSec = 0;
  private hudAccum = 0;
  private minimapAccum = 0;
  private disposed = false;

  // Reusable handlers for cleanup
  private boundKeyDown!: (e: KeyboardEvent) => void;
  private boundKeyUp!: (e: KeyboardEvent) => void;
  private boundBlur!: () => void;
  private boundResize!: () => void;
  private boundPointerDown!: (e: PointerEvent) => void;
  private boundPointerMove!: (e: PointerEvent) => void;
  private boundPointerUp!: () => void;
  private boundWheel!: (e: WheelEvent) => void;

  constructor(
    container: HTMLElement,
    onHudUpdate: (snap: GameHudSnapshot) => void,
    onMinimapUpdate: (snap: MinimapSnapshot) => void,
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onMinimapUpdate = onMinimapUpdate;

    // Detect software WebGL strictly for rendering cost guards
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.initRendererAndScene();
    this.buildWorld();
    this.bindEvents();
    this.tryAutoStartOrLoad();
    this.updateCamera(0.016);
    this.updateAtmosphereAndLights(0.016);
    this.renderer.render(this.scene, this.camera);
    this.pushHudSnapshot();
    this.pushMinimapSnapshot();

    this.lastTimeMs = performance.now();
    this.scheduleNextFrame();
  }

  private initRendererAndScene(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.dataset.testid = 'sudan-life-canvas';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = _skyDay.clone();
    this.fog = new THREE.FogExp2('#e0c8a0', 0.0052);
    this.scene.fog = this.fog;

    // Mandatory studio environment map for PBR reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(56, w / h, 0.25, 420);
    this.camera.position.copy(this.camCurrentPos);

    // Warm Khartoum sun key light + cool sky/sandy ground hemisphere fill
    this.sunLight = new THREE.DirectionalLight(0xffe7c2, 2.2);
    this.sunLight.position.set(55, 78, 42);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    const d = 88;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 220;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.hemiLight = new THREE.HemisphereLight(0xaad5f0, 0xc79a66, 0.85);
    this.scene.add(this.hemiLight);

    this.texLib = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
  }

  private buildWorld(): void {
    // 1. Expansive Khartoum desert/urban ground extending beyond horizon fog
    const groundMat = new THREE.MeshStandardMaterial({
      map: this.texLib.sandGround,
      bumpMap: this.texLib.sandBump,
      bumpScale: 0.08,
      roughness: 0.96,
      metalness: 0.02,
      color: 0xffffff,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // 2. Road network segments (elevated above ground to prevent Z-fighting)
    for (const seg of ROAD_SEGMENTS) {
      const { cx, cz, length, angle } = getSegmentMidpointAndBounds(seg);
      const isAsphalt = seg.surface === 'asphalt';
      const tex = (isAsphalt ? this.texLib.asphalt : this.texLib.dirtRoad).clone();
      tex.needsUpdate = true;
      tex.repeat.set(1, Math.max(1, Math.round(length / 12)));

      const roadMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: isAsphalt ? 0.86 : 0.96,
        metalness: 0.04,
        color: 0xffffff,
      });
      const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(seg.width, length + seg.width * 0.55), roadMat);
      roadMesh.rotation.x = -Math.PI / 2;
      roadMesh.rotation.z = -angle;
      roadMesh.position.set(cx, isAsphalt ? 0.032 : 0.02, cz);
      roadMesh.receiveShadow = true;
      this.scene.add(roadMesh);

      // Median stripe / curb for major paved spines
      if (seg.hasMedian) {
        const med = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, 0.14, Math.max(4, length - seg.width * 0.9)),
          new THREE.MeshStandardMaterial({ color: 0xbfb29c, roughness: 0.9 }),
        );
        med.position.set(cx, 0.07, cz);
        med.rotation.y = angle;
        this.scene.add(med);
      }

      // Sidewalk edges
      if (seg.hasSidewalk) {
        const swTex = this.texLib.sidewalk.clone();
        swTex.needsUpdate = true;
        swTex.repeat.set(1, Math.max(1, Math.round(length / 6)));
        const swMat = new THREE.MeshStandardMaterial({ map: swTex, roughness: 0.88, color: 0xffffff });
        [-1, 1].forEach((side) => {
          const offset = seg.width * 0.5 + 1.1;
          const sw = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, length + 2), swMat);
          sw.position.set(
            cx + Math.cos(angle) * offset * side,
            0.06,
            cz - Math.sin(angle) * offset * side,
          );
          sw.rotation.y = angle;
          sw.receiveShadow = true;
          this.scene.add(sw);
        });
      }
    }

    // 3. Bashdar Junction roundabout island + Arabic directional sign gantry
    const bashdarCenter = getRoadNode('bashdar')!;
    const island = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.6, 0.28, 20),
      new THREE.MeshStandardMaterial({ color: 0xc2aa86, roughness: 0.9 }),
    );
    island.position.set(bashdarCenter.x, 0.14, bashdarCenter.z);
    this.scene.add(island);

    const islandRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.2, 0.16, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0xd9c29c, roughness: 0.85 }),
    );
    islandRing.rotation.x = Math.PI / 2;
    islandRing.position.set(bashdarCenter.x, 0.28, bashdarCenter.z);
    this.scene.add(islandRing);

    const signTex = this.texLib.makeArabicSign('تقاطع باشدار  ·  الديم ↑  ·  الحلة الجديدة ←', '#1f5369', '#ffeec2');
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 1.35, 0.22),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 }),
    );
    signBoard.position.set(bashdarCenter.x, 4.4, bashdarCenter.z);
    this.scene.add(signBoard);
    const signPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.22, 4.2, 10),
      new THREE.MeshStandardMaterial({ color: 0x484d52, roughness: 0.45, metalness: 0.7 }),
    );
    signPost.position.set(bashdarCenter.x, 2.1, bashdarCenter.z);
    this.scene.add(signPost);

    // 4. Al-Hilla Al-Jadida Football Pitch (ميدان كورة شعبي)
    const pitchMat = new THREE.MeshStandardMaterial({ color: 0xc79a66, roughness: 0.98 });
    const pitch = new THREE.Mesh(
      new THREE.PlaneGeometry(FOOTBALL_PITCH.width, FOOTBALL_PITCH.length),
      pitchMat,
    );
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.set(FOOTBALL_PITCH.cx, 0.025, FOOTBALL_PITCH.cz);
    pitch.receiveShadow = true;
    this.scene.add(pitch);

    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf4eee0, transparent: true, opacity: 0.65 });
    const centerLine = new THREE.Mesh(new THREE.PlaneGeometry(FOOTBALL_PITCH.width - 1, 0.22), lineMat);
    centerLine.rotation.x = -Math.PI / 2;
    centerLine.position.set(FOOTBALL_PITCH.cx, 0.036, FOOTBALL_PITCH.cz);
    this.scene.add(centerLine);

    const centerCircle = new THREE.Mesh(new THREE.RingGeometry(3.2, 3.42, 24), lineMat);
    centerCircle.rotation.x = -Math.PI / 2;
    centerCircle.position.set(FOOTBALL_PITCH.cx, 0.036, FOOTBALL_PITCH.cz);
    this.scene.add(centerCircle);

    // Football mesh
    this.ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 0.42 }),
    );
    this.ballMesh.position.copy(this.ballPos);
    this.ballMesh.castShadow = true;
    this.scene.add(this.ballMesh);

    // 5. Sudanese Buildings
    for (const b of BUILDINGS) {
      this.scene.add(buildSudaneseBuilding(b, this.texLib));
    }

    // 6. Street Props (trees, lamps, chairs, carts, barrels, goals)
    for (const p of PROP_SPOTS) {
      this.scene.add(buildProp(p, this.texLib));
    }

    // 7. Distant natural low-ridge horizon perimeter (prevents void edges)
    const horizonMat = new THREE.MeshStandardMaterial({ color: 0xc29e74, roughness: 0.96 });
    const ridgeAngles = 14;
    for (let i = 0; i < ridgeAngles; i++) {
      const a = (i / ridgeAngles) * Math.PI * 2;
      const dist = 240 + (i % 3) * 18;
      const w = 90 + (i % 4) * 20;
      const h = 10 + (i % 3) * 6;
      const dune = new THREE.Mesh(new THREE.BoxGeometry(w, h, 34), horizonMat);
      dune.position.set(Math.cos(a) * dist, h * 0.35 - 1, Math.sin(a) * dist);
      dune.rotation.y = -a + Math.PI / 2;
      this.scene.add(dune);
    }

    // 8. Waypoint beacon ring (subtle golden floating column)
    this.waypointBeacon = new THREE.Group();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.9, 16, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xf2c15a, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }),
    );
    beam.position.y = 8;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.1, 0.08, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xf5c967 }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.2;
    this.waypointBeacon.add(beam, ring);
    this.scene.add(this.waypointBeacon);

    // 9. Player character rig
    const pal = OUTFIT_PALETTES[this.outfit];
    this.playerRig = buildCharacterRig(pal.top, pal.bottom, '#6b462e', pal.isJalabiya, false, this.texLib);
    this.playerRig.group.position.set(this.playerX, 0, this.playerZ);
    this.playerRig.group.rotation.y = this.playerFacingYaw;
    this.scene.add(this.playerRig.group);

    // 10. NPCs
    for (const def of NPCS) {
      const rig = buildCharacterRig(
        def.outfitColor,
        def.secondaryColor,
        def.skinTone,
        Boolean(def.isJalabiya),
        Boolean(def.isFemale),
        this.texLib,
      );
      rig.group.position.set(def.x, 0, def.z);
      rig.group.rotation.y = def.rotY;
      this.scene.add(rig.group);
      this.npcs.push({
        def,
        rig,
        x: def.x,
        z: def.z,
        baseX: def.x,
        baseZ: def.z,
        yaw: def.rotY,
        phase: Math.random() * Math.PI * 2,
        dir: 1,
      });
    }

    // 11. Parked driveable Sudanese Raksha & Amjad
    const parkSpecs: Array<{ id: string; kind: VehicleKindDef['kind']; color: string; x: number; z: number; yaw: number }> = [
      { id: 'park_raksha_home', kind: 'raksha', color: '#2b7d48', x: 5.5, z: 86, yaw: Math.PI },
      { id: 'park_amjad_bashdar', kind: 'amjad', color: '#e6b83e', x: 9.8, z: 12, yaw: Math.PI },
      { id: 'park_pickup_hilla', kind: 'pickup', color: '#ede7d8', x: -34, z: -12, yaw: Math.PI / 2 },
    ];
    for (const sp of parkSpecs) {
      const def = VEHICLE_DEFS[sp.kind];
      const built = buildVehicle(def, sp.color, this.texLib);
      built.group.position.set(sp.x, 0, sp.z);
      built.group.rotation.y = sp.yaw;
      this.scene.add(built.group);
      this.parkedVehicles.push({
        id: sp.id,
        def,
        group: built.group,
        wheels: built.wheels,
        headlights: built.headlights,
        x: sp.x,
        z: sp.z,
        yaw: sp.yaw,
        speed: 0,
      });
    }

    // 12. Moving Traffic AI vehicles following connected Khartoum routes
    const routes = getTrafficRoutes();
    const trafficPalette: Array<{ kind: VehicleKindDef['kind']; color: string; speed: number; routeIdx: number; nodeOffset: number }> = [
      { kind: 'amjad', color: '#e6b83e', speed: 8.5, routeIdx: 0, nodeOffset: 0 },
      { kind: 'raksha', color: '#2d7a47', speed: 7.2, routeIdx: 0, nodeOffset: 2 },
      { kind: 'hafila', color: '#f0e9db', speed: 7.8, routeIdx: 0, nodeOffset: 5 },
      { kind: 'taxi', color: '#e0ac34', speed: 9.4, routeIdx: 0, nodeOffset: 7 },
      { kind: 'amjad', color: '#f0e8d5', speed: 8.0, routeIdx: 1, nodeOffset: 0 },
      { kind: 'raksha', color: '#296e40', speed: 6.8, routeIdx: 1, nodeOffset: 2 },
      { kind: 'sedan', color: '#3b6485', speed: 9.0, routeIdx: 2, nodeOffset: 1 },
      { kind: 'pickup', color: '#dfd6c5', speed: 8.4, routeIdx: 3, nodeOffset: 0 },
      { kind: 'raksha', color: '#34874f', speed: 7.0, routeIdx: 4, nodeOffset: 1 },
    ];
    for (const tp of trafficPalette) {
      const route = routes[tp.routeIdx];
      const startNode = getRoadNode(route[tp.nodeOffset % route.length])!;
      const def = VEHICLE_DEFS[tp.kind];
      const built = buildVehicle(def, tp.color, this.texLib);
      built.group.position.set(startNode.x, 0, startNode.z);
      this.scene.add(built.group);
      this.traffic.push({
        group: built.group,
        wheels: built.wheels,
        headlights: built.headlights,
        route,
        routeIdx: tp.nodeOffset % route.length,
        x: startNode.x,
        z: startNode.z,
        yaw: 0,
        speed: tp.speed,
        baseSpeed: tp.speed,
        kind: tp.kind,
        laneOffset: 2.6,
        stopTimer: 0,
      });
    }

    // 13. Pooled weather particles (rain / Khartoum dust)
    this.weatherPositions = new Float32Array(this.weatherCount * 3);
    for (let i = 0; i < this.weatherCount; i++) {
      this.weatherPositions[i * 3] = (Math.random() - 0.5) * 90;
      this.weatherPositions[i * 3 + 1] = Math.random() * 26;
      this.weatherPositions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const wpGeo = new THREE.BufferGeometry();
    wpGeo.setAttribute('position', new THREE.BufferAttribute(this.weatherPositions, 3));
    const wpMat = new THREE.PointsMaterial({
      color: 0xd9be93,
      size: 0.25,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.weatherPoints = new THREE.Points(wpGeo, wpMat);
    this.weatherPoints.frustumCulled = false;
    this.scene.add(this.weatherPoints);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private tryAutoStartOrLoad(): void {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      this.startGame();
    } else {
      document.body.dataset.state = 'title';
    }
  }

  private bindEvents(): void {
    this.boundKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      this.audio.unlock();

      if (this.mode === 'title') {
        if (code === 'Enter' || code === 'Space') {
          this.startGame();
        }
        return;
      }

      if (code === 'Escape' || code === 'KeyP') {
        if (this.activeDialogue) {
          this.closeDialogue();
        } else if (this.mode === 'playing') {
          this.setPaused(true);
        } else if (this.mode === 'paused') {
          this.setPaused(false);
        }
        return;
      }

      if (this.mode !== 'playing') return;

      if (code === 'KeyE' && !this.keysHeld.has(code)) {
        this.triggerInteract();
      } else if (code === 'KeyH' && !this.keysHeld.has(code) && this.drivenVehicle) {
        this.audio.playHorn();
        this.showToast('بيب بيب!');
      } else if (code === 'KeyV' && !this.keysHeld.has(code)) {
        this.toggleMute();
      }
      this.keysHeld.add(code);
    };

    this.boundKeyUp = (e: KeyboardEvent) => {
      this.keysHeld.delete(e.code);
    };

    this.boundBlur = () => {
      this.keysHeld.clear();
      this.isDraggingCam = false;
    };

    this.boundResize = () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    this.boundPointerDown = (e: PointerEvent) => {
      if (this.mode !== 'playing' || this.activeDialogue) return;
      this.audio.unlock();
      this.isDraggingCam = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    };

    this.boundPointerMove = (e: PointerEvent) => {
      if (!this.isDraggingCam || this.mode !== 'playing') return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.camYaw -= dx * 0.0055;
      this.camPitch = clamp(this.camPitch + dy * 0.004, 0.14, 0.85);
    };

    this.boundPointerUp = () => {
      this.isDraggingCam = false;
    };

    this.boundWheel = (e: WheelEvent) => {
      if (this.mode !== 'playing' || this.activeDialogue) return;
      this.camDist = clamp(this.camDist + e.deltaY * 0.01, 5.5, 19);
    };

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
    window.addEventListener('resize', this.boundResize);
    this.renderer.domElement.addEventListener('pointerdown', this.boundPointerDown);
    window.addEventListener('pointermove', this.boundPointerMove);
    window.addEventListener('pointerup', this.boundPointerUp);
    this.renderer.domElement.addEventListener('wheel', this.boundWheel, { passive: true });
  }

  public startGame(): void {
    this.audio.unlock();
    this.audio.playUiConfirm();
    this.mode = 'playing';
    document.body.dataset.state = 'playing';
    this.keysHeld.clear();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.showToast('مرحباً بك في الصحافة زلط — اكتشف الديم والحلة الجديدة!');
    this.pushHudSnapshot();
  }

  public setPaused(paused: boolean): void {
    this.mode = paused ? 'paused' : 'playing';
    document.body.dataset.state = this.mode;
    this.keysHeld.clear();
    this.pushHudSnapshot();
  }

  public resetGame(): void {
    this.drivenVehicle = null;
    this.playerRig.group.visible = true;
    this.playerX = PLAYER_SPAWN.x;
    this.playerZ = PLAYER_SPAWN.z;
    this.playerFacingYaw = Math.PI;
    this.camYaw = 0;
    this.minutesOfDay = 9 * 60 + 45;
    this.dayNumber = 1;
    this.weather = 'clear';
    this.money = 8500;
    this.energy = 92;
    this.thirst = 86;
    this.mood = 88;
    this.outfit = 'casual';
    this.applyOutfitVisual();
    this.goalsScored = 0;
    this.completedJobs = 0;
    this.discoveredDistricts = new Set(['sahafa']);
    this.missions = createInitialMissions();
    this.activeDialogue = null;
    this.ballPos.set(FOOTBALL_PITCH.cx, 0.24, FOOTBALL_PITCH.cz);
    this.ballVel.set(0, 0, 0);
    this.mode = 'playing';
    document.body.dataset.state = 'playing';
    this.showToast('بدأت من جديد في الصحافة زلط');
    this.pushHudSnapshot();
  }

  public setTouchInput(x: number, y: number): void {
    this.touchMoveX = clamp(x, -1, 1);
    this.touchMoveY = clamp(y, -1, 1);
  }

  public setTouchSprint(active: boolean): void {
    if (active) this.keysHeld.add('ShiftLeft');
    else this.keysHeld.delete('ShiftLeft');
  }

  public toggleMute(): void {
    this.audio.toggleMute();
    this.pushHudSnapshot();
  }

  public setQuality(q: QualityPreset): void {
    this.quality = q;
    if (!this.isSoftwareGl) {
      const pr = q === 'high' ? Math.min(window.devicePixelRatio, 2) : q === 'medium' ? 1.25 : 0.9;
      this.renderer.setPixelRatio(pr);
      this.renderer.shadowMap.enabled = q === 'high';
      this.sunLight.castShadow = q === 'high';
    }
    this.showToast(`جودة الرسومات: ${q === 'high' ? 'عالية' : q === 'medium' ? 'متوسطة' : 'خفيفة'}`);
    this.pushHudSnapshot();
  }

  public setWeather(w: WeatherId): void {
    this.weather = w;
    this.showToast(`الطقس الآن: ${getWeatherLabelAr(w)}`);
    this.pushHudSnapshot();
  }

  public setTimeOfDay(hour: number): void {
    this.minutesOfDay = ((hour * 60) % 1440 + 1440) % 1440;
    this.showToast(`تم تغيير الوقت إلى ${getTimePhase(this.minutesOfDay).labelAr}`);
    this.pushHudSnapshot();
  }

  public setOutfit(o: OutfitId): void {
    this.outfit = o;
    this.applyOutfitVisual();
    this.audio.playUiConfirm();
    this.showToast(`تم تغيير الملابس: ${OUTFIT_PALETTES[o].labelAr}`);
    this.pushHudSnapshot();
  }

  private applyOutfitVisual(): void {
    const pal = OUTFIT_PALETTES[this.outfit];
    this.playerRig.updateOutfit(pal.top, pal.bottom, pal.isJalabiya, pal.accent);
  }

  public setWaypoint(x: number, z: number, labelAr: string): void {
    this.waypoint = { x, z, labelAr };
    this.audio.playUiConfirm();
    this.showToast(`تم تحديد المسار إلى: ${labelAr}`);
    this.pushHudSnapshot();
  }

  public clearWaypoint(): void {
    this.waypoint = null;
    this.pushHudSnapshot();
  }

  public fastTravel(districtId: DistrictId): void {
    const d = DISTRICTS[districtId];
    if (!d) return;
    if (this.drivenVehicle) {
      this.drivenVehicle = null;
      this.playerRig.group.visible = true;
    }
    this.playerX = d.spawn.x;
    this.playerZ = d.spawn.z;
    this.camYaw = d.spawn.yaw;
    this.discoverDistrict(districtId);
    this.audio.playUiConfirm();
    this.showToast(`انتقلت إلى ${d.shortNameAr}`);
    this.pushHudSnapshot();
  }

  public saveGame(): boolean {
    try {
      const payload = serializeSaveData({
        version: 1,
        savedAt: Date.now(),
        playerX: this.playerX,
        playerZ: this.playerZ,
        playerYaw: this.playerFacingYaw,
        minutesOfDay: this.minutesOfDay,
        dayNumber: this.dayNumber,
        weather: this.weather,
        money: this.money,
        energy: this.energy,
        thirst: this.thirst,
        mood: this.mood,
        outfit: this.outfit,
        goalsScored: this.goalsScored,
        completedJobs: this.completedJobs,
        discoveredDistricts: Array.from(this.discoveredDistricts),
        missions: this.missions,
        quality: this.quality,
      });
      localStorage.setItem(SAVE_STORAGE_KEY, payload);
      this.audio.playCoins();
      this.showToast('تم حفظ تقدمك بنجاح');
      return true;
    } catch {
      this.showToast('تعذر الحفظ على هذا المتصفح');
      return false;
    }
  }

  public loadGame(): boolean {
    const loaded = parseSaveData(localStorage.getItem(SAVE_STORAGE_KEY));
    if (!loaded) {
      this.showToast('لا توجد لعبة محفوظة حالياً');
      return false;
    }
    this.drivenVehicle = null;
    this.playerRig.group.visible = true;
    this.playerX = loaded.playerX;
    this.playerZ = loaded.playerZ;
    this.playerFacingYaw = loaded.playerYaw;
    this.minutesOfDay = loaded.minutesOfDay;
    this.dayNumber = loaded.dayNumber;
    this.weather = loaded.weather;
    this.money = loaded.money;
    this.energy = loaded.energy;
    this.thirst = loaded.thirst;
    this.mood = loaded.mood;
    this.outfit = loaded.outfit;
    this.applyOutfitVisual();
    this.goalsScored = loaded.goalsScored;
    this.completedJobs = loaded.completedJobs;
    this.discoveredDistricts = new Set(loaded.discoveredDistricts);
    this.missions = loaded.missions;
    this.setQuality(loaded.quality);
    this.audio.playUiConfirm();
    this.showToast('تم تحميل الحفظ السابق');
    this.pushHudSnapshot();
    return true;
  }

  public closeDialogue(): void {
    this.activeDialogue = null;
    this.pushHudSnapshot();
  }

  public chooseDialogueOption(opt: DialogueOption): void {
    this.audio.playUiConfirm();
    if (opt.action) {
      const a = opt.action;
      if (a.type === 'buy') {
        const res = applyPurchase(
          this.money,
          a.cost,
          this.energy,
          this.thirst,
          this.mood,
          a.energyDelta,
          a.thirstDelta,
          a.moodDelta,
        );
        if (!res.ok) {
          this.showToast('ما عندك قروش كفاية — شوف شغل سريع في البقالة أو الورشة');
        } else {
          this.money = res.money;
          this.energy = res.energy;
          this.thirst = res.thirst;
          this.mood = res.mood;
          this.audio.playCoins();
          this.showToast(a.toastAr);
          if (a.item === 'شاي مقنن' || a.item === 'قهوة جبنة') {
            this.completeMission('m_tea_deim');
          }
        }
      } else if (a.type === 'work') {
        if (this.energy < a.energyCost) {
          this.showToast('طاقتك قليلة — ارتاح في البيت أو اشرب شاي/موية');
        } else {
          this.money += a.reward;
          this.energy = clamp(this.energy - a.energyCost, 0, 100);
          this.thirst = clamp(this.thirst - a.thirstCost, 0, 100);
          this.completedJobs += 1;
          this.minutesOfDay = (this.minutesOfDay + 60) % 1440;
          this.audio.playCoins();
          this.showToast(a.toastAr);
          if (a.missionProgress) {
            this.completeMission(a.missionProgress);
          }
        }
      } else if (a.type === 'rest') {
        this.energy = clamp(this.energy + a.energyDelta, 0, 100);
        this.thirst = clamp(this.thirst + a.thirstDelta, 0, 100);
        this.mood = clamp(this.mood + 15, 0, 100);
        const total = this.minutesOfDay + a.advanceMinutes;
        if (total >= 1440) this.dayNumber += 1;
        this.minutesOfDay = total % 1440;
        this.showToast(a.toastAr);
      } else if (a.type === 'talk_complete') {
        this.mood = clamp(this.mood + 10, 0, 100);
        if (a.toastAr) this.showToast(a.toastAr);
      } else if (a.type === 'ride') {
        if (this.money < a.cost) {
          this.showToast('ما عندك حق المشوار — تقدر تمشي كداري أو تسوق الركشة الواقفة!');
        } else {
          this.money -= a.cost;
          this.audio.playHorn();
          this.fastTravel(a.targetDistrict);
          this.showToast(a.toastAr);
        }
      }
    }

    if (opt.nextId && DIALOGUES[opt.nextId]) {
      this.activeDialogue = DIALOGUES[opt.nextId];
    } else {
      this.activeDialogue = null;
    }
    this.pushHudSnapshot();
  }

  private completeMission(missionId: string): void {
    const res = advanceMissionProgress(this.missions, missionId, 1);
    this.missions = res.missions;
    if (res.completedNow && !res.completedNow.claimed) {
      this.money += res.completedNow.reward;
      res.completedNow.claimed = true;
      this.audio.playGoalCheer();
      this.showToast(`أنجزت: ${res.completedNow.titleAr} (+${res.completedNow.reward.toLocaleString('en-US')} ج.س)`);
    }
  }

  private discoverDistrict(dId: DistrictId): void {
    if (!this.discoveredDistricts.has(dId)) {
      this.discoveredDistricts.add(dId);
      const count3 = ['sahafa', 'deim', 'hilla'].filter((id) => this.discoveredDistricts.has(id as DistrictId)).length;
      const mExp = this.missions.find((m) => m.id === 'm_explore_three');
      if (mExp && !mExp.completed) {
        mExp.progress = count3;
        if (count3 >= 3) {
          mExp.completed = true;
          mExp.claimed = true;
          this.money += mExp.reward;
          this.audio.playGoalCheer();
          this.showToast(`اكتشفت الأحياء الثلاثة! (+${mExp.reward.toLocaleString('en-US')} ج.س)`);
          return;
        }
      }
      this.showToast(`دخلت ${DISTRICTS[dId].shortNameAr}`);
    }
  }

  public triggerInteract(): void {
    if (this.mode !== 'playing') return;
    if (this.activeDialogue) {
      this.closeDialogue();
      return;
    }
    if (this.drivenVehicle) {
      // Exit vehicle to its right side
      const v = this.drivenVehicle;
      this.playerX = v.x + Math.cos(v.yaw) * 1.9;
      this.playerZ = v.z - Math.sin(v.yaw) * 1.9;
      this.drivenVehicle = null;
      this.playerRig.group.visible = true;
      this.audio.playUiConfirm();
      this.showToast(`نزلت من ${v.def.labelAr}`);
      this.pushHudSnapshot();
      return;
    }

    const p = this.activePrompt;
    if (!p) return;

    if (p.kind === 'npc') {
      const npc = this.npcs.find((n) => n.def.id === p.id);
      if (npc && DIALOGUES[npc.def.dialogueId]) {
        this.activeDialogue = DIALOGUES[npc.def.dialogueId];
        this.audio.playUiConfirm();
        this.pushHudSnapshot();
      }
    } else if (p.kind === 'door') {
      this.activeDialogue = DIALOGUES.dlg_home;
      this.audio.playUiConfirm();
      this.pushHudSnapshot();
    } else if (p.kind === 'vehicle') {
      const v = this.parkedVehicles.find((pv) => pv.id === p.id);
      if (v) {
        this.drivenVehicle = v;
        this.playerRig.group.visible = false;
        this.audio.playHorn();
        this.showToast(`ركبت ${v.def.labelAr} — WASD للقيادة · H بوري · E نزول`);
        this.pushHudSnapshot();
      }
    } else if (p.kind === 'ball') {
      // Kick the football forward in player's facing direction!
      const dx = Math.sin(this.playerFacingYaw);
      const dz = Math.cos(this.playerFacingYaw);
      this.ballVel.set(dx * 15.5, 4.2, dz * 15.5);
      this.trauma = Math.min(1, this.trauma + 0.25);
      this.audio.playKick();
      this.showToast('شوتة قوية!');
    }
  }

  private showToast(textAr: string): void {
    this.toastSeq += 1;
    this.toast = { id: this.toastSeq, textAr, timer: 3.6 };
    this.pushHudSnapshot();
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(() => this.tick(), 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const nowMs = performance.now();
    const rawDt = (nowMs - this.lastTimeMs) / 1000;
    this.lastTimeMs = nowMs;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsedSec += dt;

    if (this.mode !== 'paused') {
      this.updateSimulation(dt);
    }
    this.updateCamera(dt);
    this.updateAtmosphereAndLights(dt);

    this.renderer.render(this.scene, this.camera);

    this.hudAccum += dt;
    if (this.hudAccum >= 0.14) {
      this.hudAccum = 0;
      this.pushHudSnapshot();
    }
    this.minimapAccum += dt;
    if (this.minimapAccum >= 0.12) {
      this.minimapAccum = 0;
      this.pushMinimapSnapshot();
    }

    this.scheduleNextFrame();
  }

  private updateSimulation(dt: number): void {
    // Advance game clock (~1 game minute per real second when playing)
    if (this.mode === 'playing') {
      this.minutesOfDay += dt * 1.4;
      if (this.minutesOfDay >= 1440) {
        this.minutesOfDay -= 1440;
        this.dayNumber += 1;
      }

      const phase = getTimePhase(this.minutesOfDay);
      if (phase.id !== this.lastPhaseId) {
        this.lastPhaseId = phase.id;
        if (phase.id === 'maghreb' || phase.id === 'afternoon') {
          this.audio.playSoftAdhanChime();
        }
      }

      // Dynamic Khartoum weather cycle
      this.weatherTimer -= dt;
      if (this.weatherTimer <= 0) {
        this.weatherTimer = 85 + Math.random() * 55;
        this.weather = nextWeatherCycle(this.weather, this.elapsedSec);
      }

      // Subtle survival drift
      const thirstRate = this.weather === 'clear' ? 0.14 : 0.06;
      this.thirst = Math.max(5, this.thirst - dt * thirstRate);
      if (!this.activeDialogue) {
        this.updatePlayerOrVehicle(dt);
      }
      this.updateInteractPrompt();
    }

    this.updateTraffic(dt);
    this.updateNpcs(dt);
    this.updateFootball(dt);

    // Waypoint beacon visual
    if (this.waypoint) {
      this.waypointBeacon.visible = true;
      this.waypointBeacon.position.set(this.waypoint.x, 0, this.waypoint.z);
      this.waypointBeacon.rotation.y = this.elapsedSec * 1.2;
    } else {
      this.waypointBeacon.visible = false;
    }

    // Toast decay
    if (this.toast) {
      this.toast.timer -= dt;
      if (this.toast.timer <= 0) {
        this.toast = null;
        this.pushHudSnapshot();
      }
    }

    this.audio.updateAtmosphere(
      this.weather,
      Boolean(this.drivenVehicle),
      this.drivenVehicle ? clamp(Math.abs(this.drivenVehicle.speed) / this.drivenVehicle.def.maxSpeed, 0, 1) : 0,
    );
  }

  private updatePlayerOrVehicle(dt: number): void {
    let moveX = this.touchMoveX;
    let moveZ = this.touchMoveY;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) moveZ -= 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) moveZ += 1;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) moveX -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) moveX += 1;

    const len = Math.hypot(moveX, moveZ);
    if (len > 1) {
      moveX /= len;
      moveZ /= len;
    }

    if (this.drivenVehicle) {
      const v = this.drivenVehicle;
      const throttle = -moveZ;
      const steer = -moveX;
      const accel = 14;
      if (Math.abs(throttle) > 0.05) {
        v.speed = clamp(v.speed + throttle * accel * dt, -v.def.maxSpeed * 0.45, v.def.maxSpeed);
      } else {
        v.speed *= Math.exp(-3.2 * dt);
        if (Math.abs(v.speed) < 0.1) v.speed = 0;
      }
      if (Math.abs(v.speed) > 0.35 && Math.abs(steer) > 0.05) {
        const dirSign = v.speed >= 0 ? 1 : -1;
        v.yaw += steer * 2.1 * dirSign * dt;
      }
      const nextX = v.x + Math.sin(v.yaw) * v.speed * dt;
      const nextZ = v.z + Math.cos(v.yaw) * v.speed * dt;
      const col = resolveWorldCollisions(nextX, nextZ, v.def.width * 0.72);
      v.x = col.x;
      v.z = col.z;
      if (col.collided) {
        v.speed *= -0.2;
        this.trauma = Math.min(1, this.trauma + 0.25);
      }
      v.group.position.set(v.x, 0, v.z);
      v.group.rotation.y = v.yaw;
      for (const wh of v.wheels) {
        wh.rotation.x += v.speed * dt * 2.4;
      }
      this.playerX = v.x;
      this.playerZ = v.z;
      this.playerSpeed = Math.abs(v.speed);
      this.camYaw = THREE.MathUtils.damp(this.camYaw, v.yaw + Math.PI, 2.5, dt);
    } else {
      const running = this.keysHeld.has('ShiftLeft') || this.keysHeld.has('ShiftRight');
      const targetSpeed = len > 0.08 ? (running ? 9.6 : 5.4) : 0;
      this.playerSpeed = THREE.MathUtils.damp(this.playerSpeed, targetSpeed, 10, dt);

      // Camera-basis movement (forward = -sin(camYaw), -cos(camYaw))
      const sinC = Math.sin(this.camYaw);
      const cosC = Math.cos(this.camYaw);
      const wx = moveX * cosC + moveZ * sinC;
      const wz = -moveX * sinC + moveZ * cosC;

      if (len > 0.08) {
        const moveAng = Math.atan2(wx, wz);
        let diff = moveAng - this.playerFacingYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerFacingYaw += diff * Math.min(1, dt * 11);

        const nextX = this.playerX + wx * this.playerSpeed * dt;
        const nextZ = this.playerZ + wz * this.playerSpeed * dt;
        const col = resolveWorldCollisions(nextX, nextZ, 0.55);
        this.playerX = col.x;
        this.playerZ = col.z;

        if (running) {
          this.energy = Math.max(5, this.energy - dt * 0.45);
        }

        // Gait-synced leg & arm swing + footsteps
        this.walkCycle += dt * this.playerSpeed * 2.15;
        this.footstepAccum += dt * this.playerSpeed;
        if (this.footstepAccum >= 2.35) {
          this.footstepAccum = 0;
          this.audio.playFootstep(getSurfaceAt(this.playerX, this.playerZ));
        }
      } else {
        this.walkCycle = THREE.MathUtils.damp(this.walkCycle, 0, 6, dt);
      }

      this.playerRig.group.position.set(this.playerX, 0, this.playerZ);
      this.playerRig.group.rotation.y = this.playerFacingYaw;
      const swing = Math.sin(this.walkCycle) * (len > 0.08 ? 0.52 : 0.03);
      this.playerRig.leftLeg.rotation.x = swing;
      this.playerRig.rightLeg.rotation.x = -swing;
      this.playerRig.leftArm.rotation.x = -swing * 0.78;
      this.playerRig.rightArm.rotation.x = swing * 0.78;
      this.playerRig.body.position.y = 1.04 + Math.abs(Math.sin(this.walkCycle)) * (len > 0.08 ? 0.055 : 0);
    }

    // Track district discovery automatically
    const dist = getDistrictAt(this.playerX, this.playerZ);
    this.discoverDistrict(dist.id);
  }

  private updateInteractPrompt(): void {
    if (this.drivenVehicle) {
      this.activePrompt = {
        id: this.drivenVehicle.id,
        kind: 'vehicle',
        labelAr: `نزول من ${this.drivenVehicle.def.labelAr}`,
        subLabelAr: 'H بوري · WASD قيادة',
        keyHint: 'E',
        distance: 0,
      };
      return;
    }

    let best: InteractPrompt | null = null;
    let bestDist = 4.6;

    // 1. Check nearby NPCs
    for (const n of this.npcs) {
      const d = Math.hypot(n.x - this.playerX, n.z - this.playerZ);
      if (d < bestDist) {
        bestDist = d;
        best = {
          id: n.def.id,
          kind: 'npc',
          labelAr: `تحدث مع ${n.def.nameAr}`,
          subLabelAr: n.def.roleAr,
          keyHint: 'E',
          distance: d,
        };
      }
    }

    // 2. Check Home courtyard door
    const homeLm = LANDMARKS.find((l) => l.id === 'lm_home');
    if (homeLm) {
      const d = Math.hypot(homeLm.x - this.playerX, homeLm.z - this.playerZ);
      if (d < Math.min(bestDist, 4.8)) {
        bestDist = d;
        best = {
          id: 'home_door',
          kind: 'door',
          labelAr: 'دخول منزل الأسرة',
          subLabelAr: 'راحة واستعادة الطاقة',
          keyHint: 'E',
          distance: d,
        };
      }
    }

    // 3. Check parked vehicles
    for (const pv of this.parkedVehicles) {
      const d = Math.hypot(pv.x - this.playerX, pv.z - this.playerZ);
      if (d < Math.min(bestDist, 3.8)) {
        bestDist = d;
        best = {
          id: pv.id,
          kind: 'vehicle',
          labelAr: `اركب ${pv.def.labelAr}`,
          subLabelAr: 'قيادة حرة في الخرطوم',
          keyHint: 'E',
          distance: d,
        };
      }
    }

    // 4. Check football in Al-Hilla Al-Jadida
    const dBall = Math.hypot(this.ballPos.x - this.playerX, this.ballPos.z - this.playerZ);
    if (dBall < Math.min(bestDist, 2.8)) {
      best = {
        id: 'football',
        kind: 'ball',
        labelAr: 'شوت الكورة',
        subLabelAr: 'ميدان الحلة الجديدة',
        keyHint: 'E',
        distance: dBall,
      };
    }

    this.activePrompt = best;
  }

  private updateTraffic(dt: number): void {
    const hour = this.minutesOfDay / 60;
    const densityMult = hour >= 23 || hour < 5 ? 0.55 : 1.0;

    for (const t of this.traffic) {
      if (t.stopTimer > 0) {
        t.stopTimer -= dt;
        continue;
      }
      const targetNode = getRoadNode(t.route[t.routeIdx]);
      if (!targetNode) continue;

      const dx = targetNode.x - t.x;
      const dz = targetNode.z - t.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 2.2) {
        t.routeIdx = (t.routeIdx + 1) % t.route.length;
        // Brief realistic passenger stop near Bashdar or Souq
        if (targetNode.id === 'bashdar' || targetNode.id === 'deim_souq') {
          t.stopTimer = 1.6 + Math.random() * 1.8;
        }
        continue;
      }

      const desiredYaw = Math.atan2(dx, dz);
      let diff = desiredYaw - t.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      t.yaw += diff * Math.min(1, dt * 6);

      // Slow slightly if player is directly in front
      const pDist = Math.hypot(this.playerX - t.x, this.playerZ - t.z);
      const speedFactor = pDist < 5.5 ? 0.15 : densityMult;
      const step = t.baseSpeed * speedFactor * dt;
      t.x += (dx / dist) * step;
      t.z += (dz / dist) * step;

      // Offset smoothly into right-hand driving lane
      const offX = -Math.cos(t.yaw) * t.laneOffset;
      const offZ = Math.sin(t.yaw) * t.laneOffset;
      t.group.position.set(t.x + offX, 0, t.z + offZ);
      t.group.rotation.y = t.yaw;

      for (const wh of t.wheels) {
        wh.rotation.x += step * 2.2;
      }
    }
  }

  private updateNpcs(dt: number): void {
    const hour = this.minutesOfDay / 60;
    const isLateNight = hour >= 23 || hour < 5;

    for (const n of this.npcs) {
      // Gentle idle / patrol movement depending on role & time
      n.phase += dt * 1.8;
      if (n.def.patrolRadius && n.def.patrolRadius > 3 && !isLateNight) {
        const patrolSpeed = n.def.roleKind === 'footballer' ? 3.2 : 1.7;
        const offset = Math.sin(this.elapsedSec * 0.35 + n.def.x) * n.def.patrolRadius;
        const nx = n.def.roleKind === 'footballer' ? n.baseX + offset * 0.7 : n.baseX;
        const nz = n.baseZ + offset;
        const col = resolveWorldCollisions(nx, nz, 0.55);
        const moveDx = col.x - n.x;
        const moveDz = col.z - n.z;
        if (Math.hypot(moveDx, moveDz) > 0.005) {
          n.yaw = Math.atan2(moveDx, moveDz);
        }
        n.x = col.x;
        n.z = col.z;
        n.rig.group.position.set(n.x, 0, n.z);
        n.rig.group.rotation.y = n.yaw;
        const sw = Math.sin(n.phase * patrolSpeed) * 0.38;
        n.rig.leftLeg.rotation.x = sw;
        n.rig.rightLeg.rotation.x = -sw;
        n.rig.leftArm.rotation.x = -sw * 0.6;
        n.rig.rightArm.rotation.x = sw * 0.6;
      } else {
        // Subtle living breathing / talking gesture
        n.rig.body.position.y = 1.04 + Math.sin(n.phase * 0.9) * 0.02;
        n.rig.rightArm.rotation.x = Math.sin(n.phase * 1.1) * 0.14;
        n.rig.group.position.set(n.x, 0, n.z);
      }
    }
  }

  private updateFootball(dt: number): void {
    // Simple player push-dribble on touch
    const dx = this.ballPos.x - this.playerX;
    const dz = this.ballPos.z - this.playerZ;
    const dist = Math.hypot(dx, dz);
    if (dist < 1.05 && this.playerSpeed > 0.4) {
      const push = 4.5 + this.playerSpeed * 0.65;
      this.ballVel.x = (dx / Math.max(dist, 0.1)) * push;
      this.ballVel.z = (dz / Math.max(dist, 0.1)) * push;
      this.ballVel.y = Math.max(this.ballVel.y, 1.2);
    }

    // Gravity + bounce + friction
    this.ballVel.y -= 13.5 * dt;
    this.ballPos.addScaledVector(this.ballVel, dt);
    if (this.ballPos.y < 0.24) {
      this.ballPos.y = 0.24;
      this.ballVel.y = -this.ballVel.y * 0.55;
      this.ballVel.x *= Math.exp(-2.2 * dt);
      this.ballVel.z *= Math.exp(-2.2 * dt);
    }

    // Check goal scoring at either end of Hilla Al-Jadida pitch!
    const inGoalX = Math.abs(this.ballPos.x - FOOTBALL_PITCH.cx) < 2.55;
    const scoredNorth = inGoalX && this.ballPos.z < FOOTBALL_PITCH.cz - 13.0 && this.ballPos.z > FOOTBALL_PITCH.cz - 15.0;
    const scoredSouth = inGoalX && this.ballPos.z > FOOTBALL_PITCH.cz + 13.0 && this.ballPos.z < FOOTBALL_PITCH.cz + 15.0;
    if (scoredNorth || scoredSouth) {
      this.goalsScored += 1;
      this.mood = clamp(this.mood + 15, 0, 100);
      this.audio.playGoalCheer();
      this.showToast(`قووووون يا زول! الأهداف: ${this.goalsScored}`);
      this.completeMission('m_football_hilla');
      this.ballPos.set(FOOTBALL_PITCH.cx, 0.24, FOOTBALL_PITCH.cz);
      this.ballVel.set(0, 0, 0);
    }

    // Soft pitch bounds
    const maxDx = FOOTBALL_PITCH.width * 0.65;
    const maxDz = FOOTBALL_PITCH.length * 0.65;
    if (Math.abs(this.ballPos.x - FOOTBALL_PITCH.cx) > maxDx) {
      this.ballPos.x = FOOTBALL_PITCH.cx + Math.sign(this.ballPos.x - FOOTBALL_PITCH.cx) * maxDx;
      this.ballVel.x *= -0.5;
    }
    if (Math.abs(this.ballPos.z - FOOTBALL_PITCH.cz) > maxDz) {
      this.ballPos.z = FOOTBALL_PITCH.cz + Math.sign(this.ballPos.z - FOOTBALL_PITCH.cz) * maxDz;
      this.ballVel.z *= -0.5;
    }

    this.ballMesh.position.copy(this.ballPos);
    this.ballMesh.rotation.x += this.ballVel.z * dt * 2.2;
    this.ballMesh.rotation.z -= this.ballVel.x * dt * 2.2;
  }

  private updateCamera(dt: number): void {
    if (this.mode === 'title') {
      // Atmospheric live-world flyover framing Al-Sahafa Zalat, Imam Malik Mosque minaret, and Bashdar
      const t = this.elapsedSec * 0.14;
      const cx = Math.sin(t) * 28 + 8;
      const cz = 54 + Math.cos(t * 0.7) * 28;
      this.camera.position.set(cx, 16 + Math.sin(t * 0.5) * 3.5, cz);
      this.camera.lookAt(-6, 5.5, 16);
      return;
    }

    // Third-person follow camera with smooth exponential damping
    const horiz = Math.cos(this.camPitch) * this.camDist;
    const vert = Math.sin(this.camPitch) * this.camDist + 1.55;
    const desiredX = this.playerX + Math.sin(this.camYaw) * horiz;
    const desiredZ = this.playerZ + Math.cos(this.camYaw) * horiz;
    const desiredY = Math.max(2.1, vert);

    // Pull in slightly if colliding with a building footprint
    const col = resolveWorldCollisions(desiredX, desiredZ, 0.85);
    _tmpVec.set(col.x, desiredY, col.z);
    _tmpLook.set(this.playerX, this.drivenVehicle ? 1.55 : 1.75, this.playerZ);

    const k = 1 - Math.exp(-8.5 * dt);
    this.camCurrentPos.lerp(_tmpVec, k);
    this.camCurrentLook.lerp(_tmpLook, k);

    // Decaying trauma shake
    let shakeX = 0;
    let shakeY = 0;
    if (this.trauma > 0) {
      const s = this.trauma * this.trauma * 0.25;
      shakeX = (Math.random() - 0.5) * s;
      shakeY = (Math.random() - 0.5) * s;
      this.trauma = Math.max(0, this.trauma - dt * 2.4);
    }

    this.camera.position.set(
      this.camCurrentPos.x + shakeX,
      this.camCurrentPos.y + shakeY,
      this.camCurrentPos.z,
    );
    this.camera.lookAt(this.camCurrentLook);
  }

  private updateAtmosphereAndLights(dt: number): void {
    const hour = this.minutesOfDay / 60;
    let sunIntensity = 2.0;
    let hemiIntensity = 0.8;
    let nightFactor = 0;

    if (hour >= 5.5 && hour < 10.5) {
      _curSky.copy(_skyDay);
      sunIntensity = 2.05;
      hemiIntensity = 0.85;
      this.sunLight.color.set('#ffe5b8');
    } else if (hour >= 10.5 && hour < 15.0) {
      _curSky.copy(_skyNoon);
      sunIntensity = 2.45;
      hemiIntensity = 0.96;
      this.sunLight.color.set('#fff3db');
    } else if (hour >= 15.0 && hour < 17.5) {
      _curSky.copy(_skyAfternoon);
      sunIntensity = 1.95;
      hemiIntensity = 0.78;
      this.sunLight.color.set('#ffd08a');
    } else if (hour >= 17.5 && hour < 19.1) {
      _curSky.copy(_skyMaghreb);
      sunIntensity = 1.25;
      hemiIntensity = 0.58;
      this.sunLight.color.set('#ff995c');
      nightFactor = 0.45;
    } else if (hour >= 19.1 && hour < 21.5) {
      _curSky.copy(_skyEvening);
      sunIntensity = 0.45;
      hemiIntensity = 0.38;
      this.sunLight.color.set('#8ca6e0');
      nightFactor = 0.9;
    } else {
      _curSky.copy(_skyNight);
      sunIntensity = 0.32;
      hemiIntensity = 0.28;
      this.sunLight.color.set('#7393d4');
      nightFactor = 1.0;
    }

    // Weather tinting & fog density
    let targetDensity = 0.0036;
    if (this.weather === 'dusty') {
      _curSky.lerp(_skyDusty, 0.58);
      targetDensity = 0.011;
      sunIntensity *= 0.8;
    } else if (this.weather === 'cloudy') {
      _curSky.lerp(_skyCloudy, 0.48);
      targetDensity = 0.0068;
      sunIntensity *= 0.76;
    } else if (this.weather === 'rain') {
      _curSky.lerp(_skyRain, 0.68);
      targetDensity = 0.0105;
      sunIntensity *= 0.58;
    }

    (this.scene.background as THREE.Color).lerp(_curSky, Math.min(1, dt * 2.5));
    this.fog.color.copy(this.scene.background as THREE.Color);
    this.fog.density = THREE.MathUtils.damp(this.fog.density, targetDensity, 2.5, dt);

    // Sun position arc across sky following player shadow frustum
    const sunAngle = ((hour - 6) / 12) * Math.PI;
    const sunY = Math.max(16, Math.sin(sunAngle) * 85);
    const sunX = Math.cos(sunAngle) * 78;
    this.sunLight.position.set(this.playerX + sunX, sunY, this.playerZ + 38);
    this.sunLight.target.position.set(this.playerX, 0, this.playerZ);
    this.sunLight.intensity = sunIntensity;
    this.hemiLight.intensity = hemiIntensity;

    // Warm glowing windows & street lamps at Maghreb / Evening / Night
    const winMat = getSharedWindowMaterial();
    winMat.emissive.set('#ffc56b');
    winMat.emissiveIntensity = nightFactor * 0.9;
    const lampMat = getSharedLampGlowMaterial();
    lampMat.emissiveIntensity = 0.15 + nightFactor * 1.8;

    // Update vehicle headlights
    const hlPower = 0.25 + nightFactor * 1.85;
    for (const t of this.traffic) {
      (t.headlights.material as THREE.MeshStandardMaterial).emissiveIntensity = hlPower;
    }
    for (const pv of this.parkedVehicles) {
      (pv.headlights.material as THREE.MeshStandardMaterial).emissiveIntensity = hlPower;
    }

    // Update pooled rain / dust particle buffer
    const wpMat = this.weatherPoints.material as THREE.PointsMaterial;
    if (this.weather === 'rain' || this.weather === 'dusty') {
      wpMat.opacity = this.weather === 'rain' ? 0.62 : 0.48;
      wpMat.color.set(this.weather === 'rain' ? 0xcadce8 : 0xd9b882);
      wpMat.size = this.weather === 'rain' ? 0.24 : 0.42;
      const arr = this.weatherPositions;
      for (let i = 0; i < this.weatherCount; i++) {
        const idx = i * 3;
        if (this.weather === 'rain') {
          arr[idx + 1] -= dt * 28;
          arr[idx] -= dt * 4.5;
        } else {
          arr[idx] += dt * 16;
          arr[idx + 1] += Math.sin(this.elapsedSec + i) * dt * 1.2;
        }
        if (arr[idx + 1] < 0) arr[idx + 1] = 24;
        if (arr[idx + 1] > 26) arr[idx + 1] = 2;
        if (arr[idx] < -45) arr[idx] = 45;
        if (arr[idx] > 45) arr[idx] = -45;
      }
      this.weatherPoints.position.set(this.playerX, 0, this.playerZ);
      this.weatherPoints.geometry.attributes.position.needsUpdate = true;
    } else {
      wpMat.opacity = 0;
    }
  }

  private pushHudSnapshot(): void {
    const phase = getTimePhase(this.minutesOfDay);
    this.onHudUpdate({
      mode: this.mode,
      district: getDistrictAt(this.playerX, this.playerZ),
      minutesOfDay: this.minutesOfDay,
      dayNumber: this.dayNumber,
      timePhase: phase.id,
      timePhaseLabelAr: phase.labelAr,
      weather: this.weather,
      weatherLabelAr: getWeatherLabelAr(this.weather),
      stats: {
        money: Math.round(this.money),
        energy: Math.round(this.energy),
        thirst: Math.round(this.thirst),
        mood: Math.round(this.mood),
        outfit: this.outfit,
        goalsScored: this.goalsScored,
        discoveredDistricts: Array.from(this.discoveredDistricts),
        completedJobs: this.completedJobs,
        inVehicle: Boolean(this.drivenVehicle),
        vehicleLabelAr: this.drivenVehicle?.def.labelAr,
        speedKmh: Math.round(this.playerSpeed * 3.6),
      },
      prompt: this.activePrompt,
      activeDialogue: this.activeDialogue,
      missions: this.missions,
      waypoint: this.waypoint,
      quality: this.quality,
      muted: this.audio.isMuted(),
      toast: this.toast ? { id: this.toast.id, textAr: this.toast.textAr } : null,
    });
  }

  private pushMinimapSnapshot(): void {
    this.onMinimapUpdate({
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.drivenVehicle ? this.drivenVehicle.yaw + Math.PI : this.playerFacingYaw + Math.PI,
      waypoint: this.waypoint,
      vehicles: this.traffic.map((t) => ({ x: t.x, z: t.z, yaw: t.yaw, kind: t.kind })),
      npcs: this.npcs.map((n) => ({ x: n.x, z: n.z, roleKind: n.def.roleKind })),
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);
    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('pointermove', this.boundPointerMove);
    window.removeEventListener('pointerup', this.boundPointerUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.boundPointerDown);
    this.renderer.domElement.removeEventListener('wheel', this.boundWheel);
    this.texLib.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
