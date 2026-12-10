/**
 * CharacterAnimationController
 * Hệ thống điều khiển hoạt ảnh 2D Sprite Sheet chuyên nghiệp cho Canvas:
 * - State Machine: IDLE, TURNING, ATTACKING, HURT, CASTING_SKILL, TRANSFORMING, VICTORY
 * - Hỗ trợ sprite sheet đa frame (cols x rows, FPS riêng, loop/one-shot, hitFrame callback)
 * - Tự động giữ điểm neo cố định tại chân nhân vật (anchor: 0.5, 1.0)
 * - Không bao giờ xung đột animation hoặc kẹt trạng thái
 */
import { getFormById } from '../data/forms.js';

export const ANIM_STATES = {
  IDLE: 'IDLE',
  TURNING: 'TURNING',
  ATTACKING: 'ATTACKING',
  HURT: 'HURT',
  CASTING_SKILL: 'CASTING_SKILL',
  TRANSFORMING: 'TRANSFORMING',
  VICTORY: 'VICTORY',
};

export class CharacterAnimationController {
  constructor(assets) {
    this.assets = assets;
    this.form = 'base'; // 'base' | 'ssj1'
    this.direction = 1; // 1 = phải, -1 = trái
    this.state = ANIM_STATES.IDLE;

    this.manifests = {
      base: null,
      ssj1: null,
    };

    this.currentAnimName = 'IDLE';
    this.currentAnimDef = null;
    this.frameIndex = 0;
    this.elapsed = 0;
    this.durationOverride = 0;
    this.stateElapsed = 0;
    this.speed = 1.0;
    this.paused = false;
    this.stopped = false;
    this.hitFrameFired = false;

    this._onCompleteCb = null;
    this._onFrameChangeCb = null;
    this._onHitFrameCb = null;
  }

  async loadCharacter(charId = 'goku') {
    for (const form of ['base', 'ssj1']) {
      try {
        const res = await fetch(`assets/characters/${charId}/${form}/animations.json`);
        if (res.ok) {
          this.manifests[form] = await res.json();
        }
      } catch (err) {
        console.warn(`Không tải được animations.json cho ${charId}/${form}:`, err);
      }
    }
    this.play('IDLE');
  }

  setForm(form) {
    if (this.form === form) return;
    this.form = form;
    if (this.state === ANIM_STATES.IDLE) {
      this.play(form === 'ssj1' ? 'SSJ_IDLE' : 'IDLE');
    }
  }

  setDirection(direction) {
    this.direction = direction >= 0 ? 1 : -1;
  }

  setSpeed(speed) {
    this.speed = Math.max(0.1, speed);
  }

  pause() {
    this.paused = true;
  }

  resume() {
    this.paused = false;
  }

  stop() {
    this.stopped = true;
    this.frameIndex = 0;
    this.elapsed = 0;
    this.stateElapsed = 0;
  }

  onAnimationComplete(cb) {
    this._onCompleteCb = cb;
  }

  onFrameChange(cb) {
    this._onFrameChangeCb = cb;
  }

  onHitFrame(cb) {
    this._onHitFrameCb = cb;
  }

  _resolveDef(animationName) {
    // Support all 7 Saiyan Evolution forms with REAL multi-frame sprite sheets (8-frame Idle, 6-frame Punch)
    const saiyanForm = getFormById(this.form);
    if (saiyanForm) {
      const isPunch = animationName.includes('PUNCH') || animationName.includes('SKILL');
      return {
        sheet: isPunch ? saiyanForm.punchSheet : saiyanForm.idleSheet,
        cols: isPunch ? 6 : 8,
        rows: 1,
        frames: isPunch ? 6 : 8,
        fps: isPunch ? 28 : 10,
        loop: !isPunch && !animationName.includes('TRANSFORMATION') && !animationName.includes('HIT'),
        naturalFacing: 1,
      };
    }

    const m = this.manifests[this.form] || this.manifests.base;
    if (m && m.animations && m.animations[animationName]) {
      return m.animations[animationName];
    }
    const baseM = this.manifests.base;
    if (baseM && baseM.animations && baseM.animations[animationName]) {
      return baseM.animations[animationName];
    }
    return {
      sheet: 'assets/characters/goku/base/idle.png',
      cols: 1,
      rows: 1,
      frames: 1,
      fps: 10,
      loop: true,
    };
  }

  play(animationName, options = {}) {
    const { state = null, duration = 0, force = true } = options;

    if (!force && this.currentAnimName === animationName && !this.stopped) return;

    // Infer state from animationName if not explicitly passed
    let nextState = state;
    if (!nextState) {
      if (animationName.includes('PUNCH')) nextState = ANIM_STATES.ATTACKING;
      else if (animationName.includes('TURN')) nextState = ANIM_STATES.TURNING;
      else if (animationName.includes('HIT')) nextState = ANIM_STATES.HURT;
      else if (animationName.includes('SKILL')) nextState = ANIM_STATES.CASTING_SKILL;
      else if (animationName.includes('TRANSFORMATION')) nextState = ANIM_STATES.TRANSFORMING;
      else if (animationName.includes('VICTORY')) nextState = ANIM_STATES.VICTORY;
      else nextState = ANIM_STATES.IDLE;
    }

    this.state = nextState;
    this.currentAnimName = animationName;
    this.currentAnimDef = this._resolveDef(animationName);
    this.frameIndex = 0;
    this.elapsed = 0;
    this.stateElapsed = 0;
    this.durationOverride = duration;
    this.stopped = false;
    this.hitFrameFired = false;

    if (this._onFrameChangeCb) {
      this._onFrameChangeCb(this.currentAnimName, this.frameIndex);
    }
  }

  playIdle() {
    this.play(this.form !== 'base' ? 'SSJ_IDLE' : 'IDLE', { state: ANIM_STATES.IDLE });
  }

  playPunch(side, duration = 0.22) {
    this.setDirection(side);
    const prefix = this.form !== 'base' ? 'SSJ_' : '';
    const anim = side === -1 ? `${prefix}PUNCH_LEFT` : `${prefix}PUNCH_RIGHT`;
    this.play(anim, { state: ANIM_STATES.ATTACKING, duration, force: true });
  }

  playHurt(duration = 0.28) {
    this.play('HIT', { state: ANIM_STATES.HURT, duration, force: true });
  }

  playSkillCast(duration = 0.9) {
    const anim = this.form !== 'base' ? 'SSJ_SKILL_CAST' : 'SKILL_CAST';
    this.play(anim, { state: ANIM_STATES.CASTING_SKILL, duration, force: true });
  }

  playTransformation(formId = 'ssj1', duration = 0.7) {
    this.form = formId;
    this.play('SSJ_TRANSFORMATION', { state: ANIM_STATES.TRANSFORMING, duration, force: true });
  }

  playVictory() {
    this.play('VICTORY', { state: ANIM_STATES.VICTORY, force: true });
  }

  update(dt) {
    if (this.paused || this.stopped || !this.currentAnimDef) return;

    const def = this.currentAnimDef;
    const scaledDt = dt * this.speed;
    this.stateElapsed += scaledDt;

    const totalFrames = Math.max(1, def.frames || 1);
    const fps = Math.max(1, def.fps || 12);
    const frameDur = 1 / fps;

    // Multi-frame sprite sheet stepping
    if (totalFrames > 1) {
      this.elapsed += scaledDt;
      while (this.elapsed >= frameDur) {
        this.elapsed -= frameDur;
        if (this.frameIndex + 1 < totalFrames) {
          this.frameIndex++;
          if (this._onFrameChangeCb) this._onFrameChangeCb(this.currentAnimName, this.frameIndex);
          if (!this.hitFrameFired && def.hitFrame !== undefined && this.frameIndex === def.hitFrame) {
            this.hitFrameFired = true;
            if (this._onHitFrameCb) this._onHitFrameCb(this.direction);
          }
        } else if (def.loop) {
          this.frameIndex = 0;
          if (this._onFrameChangeCb) this._onFrameChangeCb(this.currentAnimName, this.frameIndex);
        } else {
          this._finishOneShot();
          return;
        }
      }
    } else if (!def.loop && this.durationOverride > 0) {
      // Single-frame placeholder timing for one-shot states so transitions stay crisp
      if (this.stateElapsed >= this.durationOverride) {
        this._finishOneShot();
      }
    }
  }

  _finishOneShot() {
    const finishedName = this.currentAnimName;
    if (this._onCompleteCb) {
      this._onCompleteCb(finishedName, this.state);
    }
    // Always return cleanly to IDLE (never freeze)
    if (this.state !== ANIM_STATES.VICTORY) {
      this.playIdle();
    }
  }

  /**
   * Vẽ frame hiện tại với điểm neo cố định tại chân (x, y), chiều cao mục tiêu chuẩn hóa
   */
  render(ctx, x, y, targetHeight = 315) {
    const def = this.currentAnimDef;
    if (!def) return;

    const img = this.assets.getByPath(def.sheet);
    if (!img) return;

    const cols = Math.max(1, def.cols || 1);
    const rows = Math.max(1, def.rows || 1);
    const fw = img.width / cols;
    const fh = img.height / rows;
    const col = this.frameIndex % cols;
    const row = Math.floor(this.frameIndex / cols);

    const sx = col * fw;
    const sy = row * fh;
    const aspect = fw / fh;
    const drawH = targetHeight;
    const drawW = drawH * aspect;

    ctx.save();
    ctx.translate(x, y);

    // Subtle alive combat motion while feet stay 100% locked to groundY (anchor: 0.5, 1.0)
    const now = performance.now() * 0.0045;
    let breathY = 1.0;
    let breathX = 1.0;
    let lungeOffsetX = 0;

    if (this.state === ANIM_STATES.IDLE || this.state === ANIM_STATES.VICTORY) {
      breathY = 1 + Math.sin(now) * 0.016;
      breathX = 1 - Math.sin(now) * 0.008;
    } else if (this.state === ANIM_STATES.ATTACKING) {
      const p = Math.min(1, this.stateElapsed / Math.max(0.15, this.durationOverride || 0.22));
      const snap = Math.sin(p * Math.PI);
      lungeOffsetX = this.direction * snap * 26;
      breathX = 1 + snap * 0.05;
      breathY = 1 - snap * 0.025;
    } else if (this.state === ANIM_STATES.HURT) {
      lungeOffsetX = -this.direction * Math.sin(this.stateElapsed * 42) * 10;
    } else if (this.state === ANIM_STATES.CASTING_SKILL || this.state === ANIM_STATES.TRANSFORMING) {
      breathY = 1 + Math.sin(now * 3.2) * 0.024;
    }

    ctx.translate(lungeOffsetX, 0);

    // Flip horizontally only when single sheet has naturalFacing opposite to current direction
    const naturalFacing = def.naturalFacing ?? 1;
    const flipSign = this.direction !== naturalFacing ? -1 : 1;
    ctx.scale(flipSign * breathX, breathY);

    // Anchor at bottom-center (0.5, 1.0) so feet stay locked to groundY
    ctx.drawImage(img, sx, sy, fw, fh, -drawW / 2, -drawH, drawW, drawH);
    ctx.restore();
  }
}
