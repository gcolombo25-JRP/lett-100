// ============================================================================
// 톡톡 100자문 — 방울 부유 물리 & 겹침 방지 원형 반발 엔진 + 물방울 파티클
// ============================================================================

const MIN_DIAMETER = 76;
const MAX_DIAMETER = 90;
const MIN_BUBBLE_GAP = 8;
const SOFT_CUSHION_EXTRA = 16;
const WALL_PADDING = 8;
const WALL_BUFFER = 18;
const MAX_SPEED = 30; // px/s: 아주 천천히 둥둥 떠다니는 속도
const MIN_SPEED = 8;  // px/s: 멈추지 않고 잔잔히 흐르는 최소 속도

/**
 * 스테이지 크기에 맞춰 권장 방울 개수(10~12개)와 직경(76~90px)을 계산한다.
 */
export function computeBubbleLayoutParams(width, height) {
  const safeW = Math.max(280, width || 360);
  const safeH = Math.max(260, height || 400);
  const minDim = Math.min(safeW, safeH);
  const area = safeW * safeH;

  // 아주 좁은 화면(<115,000px²)에서만 70px까지 여유 축소, 일반 모바일은 76~90px
  const floorDiameter = area < 115000 ? 70 : MIN_DIAMETER;
  const rawDiameter = Math.round(floorDiameter + ((minDim - 320) / 140) * 14);
  const diameter = Math.max(floorDiameter, Math.min(MAX_DIAMETER, rawDiameter));
  const count = area >= 225000 ? 12 : area >= 185000 ? 11 : 10;

  return { diameter, count };
}

/**
 * 모든 방울이 벽 안에 머물며 서로 절대 겹치지 않도록 위치 보정 및 접근 속도 감쇠를 수행한다.
 */
export function resolveBubbleOverlaps(bubbles, width, height, minGap = MIN_BUBBLE_GAP, iterations = 3) {
  const active = bubbles.filter((b) => b.active);

  for (let iter = 0; iter < iterations; iter += 1) {
    // 1. 방울 간 겹침 방지 (부드러운 비탄성 분리)
    for (let i = 0; i < active.length; i += 1) {
      const a = active[i];
      for (let j = i + 1; j < active.length; j += 1) {
        const b = active[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let distSq = dx * dx + dy * dy;
        const minDist = a.r + b.r + minGap;

        if (distSq < minDist * minDist) {
          let dist = Math.sqrt(distSq);
          if (dist < 0.001) {
            const angle = (i * 1.7 + j * 2.3) % (Math.PI * 2);
            dx = Math.cos(angle);
            dy = Math.sin(angle);
            dist = 1;
          }
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = minDist - dist;

          a.x -= nx * overlap * 0.5;
          a.y -= ny * overlap * 0.5;
          b.x += nx * overlap * 0.5;
          b.y += ny * overlap * 0.5;

          // 서로 가까워지는 상대 속도만 부드럽게 반전/감쇠 (튀는 현상 방지)
          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const relNormal = rvx * nx + rvy * ny;
          if (relNormal < 0) {
            const impulse = -(1 + 0.25) * relNormal * 0.5;
            a.vx -= impulse * nx;
            a.vy -= impulse * ny;
            b.vx += impulse * nx;
            b.vy += impulse * ny;
          }
        }
      }
    }

    // 2. 스테이지 경계 고정 및 부드러운 반사
    for (const b of active) {
      const minX = b.r + WALL_PADDING;
      const maxX = Math.max(minX, width - b.r - WALL_PADDING);
      const minY = b.r + WALL_PADDING;
      const maxY = Math.max(minY, height - b.r - WALL_PADDING);

      if (b.x < minX) {
        b.x = minX;
        if (b.vx < 0) b.vx = Math.abs(b.vx) * 0.6;
      } else if (b.x > maxX) {
        b.x = maxX;
        if (b.vx > 0) b.vx = -Math.abs(b.vx) * 0.6;
      }

      if (b.y < minY) {
        b.y = minY;
        if (b.vy < 0) b.vy = Math.abs(b.vy) * 0.6;
      } else if (b.y > maxY) {
        b.y = maxY;
        if (b.vy > 0) b.vy = -Math.abs(b.vy) * 0.6;
      }
    }
  }
}

/**
 * 한 프레임(dt초) 동안 방울들의 저속 부유 및 반발력을 적분한다.
 */
export function stepBubbles(bubbles, width, height, dt, elapsedTime) {
  const active = bubbles.filter((b) => b.active);

  // 1. 부드러운 물속 부유력 + 벽면 완충력
  for (const b of active) {
    const axDrift = Math.cos(elapsedTime * b.freqX + b.phaseX) * b.driftAmp;
    const ayDrift = Math.sin(elapsedTime * b.freqY + b.phaseY) * b.driftAmp;

    b.vx += axDrift * dt;
    b.vy += ayDrift * dt;

    // 벽 근처에서 서서히 방향 선회
    const leftEdge = b.r + WALL_PADDING + WALL_BUFFER;
    const rightEdge = width - b.r - WALL_PADDING - WALL_BUFFER;
    const topEdge = b.r + WALL_PADDING + WALL_BUFFER;
    const bottomEdge = height - b.r - WALL_PADDING - WALL_BUFFER;

    if (b.x < leftEdge) b.vx += ((leftEdge - b.x) / WALL_BUFFER) * 26 * dt;
    if (b.x > rightEdge) b.vx -= ((b.x - rightEdge) / WALL_BUFFER) * 26 * dt;
    if (b.y < topEdge) b.vy += ((topEdge - b.y) / WALL_BUFFER) * 26 * dt;
    if (b.y > bottomEdge) b.vy -= ((b.y - bottomEdge) / WALL_BUFFER) * 26 * dt;
  }

  // 2. 방울 간 근접 완충 반발력 (부딪히기 전부터 살짝 비켜 가도록 유도)
  for (let i = 0; i < active.length; i += 1) {
    const a = active[i];
    for (let j = i + 1; j < active.length; j += 1) {
      const b = active[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distSq = dx * dx + dy * dy;
      const softDist = a.r + b.r + MIN_BUBBLE_GAP + SOFT_CUSHION_EXTRA;

      if (distSq > 0.0001 && distSq < softDist * softDist) {
        const dist = Math.sqrt(distSq);
        const factor = (softDist - dist) / SOFT_CUSHION_EXTRA;
        const push = Math.min(1.5, factor) * 42 * dt;
        const nx = dx / dist;
        const ny = dy / dist;

        a.vx -= nx * push;
        a.vy -= ny * push;
        b.vx += nx * push;
        b.vy += ny * push;
      }
    }
  }

  // 3. 유체 저항 + 저속 제한 + 위치 갱신
  const drag = Math.exp(-0.45 * dt);
  for (const b of active) {
    b.vx *= drag;
    b.vy *= drag;

    const speed = Math.hypot(b.vx, b.vy);
    if (speed > MAX_SPEED) {
      const scale = MAX_SPEED / speed;
      b.vx *= scale;
      b.vy *= scale;
    } else if (speed < MIN_SPEED) {
      if (speed < 0.01) {
        const angle = b.phaseX + elapsedTime;
        b.vx = Math.cos(angle) * MIN_SPEED;
        b.vy = Math.sin(angle) * MIN_SPEED;
      } else {
        const scale = MIN_SPEED / speed;
        b.vx *= scale;
        b.vy *= scale;
      }
    }

    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }

  // 4. 최종 위치 겹침 0% 보장
  resolveBubbleOverlaps(bubbles, width, height, MIN_BUBBLE_GAP, 4);
}

export class BubbleStageEngine {
  constructor({ stageEl, layerEl, canvasEl }) {
    this.stageEl = stageEl;
    this.layerEl = layerEl;
    this.canvasEl = canvasEl;
    this.ctx = canvasEl ? canvasEl.getContext('2d') : null;

    this.width = 360;
    this.height = 420;
    this.bubbles = [];
    this.particles = [];
    this.rings = [];
    this.floatTexts = [];
    this.ambientPetals = [];

    this.rafId = null;
    this.lastTime = 0;
    this.elapsedTime = 0;
    this.running = false;
  }

  measure() {
    if (!this.stageEl) return;
    const rect = this.stageEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      this.width = rect.width;
      this.height = rect.height;
    }

    if (this.canvasEl && this.ctx) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvasEl.width = Math.round(this.width * dpr);
      this.canvasEl.height = Math.round(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  resize() {
    this.measure();
    if (this.bubbles.length > 0) {
      resolveBubbleOverlaps(this.bubbles, this.width, this.height, MIN_BUBBLE_GAP, 8);
      this._renderBubbleDOM();
    }
  }

  /**
   * 문제에 해당하는 방울들을 겹치지 않게 배치하고 부유 루프를 시작한다.
   */
  spawnBubbles(items, mode) {
    this.clear();
    this.measure();

    const { diameter } = computeBubbleLayoutParams(this.width, this.height);
    const radius = diameter / 2;

    const minX = radius + WALL_PADDING;
    const maxX = Math.max(minX + 1, this.width - radius - WALL_PADDING);
    const minY = radius + WALL_PADDING;
    const maxY = Math.max(minY + 1, this.height - radius - WALL_PADDING);

    const cols = this.width >= 410 ? 4 : 3;
    const rows = Math.ceil(items.length / cols);
    const cellW = (maxX - minX) / Math.max(1, cols - 1 || 1);
    const cellH = (maxY - minY) / Math.max(1, rows - 1 || 1);

    items.forEach((item, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);

      const baseX = cols > 1 ? minX + col * cellW : (minX + maxX) / 2;
      const baseY = rows > 1 ? minY + row * cellH : (minY + maxY) / 2;
      const jitterX = (Math.random() - 0.5) * Math.min(24, cellW * 0.35);
      const jitterY = (Math.random() - 0.5) * Math.min(24, cellH * 0.35);

      const angle = Math.random() * Math.PI * 2;
      const speed = 10 + Math.random() * 12;

      const el = document.createElement('button');
      el.type = 'button';
      el.className = mode === 'hard' ? 'bubble bubble--hard' : 'bubble';
      el.style.width = `${diameter}px`;
      el.style.height = `${diameter}px`;
      el.setAttribute('aria-label', mode === 'hard' ? item.hanja : `${item.hanja} ${item.eum}`);

      const innerEl = document.createElement('span');
      innerEl.className = 'bubble-inner';

      const hanjaEl = document.createElement('span');
      hanjaEl.className = 'bubble-hanja';
      hanjaEl.textContent = item.hanja;
      innerEl.appendChild(hanjaEl);

      if (mode !== 'hard') {
        const eumEl = document.createElement('span');
        eumEl.className = 'bubble-eum';
        eumEl.textContent = item.eum;
        innerEl.appendChild(eumEl);
      }

      el.appendChild(innerEl);
      this.layerEl.appendChild(el);

      this.bubbles.push({
        id: index,
        hanja: item.hanja,
        eum: item.eum,
        isTarget: Boolean(item.isTarget),
        x: Math.max(minX, Math.min(maxX, baseX + jitterX)),
        y: Math.max(minY, Math.min(maxY, baseY + jitterY)),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: radius,
        phaseX: Math.random() * Math.PI * 2,
        phaseY: Math.random() * Math.PI * 2,
        freqX: 0.45 + Math.random() * 0.45,
        freqY: 0.45 + Math.random() * 0.45,
        driftAmp: 9 + Math.random() * 6,
        active: true,
        el,
        innerEl,
      });
    });

    // 첫 프레임부터 겹침 0% 보장
    resolveBubbleOverlaps(this.bubbles, this.width, this.height, MIN_BUBBLE_GAP, 40);
    this._initAmbientPetals();
    this._renderBubbleDOM();
    this.start();
  }

  _initAmbientPetals() {
    this.ambientPetals = Array.from({ length: 6 }, (_, idx) => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      vx: -6 + Math.random() * 12,
      vy: 8 + Math.random() * 8,
      size: 4.5 + Math.random() * 3.5,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.9,
      phase: idx * 1.1,
      alpha: 0.16 + Math.random() * 0.1,
    }));
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      this.elapsedTime += dt;

      stepBubbles(this.bubbles, this.width, this.height, dt, this.elapsedTime);
      this._renderBubbleDOM();
      this._stepAndDrawParticles(dt);

      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  clear() {
    this.stop();
    this.bubbles = [];
    this.particles = [];
    this.rings = [];
    this.floatTexts = [];
    this.ambientPetals = [];
    if (this.layerEl) {
      this.layerEl.innerHTML = '';
    }
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.width, this.height);
    }
  }

  /**
   * 터치 좌표를 기준으로 가장 가까운 활성 방울을 찾는다 (시니어 배려 +10px 여유 반경).
   */
  findBubbleAt(clientX, clientY) {
    if (!this.stageEl) return null;
    const rect = this.stageEl.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;

    let closest = null;
    let bestDistSq = Infinity;

    for (const b of this.bubbles) {
      if (!b.active) continue;
      const hitRadius = b.r + 10;
      const dx = px - b.x;
      const dy = py - b.y;
      const distSq = dx * dx + dy * dy;
      if (distSq <= hitRadius * hitRadius && distSq < bestDistSq) {
        bestDistSq = distSq;
        closest = b;
      }
    }
    return closest;
  }

  getBubbleCenterClient(bubble) {
    if (!bubble || !this.stageEl) return null;
    const rect = this.stageEl.getBoundingClientRect();
    return {
      x: rect.left + bubble.x,
      y: rect.top + bubble.y,
    };
  }

  spawnWaterRipple(clientX, clientY) {
    if (!this.stageEl) return;
    const rect = this.stageEl.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || y < 0 || x > this.width || y > this.height) return;

    this.rings.push(
      { x, y, r: 4, maxR: 38, life: 0, maxLife: 0.45, color: 'rgba(46, 107, 98, 0.42)' },
      { x, y, r: 2, maxR: 24, life: 0, maxLife: 0.34, color: 'rgba(100, 166, 156, 0.36)' }
    );
  }

  popBubble(bubble, options = {}) {
    if (!bubble || !bubble.active) return;
    bubble.active = false;
    bubble.el.classList.remove('is-hint', 'is-wrong');
    bubble.el.classList.add('is-popping');
    this.spawnPopParticles(bubble.x, bubble.y, options);

    window.setTimeout(() => {
      if (bubble.el && bubble.el.parentNode) {
        bubble.el.parentNode.removeChild(bubble.el);
      }
    }, 170);
  }

  shakeBubble(bubble) {
    if (!bubble || !bubble.active) return;
    bubble.el.classList.remove('is-wrong');
    // 같은 방울 연속 오답 시 애니메이션 재실행 보장
    void bubble.innerEl.offsetWidth;
    bubble.el.classList.add('is-wrong');
    window.setTimeout(() => {
      if (bubble.el) {
        bubble.el.classList.remove('is-wrong');
      }
    }, 380);
  }

  setHintHanja(targetHanja) {
    for (const b of this.bubbles) {
      if (!b.active) continue;
      if (targetHanja && b.hanja === targetHanja) {
        b.el.classList.add('is-hint');
      } else {
        b.el.classList.remove('is-hint');
      }
    }
  }

  spawnPopParticles(x, y, options = {}) {
    const isGold = Boolean(options.isGold);
    const colors = isGold
      ? ['#C7932B', '#F4C95D', '#C83E37', '#FFFFFF']
      : ['#2E6B62', '#64A69C', '#C83E37', '#FFFFFF'];
    const count = 16;

    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 75 + Math.random() * 120;
      this.particles.push({
        kind: i % 4 === 0 ? 'petal' : 'dot',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 2.8 + Math.random() * 4.2,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 6,
        life: 0,
        maxLife: 0.4 + Math.random() * 0.24,
        color: i % 4 === 0 ? (isGold ? '#F2CA63' : '#F4BEC0') : colors[i % colors.length],
      });
    }

    // 물결 파동 링 2개
    this.rings.push(
      {
        x,
        y,
        r: 16,
        maxR: 56,
        life: 0,
        maxLife: 0.36,
        color: isGold ? 'rgba(199, 147, 43, 0.55)' : 'rgba(46, 107, 98, 0.55)',
      },
      { x, y, r: 8, maxR: 42, life: 0, maxLife: 0.28, color: 'rgba(200, 62, 55, 0.4)' }
    );

    if (options.scoreText) {
      this.floatTexts.push({
        x,
        y: y - 10,
        text: options.scoreText,
        color: isGold ? '#8C5B0E' : '#C83E37',
        life: 0,
        maxLife: 0.72,
      });
    }
  }

  spawnCelebrationParticles(isDouble = false) {
    const cx = this.width * 0.5;
    const cy = this.height * 0.42;
    const colors = isDouble
      ? ['#C7932B', '#F4C95D', '#C83E37', '#F4BEC0']
      : ['#C83E37', '#C7932B', '#2E6B62', '#F4BEC0'];
    for (let i = 0; i < 28; i += 1) {
      const angle = (Math.PI * 2 * i) / 28 + Math.random() * 0.25;
      const speed = 85 + Math.random() * 155;
      this.particles.push({
        kind: i % 2 === 0 ? 'petal' : 'dot',
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 24,
        radius: 3.4 + Math.random() * 4.6,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 5,
        life: 0,
        maxLife: 0.62 + Math.random() * 0.28,
        color: colors[i % colors.length],
      });
    }
  }

  _renderBubbleDOM() {
    for (const b of this.bubbles) {
      if (!b.active) continue;
      const tx = (b.x - b.r).toFixed(2);
      const ty = (b.y - b.r).toFixed(2);
      b.el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
    }
  }

  _stepAndDrawParticles(dt) {
    if (!this.ctx) return;
    this.ctx.clearRect(0, 0, this.width, this.height);

    // 1. 배경에 잔잔히 떠다니는 매화 꽃잎 (시선 분산 없는 은은한 투명도)
    for (const petal of this.ambientPetals) {
      petal.x += (petal.vx + Math.sin(this.elapsedTime * 0.7 + petal.phase) * 5) * dt;
      petal.y += petal.vy * dt;
      petal.rot += petal.vRot * dt;

      if (petal.y > this.height + 12) petal.y = -12;
      if (petal.x < -12) petal.x = this.width + 12;
      if (petal.x > this.width + 12) petal.x = -12;

      this.ctx.save();
      this.ctx.translate(petal.x, petal.y);
      this.ctx.rotate(petal.rot);
      this.ctx.globalAlpha = petal.alpha;
      this.ctx.fillStyle = '#E8A5A8';
      this.ctx.beginPath();
      this.ctx.ellipse(0, 0, petal.size, petal.size * 0.58, 0, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();
    }

    // 2. 물결 파동 링
    for (let i = this.rings.length - 1; i >= 0; i -= 1) {
      const ring = this.rings[i];
      ring.life += dt;
      if (ring.life >= ring.maxLife) {
        this.rings.splice(i, 1);
        continue;
      }
      const t = ring.life / ring.maxLife;
      const radius = ring.r + (ring.maxR - ring.r) * t;
      this.ctx.save();
      this.ctx.globalAlpha = 1 - t;
      this.ctx.strokeStyle = ring.color;
      this.ctx.lineWidth = 2.5 * (1 - t * 0.5);
      this.ctx.beginPath();
      this.ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
      this.ctx.stroke();
      this.ctx.restore();
    }

    // 3. 물방울 파편 & 매화 꽃잎
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      const drag = Math.exp(-3.2 * dt);
      p.vx *= drag;
      p.vy *= drag;
      p.vy += 45 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.vRot) p.rot += p.vRot * dt;

      const t = p.life / p.maxLife;
      this.ctx.save();
      this.ctx.globalAlpha = Math.max(0, 1 - t);
      this.ctx.fillStyle = p.color;
      if (p.kind === 'petal') {
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate(p.rot || 0);
        this.ctx.beginPath();
        this.ctx.ellipse(0, 0, p.radius * 1.25, p.radius * 0.68, 0, 0, Math.PI * 2);
        this.ctx.fill();
      } else {
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.radius * (1 - t * 0.35), 0, Math.PI * 2);
        this.ctx.fill();
      }
      this.ctx.restore();
    }

    // 4. 떠오르는 점수 텍스트 (+25, +30 등)
    for (let i = this.floatTexts.length - 1; i >= 0; i -= 1) {
      const ft = this.floatTexts[i];
      ft.life += dt;
      if (ft.life >= ft.maxLife) {
        this.floatTexts.splice(i, 1);
        continue;
      }
      const t = ft.life / ft.maxLife;
      const yOffset = -38 * (1 - Math.pow(1 - t, 2));
      this.ctx.save();
      this.ctx.globalAlpha = t < 0.7 ? 1 : Math.max(0, (1 - t) / 0.3);
      this.ctx.font = "800 22px 'Noto Serif KR', 'Batang', serif";
      this.ctx.textAlign = 'center';
      this.ctx.lineWidth = 4;
      this.ctx.strokeStyle = 'rgba(255, 253, 248, 0.92)';
      this.ctx.strokeText(ft.text, ft.x, ft.y + yOffset);
      this.ctx.fillStyle = ft.color;
      this.ctx.fillText(ft.text, ft.x, ft.y + yOffset);
      this.ctx.restore();
    }
  }
}

/**
 * 전체 화면 오버레이 효과 엔진:
 * 방울 -> 상단 도장 칸으로 날아가는 인주 빛방울 궤적 + 결과 화면 꽃잎/금박 축하
 */
export class ScreenFxEngine {
  constructor({ canvasEl, containerEl }) {
    this.canvasEl = canvasEl;
    this.containerEl = containerEl;
    this.ctx = canvasEl ? canvasEl.getContext('2d') : null;
    this.width = 400;
    this.height = 700;
    this.orbs = [];
    this.particles = [];
    this.rings = [];
    this.rafId = null;
    this.lastTime = 0;
  }

  measure() {
    if (!this.containerEl || !this.canvasEl || !this.ctx) return;
    const rect = this.containerEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      this.width = rect.width;
      this.height = rect.height;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvasEl.width = Math.round(this.width * dpr);
    this.canvasEl.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _ensureRunning() {
    if (this.rafId !== null) return;
    this.measure();
    this.lastTime = performance.now();
    const tick = (now) => {
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      this._step(dt);

      if (this.orbs.length === 0 && this.particles.length === 0 && this.rings.length === 0) {
        this.rafId = null;
        if (this.ctx) {
          this.ctx.clearRect(0, 0, this.width, this.height);
        }
        return;
      }
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  clear() {
    this.orbs = [];
    this.particles = [];
    this.rings = [];
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.width, this.height);
    }
  }

  launchSealOrb({ fromX, fromY, toX, toY, isGold = false, onArrive }) {
    if (!this.containerEl || !this.ctx) {
      if (typeof onArrive === 'function') onArrive();
      return;
    }
    const rect = this.containerEl.getBoundingClientRect();
    const sx = fromX - rect.left;
    const sy = fromY - rect.top;
    const ex = toX - rect.left;
    const ey = toY - rect.top;

    // 살짝 곡선을 그리며 날아가는 중간 제어점
    const sideBend = sx < ex ? -32 : 32;
    const cx = (sx + ex) * 0.5 + sideBend;
    const cy = Math.min(sy, ey) - 36;

    this.orbs.push({
      sx,
      sy,
      cx,
      cy,
      ex,
      ey,
      isGold,
      life: 0,
      dur: 0.19,
      onArrive,
    });
    this._ensureRunning();
  }

  spawnResultCelebration() {
    if (!this.containerEl || !this.ctx) return;
    this.measure();
    const colors = ['#F2B5B8', '#E98B92', '#F4C95D', '#C83E37'];
    for (let i = 0; i < 36; i += 1) {
      const fromTop = i < 26;
      this.particles.push({
        kind: i % 3 === 0 ? 'gold' : 'petal',
        x: fromTop ? Math.random() * this.width : (i % 2 === 0 ? 12 : this.width - 12),
        y: fromTop ? -10 - Math.random() * 80 : 60 + Math.random() * 140,
        vx: (Math.random() - 0.5) * 48,
        vy: 65 + Math.random() * 75,
        gravity: 22,
        drag: 0.45,
        size: 5 + Math.random() * 4.5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 4.2,
        swayPhase: Math.random() * Math.PI * 2,
        life: 0,
        maxLife: 2.1 + Math.random() * 0.9,
        color: colors[i % colors.length],
      });
    }
    this._ensureRunning();
  }

  _spawnImpactBurst(x, y, isGold) {
    this.rings.push({
      x,
      y,
      r: 14,
      maxR: 46,
      life: 0,
      maxLife: 0.32,
      color: isGold ? 'rgba(199, 147, 43, 0.72)' : 'rgba(200, 62, 55, 0.65)',
    });
    for (let i = 0; i < 8; i += 1) {
      const angle = (Math.PI * 2 * i) / 8 + Math.random() * 0.3;
      const speed = 65 + Math.random() * 65;
      this.particles.push({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 110,
        drag: 3.2,
        size: 2.6 + Math.random() * 2,
        rot: 0,
        vRot: 0,
        swayPhase: 0,
        life: 0,
        maxLife: 0.34,
        color: isGold ? '#F4C95D' : '#E25B53',
      });
    }
  }

  _step(dt) {
    if (!this.ctx) return;
    this.ctx.clearRect(0, 0, this.width, this.height);

    // 1. 날아가는 인주 빛방울
    for (let i = this.orbs.length - 1; i >= 0; i -= 1) {
      const o = this.orbs[i];
      o.life += dt;
      const t = Math.min(1, o.life / o.dur);
      const u = 1 - t;
      const x = u * u * o.sx + 2 * u * t * o.cx + t * t * o.ex;
      const y = u * u * o.sy + 2 * u * t * o.cy + t * t * o.ey;

      // 꼬리 잔상 점 추가
      this.particles.push({
        kind: 'spark',
        x: x + (Math.random() - 0.5) * 4,
        y: y + (Math.random() - 0.5) * 4,
        vx: 0,
        vy: 10,
        gravity: 0,
        drag: 4,
        size: 3.4,
        rot: 0,
        vRot: 0,
        swayPhase: 0,
        life: 0,
        maxLife: 0.16,
        color: o.isGold ? '#F4C95D' : '#E0574F',
      });

      this.ctx.save();
      this.ctx.fillStyle = o.isGold ? '#C7932B' : '#C83E37';
      this.ctx.shadowColor = o.isGold ? 'rgba(244, 201, 93, 0.8)' : 'rgba(200, 62, 55, 0.7)';
      this.ctx.shadowBlur = 12;
      this.ctx.beginPath();
      this.ctx.arc(x, y, 8.5, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.fillStyle = '#FFFDF8';
      this.ctx.beginPath();
      this.ctx.arc(x - 2, y - 2, 3, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();

      if (t >= 1) {
        this.orbs.splice(i, 1);
        this._spawnImpactBurst(o.ex, o.ey, o.isGold);
        if (typeof o.onArrive === 'function') {
          o.onArrive();
        }
      }
    }

    // 2. 도장 충격 파동 링
    for (let i = this.rings.length - 1; i >= 0; i -= 1) {
      const ring = this.rings[i];
      ring.life += dt;
      if (ring.life >= ring.maxLife) {
        this.rings.splice(i, 1);
        continue;
      }
      const t = ring.life / ring.maxLife;
      const radius = ring.r + (ring.maxR - ring.r) * t;
      this.ctx.save();
      this.ctx.globalAlpha = 1 - t;
      this.ctx.strokeStyle = ring.color;
      this.ctx.lineWidth = 3 * (1 - t * 0.5);
      this.ctx.beginPath();
      this.ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
      this.ctx.stroke();
      this.ctx.restore();
    }

    // 3. 꽃잎 / 금박 / 반짝임 파티클
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      const dragFactor = Math.exp(-p.drag * dt);
      p.vx *= dragFactor;
      p.vy *= dragFactor;
      p.vy += p.gravity * dt;
      const sway = p.kind === 'petal' ? Math.sin(p.life * 3.5 + p.swayPhase) * 28 * dt : 0;
      p.x += p.vx * dt + sway;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;

      const t = p.life / p.maxLife;
      const alpha = t < 0.72 ? 1 : Math.max(0, (1 - t) / 0.28);
      this.ctx.save();
      this.ctx.globalAlpha = alpha;
      this.ctx.fillStyle = p.color;
      if (p.kind === 'petal') {
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate(p.rot);
        this.ctx.beginPath();
        this.ctx.ellipse(0, 0, p.size, p.size * 0.58, 0, 0, Math.PI * 2);
        this.ctx.fill();
      } else if (p.kind === 'gold') {
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate(p.rot);
        this.ctx.fillRect(-p.size * 0.55, -p.size * 0.35, p.size * 1.1, p.size * 0.7);
      } else {
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size * (1 - t * 0.4), 0, Math.PI * 2);
        this.ctx.fill();
      }
      this.ctx.restore();
    }
  }
}
