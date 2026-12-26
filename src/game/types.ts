export type GameMode = 'title' | 'playing' | 'paused';

export type DistrictId = 'sahafa' | 'bashdar' | 'deim' | 'hilla';

export type TimePhaseId =
  | 'morning'
  | 'noon'
  | 'afternoon'
  | 'maghreb'
  | 'evening'
  | 'night';

export type WeatherId = 'clear' | 'dusty' | 'cloudy' | 'rain';

export type QualityPreset = 'low' | 'medium' | 'high';

export type OutfitId = 'casual' | 'jalabiya' | 'sport' | 'market';

export type VerificationLevel = 'verified' | 'approximate';

export type SurfaceType = 'asphalt' | 'dirt' | 'sidewalk' | 'plaza';

export type BuildingKind =
  | 'house_traditional'
  | 'house_modern'
  | 'house_brick'
  | 'shop_grocery'
  | 'shop_vegetables'
  | 'bakery'
  | 'tea_stall'
  | 'workshop'
  | 'hardware'
  | 'mosque'
  | 'school'
  | 'clinic'
  | 'market_hall'
  | 'bus_shelter';

export interface RoadNode {
  id: string;
  x: number;
  z: number;
  label?: string;
  district: DistrictId;
  isJunction?: boolean;
  verification: VerificationLevel;
}

export interface RoadSegment {
  id: string;
  name: string;
  from: string;
  to: string;
  width: number;
  surface: SurfaceType;
  district: DistrictId;
  verification: VerificationLevel;
  twoWay: boolean;
  hasTraffic: boolean;
  hasMedian?: boolean;
  hasSidewalk?: boolean;
}

export interface DistrictDef {
  id: DistrictId;
  nameAr: string;
  shortNameAr: string;
  subtitleAr: string;
  color: string;
  accentHex: string;
  verificationNote: string;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  center: { x: number; z: number };
  spawn: { x: number; z: number; yaw: number };
}

export interface BuildingFootprint {
  id: string;
  name?: string;
  kind: BuildingKind;
  district: DistrictId;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  floors: number;
  rotY: number;
  colorVariant: number;
  hasAwning?: boolean;
  awningColor?: string;
  signText?: string;
  hasHosh?: boolean;
  hasWaterTank?: boolean;
  hasLaundry?: boolean;
  verification: VerificationLevel;
  collidable: boolean;
}

export interface LandmarkDef {
  id: string;
  nameAr: string;
  district: DistrictId;
  kind: 'home' | 'mosque' | 'junction' | 'market' | 'tea' | 'pitch' | 'school' | 'clinic' | 'bus_stop' | 'workshop';
  x: number;
  z: number;
  descriptionAr: string;
  verification: VerificationLevel;
}

export interface PropSpot {
  id: string;
  kind: 'tree_neem' | 'tree_palm' | 'tree_acacia' | 'lamp' | 'pole' | 'cart' | 'chairs' | 'barrel' | 'kiosk' | 'goal' | 'bench';
  x: number;
  z: number;
  rotY?: number;
  scale?: number;
}

export interface NpcScheduleSlot {
  startHour: number;
  endHour: number;
  x: number;
  z: number;
  activity: 'stand' | 'walk' | 'sit' | 'work' | 'play';
}

export interface NpcDef {
  id: string;
  nameAr: string;
  roleAr: string;
  roleKind: 'shopkeeper' | 'tea_lady' | 'youth' | 'elder' | 'driver' | 'worker' | 'student' | 'footballer' | 'neighbor' | 'vendor';
  district: DistrictId;
  x: number;
  z: number;
  rotY: number;
  outfitColor: string;
  secondaryColor: string;
  skinTone: string;
  isJalabiya?: boolean;
  isFemale?: boolean;
  dialogueId: string;
  patrolRadius?: number;
  schedule: NpcScheduleSlot[];
}

export interface DialogueOption {
  labelAr: string;
  nextId?: string;
  action?:
    | { type: 'buy'; cost: number; item: string; energyDelta: number; thirstDelta: number; moodDelta: number; toastAr: string }
    | { type: 'work'; reward: number; energyCost: number; thirstCost: number; missionProgress?: string; toastAr: string }
    | { type: 'mission'; missionId: string; toastAr: string }
    | { type: 'rest'; energyDelta: number; thirstDelta: number; advanceMinutes: number; toastAr: string }
    | { type: 'talk_complete'; missionId?: string; toastAr?: string }
    | { type: 'ride'; targetDistrict: DistrictId; cost: number; toastAr: string };
}

export interface DialogueNode {
  id: string;
  speakerAr: string;
  roleAr: string;
  textAr: string;
  options: DialogueOption[];
}

export interface MissionState {
  id: string;
  titleAr: string;
  descriptionAr: string;
  district: DistrictId;
  reward: number;
  progress: number;
  target: number;
  completed: boolean;
  claimed: boolean;
}

export interface VehicleKindDef {
  kind: 'amjad' | 'raksha' | 'hafila' | 'taxi' | 'pickup' | 'sedan';
  labelAr: string;
  length: number;
  width: number;
  height: number;
  maxSpeed: number;
}

export interface InteractPrompt {
  id: string;
  kind: 'npc' | 'door' | 'vehicle' | 'ball' | 'sign' | 'bus_stop';
  labelAr: string;
  subLabelAr?: string;
  keyHint: string;
  distance: number;
}

export interface MinimapSnapshot {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  waypoint: { x: number; z: number; labelAr: string } | null;
  vehicles: Array<{ x: number; z: number; yaw: number; kind: string }>;
  npcs: Array<{ x: number; z: number; roleKind: string }>;
}

export interface PlayerStats {
  money: number;
  energy: number;
  thirst: number;
  mood: number;
  outfit: OutfitId;
  goalsScored: number;
  discoveredDistricts: DistrictId[];
  completedJobs: number;
  inVehicle: boolean;
  vehicleLabelAr?: string;
  speedKmh: number;
}

export interface GameHudSnapshot {
  mode: GameMode;
  district: DistrictDef;
  minutesOfDay: number;
  dayNumber: number;
  timePhase: TimePhaseId;
  timePhaseLabelAr: string;
  weather: WeatherId;
  weatherLabelAr: string;
  stats: PlayerStats;
  prompt: InteractPrompt | null;
  activeDialogue: DialogueNode | null;
  missions: MissionState[];
  waypoint: { x: number; z: number; labelAr: string } | null;
  quality: QualityPreset;
  muted: boolean;
  toast: { id: number; textAr: string } | null;
}

export interface SaveDataV1 {
  version: 1;
  savedAt: number;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  minutesOfDay: number;
  dayNumber: number;
  weather: WeatherId;
  money: number;
  energy: number;
  thirst: number;
  mood: number;
  outfit: OutfitId;
  goalsScored: number;
  completedJobs: number;
  discoveredDistricts: DistrictId[];
  missions: MissionState[];
  quality: QualityPreset;
}
