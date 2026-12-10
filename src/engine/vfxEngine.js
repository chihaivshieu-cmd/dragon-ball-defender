/**
 * VFXEngine — Hệ thống chạy Sprite Sheet VFX HD (256px & 512px) với Object Pooling
 * Sử dụng trực tiếp các bộ VFX thật từ Vinish.Dev & Pixel Dreamer Studio (KHÔNG pixel art).
 */
export const VFX_CATALOG = {
  hover_pad_glow: {
    path: 'assets/effects/aura/hover_pad_glow_loop_sheet_2048.png',
    cols: 8, rows: 8, frames: 64, fps: 28, loop: true, blend: 'lighter',
  },
  qi_aura_hd: {
    path: 'assets/effects/aura/Qi_Aura_Metal_sheet_8x4_512px.png',
    cols: 8, rows: 4, frames: 32, fps: 30, loop: true, blend: 'lighter',
  },
  fire_loop_hd: {
    path: 'assets/effects/aura/Fire_Loop_sheet_8x4_512x512px.png',
    cols: 8, rows: 4, frames: 32, fps: 30, loop: true, blend: 'lighter',
  },
  plasma_bolt: {
    path: 'assets/effects/electricity/plasma_bolt_loop_sheet_2048.png',
    cols: 8, rows: 8, frames: 64, fps: 38, loop: true, blend: 'lighter',
  },
  energy_orb: {
    path: 'assets/effects/energy/energy_orb_loop_sheet_2048.png',
    cols: 8, rows: 8, frames: 64, fps: 34, loop: true, blend: 'lighter',
  },
  loading_ring: {
    path: 'assets/effects/energy/loading_ring_loop_sheet_2048.png',
    cols: 8, rows: 8, frames: 64, fps: 32, loop: true, blend: 'lighter',
  },
  notification_pulse: {
    path: 'assets/effects/energy/notification_pulse_loop_sheet_2048.png',
    cols: 8, rows: 8, frames: 64, fps: 34, loop: true, blend: 'lighter',
  },
  level_up_burst: {
    path: 'assets/effects/explosion/level_up_burst_sheet_2048.png',
    cols: 8, rows: 8, frames: 61, fps: 42, loop: false, blend: 'lighter',
  },
  explosion_hd: {
    path: 'assets/effects/explosion/Explosion_sheet_8x4_512x512px.png',
    cols: 8, rows: 4, frames: 27, fps: 34, loop: false, blend: 'lighter',
  },
  hit_spark_hd: {
    path: 'assets/effects/punch/Fireball_Orange_Hit_sheet_8x5_512x512px.png',
    cols: 8, rows: 5, frames: 38, fps: 45, loop: false, blend: 'lighter',
  },
  punch_thruster: {
    path: 'assets/effects/punch/ion_thruster_loop_sheet_2048.png',
    cols: 8, rows: 8, frames: 24, fps: 55, loop: false, blend: 'lighter',
  },
  magic_missile: {
    path: 'assets/effects/projectile/magic_missile_loop_sheet_2048.png',
    cols: 8, rows: 8, frames: 64, fps: 36, loop: false, blend: 'lighter',
  },
};

export class VFXEngine {
  constructor(assets) {
    this.assets = assets;
    this.active = [];
    this.pool = [];
    this.loopClocks = {};
    for (const k of Object.keys(VFX_CATALOG)) {
      this.loopClocks[k] = 0;
    }
  }

  clear() {
    while (this.active.length > 0) {
      this.pool.push(this.active.pop());
    }
  }

  /**
   * Spawn one-shot VFX using object pooling (zero GC spikes)
   */
  spawn(key, x, y, opts = {}) {
    const def = VFX_CATALOG[key];
    if (!def) return;
    const item = this.pool.length > 0 ? this.pool.pop() : {};
    item.key = key;
    item.def = def;
    item.x = x;
    item.y = y;
    item.size = opts.size || 220;
    item.flipX = Boolean(opts.flipX);
    item.rotation = opts.rotation || 0;
    item.alpha = opts.alpha ?? 1.0;
    item.vx = opts.vx || 0;
    item.vy = opts.vy || 0;
    item.elapsed = 0;
    item.fps = opts.fps || def.fps;
    item.layer = opts.layer || 'front'; // 'back' | 'front'
    this.active.push(item);
  }

  update(dt) {
    for (const key of Object.keys(this.loopClocks)) {
      this.loopClocks[key] += dt;
    }

    for (let i = this.active.length - 1; i >= 0; i--) {
      const it = this.active[i];
      it.elapsed += dt;
      it.x += it.vx * dt;
      it.y += it.vy * dt;
      const frame = Math.floor(it.elapsed * it.fps);
      if (frame >= it.def.frames) {
        this.active.splice(i, 1);
        this.pool.push(it);
      }
    }
  }

  /**
   * Vẽ một hiệu ứng loop cố định tại tọa độ (x, y) — ví dụ: Hover Pad dưới chân Goku, Qi Aura, Plasma Bolt
   */
  drawLoop(ctx, key, x, y, width, height = width, opts = {}) {
    const def = VFX_CATALOG[key];
    if (!def) return;
    const img = this.assets.getByPath(def.path);
    if (!img) return;

    const frame = Math.floor(this.loopClocks[key] * (opts.fps || def.fps)) % def.frames;
    const fw = img.width / def.cols;
    const fh = img.height / def.rows;
    const sx = (frame % def.cols) * fw;
    const sy = Math.floor(frame / def.cols) * fh;

    ctx.save();
    ctx.globalAlpha = opts.alpha ?? 0.9;
    ctx.globalCompositeOperation = opts.blend || def.blend || 'source-over';
    ctx.translate(x, y);
    if (opts.rotation) ctx.rotate(opts.rotation);
    if (opts.flipX) ctx.scale(-1, 1);
    ctx.drawImage(img, sx, sy, fw, fh, -width / 2, -height / 2, width, height);
    ctx.restore();
  }

  renderLayer(ctx, layer = 'front') {
    for (const it of this.active) {
      if (it.layer !== layer) continue;
      const img = this.assets.getByPath(it.def.path);
      if (!img) continue;

      const frame = Math.min(it.def.frames - 1, Math.floor(it.elapsed * it.fps));
      const fw = img.width / it.def.cols;
      const fh = img.height / it.def.rows;
      const sx = (frame % it.def.cols) * fw;
      const sy = Math.floor(frame / it.def.cols) * fh;

      ctx.save();
      ctx.globalAlpha = it.alpha;
      ctx.globalCompositeOperation = it.def.blend || 'lighter';
      ctx.translate(it.x, it.y);
      if (it.rotation) ctx.rotate(it.rotation);
      if (it.flipX) ctx.scale(-1, 1);
      ctx.drawImage(img, sx, sy, fw, fh, -it.size / 2, -it.size / 2, it.size, it.size);
      ctx.restore();
    }
  }
}
