/**
 * AssetLoader — Tải trước toàn bộ Sprite nhân vật, Background & 12 bộ HD VFX Sprite Sheets
 */
import { VFX_CATALOG } from './vfxEngine.js';
import { SAIYAN_FORMS } from '../data/forms.js';

export class AssetLoader {
  constructor() {
    this.images = {};
    this.byPath = {};
  }

  async loadAll() {
    const manifest = {
      bg_earth: 'assets/backgrounds/earth_arena.jpg',
      bg_namek: 'assets/backgrounds/namek_stage.jpg',
      goku_base_idle: 'assets/characters/goku/base/idle.png',
      goku_base_idle_sheet: 'assets/characters/goku/base/idle/sheet.png',
      goku_base_punch: 'assets/characters/goku/base/punch.png',
      goku_base_punch_sheet: 'assets/characters/goku/base/punch_right/sheet.png',
      goku_ssj1_splash: 'assets/characters/goku/ssj1/splash.jpg',
      splash_awakening: 'assets/ui/saiyan_awakening.jpg',
      splash_divine_blue: 'assets/characters/goku/splashes/divine_blue.jpg',
      splash_ui_god: 'assets/characters/goku/splashes/ui_god.jpg',
      splash_ssj5_omni: 'assets/characters/goku/splashes/ssj5_omni.jpg',
      enemy_frieza_soldier: 'assets/enemies/frieza_soldier/idle.png',
      enemy_frieza_elite: 'assets/enemies/frieza_elite/idle.png',
      enemy_saibaman: 'assets/enemies/saibaman/idle.png',
      boss_frieza: 'assets/bosses/frieza/frieza.png',
      skill_atomic: 'assets/skills/atomic_icon.png',
    };

    // Load all 9 Saiyan evolution forms (idle, punch, multi-frame sheets, and exact user splashes)
    for (const f of SAIYAN_FORMS) {
      manifest[`goku_${f.id}_idle`] = f.idleSprite;
      manifest[`goku_${f.id}_punch`] = f.punchSprite;
      manifest[`goku_${f.id}_idle_sheet`] = f.idleSheet;
      manifest[`goku_${f.id}_punch_sheet`] = f.punchSheet;
      if (f.splash) manifest[`splash_${f.id}`] = f.splash;
    }

    // Add all HD VFX sprite sheets
    for (const [k, v] of Object.entries(VFX_CATALOG)) {
      manifest[`vfx_${k}`] = v.path;
    }

    const entries = Object.entries(manifest);
    await Promise.all(
      entries.map(
        ([key, src]) =>
          new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
              this.images[key] = img;
              this.byPath[src] = img;
              resolve();
            };
            img.onerror = () => {
              console.warn('Không tải được ảnh:', src);
              resolve();
            };
            img.src = src;
          })
      )
    );
    return this.images;
  }

  get(key) {
    return this.images[key] || null;
  }

  getByPath(path) {
    return this.byPath[path] || null;
  }
}
