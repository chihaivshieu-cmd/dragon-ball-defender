/**
 * Cấu hình Quái thường, 10 Ải MVP & Boss Frieza (Ải 10)
 */
export const ENEMY_TYPES = {
  frieza_soldier: {
    id: 'frieza_soldier',
    name: 'Lính Frieza',
    speed: 175,       // px/s
    gold: 5,
    sprite: 'assets/enemies/frieza_soldier/idle.png',
    scale: 1.0,
    tint: null,
  },
  frieza_elite: {
    id: 'frieza_elite',
    name: 'Frieza Tinh Nhuệ',
    speed: 235,       // nhanh hơn
    gold: 7,
    sprite: 'assets/enemies/frieza_elite/idle.png',
    scale: 1.04,
    tint: '#ff5252',
  },
  saibaman: {
    id: 'saibaman',
    name: 'Saibaman',
    speed: 270,       // xuất hiện bất ngờ, tốc độ cao
    gold: 10,
    sprite: 'assets/enemies/saibaman/idle.png',
    scale: 0.88,
    tint: '#76ff03',
  },
};

export const BOSSES = {
  frieza: {
    id: 'frieza',
    name: 'FRIEZA — ĐẠI ĐẾ VŨ TRỤ',
    stage: 10,
    maxHp: 100,
    rewardGold: 220,
    sprite: 'assets/bosses/frieza/frieza.png',
    phases: [
      { threshold: 100, name: 'Giai đoạn 1', attackInterval: 2.3, warningTime: 0.82, comboCount: 1 },
      { threshold: 70,  name: 'Giai đoạn 2 — Cuồng Nộ', attackInterval: 1.85, warningTime: 0.68, comboCount: 2 },
      { threshold: 35,  name: 'Giai đoạn cuối — 100% Sức Mạnh', attackInterval: 1.45, warningTime: 0.56, comboCount: 3 },
    ],
  },
};

/**
 * Tạo cấu hình cho từng ải (1 -> 10+, hỗ trợ chơi tiếp sau ải 10)
 */
export function getStageConfig(stageNum) {
  const isBoss = stageNum % 10 === 0;
  if (isBoss) {
    return {
      stage: stageNum,
      isBoss: true,
      bossId: 'frieza',
      title: `ẢI ${stageNum} — BOSS BATTLE`,
      rewardGold: 220 + (stageNum - 10) * 15,
      waves: [],
    };
  }

  // Tăng độ khó nhẹ mỗi 5 ải (5-8% tốc độ)
  const tier = Math.floor((stageNum - 1) / 5);
  const speedMult = 1 + tier * 0.08 + ((stageNum - 1) % 5) * 0.025;
  const baseInterval = Math.max(0.55, 1.32 - (stageNum - 1) * 0.065);

  // Nhóm quái theo GDD: 1-4 cơ bản, 5-9 tăng tốc + thêm Elite & Saibaman
  let pool = ['frieza_soldier'];
  if (stageNum >= 3 && stageNum <= 4) {
    pool = ['frieza_soldier', 'frieza_soldier', 'frieza_elite'];
  } else if (stageNum >= 5 && stageNum <= 6) {
    pool = ['frieza_soldier', 'frieza_elite', 'frieza_elite'];
  } else if (stageNum >= 7) {
    pool = ['frieza_soldier', 'frieza_elite', 'saibaman'];
  }

  const extra = Math.min(8, Math.floor((stageNum - 1) * 0.8));
  const waves = [
    { count: 6 + extra, spawnInterval: baseInterval, dualChance: stageNum >= 5 ? 0.16 : 0.0 },
    { count: 8 + extra, spawnInterval: baseInterval * 0.9, dualChance: stageNum >= 4 ? 0.22 : 0.08 },
    { count: 10 + extra, spawnInterval: baseInterval * 0.82, dualChance: stageNum >= 3 ? 0.28 : 0.12 },
  ];

  return {
    stage: stageNum,
    isBoss: false,
    title: `ẢI ${stageNum}`,
    speedMult,
    pool,
    rewardGold: 25 + (stageNum - 1) * 8,
    waves,
  };
}
