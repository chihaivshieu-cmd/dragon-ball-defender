/**
 * Hệ thống Nhiệm vụ (Daily / Main / Achievement) gắn trực tiếp với tiến trình thật từ gameplay
 */
export const QUESTS = [
  // Nhiệm vụ hằng ngày
  {
    id: 'daily_kills_15',
    category: 'daily',
    name: 'Khởi Động Chiến Trường',
    desc: 'Tiêu diệt 15 quái bay từ hai phía.',
    metric: 'totalKills',
    target: 15,
    rewardGold: 80,
    rewardExp: 60,
    icon: 'assets/ui/icons/fist.svg',
  },
  {
    id: 'daily_atomic_2',
    category: 'daily',
    name: 'Uy Lực Nguyên Tử',
    desc: 'Kích hoạt kỹ năng Chưởng Atomic 2 lần trong trận.',
    metric: 'atomicCasts',
    target: 2,
    rewardGold: 100,
    rewardExp: 80,
    icon: 'assets/ui/icons/atomic-slashes.svg',
  },
  {
    id: 'daily_transform_1',
    category: 'daily',
    name: 'Thức Tỉnh Dòng Máu Saiyan',
    desc: 'Biến hình Super Saiyan ít nhất 1 lần trong trận.',
    metric: 'transformsDone',
    target: 1,
    rewardGold: 120,
    rewardExp: 100,
    icon: 'assets/ui/icons/aura.svg',
  },

  // Nhiệm vụ chính
  {
    id: 'main_stage_3',
    category: 'main',
    name: 'Bảo Vệ Hành Tinh Namek',
    desc: 'Vượt qua Ải 3 trở lên.',
    metric: 'highestStage',
    target: 4, // highestStage = 4 nghĩa là đã qua Ải 3
    rewardGold: 180,
    rewardExp: 150,
    icon: 'assets/ui/icons/swords-power.svg',
  },
  {
    id: 'main_kills_100',
    category: 'main',
    name: 'Chiến Binh Bất Bại',
    desc: 'Tiêu diệt tổng cộng 100 kẻ địch.',
    metric: 'totalKills',
    target: 100,
    rewardGold: 260,
    rewardExp: 220,
    icon: 'assets/ui/icons/explosion-rays.svg',
  },
  {
    id: 'main_boss_frieza',
    category: 'main',
    name: 'Hạ Gục Đại Đế Frieza',
    desc: 'Đánh bại Boss Frieza ở Ải 10.',
    metric: 'bossDefeatedCount',
    target: 1,
    rewardGold: 500,
    rewardExp: 450,
    icon: 'assets/ui/icons/crown.svg',
  },

  // Thành tựu
  {
    id: 'ach_combo_15',
    category: 'achievement',
    name: 'Phản Xạ Siêu Thanh',
    desc: 'Đạt chuỗi 15 Combo liên tiếp không bị trúng đòn.',
    metric: 'bestCombo',
    target: 15,
    rewardGold: 220,
    rewardExp: 180,
    icon: 'assets/ui/icons/lightning-trio.svg',
  },
  {
    id: 'ach_atomic_10',
    category: 'achievement',
    name: 'Bậc Thầy Atomic',
    desc: 'Tung tổng cộng 10 lần Chưởng Atomic.',
    metric: 'atomicCasts',
    target: 10,
    rewardGold: 320,
    rewardExp: 260,
    icon: 'assets/ui/icons/trophy-cup.svg',
  },
];

export function getExpForNextLevel(level) {
  return 100 + (level - 1) * 75;
}
