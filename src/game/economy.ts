import type {
  DistrictId,
  MissionState,
  OutfitId,
  QualityPreset,
  SaveDataV1,
  TimePhaseId,
  WeatherId,
} from './types';

export const SAVE_STORAGE_KEY = 'sudan_life_save_v1';

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function getTimePhase(minutesOfDay: number): { id: TimePhaseId; labelAr: string } {
  const m = ((minutesOfDay % 1440) + 1440) % 1440;
  const hour = m / 60;
  if (hour >= 5 && hour < 11) return { id: 'morning', labelAr: 'الصباح' };
  if (hour >= 11 && hour < 15) return { id: 'noon', labelAr: 'الظهيرة' };
  if (hour >= 15 && hour < 17.75) return { id: 'afternoon', labelAr: 'العصر' };
  if (hour >= 17.75 && hour < 19.25) return { id: 'maghreb', labelAr: 'المغرب' };
  if (hour >= 19.25 && hour < 22) return { id: 'evening', labelAr: 'المساء' };
  return { id: 'night', labelAr: 'الليل' };
}

export function formatGameClock(minutesOfDay: number): string {
  const m = Math.floor(((minutesOfDay % 1440) + 1440) % 1440);
  const h24 = Math.floor(m / 60);
  const mins = m % 60;
  const hh = String(h24).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function getWeatherLabelAr(weather: WeatherId): string {
  switch (weather) {
    case 'clear':
      return 'مشمس وصافي';
    case 'dusty':
      return 'غبار وهواء';
    case 'cloudy':
      return 'غائم جزئياً';
    case 'rain':
      return 'أمطار موسمية';
  }
}

export function nextWeatherCycle(current: WeatherId, seed: number): WeatherId {
  const r = Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1;
  if (current === 'clear') return r < 0.45 ? 'dusty' : r < 0.8 ? 'cloudy' : 'clear';
  if (current === 'dusty') return r < 0.5 ? 'clear' : r < 0.85 ? 'cloudy' : 'rain';
  if (current === 'cloudy') return r < 0.45 ? 'rain' : 'clear';
  return r < 0.6 ? 'clear' : 'cloudy';
}

export function applyPurchase(
  money: number,
  cost: number,
  energy: number,
  thirst: number,
  mood: number,
  energyDelta: number,
  thirstDelta: number,
  moodDelta: number,
): { ok: boolean; money: number; energy: number; thirst: number; mood: number } {
  if (money < cost) {
    return { ok: false, money, energy, thirst, mood };
  }
  return {
    ok: true,
    money: Math.round(money - cost),
    energy: clamp(Math.round(energy + energyDelta), 0, 100),
    thirst: clamp(Math.round(thirst + thirstDelta), 0, 100),
    mood: clamp(Math.round(mood + moodDelta), 0, 100),
  };
}

export function advanceMissionProgress(
  missions: MissionState[],
  missionId: string,
  amount = 1,
): { missions: MissionState[]; completedNow: MissionState | null } {
  let completedNow: MissionState | null = null;
  const next = missions.map((m) => {
    if (m.id !== missionId || m.completed) return m;
    const progress = Math.min(m.target, m.progress + amount);
    const completed = progress >= m.target;
    const updated = { ...m, progress, completed };
    if (completed) completedNow = updated;
    return updated;
  });
  return { missions: next, completedNow };
}

export function createInitialMissions(): MissionState[] {
  return [
    {
      id: 'm_tea_deim',
      titleAr: 'فنجان شاي في الديم',
      descriptionAr: 'اتجه شمالاً عبر تقاطع باشدار إلى قعدة حاجة فاطمة في حي الديم واشرب شاي مقنن.',
      district: 'deim',
      reward: 3500,
      progress: 0,
      target: 1,
      completed: false,
      claimed: false,
    },
    {
      id: 'm_explore_three',
      titleAr: 'استكشاف الأحياء الثلاثة',
      descriptionAr: 'ازر الصحافة زلط، حي الديم، وحي الحلة الجديدة عبر شبكة الشوارع المتصلة.',
      district: 'bashdar',
      reward: 6000,
      progress: 1,
      target: 3,
      completed: false,
      claimed: false,
    },
    {
      id: 'm_football_hilla',
      titleAr: 'دافوري العصر بالحلة الجديدة',
      descriptionAr: 'امشِ ميدان كورة الحلة الجديدة وسجّل هدفاً في المرمى.',
      district: 'hilla',
      reward: 4500,
      progress: 0,
      target: 1,
      completed: false,
      claimed: false,
    },
    {
      id: 'm_help_shop',
      titleAr: 'مساعدة بقالة ود الخير',
      descriptionAr: 'مرّ على بقالة ود الخير في الصحافة زلط واشتغل وردية سريعة أو جيب طلب.',
      district: 'sahafa',
      reward: 5000,
      progress: 0,
      target: 1,
      completed: false,
      claimed: false,
    },
  ];
}

export function serializeSaveData(data: SaveDataV1): string {
  return JSON.stringify(data);
}

const VALID_WEATHERS: WeatherId[] = ['clear', 'dusty', 'cloudy', 'rain'];
const VALID_OUTFITS: OutfitId[] = ['casual', 'jalabiya', 'sport', 'market'];
const VALID_QUALITIES: QualityPreset[] = ['low', 'medium', 'high'];
const VALID_DISTRICTS: DistrictId[] = ['sahafa', 'bashdar', 'deim', 'hilla'];

export function parseSaveData(raw: string | null): SaveDataV1 | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SaveDataV1>;
    if (!parsed || parsed.version !== 1) return null;
    if (typeof parsed.playerX !== 'number' || typeof parsed.playerZ !== 'number') return null;
    if (typeof parsed.money !== 'number' || !Number.isFinite(parsed.money)) return null;
    return {
      version: 1,
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
      playerX: parsed.playerX,
      playerZ: parsed.playerZ,
      playerYaw: typeof parsed.playerYaw === 'number' ? parsed.playerYaw : 0,
      minutesOfDay: typeof parsed.minutesOfDay === 'number' ? parsed.minutesOfDay : 9 * 60 + 30,
      dayNumber: typeof parsed.dayNumber === 'number' ? Math.max(1, Math.round(parsed.dayNumber)) : 1,
      weather: VALID_WEATHERS.includes(parsed.weather as WeatherId) ? (parsed.weather as WeatherId) : 'clear',
      money: Math.max(0, Math.round(parsed.money)),
      energy: clamp(typeof parsed.energy === 'number' ? parsed.energy : 88, 0, 100),
      thirst: clamp(typeof parsed.thirst === 'number' ? parsed.thirst : 82, 0, 100),
      mood: clamp(typeof parsed.mood === 'number' ? parsed.mood : 85, 0, 100),
      outfit: VALID_OUTFITS.includes(parsed.outfit as OutfitId) ? (parsed.outfit as OutfitId) : 'casual',
      goalsScored: typeof parsed.goalsScored === 'number' ? Math.max(0, Math.round(parsed.goalsScored)) : 0,
      completedJobs: typeof parsed.completedJobs === 'number' ? Math.max(0, Math.round(parsed.completedJobs)) : 0,
      discoveredDistricts: Array.isArray(parsed.discoveredDistricts)
        ? parsed.discoveredDistricts.filter((d): d is DistrictId => VALID_DISTRICTS.includes(d))
        : ['sahafa'],
      missions: Array.isArray(parsed.missions) && parsed.missions.length > 0 ? parsed.missions : createInitialMissions(),
      quality: VALID_QUALITIES.includes(parsed.quality as QualityPreset) ? (parsed.quality as QualityPreset) : 'high',
    };
  } catch {
    return null;
  }
}
