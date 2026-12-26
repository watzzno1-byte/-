import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILDINGS,
  LANDMARKS,
  PLAYER_SPAWN,
  getDistrictAt,
  getSurfaceAt,
  isRoadNetworkConnected,
  resolveWorldCollisions,
} from './geography';
import {
  advanceMissionProgress,
  applyPurchase,
  createInitialMissions,
  formatGameClock,
  getTimePhase,
  parseSaveData,
  serializeSaveData,
} from './economy';

test('road network connects Al-Sahafa Zalat, Bashdar, Al-Deim, and Al-Hilla Al-Jadida', () => {
  assert.equal(isRoadNetworkConnected(), true);
});

test('district lookup accurately classifies all three neighborhoods and Bashdar', () => {
  assert.equal(getDistrictAt(10, 88).id, 'sahafa');
  assert.equal(getDistrictAt(0, -4).id, 'bashdar');
  assert.equal(getDistrictAt(48, -74).id, 'deim');
  assert.equal(getDistrictAt(-80, -40).id, 'hilla');
});

test('player spawn sits on an open clear lane without building collision', () => {
  const res = resolveWorldCollisions(PLAYER_SPAWN.x, PLAYER_SPAWN.z, 0.55);
  assert.equal(res.collided, false);
  assert.equal(res.x, PLAYER_SPAWN.x);
  assert.equal(res.z, PLAYER_SPAWN.z);
});

test('collision resolution pushes actors outside solid buildings', () => {
  const home = BUILDINGS.find((b) => b.id === 'b_home');
  assert.ok(home);
  const res = resolveWorldCollisions(home.x, home.z, 0.5);
  assert.equal(res.collided, true);
  assert.ok(Math.hypot(res.x - home.x, res.z - home.z) >= Math.min(home.width, home.depth) * 0.5);
});

test('asphalt detection matches main Al-Sahafa Zalat spine', () => {
  assert.equal(getSurfaceAt(0, 80), 'asphalt');
  assert.equal(getSurfaceAt(-90, -30), 'dirt');
});

test('key verified landmarks exist across the world', () => {
  const mosque = LANDMARKS.find((l) => l.id === 'lm_mosque_imam_malik');
  const bashdar = LANDMARKS.find((l) => l.id === 'lm_bashdar');
  assert.equal(mosque?.verification, 'verified');
  assert.equal(bashdar?.verification, 'verified');
});

test('time phases and clock formatter handle full 24h cycle', () => {
  assert.equal(getTimePhase(8 * 60).id, 'morning');
  assert.equal(getTimePhase(13 * 60).id, 'noon');
  assert.equal(getTimePhase(16 * 60).id, 'afternoon');
  assert.equal(getTimePhase(18.5 * 60).id, 'maghreb');
  assert.equal(getTimePhase(20.5 * 60).id, 'evening');
  assert.equal(getTimePhase(2 * 60).id, 'night');
  assert.equal(formatGameClock(9 * 60 + 5), '09:05');
});

test('economy purchase enforces funds and clamps vitality stats', () => {
  const failed = applyPurchase(500, 1000, 50, 50, 50, 20, 20, 10);
  assert.equal(failed.ok, false);
  assert.equal(failed.money, 500);

  const ok = applyPurchase(5000, 1500, 90, 95, 85, 25, 30, 10);
  assert.equal(ok.ok, true);
  assert.equal(ok.money, 3500);
  assert.equal(ok.energy, 100);
  assert.equal(ok.thirst, 100);
  assert.equal(ok.mood, 95);
});

test('mission progress completes at target threshold', () => {
  const initial = createInitialMissions();
  const res = advanceMissionProgress(initial, 'm_tea_deim', 1);
  assert.ok(res.completedNow);
  assert.equal(res.completedNow.id, 'm_tea_deim');
  assert.equal(res.missions.find((m) => m.id === 'm_tea_deim')?.completed, true);
});

test('save serialization round-trips safely and rejects malformed payloads', () => {
  const sample = {
    version: 1 as const,
    savedAt: 1700000000000,
    playerX: 14,
    playerZ: -38,
    playerYaw: 1.2,
    minutesOfDay: 16 * 60 + 15,
    dayNumber: 2,
    weather: 'dusty' as const,
    money: 12500,
    energy: 78,
    thirst: 65,
    mood: 90,
    outfit: 'jalabiya' as const,
    goalsScored: 3,
    completedJobs: 1,
    discoveredDistricts: ['sahafa' as const, 'bashdar' as const, 'deim' as const],
    missions: createInitialMissions(),
    quality: 'medium' as const,
  };
  const parsed = parseSaveData(serializeSaveData(sample));
  assert.ok(parsed);
  assert.equal(parsed.money, 12500);
  assert.equal(parsed.weather, 'dusty');
  assert.equal(parsed.outfit, 'jalabiya');
  assert.equal(parseSaveData('{bad json'), null);
  assert.equal(parseSaveData(JSON.stringify({ version: 99 })), null);
});
