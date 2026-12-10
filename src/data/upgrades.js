/**
 * Cây Nâng Cấp 4 Nhóm theo GDD:
 * 1. Sinh lực (Vitality)
 * 2. Sức mạnh (Power)
 * 3. Kỹ năng (Skills)
 * 4. Super Saiyan (Transformation)
 */
export const UPGRADE_GROUPS = [
  {
    id: 'vitality',
    name: 'SINH LỰC',
    icon: '❤️',
    color: '#ff5252',
    items: [
      {
        id: 'max_hearts',
        name: 'Tăng Số Tim Tối Đa',
        desc: 'Tăng thêm +1 trái tim (tối đa 5 tim).',
        maxLevel: 2, // 3 -> 4 -> 5
        baseCost: 75,
        costScale: 2.0,
        effectText: (lv) => `${3 + lv} Tim → ${3 + lv + 1} Tim`,
      },
      {
        id: 'ki_regen',
        name: 'Hồi Phục Ki Nhanh',
        desc: 'Tăng tốc độ tích lũy Ki khi đánh và theo thời gian.',
        maxLevel: 5,
        baseCost: 50,
        costScale: 1.55,
        effectText: (lv) => `+${(lv + 1) * 20}% tốc độ hồi Ki`,
      },
      {
        id: 'invuln_time',
        name: 'Khiên Bất Tử Sau Trúng Đòn',
        desc: 'Tăng thời gian bất tử khi nhận sát thương.',
        maxLevel: 3,
        baseCost: 60,
        costScale: 1.7,
        effectText: (lv) => `${(0.9 + (lv + 1) * 0.25).toFixed(2)}s bất tử`,
      },
    ],
  },
  {
    id: 'power',
    name: 'SỨC MẠNH',
    icon: '⚡',
    color: '#ff9100',
    items: [
      {
        id: 'boss_damage',
        name: 'Sát Thương Boss',
        desc: 'Tăng sát thương mỗi cú đấm và phản công lên Boss.',
        maxLevel: 5,
        baseCost: 65,
        costScale: 1.6,
        effectText: (lv) => `+${(lv + 1) * 25}% sát thương Boss`,
      },
      {
        id: 'attack_speed',
        name: 'Tốc Độ Ra Đòn',
        desc: 'Giảm thời gian hồi giữa các cú đấm.',
        maxLevel: 5,
        baseCost: 60,
        costScale: 1.6,
        effectText: (lv) => `-${(lv + 1) * 7}% hồi đòn`,
      },
      {
        id: 'attack_range',
        name: 'Phạm Vi Đấm',
        desc: 'Mở rộng vùng tấn công sang hai phía.',
        maxLevel: 4,
        baseCost: 55,
        costScale: 1.6,
        effectText: (lv) => `+${(lv + 1) * 22}px tầm đánh`,
      },
      {
        id: 'pierce_punch',
        name: 'Đấm Xuyên Mục Tiêu',
        desc: 'Mỗi cú đấm cơ bản có thể hạ nhiều quái cùng lúc ở một phía.',
        maxLevel: 2,
        baseCost: 130,
        costScale: 2.1,
        effectText: (lv) => `Hạ tối đa ${lv + 2} quái/đòn`,
      },
    ],
  },
  {
    id: 'skills',
    name: 'KỸ NĂNG',
    icon: '🟣',
    color: '#d500f9',
    items: [
      {
        id: 'skill_atomic',
        name: 'Chưởng Atomic (Phím 1)',
        desc: 'Tăng sát thương Boss và giảm hồi chiêu Chưởng Atomic.',
        maxLevel: 5,
        baseCost: 95,
        costScale: 1.65,
        effectText: (lv) => `Cấp ${lv + 2}: +4% sát thương Boss, -0.7s hồi`,
      },
      {
        id: 'skill_kaioken',
        name: 'Kaioken (Phím 2)',
        desc: 'Mở khóa và nâng cấp thời lượng + tốc độ đánh Kaioken.',
        maxLevel: 5,
        baseCost: 80,
        costScale: 1.6,
        isUnlockable: true,
        effectText: (lv) => lv === 0 ? 'Mở khóa kỹ năng Kaioken' : `Cấp ${lv + 1}: +1.2s thời lượng`,
      },
    ],
  },
  {
    id: 'saiyan',
    name: 'SUPER SAIYAN',
    icon: '🔥',
    color: '#ffd700',
    items: [
      {
        id: 'skill_ssj1',
        name: 'Super Saiyan 1 (Phím 3)',
        desc: 'Mở khóa biến hình Super Saiyan 1 (hoặc hạ Boss ải 10) và kéo dài thời gian biến hình.',
        maxLevel: 5,
        baseCost: 200,
        costScale: 1.75,
        isUnlockable: true,
        effectText: (lv) => lv === 0 ? 'Mở khóa Super Saiyan 1 (12s)' : `Cấp ${lv + 1}: +2.5s biến hình & +15% ST`,
      },
    ],
  },
];

export function getUpgradeCost(item, currentLevel) {
  return Math.round(item.baseCost * Math.pow(item.costScale, currentLevel));
}
