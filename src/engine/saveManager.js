/**
 * SaveManager — Tự động lưu/tải tiến trình người chơi bằng localStorage
 * Có kiểm tra toàn vẹn dữ liệu để không bao giờ gây lỗi khi khởi động.
 */
const SAVE_KEY = 'db_two_side_defender_save_v1';

export function getDefaultSave() {
  return {
    version: 1,
    gold: 999999,
    testFullGoldV1: true,
    equippedForm: null, // tự động mặc hình thái/trang phục cao nhất vừa nâng cấp!
    highestStage: 1,
    currentStage: 1,
    selectedCharacter: 'goku',
    totalKills: 0,
    bestCombo: 0,
    atomicCasts: 0,
    transformsDone: 0,
    bossDefeated: false,
    bossDefeatedCount: 0,
    playerLevel: 1,
    playerExp: 0,
    claimedQuests: {},
    upgrades: {
      max_hearts: 0,
      ki_regen: 0,
      invuln_time: 0,
      boss_damage: 0,
      attack_speed: 0,
      attack_range: 0,
      pierce_punch: 0,
      skill_atomic: 0,    // đã mở mặc định (cấp 1 = 0 upgrade)
      skill_kaioken: 0,   // 0 = chưa mở khóa, >=1 = đã mở
      skill_ssj1: 0,      // 0 = chưa mở khóa, >=1 = đã mở
      skill_ssj2: 0,
      skill_ssj3: 0,
      skill_ssj4: 0,
      skill_ssg: 0,
      skill_ssb: 0,
      skill_ui: 0,
      skill_ssj5: 0,
      skill_angel_blue: 0,
    },
    settings: {
      musicVolume: 0.5,
      sfxVolume: 0.75,
      muteAll: false,
      controlScheme: 'both', // 'both' | 'wasd' | 'arrows'
      screenShake: true,
      vfxQuality: 'high', // 'high' | 'medium' | 'low'
      reduceMotion: false,
    },
  };
}

export class SaveManager {
  constructor() {
    this.data = this.load();
  }

  hasSaveData() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return Boolean(parsed && (parsed.highestStage > 1 || parsed.gold > 0 || parsed.totalKills > 0));
    } catch {
      return false;
    }
  }

  load() {
    const def = getDefaultSave();
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return def;
      const merged = {
        ...def,
        ...parsed,
        claimedQuests: { ...(parsed.claimedQuests || {}) },
        upgrades: { ...def.upgrades, ...(parsed.upgrades || {}) },
        settings: { ...def.settings, ...(parsed.settings || {}) },
      };
      // Cấp sẵn 999,999 Vàng test theo yêu cầu Project Owner cho cả save cũ trên PC & Mobile!
      if (!merged.testFullGoldV1) {
        merged.gold = Math.max(merged.gold || 0, 999999);
        merged.testFullGoldV1 = true;
        try {
          localStorage.setItem(SAVE_KEY, JSON.stringify(merged));
        } catch {}
      }
      return merged;
    } catch {
      return def;
    }
  }

  save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch (err) {
      console.warn('Không thể lưu dữ liệu:', err);
    }
  }

  reset() {
    this.data = getDefaultSave();
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {}
    return this.data;
  }
}
