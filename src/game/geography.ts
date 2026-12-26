import type {
  BuildingFootprint,
  DistrictDef,
  DistrictId,
  LandmarkDef,
  PropSpot,
  RoadNode,
  RoadSegment,
} from './types';

/**
 * Geographic layout of south-central Khartoum (compressed playable scale: 360m x 360m).
 *
 * Verified spatial relationships (via OpenStreetMap / Khartoum urban references):
 * - شارع الصحافة زلط runs North-South (-Z to +Z), linking Al-Sahafa South through
 *   Bashdar Junction (باشدار) up toward Al-Deim (الديوم الشرقية) & Central Khartoum.
 * - حي الديم sits directly North / North-East of Al-Sahafa across Bashdar Junction.
 * - حي الحلة الجديدة sits West / North-West, interconnected with Al-Gooz & Al-Sajana
 *   west of the Al-Sahafa Zalat spine.
 * - مسجد الإمام مالك is a verified landmark in Al-Sahafa Center.
 *
 * Approximate / stylized elements:
 * - Distances are compressed (~1:8 scale) for engaging open-world traversal.
 * - Secondary internal block lanes and individual house footprints are procedurally
 *   curated in authentic Sudanese neighborhood proportions (not surveyed parcel-by-parcel).
 */

export const WORLD_HALF = 165;
export const WORLD_BOUNDS = {
  minX: -WORLD_HALF,
  maxX: WORLD_HALF,
  minZ: -WORLD_HALF,
  maxZ: WORLD_HALF,
};

export const PLAYER_SPAWN = { x: 10, z: 88, yaw: 0 };

export const DISTRICTS: Record<DistrictId, DistrictDef> = {
  sahafa: {
    id: 'sahafa',
    nameAr: 'حي الصحافة — الصحافة زلط',
    shortNameAr: 'الصحافة زلط',
    subtitleAr: 'مربعات سكنية ومحلات تجارية ومسجد الإمام مالك على المحور الرئيسي',
    color: '#d4a359',
    accentHex: '#c88d3e',
    verificationNote: 'المحور الرئيسي (الصحافة زلط) وشارع محمد نجيب ومسجد الإمام مالك موثّقة جغرافياً؛ تفاصيل المباني الداخلية تقريبية.',
    bounds: { minX: -145, maxX: 145, minZ: 18, maxZ: 158 },
    center: { x: 0, z: 86 },
    spawn: { x: 10, z: 88, yaw: 0 },
  },
  bashdar: {
    id: 'bashdar',
    nameAr: 'تقاطع ومحطة باشدار',
    shortNameAr: 'تقاطع باشدار',
    subtitleAr: 'عقدة المواصلات الرابطة بين الصحافة والديم والحلة الجديدة',
    color: '#c96f4b',
    accentHex: '#b85c3a',
    verificationNote: 'موقع باشدار كعقدة ربط بين الصحافة والديوم الشرقية موثّق؛ توزيع المواقف والمحلات تقريبي.',
    bounds: { minX: -28, maxX: 30, minZ: -26, maxZ: 18 },
    center: { x: 0, z: -4 },
    spawn: { x: 12, z: 6, yaw: 0 },
  },
  deim: {
    id: 'deim',
    nameAr: 'حي الديم — الديوم الشرقية',
    shortNameAr: 'حي الديم',
    subtitleAr: 'أزقة عريقة، سوق شعبي، قعدات ست الشاي، وبيوت بالطوب الأحمر',
    color: '#b85d43',
    accentHex: '#9f4b34',
    verificationNote: 'اتجاه الديم شمال وشمال شرق الصحافة موثّق؛ الأزقة الداخلية والبيوت تقريبية وفق النمط الشعبي.',
    bounds: { minX: -28, maxX: 145, minZ: -152, maxZ: -26 },
    center: { x: 56, z: -86 },
    spawn: { x: 42, z: -74, yaw: Math.PI / 2 },
  },
  hilla: {
    id: 'hilla',
    nameAr: 'حي الحلة الجديدة',
    shortNameAr: 'الحلة الجديدة',
    subtitleAr: 'حيشان شعبية، مغالق وورش، فرن، وميدان كرة قدم شعبي',
    color: '#5c8d67',
    accentHex: '#4b7a56',
    verificationNote: 'وقوع الحلة الجديدة غرب الديم وجوار القوز والسجانة موثّق؛ الشوارع الداخلية والملاعب تقريبية.',
    bounds: { minX: -148, maxX: -28, minZ: -148, maxZ: 18 },
    center: { x: -84, z: -60 },
    spawn: { x: -64, z: -40, yaw: -Math.PI / 2 },
  },
};

export const DISTRICT_LIST: DistrictDef[] = [
  DISTRICTS.sahafa,
  DISTRICTS.bashdar,
  DISTRICTS.deim,
  DISTRICTS.hilla,
];

// Connected road network graph (nodes + segments)
export const ROAD_NODES: RoadNode[] = [
  // Main Al-Sahafa Zalat spine (South +Z -> North -Z)
  { id: 'zalat_s', x: 0, z: 140, label: 'طريق السوق المحلي', district: 'sahafa', isJunction: true, verification: 'verified' },
  { id: 'zalat_home', x: 0, z: 92, label: 'الصحافة زلط (الحي)', district: 'sahafa', isJunction: true, verification: 'verified' },
  { id: 'zalat_mid', x: 0, z: 44, label: 'ميدان مسجد الإمام مالك', district: 'sahafa', isJunction: true, verification: 'verified' },
  { id: 'bashdar', x: 0, z: -4, label: 'تقاطع باشدار', district: 'bashdar', isJunction: true, verification: 'verified' },
  { id: 'deim_main_s', x: 0, z: -56, label: 'شارع الحرية — الديم', district: 'deim', isJunction: true, verification: 'verified' },
  { id: 'deim_main_n', x: 0, z: -116, label: 'شمال الديم', district: 'deim', isJunction: true, verification: 'approximate' },

  // East parallel road: Mohammed Najeeb St (Al-Sahafa East -> Deim East)
  { id: 'najeeb_s', x: 64, z: 140, district: 'sahafa', isJunction: true, verification: 'approximate' },
  { id: 'najeeb_home', x: 64, z: 92, district: 'sahafa', isJunction: true, verification: 'approximate' },
  { id: 'najeeb_mid', x: 64, z: 44, district: 'sahafa', isJunction: true, verification: 'approximate' },
  { id: 'deim_east_c', x: 64, z: -4, label: 'مدخل الديوم الشرقية', district: 'bashdar', isJunction: true, verification: 'approximate' },
  { id: 'deim_souq', x: 64, z: -56, label: 'سوق الديم الشعبي', district: 'deim', isJunction: true, verification: 'approximate' },
  { id: 'deim_north_e', x: 64, z: -116, label: 'ميدان الديم الشمالي', district: 'deim', isJunction: true, verification: 'approximate' },
  { id: 'africa_mid', x: 112, z: 44, label: 'شارع محمد نجيب / الشرق', district: 'sahafa', isJunction: true, verification: 'approximate' },
  { id: 'africa_n', x: 112, z: -56, district: 'deim', isJunction: true, verification: 'approximate' },

  // West corridor: Al-Sahafa West <-> Sajana <-> Al-Hilla Al-Jadida
  { id: 'sahafa_w_home', x: -64, z: 92, district: 'sahafa', isJunction: true, verification: 'approximate' },
  { id: 'sahafa_w_mid', x: -64, z: 44, district: 'sahafa', isJunction: true, verification: 'approximate' },
  { id: 'sajana_junc', x: -64, z: -4, label: 'تقاطع السجانة / المغالق', district: 'hilla', isJunction: true, verification: 'approximate' },
  { id: 'hilla_center', x: -64, z: -56, label: 'وسط الحلة الجديدة', district: 'hilla', isJunction: true, verification: 'approximate' },
  { id: 'hilla_north', x: -64, z: -116, label: 'شمال الحلة الجديدة', district: 'hilla', isJunction: true, verification: 'approximate' },
  { id: 'ghaba_s', x: -116, z: -4, label: 'طريق الغابة / الرميلة', district: 'hilla', isJunction: true, verification: 'approximate' },
  { id: 'ghaba_n', x: -116, z: -56, district: 'hilla', isJunction: true, verification: 'approximate' },
  { id: 'hilla_nw', x: -116, z: -116, district: 'hilla', isJunction: true, verification: 'approximate' },
];

export const ROAD_SEGMENTS: RoadSegment[] = [
  // Primary spine: Al-Sahafa Zalat Street (paved with median)
  { id: 'zalat_1', name: 'شارع الصحافة زلط', from: 'zalat_s', to: 'zalat_home', width: 14, surface: 'asphalt', district: 'sahafa', verification: 'verified', twoWay: true, hasTraffic: true, hasMedian: true, hasSidewalk: true },
  { id: 'zalat_2', name: 'شارع الصحافة زلط', from: 'zalat_home', to: 'zalat_mid', width: 14, surface: 'asphalt', district: 'sahafa', verification: 'verified', twoWay: true, hasTraffic: true, hasMedian: true, hasSidewalk: true },
  { id: 'zalat_3', name: 'شارع الصحافة زلط', from: 'zalat_mid', to: 'bashdar', width: 14, surface: 'asphalt', district: 'bashdar', verification: 'verified', twoWay: true, hasTraffic: true, hasMedian: true, hasSidewalk: true },
  { id: 'hurriya_1', name: 'شارع الحرية', from: 'bashdar', to: 'deim_main_s', width: 13, surface: 'asphalt', district: 'deim', verification: 'verified', twoWay: true, hasTraffic: true, hasMedian: true, hasSidewalk: true },
  { id: 'hurriya_2', name: 'شارع الحرية', from: 'deim_main_s', to: 'deim_main_n', width: 13, surface: 'asphalt', district: 'deim', verification: 'verified', twoWay: true, hasTraffic: true, hasSidewalk: true },

  // Cross-corridor at Bashdar (East-West arterial)
  { id: 'bashdar_e', name: 'شارع 41 — الديوم الشرقية', from: 'bashdar', to: 'deim_east_c', width: 11, surface: 'asphalt', district: 'bashdar', verification: 'approximate', twoWay: true, hasTraffic: true, hasSidewalk: true },
  { id: 'bashdar_w', name: 'شارع السجانة — الحلة الجديدة', from: 'bashdar', to: 'sajana_junc', width: 11, surface: 'asphalt', district: 'hilla', verification: 'approximate', twoWay: true, hasTraffic: true, hasSidewalk: true },
  { id: 'hilla_west_ext', name: 'شارع القوز — الغابة', from: 'sajana_junc', to: 'ghaba_s', width: 10, surface: 'asphalt', district: 'hilla', verification: 'approximate', twoWay: true, hasTraffic: true, hasSidewalk: true },

  // Al-Sahafa internal cross streets
  { id: 'sah_s_e', name: 'الشارع الجنوبي — الصحافة', from: 'zalat_s', to: 'najeeb_s', width: 9, surface: 'asphalt', district: 'sahafa', verification: 'approximate', twoWay: true, hasTraffic: false, hasSidewalk: true },
  { id: 'sah_home_e', name: 'شارع منزل الأسرة', from: 'zalat_home', to: 'najeeb_home', width: 8.5, surface: 'dirt', district: 'sahafa', verification: 'approximate', twoWay: true, hasTraffic: false },
  { id: 'sah_home_w', name: 'شارع الصحافة غرب', from: 'zalat_home', to: 'sahafa_w_home', width: 8.5, surface: 'dirt', district: 'sahafa', verification: 'approximate', twoWay: true, hasTraffic: false },
  { id: 'sah_mid_e', name: 'شارع المسجد', from: 'zalat_mid', to: 'najeeb_mid', width: 10, surface: 'asphalt', district: 'sahafa', verification: 'approximate', twoWay: true, hasTraffic: true, hasSidewalk: true },
  { id: 'sah_mid_w', name: 'شارع الصحافة غرب الرئيسي', from: 'zalat_mid', to: 'sahafa_w_mid', width: 10, surface: 'asphalt', district: 'sahafa', verification: 'approximate', twoWay: true, hasTraffic: true, hasSidewalk: true },
  { id: 'sah_east_ext', name: 'مدخل شارع محمد نجيب', from: 'najeeb_mid', to: 'africa_mid', width: 10, surface: 'asphalt', district: 'sahafa', verification: 'approximate', twoWay: true, hasTraffic: true },

  // North-South east parallel (Mohammed Najeeb / Deim)
  { id: 'naj_1', name: 'شارع محمد نجيب', from: 'najeeb_s', to: 'najeeb_home', width: 10, surface: 'asphalt', district: 'sahafa', verification: 'verified', twoWay: true, hasTraffic: true, hasSidewalk: true },
  { id: 'naj_2', name: 'شارع محمد نجيب', from: 'najeeb_home', to: 'najeeb_mid', width: 10, surface: 'asphalt', district: 'sahafa', verification: 'verified', twoWay: true, hasTraffic: true, hasSidewalk: true },
  { id: 'naj_3', name: 'طريق الديوم الشرقية', from: 'najeeb_mid', to: 'deim_east_c', width: 10, surface: 'asphalt', district: 'deim', verification: 'approximate', twoWay: true, hasTraffic: true, hasSidewalk: true },
  { id: 'deim_e_1', name: 'شارع سوق الديم', from: 'deim_east_c', to: 'deim_souq', width: 9.5, surface: 'asphalt', district: 'deim', verification: 'approximate', twoWay: true, hasTraffic: true, hasSidewalk: true },
  { id: 'deim_e_2', name: 'شارع الديم الداخلي', from: 'deim_souq', to: 'deim_north_e', width: 8.5, surface: 'dirt', district: 'deim', verification: 'approximate', twoWay: true, hasTraffic: false },
  { id: 'deim_far_e', name: 'امتداد شرق الديم', from: 'africa_mid', to: 'africa_n', width: 9.5, surface: 'asphalt', district: 'deim', verification: 'approximate', twoWay: true, hasTraffic: true },

  // Deim East-West internal streets
  { id: 'deim_c_1', name: 'شارع سوق الديم الشعبي', from: 'deim_main_s', to: 'deim_souq', width: 10, surface: 'asphalt', district: 'deim', verification: 'approximate', twoWay: true, hasTraffic: true, hasSidewalk: true },
  { id: 'deim_c_2', name: 'شارع الديم الشرقي', from: 'deim_souq', to: 'africa_n', width: 9, surface: 'dirt', district: 'deim', verification: 'approximate', twoWay: true, hasTraffic: false },
  { id: 'deim_n_1', name: 'شارع شمال الديم', from: 'deim_main_n', to: 'deim_north_e', width: 8.5, surface: 'dirt', district: 'deim', verification: 'approximate', twoWay: true, hasTraffic: false },

  // Hilla Al-Jadida / Sajana North-South & East-West network
  { id: 'sah_w_1', name: 'شارع غرب الصحافة', from: 'sahafa_w_home', to: 'sahafa_w_mid', width: 8.5, surface: 'dirt', district: 'sahafa', verification: 'approximate', twoWay: true, hasTraffic: false },
  { id: 'sah_w_2', name: 'رابط السجانة', from: 'sahafa_w_mid', to: 'sajana_junc', width: 10, surface: 'asphalt', district: 'hilla', verification: 'approximate', twoWay: true, hasTraffic: true },
  { id: 'hilla_ns_1', name: 'شارع الحلة الجديدة الرئيسي', from: 'sajana_junc', to: 'hilla_center', width: 10, surface: 'asphalt', district: 'hilla', verification: 'approximate', twoWay: true, hasTraffic: true, hasSidewalk: true },
  { id: 'hilla_ns_2', name: 'شارع الميدان الشعبي', from: 'hilla_center', to: 'hilla_north', width: 8.5, surface: 'dirt', district: 'hilla', verification: 'approximate', twoWay: true, hasTraffic: false },
  { id: 'hilla_ew_1', name: 'رابط الديم — الحلة الجديدة', from: 'deim_main_s', to: 'hilla_center', width: 10, surface: 'asphalt', district: 'hilla', verification: 'approximate', twoWay: true, hasTraffic: true, hasSidewalk: true },
  { id: 'hilla_ew_2', name: 'زقاق الفرن والمدرسة', from: 'hilla_center', to: 'ghaba_n', width: 8.5, surface: 'dirt', district: 'hilla', verification: 'approximate', twoWay: true, hasTraffic: false },
  { id: 'hilla_ew_n', name: 'الشارع الشمالي — الحلة الجديدة', from: 'deim_main_n', to: 'hilla_north', width: 8.5, surface: 'dirt', district: 'hilla', verification: 'approximate', twoWay: true, hasTraffic: false },
  { id: 'hilla_ew_nw', name: 'أطراف القوز والرميلة', from: 'hilla_north', to: 'hilla_nw', width: 8, surface: 'dirt', district: 'hilla', verification: 'approximate', twoWay: true, hasTraffic: false },
  { id: 'ghaba_1', name: 'امتداد شارع الغابة', from: 'ghaba_s', to: 'ghaba_n', width: 9.5, surface: 'asphalt', district: 'hilla', verification: 'approximate', twoWay: true, hasTraffic: true },
  { id: 'ghaba_2', name: 'طريق الرميلة', from: 'ghaba_n', to: 'hilla_nw', width: 8.5, surface: 'dirt', district: 'hilla', verification: 'approximate', twoWay: true, hasTraffic: false },
];

export const LANDMARKS: LandmarkDef[] = [
  {
    id: 'lm_home',
    nameAr: 'منزل الأسرة (الصحافة زلط)',
    district: 'sahafa',
    kind: 'home',
    x: 18,
    z: 80,
    descriptionAr: 'نقطة البداية: بيت شعبي سوداني بحوش داخلي وظل شجرة نيم.',
    verification: 'approximate',
  },
  {
    id: 'lm_mosque_imam_malik',
    nameAr: 'مسجد الإمام مالك',
    district: 'sahafa',
    kind: 'mosque',
    x: -22,
    z: 30,
    descriptionAr: 'معلم معروف في وسط الصحافة، يمتاز بمئذنته البيضاء وقبته الهادئة.',
    verification: 'verified',
  },
  {
    id: 'lm_sahafa_grocery',
    nameAr: 'بقالة ود الخير',
    district: 'sahafa',
    kind: 'market',
    x: 20,
    z: 62,
    descriptionAr: 'بقالة الحي الأساسية للتموين والعيش والبارد.',
    verification: 'approximate',
  },
  {
    id: 'lm_bashdar',
    nameAr: 'تقاطع وموقف باشدار',
    district: 'bashdar',
    kind: 'junction',
    x: 0,
    z: -4,
    descriptionAr: 'تقاطع حيوي يربط الصحافة زلط بالديم والحلة الجديدة ومواقف المواصلات.',
    verification: 'verified',
  },
  {
    id: 'lm_deim_tea',
    nameAr: 'قعدة ست الشاي — الديم',
    district: 'deim',
    kind: 'tea',
    x: 20,
    z: -44,
    descriptionAr: 'شاي مقنن، قهوة جبنة، ولمة شباب وأهل الحي وقت العصر والمساء.',
    verification: 'approximate',
  },
  {
    id: 'lm_deim_souq',
    nameAr: 'سوق الديم الشعبي',
    district: 'deim',
    kind: 'market',
    x: 48,
    z: -74,
    descriptionAr: 'دكاكين خضار وفواكه وتوابل وباعة متجولون في قلب الديوم الشرقية.',
    verification: 'approximate',
  },
  {
    id: 'lm_deim_mosque',
    nameAr: 'مسجد الديم العتيق',
    district: 'deim',
    kind: 'mosque',
    x: 84,
    z: -98,
    descriptionAr: 'مسجد شعبي وسط المربعات القديمة بالديوم الشرقية.',
    verification: 'approximate',
  },
  {
    id: 'lm_hilla_pitch',
    nameAr: 'ميدان كورة الحلة الجديدة',
    district: 'hilla',
    kind: 'pitch',
    x: -90,
    z: -30,
    descriptionAr: 'ملعب ترابي شعبي تتجمع فيه شباب الحلة الجديدة للعب العصر.',
    verification: 'approximate',
  },
  {
    id: 'lm_hilla_workshop',
    nameAr: 'ورشة ومغلق السجانة',
    district: 'hilla',
    kind: 'workshop',
    x: -44,
    z: -18,
    descriptionAr: 'مغالق مواد بناء وورش ميكانيكا على رابط السجانة والحلة الجديدة.',
    verification: 'approximate',
  },
  {
    id: 'lm_hilla_clinic',
    nameAr: 'المركز الصحي والمدرسة',
    district: 'hilla',
    kind: 'clinic',
    x: -92,
    z: -86,
    descriptionAr: 'خدمات صحية وتعليمية لحي الحلة الجديدة والقوز.',
    verification: 'approximate',
  },
];

// Carefully positioned buildings respecting road corridors (zero overlap with roads!)
export const BUILDINGS: BuildingFootprint[] = [
  // ---- AL-SAHAFA (East of Zalat, South Block: x 14..52, z 102..130) ----
  { id: 'b_sah_se1', kind: 'house_traditional', district: 'sahafa', x: 24, z: 112, width: 15, depth: 14, height: 4.4, floors: 1, rotY: -Math.PI / 2, colorVariant: 0, hasHosh: true, hasWaterTank: true, hasLaundry: true, verification: 'approximate', collidable: true },
  { id: 'b_sah_se2', kind: 'house_modern', district: 'sahafa', x: 42, z: 114, width: 14, depth: 14, height: 7.4, floors: 2, rotY: Math.PI, colorVariant: 2, hasWaterTank: true, verification: 'approximate', collidable: true },
  { id: 'b_sah_se3', kind: 'shop_vegetables', district: 'sahafa', x: 20, z: 128, width: 10, depth: 8, height: 4.0, floors: 1, rotY: -Math.PI / 2, colorVariant: 1, hasAwning: true, awningColor: '#2d7a47', signText: 'خضار وفواكه البركة', verification: 'approximate', collidable: true },
  { id: 'b_sah_se4', kind: 'bakery', district: 'sahafa', x: 42, z: 128, width: 12, depth: 8, height: 4.2, floors: 1, rotY: 0, colorVariant: 3, hasAwning: true, awningColor: '#b85c2d', signText: 'مخبز الصحافة الآلي', verification: 'approximate', collidable: true },

  // ---- AL-SAHAFA (Player Home Block: x 14..52, z 56..82) ----
  { id: 'b_home', name: 'منزل الأسرة', kind: 'house_traditional', district: 'sahafa', x: 25, z: 76, width: 16, depth: 13, height: 4.5, floors: 1, rotY: -Math.PI / 2, colorVariant: 1, hasHosh: true, hasWaterTank: true, hasLaundry: true, verification: 'approximate', collidable: true },
  { id: 'b_sah_grocery', name: 'بقالة ود الخير', kind: 'shop_grocery', district: 'sahafa', x: 20, z: 60, width: 11, depth: 9, height: 4.1, floors: 1, rotY: -Math.PI / 2, colorVariant: 0, hasAwning: true, awningColor: '#1f6e8c', signText: 'بقالة ود الخير', verification: 'approximate', collidable: true },
  { id: 'b_sah_m1', kind: 'house_modern', district: 'sahafa', x: 44, z: 74, width: 14, depth: 14, height: 7.2, floors: 2, rotY: Math.PI / 2, colorVariant: 3, hasWaterTank: true, verification: 'approximate', collidable: true },
  { id: 'b_sah_m2', kind: 'house_brick', district: 'sahafa', x: 44, z: 58, width: 13, depth: 10, height: 4.3, floors: 1, rotY: Math.PI / 2, colorVariant: 2, hasHosh: true, verification: 'approximate', collidable: true },

  // ---- AL-SAHAFA (East of Mohammed Najeeb: x 78..108, z 56..132) ----
  { id: 'b_naj_1', kind: 'house_modern', district: 'sahafa', x: 86, z: 116, width: 15, depth: 16, height: 7.8, floors: 2, rotY: -Math.PI / 2, colorVariant: 0, hasWaterTank: true, verification: 'approximate', collidable: true },
  { id: 'b_naj_2', kind: 'house_traditional', district: 'sahafa', x: 86, z: 74, width: 16, depth: 15, height: 4.4, floors: 1, rotY: -Math.PI / 2, colorVariant: 2, hasHosh: true, hasLaundry: true, verification: 'approximate', collidable: true },
  { id: 'b_naj_3', kind: 'school', district: 'sahafa', x: 90, z: 18, width: 22, depth: 14, height: 7.0, floors: 2, rotY: Math.PI, colorVariant: 1, signText: 'مدرسة الصحافة الأساسية', verification: 'approximate', collidable: true },

  // ---- AL-SAHAFA (West of Zalat: x -52..-14, z 56..130) ----
  { id: 'b_sah_w1', kind: 'house_traditional', district: 'sahafa', x: -24, z: 114, width: 16, depth: 14, height: 4.3, floors: 1, rotY: Math.PI / 2, colorVariant: 2, hasHosh: true, hasWaterTank: true, verification: 'approximate', collidable: true },
  { id: 'b_sah_w2', kind: 'shop_grocery', district: 'sahafa', x: -20, z: 74, width: 10, depth: 9, height: 4.0, floors: 1, rotY: Math.PI / 2, colorVariant: 3, hasAwning: true, awningColor: '#a8422d', signText: 'تموينات النيل', verification: 'approximate', collidable: true },
  { id: 'b_sah_w3', kind: 'house_modern', district: 'sahafa', x: -44, z: 114, width: 14, depth: 13, height: 7.0, floors: 2, rotY: Math.PI, colorVariant: 1, hasWaterTank: true, verification: 'approximate', collidable: true },
  { id: 'b_sah_w4', kind: 'house_brick', district: 'sahafa', x: -44, z: 72, width: 14, depth: 14, height: 4.5, floors: 1, rotY: Math.PI / 2, colorVariant: 0, hasHosh: true, hasLaundry: true, verification: 'approximate', collidable: true },
  { id: 'b_sah_w5', kind: 'hardware', district: 'sahafa', x: -22, z: 58, width: 12, depth: 8, height: 4.4, floors: 1, rotY: Math.PI / 2, colorVariant: 2, hasAwning: true, awningColor: '#5b564e', signText: 'مغلق الأمل لمواد البناء', verification: 'approximate', collidable: true },

  // ---- AL-SAHAFA CENTER (Near Imam Malik Mosque & Bashdar South: z 10..34) ----
  { id: 'b_mosque_malik', name: 'مسجد الإمام مالك', kind: 'mosque', district: 'sahafa', x: -26, z: 24, width: 18, depth: 16, height: 7.2, floors: 1, rotY: Math.PI / 2, colorVariant: 0, signText: 'مسجد الإمام مالك', verification: 'verified', collidable: true },
  { id: 'b_bash_se1', kind: 'tea_stall', district: 'sahafa', x: 20, z: 24, width: 10, depth: 8, height: 3.6, floors: 1, rotY: -Math.PI / 2, colorVariant: 1, hasAwning: true, awningColor: '#c97a2b', signText: 'جبنة وشاي أم أحمد', verification: 'approximate', collidable: true },
  { id: 'b_bash_se2', kind: 'bus_shelter', district: 'bashdar', x: 16, z: 10, width: 8, depth: 3.5, height: 3.0, floors: 1, rotY: -Math.PI / 2, colorVariant: 0, signText: 'موقف باشدار', verification: 'verified', collidable: false },
  { id: 'b_bash_se3', kind: 'market_hall', district: 'sahafa', x: 42, z: 22, width: 16, depth: 12, height: 5.0, floors: 1, rotY: Math.PI, colorVariant: 3, hasAwning: true, awningColor: '#2c6b82', signText: 'محلات الصحافة شرق', verification: 'approximate', collidable: true },
  { id: 'b_bash_w_ext', kind: 'workshop', district: 'hilla', x: -46, z: 22, width: 12, depth: 10, height: 4.4, floors: 1, rotY: 0, colorVariant: 2, hasAwning: true, awningColor: '#8c3d2b', signText: 'ورشة النجم للكهرباء', verification: 'approximate', collidable: true },

  // ---- AL-DEIM (East of Hurriya, z -46..-16, x 14..54) ----
  { id: 'b_deim_tea', name: 'قعدة ست الشاي — الديم', kind: 'tea_stall', district: 'deim', x: 20, z: -36, width: 10, depth: 8, height: 3.5, floors: 1, rotY: -Math.PI / 2, colorVariant: 2, hasAwning: true, awningColor: '#d17b2a', signText: 'ست الشاي — حاجة فاطمة', verification: 'approximate', collidable: true },
  { id: 'b_deim_s1', kind: 'house_brick', district: 'deim', x: 42, z: -22, width: 14, depth: 12, height: 4.4, floors: 1, rotY: 0, colorVariant: 1, hasHosh: true, hasWaterTank: true, verification: 'approximate', collidable: true },
  { id: 'b_deim_s2', kind: 'shop_grocery', district: 'deim', x: 20, z: -20, width: 10, depth: 8, height: 4.2, floors: 1, rotY: -Math.PI / 2, colorVariant: 0, hasAwning: true, awningColor: '#2a7562', signText: 'دكان الديم الكبير', verification: 'approximate', collidable: true },
  { id: 'b_deim_s3', kind: 'house_traditional', district: 'deim', x: 42, z: -40, width: 13, depth: 11, height: 4.2, floors: 1, rotY: Math.PI, colorVariant: 3, hasHosh: true, hasLaundry: true, verification: 'approximate', collidable: true },

  // ---- AL-DEIM SOUQ & NORTH (z -106..-66, x 14..102) ----
  { id: 'b_deim_souq1', name: 'سوق الديم الشعبي', kind: 'market_hall', district: 'deim', x: 34, z: -76, width: 20, depth: 12, height: 5.2, floors: 1, rotY: 0, colorVariant: 1, hasAwning: true, awningColor: '#b34b2f', signText: 'سوق الديم الشعبي', verification: 'approximate', collidable: true },
  { id: 'b_deim_souq2', kind: 'shop_vegetables', district: 'deim', x: 46, z: -96, width: 14, depth: 10, height: 4.0, floors: 1, rotY: Math.PI, colorVariant: 0, hasAwning: true, awningColor: '#37824b', signText: 'خضار وتوابل الديوم', verification: 'approximate', collidable: true },
  { id: 'b_deim_n1', kind: 'house_modern', district: 'deim', x: 20, z: -98, width: 13, depth: 12, height: 7.4, floors: 2, rotY: -Math.PI / 2, colorVariant: 2, hasWaterTank: true, verification: 'approximate', collidable: true },
  { id: 'b_deim_e1', kind: 'house_brick', district: 'deim', x: 86, z: -30, width: 15, depth: 13, height: 4.5, floors: 1, rotY: -Math.PI / 2, colorVariant: 1, hasHosh: true, hasLaundry: true, verification: 'approximate', collidable: true },
  { id: 'b_deim_e2', kind: 'bakery', district: 'deim', x: 84, z: -72, width: 12, depth: 9, height: 4.2, floors: 1, rotY: -Math.PI / 2, colorVariant: 0, hasAwning: true, awningColor: '#c46c2b', signText: 'فرن الديوم الشعبية', verification: 'approximate', collidable: true },
  { id: 'b_deim_mosque', name: 'مسجد الديم العتيق', kind: 'mosque', district: 'deim', x: 88, z: -98, width: 17, depth: 15, height: 7.0, floors: 1, rotY: -Math.PI / 2, colorVariant: 1, signText: 'مسجد الديم العتيق', verification: 'approximate', collidable: true },
  { id: 'b_deim_ne1', kind: 'house_traditional', district: 'deim', x: 34, z: -134, width: 16, depth: 14, height: 4.3, floors: 1, rotY: 0, colorVariant: 3, hasHosh: true, hasWaterTank: true, verification: 'approximate', collidable: true },
  { id: 'b_deim_ne2', kind: 'house_brick', district: 'deim', x: 86, z: -134, width: 15, depth: 13, height: 4.5, floors: 1, rotY: Math.PI, colorVariant: 2, hasHosh: true, verification: 'approximate', collidable: true },

  // ---- AL-HILLA AL-JADIDA / SAJANA (West of Zalat/Hurriya, x -138..-14, z -134..-14) ----
  { id: 'b_hilla_work1', name: 'ورشة ومغلق السجانة', kind: 'hardware', district: 'hilla', x: -34, z: -24, width: 15, depth: 11, height: 4.6, floors: 1, rotY: 0, colorVariant: 2, hasAwning: true, awningColor: '#4f5a61', signText: 'مغالق السجانة للأخشاب', verification: 'approximate', collidable: true },
  { id: 'b_hilla_work2', kind: 'workshop', district: 'hilla', x: -36, z: -40, width: 13, depth: 10, height: 4.2, floors: 1, rotY: Math.PI, colorVariant: 0, hasAwning: true, awningColor: '#9c4028', signText: 'ميكانيكا وكهرباء الأمجاد', verification: 'approximate', collidable: true },
  { id: 'b_hilla_g1', kind: 'shop_grocery', district: 'hilla', x: -24, z: -76, width: 11, depth: 9, height: 4.0, floors: 1, rotY: Math.PI / 2, colorVariant: 1, hasAwning: true, awningColor: '#25708a', signText: 'بقالة الحلة الجديدة', verification: 'approximate', collidable: true },
  { id: 'b_hilla_h1', kind: 'house_traditional', district: 'hilla', x: -42, z: -78, width: 15, depth: 14, height: 4.3, floors: 1, rotY: Math.PI / 2, colorVariant: 0, hasHosh: true, hasWaterTank: true, hasLaundry: true, verification: 'approximate', collidable: true },
  { id: 'b_hilla_h2', kind: 'house_brick', district: 'hilla', x: -34, z: -102, width: 16, depth: 13, height: 4.5, floors: 1, rotY: 0, colorVariant: 2, hasHosh: true, verification: 'approximate', collidable: true },
  // Note: Football pitch sits open at x -106..-74, z -44..-16! Keep it clear of buildings.
  { id: 'b_hilla_clinic', name: 'المركز الصحي', kind: 'clinic', district: 'hilla', x: -92, z: -80, width: 18, depth: 13, height: 5.0, floors: 1, rotY: 0, colorVariant: 0, signText: 'مركز صحي الحلة الجديدة', verification: 'approximate', collidable: true },
  { id: 'b_hilla_school', kind: 'school', district: 'hilla', x: -92, z: -102, width: 20, depth: 12, height: 6.8, floors: 2, rotY: Math.PI, colorVariant: 3, signText: 'مدرسة القوز والحلة', verification: 'approximate', collidable: true },
  { id: 'b_hilla_w1', kind: 'house_traditional', district: 'hilla', x: -134, z: -30, width: 15, depth: 14, height: 4.3, floors: 1, rotY: Math.PI / 2, colorVariant: 1, hasHosh: true, hasLaundry: true, verification: 'approximate', collidable: true },
  { id: 'b_hilla_w2', kind: 'house_modern', district: 'hilla', x: -134, z: -84, width: 14, depth: 15, height: 7.0, floors: 2, rotY: Math.PI / 2, colorVariant: 3, hasWaterTank: true, verification: 'approximate', collidable: true },
  { id: 'b_hilla_n1', kind: 'bakery', district: 'hilla', x: -82, z: -134, width: 12, depth: 9, height: 4.1, floors: 1, rotY: 0, colorVariant: 2, hasAwning: true, awningColor: '#bf6526', signText: 'فرن القوز البلدي', verification: 'approximate', collidable: true },
  { id: 'b_hilla_n2', kind: 'house_brick', district: 'hilla', x: -34, z: -134, width: 15, depth: 13, height: 4.4, floors: 1, rotY: 0, colorVariant: 1, hasHosh: true, hasWaterTank: true, verification: 'approximate', collidable: true },

  // ---- Outer perimeter framing houses (subtle visual continuity into Khartoum horizon) ----
  { id: 'b_outer_1', kind: 'house_traditional', district: 'sahafa', x: 130, z: 96, width: 16, depth: 14, height: 4.5, floors: 1, rotY: -Math.PI / 2, colorVariant: 2, hasHosh: true, verification: 'approximate', collidable: true },
  { id: 'b_outer_2', kind: 'house_modern', district: 'deim', x: 134, z: -40, width: 15, depth: 16, height: 8.2, floors: 2, rotY: -Math.PI / 2, colorVariant: 0, hasWaterTank: true, verification: 'approximate', collidable: true },
  { id: 'b_outer_3', kind: 'house_brick', district: 'sahafa', x: 0, z: 156, width: 18, depth: 10, height: 5.0, floors: 1, rotY: Math.PI, colorVariant: 1, verification: 'approximate', collidable: true },
];

export const PROP_SPOTS: PropSpot[] = [
  // Neem & palm shade trees lining Al-Sahafa Zalat
  { id: 'p_t1', kind: 'tree_neem', x: 10.5, z: 108, scale: 1.05 },
  { id: 'p_t2', kind: 'tree_neem', x: 11.2, z: 72, scale: 1.15 },
  { id: 'p_t3', kind: 'tree_neem', x: -10.5, z: 100, scale: 1.0 },
  { id: 'p_t4', kind: 'tree_neem', x: -10.8, z: 62, scale: 1.1 },
  { id: 'p_t5', kind: 'tree_palm', x: -12.5, z: 32, scale: 1.12 },
  { id: 'p_t6', kind: 'tree_palm', x: 11.5, z: 30, scale: 1.05 },
  { id: 'p_t7', kind: 'tree_neem', x: 11.0, z: -26, scale: 1.05 },
  { id: 'p_t8', kind: 'tree_neem', x: -10.5, z: -34, scale: 0.96 },
  { id: 'p_t9', kind: 'tree_palm', x: 10.5, z: -78, scale: 1.15 },
  { id: 'p_t10', kind: 'tree_acacia', x: -10.5, z: -88, scale: 1.05 },
  // Deim trees
  { id: 'p_t11', kind: 'tree_neem', x: 30, z: -48, scale: 1.18 },
  { id: 'p_t12', kind: 'tree_neem', x: 56, z: -30, scale: 1.0 },
  { id: 'p_t13', kind: 'tree_palm', x: 74, z: -90, scale: 1.1 },
  { id: 'p_t14', kind: 'tree_acacia', x: 52, z: -122, scale: 1.05 },
  // Hilla Al-Jadida trees
  { id: 'p_t15', kind: 'tree_neem', x: -72, z: -14, scale: 1.15 },
  { id: 'p_t16', kind: 'tree_acacia', x: -108, z: -14, scale: 1.12 },
  { id: 'p_t17', kind: 'tree_neem', x: -72, z: -66, scale: 1.05 },
  { id: 'p_t18', kind: 'tree_palm', x: -108, z: -66, scale: 1.08 },
  { id: 'p_t19', kind: 'tree_neem', x: 36, z: 98, scale: 1.0 },
  { id: 'p_t20', kind: 'tree_acacia', x: -34, z: 98, scale: 0.95 },

  // Street lamps along main spines
  { id: 'p_l1', kind: 'lamp', x: 8.8, z: 120, rotY: Math.PI },
  { id: 'p_l2', kind: 'lamp', x: 8.8, z: 80, rotY: Math.PI },
  { id: 'p_l3', kind: 'lamp', x: 8.8, z: 40, rotY: Math.PI },
  { id: 'p_l4', kind: 'lamp', x: 8.8, z: 12, rotY: Math.PI },
  { id: 'p_l5', kind: 'lamp', x: -8.8, z: 100, rotY: 0 },
  { id: 'p_l6', kind: 'lamp', x: -8.8, z: 22, rotY: 0 },
  { id: 'p_l7', kind: 'lamp', x: 8.8, z: -20, rotY: Math.PI },
  { id: 'p_l8', kind: 'lamp', x: 8.8, z: -66, rotY: Math.PI },
  { id: 'p_l9', kind: 'lamp', x: 8.8, z: -104, rotY: Math.PI },
  { id: 'p_l10', kind: 'lamp', x: -28, z: -10.5, rotY: Math.PI / 2 },
  { id: 'p_l11', kind: 'lamp', x: 34, z: -10.5, rotY: Math.PI / 2 },
  { id: 'p_l12', kind: 'lamp', x: -58, z: -48, rotY: 0 },

  // Plastic chairs, water barrels & street carts (authentic micro-details)
  { id: 'p_c1', kind: 'chairs', x: 13.8, z: 60, rotY: -Math.PI / 2 },
  { id: 'p_c2', kind: 'chairs', x: 14.0, z: -36, rotY: -Math.PI / 2 },
  { id: 'p_c3', kind: 'chairs', x: 13.8, z: 24, rotY: -Math.PI / 2 },
  { id: 'p_c4', kind: 'chairs', x: -13.5, z: 74, rotY: Math.PI / 2 },
  { id: 'p_k1', kind: 'cart', x: 11.2, z: 54, rotY: 0.1 },
  { id: 'p_k2', kind: 'cart', x: 24, z: -64, rotY: Math.PI / 2 },
  { id: 'p_k3', kind: 'cart', x: 46, z: -64, rotY: -Math.PI / 2 },
  { id: 'p_k4', kind: 'cart', x: -20, z: -11, rotY: 0 },
  { id: 'p_b1', kind: 'barrel', x: 14.8, z: 65, rotY: 0 },
  { id: 'p_b2', kind: 'barrel', x: 14.8, z: -42, rotY: 0 },
  { id: 'p_b3', kind: 'barrel', x: -28, z: -31, rotY: 0 },
  { id: 'p_bench1', kind: 'bench', x: -13.5, z: 28, rotY: Math.PI / 2 },

  // Popular football pitch goals in Al-Hilla Al-Jadida (x: -90, z: -30)
  { id: 'p_goal_n', kind: 'goal', x: -90, z: -43, rotY: 0 },
  { id: 'p_goal_s', kind: 'goal', x: -90, z: -17, rotY: Math.PI },
];

export const FOOTBALL_PITCH = {
  cx: -90,
  cz: -30,
  width: 24,
  length: 28,
};

const NODE_MAP = new Map<string, RoadNode>(ROAD_NODES.map((n) => [n.id, n]));

export function getRoadNode(id: string): RoadNode | undefined {
  return NODE_MAP.get(id);
}

export function getDistrictAt(x: number, z: number): DistrictDef {
  // Bashdar junction gets priority near (0, -4)
  if (Math.abs(x) <= 28 && z >= -26 && z <= 18) {
    return DISTRICTS.bashdar;
  }
  if (z > 18) {
    return DISTRICTS.sahafa;
  }
  if (x < -28) {
    return DISTRICTS.hilla;
  }
  return DISTRICTS.deim;
}

export function isRoadNetworkConnected(): boolean {
  if (ROAD_NODES.length === 0) return false;
  const adj = new Map<string, string[]>();
  for (const n of ROAD_NODES) adj.set(n.id, []);
  for (const s of ROAD_SEGMENTS) {
    adj.get(s.from)?.push(s.to);
    if (s.twoWay) adj.get(s.to)?.push(s.from);
  }
  const visited = new Set<string>();
  const queue = [ROAD_NODES[0].id];
  visited.add(ROAD_NODES[0].id);
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const next of adj.get(cur) ?? []) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return visited.size === ROAD_NODES.length;
}

/**
 * Returns a list of closed traffic loops (node id sequences) covering all 3 districts.
 */
export function getTrafficRoutes(): string[][] {
  return [
    // Spine north-south loop: Sahafa Zalat <-> Bashdar <-> Al-Deim
    ['zalat_s', 'zalat_home', 'zalat_mid', 'bashdar', 'deim_main_s', 'deim_souq', 'deim_east_c', 'najeeb_mid', 'najeeb_home', 'najeeb_s'],
    // Cross-district loop: Bashdar <-> Hilla Al-Jadida <-> Deim
    ['bashdar', 'sajana_junc', 'hilla_center', 'deim_main_s'],
    // Outer loop: Al-Sahafa West <-> Sajana <-> Al-Gooz/Hilla
    ['zalat_mid', 'sahafa_w_mid', 'sajana_junc', 'bashdar'],
    // West Hilla loop
    ['sajana_junc', 'ghaba_s', 'ghaba_n', 'hilla_center'],
    // North Deim loop
    ['deim_main_s', 'deim_main_n', 'deim_north_e', 'deim_souq'],
  ];
}

/**
 * Pure circle-vs-rotated-AABB collision resolution against collidable buildings.
 */
export function resolveWorldCollisions(
  x: number,
  z: number,
  radius: number,
): { x: number; z: number; collided: boolean } {
  let outX = Math.max(WORLD_BOUNDS.minX + 6, Math.min(WORLD_BOUNDS.maxX - 6, x));
  let outZ = Math.max(WORLD_BOUNDS.minZ + 6, Math.min(WORLD_BOUNDS.maxZ - 6, z));
  let collided = outX !== x || outZ !== z;

  for (const b of BUILDINGS) {
    if (!b.collidable) continue;
    const dx = outX - b.x;
    const dz = outZ - b.z;
    const cos = Math.cos(-b.rotY);
    const sin = Math.sin(-b.rotY);
    const lx = dx * cos - dz * sin;
    const lz = dx * sin + dz * cos;

    const hw = b.width * 0.5;
    const hd = b.depth * 0.5;
    const cx = Math.max(-hw, Math.min(hw, lx));
    const cz = Math.max(-hd, Math.min(hd, lz));
    const diffX = lx - cx;
    const diffZ = lz - cz;
    const distSq = diffX * diffX + diffZ * diffZ;

    if (distSq < radius * radius) {
      collided = true;
      let pushX = 0;
      let pushZ = 0;
      if (distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const pen = radius - dist;
        pushX = (diffX / dist) * pen;
        pushZ = (diffZ / dist) * pen;
      } else {
        // Inside box: push out along nearest edge
        const penX = hw - Math.abs(lx) + radius;
        const penZ = hd - Math.abs(lz) + radius;
        if (penX < penZ) {
          pushX = lx >= 0 ? penX : -penX;
        } else {
          pushZ = lz >= 0 ? penZ : -penZ;
        }
      }
      const wCos = Math.cos(b.rotY);
      const wSin = Math.sin(b.rotY);
      outX += pushX * wCos - pushZ * wSin;
      outZ += pushX * wSin + pushZ * wCos;
    }
  }

  return { x: outX, z: outZ, collided };
}

/**
 * Check if a point lies on any road surface (used for footstep sound & surface feel).
 */
export function getSurfaceAt(x: number, z: number): 'asphalt' | 'dirt' {
  for (const s of ROAD_SEGMENTS) {
    if (s.surface !== 'asphalt') continue;
    const a = NODE_MAP.get(s.from);
    const b = NODE_MAP.get(s.to);
    if (!a || !b) continue;
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const lenSq = abx * abx + abz * abz;
    if (lenSq < 0.001) continue;
    const t = Math.max(0, Math.min(1, ((x - a.x) * abx + (z - a.z) * abz) / lenSq));
    const px = a.x + abx * t;
    const pz = a.z + abz * t;
    const dist = Math.hypot(x - px, z - pz);
    if (dist <= s.width * 0.5) return 'asphalt';
  }
  return 'dirt';
}

export function getSegmentMidpointAndBounds(s: RoadSegment): {
  cx: number;
  cz: number;
  length: number;
  angle: number;
} {
  const a = NODE_MAP.get(s.from)!;
  const b = NODE_MAP.get(s.to)!;
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  return {
    cx: (a.x + b.x) * 0.5,
    cz: (a.z + b.z) * 0.5,
    length: Math.hypot(dx, dz),
    angle: Math.atan2(dx, dz),
  };
}
