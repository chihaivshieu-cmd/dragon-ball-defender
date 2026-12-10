/**
 * Hệ thống Kỹ Năng (Skills)
 * Kỹ năng 1 (Phím 1 / Ấn khung tròn): CHƯỞNG ATOMIC (I Am Atomic)
 * Kỹ năng 2 (Phím 2 / Ấn khung tròn): KAIOKEN
 * Kỹ năng 3 (Phím 3 / Ấn khung tròn): SUPER SAIYAN 1
 */
export const SKILLS = {
  atomic: {
    id: 'atomic',
    slot: 1,
    keyLabel: '1',
    name: 'Chưởng Atomic',
    subtitle: 'I AM ATOMIC',
    description: 'Kích hoạt cầu năng lượng nguyên tử tím quét sạch toàn bộ quái hai phía và gây sát thương hủy diệt lên Boss.',
    icon: 'assets/skills/atomic_icon.png',
    unlockedByDefault: true,
    unlockCost: 0,
    kiCost: 35,
    cooldown: 9.0,           // giây
    bossDamage: 18,          // % máu Boss ở cấp 1
    duration: 1.45,          // thời lượng hiệu ứng bùng nổ
    ringColor: '#b347ff',
    glowColor: '#e040fb',
    maxLevel: 5,
    upgradeBaseCost: 120,
    upgradeCostScale: 1.65,
  },
  kaioken: {
    id: 'kaioken',
    slot: 2,
    keyLabel: '2',
    name: 'Kaioken',
    subtitle: 'GIỚI VƯƠNG QUYỀN',
    description: 'Bùng phát hào quang đỏ trong 6 giây: tăng mạnh tốc độ ra đòn, phạm vi đấm và sát thương Boss.',
    icon: 'assets/skills/kaioken_icon.svg',
    unlockedByDefault: false,
    unlockCost: 80,
    kiCost: 25,
    cooldown: 11.0,
    duration: 6.0,
    attackSpeedMult: 1.45,
    bossDamageMult: 1.35,
    rangeBonus: 45,
    ringColor: '#ff3d3d',
    glowColor: '#ff1744',
    maxLevel: 5,
    upgradeBaseCost: 100,
    upgradeCostScale: 1.6,
  },
  ssj1: {
    id: 'ssj1',
    slot: 3,
    keyLabel: '3',
    name: 'Super Saiyan',
    subtitle: 'BIẾN HÌNH SSJ1',
    description: 'Biến hình Super Saiyan tóc vàng: +50% sát thương Boss, +18% tốc độ đấm, đấm xuyên quái & hào quang điện năng.',
    icon: 'assets/characters/goku/ssj1/splash.jpg',
    unlockedByDefault: false,
    unlockCost: 200,         // Hoặc mở khóa tự động sau khi hạ Boss ải 10
    unlockAfterBossStage: 10,
    kiCost: 45,
    cooldown: 18.0,
    duration: 12.0,
    attackSpeedMult: 1.18,
    bossDamageMult: 1.5,
    ringColor: '#ffd700',
    glowColor: '#ffea00',
    maxLevel: 5,
    upgradeBaseCost: 160,
    upgradeCostScale: 1.7,
  },
};
