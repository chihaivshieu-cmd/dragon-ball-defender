/**
 * Extensible Character Registry
 * Ban đầu mở khóa Son Goku; kiến trúc sẵn sàng để nâng cấp thêm nhân vật mới (Vegeta, Gohan, Shadow...)
 */
export const CHARACTERS = {
  goku: {
    id: 'goku',
    name: 'Son Goku',
    title: 'Chiến Binh Saiyan',
    unlocked: true,
    unlockCost: 0,
    baseStats: {
      maxHearts: 3,
      attackCooldown: 0.32,      // giây (GDD: 0.30 - 0.40s)
      hitDelay: 0.08,            // giây từ lúc nhấn đến va chạm (GDD: 0.08 - 0.15s)
      attackRange: 215,          // pixel (GDD: 180 - 220px)
      bossDamage: 4,             // % máu Boss mỗi cú đấm cơ bản
      maxKi: 100,
      kiPerKill: 10,
      kiRegenPerSec: 3.5,
      invulnDuration: 0.9,       // giây bất tử sau khi dính đòn (GDD: 0.8 - 1.0s)
    },
    sprites: {
      base: {
        idle: 'assets/characters/goku/base/idle.png',
        punch: 'assets/characters/goku/base/punch.png',
      },
      ssj1: {
        idle: 'assets/characters/goku/ssj1/idle.png',
        punch: 'assets/characters/goku/ssj1/punch.png',
        splash: 'assets/characters/goku/ssj1/splash.jpg',
      },
    },
    transformations: {
      ssj1: {
        id: 'ssj1',
        name: 'Super Saiyan 1',
        unlockAfterStage: 10,
        kiCost: 45,
        duration: 12,            // giây (GDD: 12s)
        bossDamageMult: 1.5,     // +50% sát thương Boss
        attackSpeedMult: 1.18,   // +18% tốc độ đấm
        auraColor: '#ffd700',
        lightningColor: '#fff59d',
      },
    },
    skills: ['atomic', 'kaioken', 'ssj1'],
  },

  // Khung nhân vật mở rộng sau này (hiển thị "Sắp ra mắt" trong menu nâng cấp/nhân vật)
  vegeta: {
    id: 'vegeta',
    name: 'Vegeta',
    title: 'Hoàng Tử Saiyan',
    unlocked: false,
    comingSoon: true,
    unlockCost: 1500,
    description: 'Dự kiến mở ở bản cập nhật tiếp theo — Chưởng Final Flash & Big Bang Attack.',
  },
  gohan: {
    id: 'gohan',
    name: 'Son Gohan',
    title: 'Tiềm Năng Vô Hạn',
    unlocked: false,
    comingSoon: true,
    unlockCost: 2000,
    description: 'Dự kiến mở ở bản cập nhật tiếp theo — Super Saiyan 2 & Father-Son Kamehameha.',
  },
};
