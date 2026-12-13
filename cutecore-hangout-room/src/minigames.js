import { EXTRA_MINIGAMES_META, launchExtraMinigame } from './minigameExtras.js';

/**
 * Fun Cutecore Minigames Hub (23 Playable Minigames!):
 * Original 3 + 20 interactive arcade, puzzle, reflex & strategy games.
 */

const STARS_STORAGE_KEY = 'cutecore_stars_v1';

export class MinigamesManager {
  constructor({ musicPlayer, onStarsChange }) {
    this.musicPlayer = musicPlayer;
    this.onStarsChange = onStarsChange;
    this.stars = 0;
    try { localStorage.removeItem(STARS_STORAGE_KEY); } catch {}

    this.modal = document.getElementById('minigames-modal');
    this.stageEl = document.getElementById('minigame-stage');
    this.activeCleanup = null;

    this._bindModal();
    if (this.onStarsChange) this.onStarsChange(this.stars);
  }

  addStars(amount) {
    this.stars = Math.max(0, this.stars + amount);
    if (this.onStarsChange) this.onStarsChange(this.stars);
  }

  _bindModal() {
    document.getElementById('toggle-minigames-btn').addEventListener('click', () => {
      this.modal.classList.remove('hidden');
      this.showMenu();
    });
    document.getElementById('close-minigames-btn').addEventListener('click', () => {
      this.close();
    });
    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal) this.close();
    });
  }

  setCleanup(fn) {
    if (this.activeCleanup && this.activeCleanup !== fn) {
      try { this.activeCleanup(); } catch (_) {}
    }
    this.activeCleanup = fn || null;
  }

  close() {
    if (this.activeCleanup) {
      this.activeCleanup();
      this.activeCleanup = null;
    }
    this.modal.classList.add('hidden');
  }

  showMenu() {
    if (this.activeCleanup) {
      this.activeCleanup();
      this.activeCleanup = null;
    }
    const coreGames = [
      { id: 'catch', emoji: '🍓', title: 'Strawberry Catch', desc: 'Catch falling berries & boba, dodge bombs!' },
      { id: 'rhythm', emoji: '🎵', title: 'Cutecore Rhythm Tap', desc: 'Tap D / F / J / K to hit pastel notes!' },
      { id: 'memory', emoji: '🎀', title: 'Pastel Memory Match', desc: 'Match all 8 cute pairs in fewest flips!' },
    ];
    const allGames = [...coreGames, ...EXTRA_MINIGAMES_META];
    this.stageEl.innerHTML = `
      <input id="mg-search-input" class="name-input" type="text" placeholder="Search ${allGames.length} minigames..." autocomplete="off" style="margin-bottom:8px;" />
      <div class="mg-menu-grid" id="mg-menu-grid">
        ${allGames.map((g) => `
          <button class="mg-card" data-game="${g.id}" data-title="${g.title.toLowerCase()}" type="button">
            <div class="mg-emoji">${g.emoji}</div>
            <div class="mg-title">${g.title}</div>
            <div class="mg-desc">${g.desc}</div>
          </button>
        `).join('')}
      </div>
    `;
    const searchInput = document.getElementById('mg-search-input');
    searchInput?.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      this.stageEl.querySelectorAll('.mg-card').forEach((card) => {
        card.classList.toggle('hidden', q && !card.dataset.title.includes(q));
      });
    });
    this.stageEl.querySelectorAll('.mg-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const g = btn.dataset.game;
        if (g === 'catch') this.startStrawberryCatch();
        else if (g === 'rhythm') this.startRhythmTap();
        else if (g === 'memory') this.startMemoryMatch();
        else launchExtraMinigame(this, g);
      });
    });
  }

  startStrawberryCatch() {
    this.stageEl.innerHTML = `
      <div class="mg-topbar">
        <button class="chip-btn" id="mg-back-btn" type="button">&larr; Games</button>
        <span id="catch-hud" class="mg-hud-pill">Score: 0 &bull; Time: 30s</span>
      </div>
      <canvas id="catch-canvas" width="460" height="320" class="mg-canvas"></canvas>
      <div class="tiny-note" style="text-align:center;margin-top:6px;">Move mouse or press A / D / Arrow keys!</div>
    `;

    const canvas = document.getElementById('catch-canvas');
    const ctx = canvas.getContext('2d');
    const hud = document.getElementById('catch-hud');

    let basketX = canvas.width / 2;
    let score = 0;
    let timeLeft = 30;
    let items = [];
    let keys = { left: false, right: false };
    let running = true;

    const spawn = () => {
      const r = Math.random();
      const type = r < 0.16 ? 'bomb' : r < 0.32 ? 'star' : r < 0.65 ? 'berry' : 'boba';
      items.push({
        x: 24 + Math.random() * (canvas.width - 48),
        y: -20,
        vy: 115 + Math.random() * 90,
        type,
      });
    };

    const onKeyDown = (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
    };
    const onKeyUp = (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    };
    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      basketX = ((clientX - rect.left) / rect.width) * canvas.width;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('mousemove', onMove);
    canvas.addEventListener('touchstart', (e) => { e.preventDefault(); onMove(e); }, { passive: false });
    canvas.addEventListener('touchmove', (e) => { e.preventDefault(); onMove(e); }, { passive: false });

    let lastTime = performance.now();
    let spawnAcc = 0;
    let raf = 0;

    const loop = (now) => {
      if (!running) return;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      timeLeft = Math.max(0, timeLeft - dt);
      if (keys.left) basketX -= 320 * dt;
      if (keys.right) basketX += 320 * dt;
      basketX = Math.max(38, Math.min(canvas.width - 38, basketX));

      spawnAcc += dt;
      if (spawnAcc > 0.48) {
        spawnAcc = 0;
        spawn();
      }

      ctx.fillStyle = '#fff0f7';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.y += it.vy * dt;

        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const icon = it.type === 'berry' ? '🍓' : it.type === 'boba' ? '🧋' : it.type === 'star' ? '⭐' : '💣';
        ctx.fillText(icon, it.x, it.y);

        if (it.y > canvas.height - 46 && it.y < canvas.height - 14 && Math.abs(it.x - basketX) < 42) {
          if (it.type === 'bomb') {
            score = Math.max(0, score - 5);
            this.musicPlayer.playSfx('miss');
          } else {
            score += it.type === 'star' ? 5 : 2;
            this.musicPlayer.playSfx('pop');
          }
          items.splice(i, 1);
          continue;
        }
        if (it.y > canvas.height + 24) items.splice(i, 1);
      }

      // Draw pastel basket
      ctx.fillStyle = '#ff7fbe';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(basketX - 38, canvas.height - 38, 76, 22, 11);
      ctx.fill();
      ctx.stroke();

      hud.textContent = `Score: ${score} • Time: ${Math.ceil(timeLeft)}s`;

      if (timeLeft <= 0) {
        running = false;
        const earned = Math.max(1, Math.floor(score / 4));
        this.addStars(earned);
        this.musicPlayer.playSfx('win');
        ctx.fillStyle = 'rgba(92, 40, 68, 0.72)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 24px Fredoka, sans-serif';
        ctx.fillText(`Final Score: ${score}!`, canvas.width / 2, 136);
        ctx.font = '700 18px Fredoka, sans-serif';
        ctx.fillStyle = '#ffd6ec';
        ctx.fillText(`+${earned} Cutie Stars earned!`, canvas.width / 2, 174);
        return;
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    this.activeCleanup = () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
    document.getElementById('mg-back-btn').addEventListener('click', () => this.showMenu());
  }

  startRhythmTap() {
    this.stageEl.innerHTML = `
      <div class="mg-topbar">
        <button class="chip-btn" id="mg-back-btn" type="button">&larr; Games</button>
        <span id="rhythm-hud" class="mg-hud-pill">Score: 0 &bull; Combo: 0</span>
      </div>
      <canvas id="rhythm-canvas" width="420" height="320" class="mg-canvas"></canvas>
      <div class="chip-row" style="justify-content:center;margin-top:8px;">
        <button class="chip-btn active rhythm-lane-btn" data-lane="0" type="button">D</button>
        <button class="chip-btn active rhythm-lane-btn" data-lane="1" type="button">F</button>
        <button class="chip-btn active rhythm-lane-btn" data-lane="2" type="button">J</button>
        <button class="chip-btn active rhythm-lane-btn" data-lane="3" type="button">K</button>
      </div>
    `;

    const canvas = document.getElementById('rhythm-canvas');
    const ctx = canvas.getContext('2d');
    const hud = document.getElementById('rhythm-hud');
    const laneColors = ['#ff6eb4', '#ff9ec9', '#cbb0ff', '#a8e6cf'];
    const laneW = canvas.width / 4;
    const hitY = canvas.height - 44;

    let notes = [];
    let score = 0;
    let combo = 0;
    let timeLeft = 28;
    let feedback = '';
    let running = true;

    const triggerLane = (lane) => {
      if (!running) return;
      let bestIdx = -1;
      let bestDist = 42;
      notes.forEach((n, idx) => {
        if (n.lane === lane) {
          const d = Math.abs(n.y - hitY);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = idx;
          }
        }
      });

      if (bestIdx !== -1) {
        notes.splice(bestIdx, 1);
        combo++;
        const pts = bestDist < 16 ? 10 : 5;
        score += pts + Math.min(combo, 10);
        feedback = bestDist < 16 ? 'PERFECT! ♥' : 'GREAT!';
        this.musicPlayer.playSfx('pop');
      } else {
        combo = 0;
        feedback = 'MISS';
        this.musicPlayer.playSfx('miss');
      }
    };

    const onKeyDown = (e) => {
      const map = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3 };
      if (map[e.code] !== undefined) triggerLane(map[e.code]);
    };
    window.addEventListener('keydown', onKeyDown);
    this.stageEl.querySelectorAll('.rhythm-lane-btn').forEach((b) => {
      b.addEventListener('click', () => triggerLane(Number(b.dataset.lane)));
    });

    let lastTime = performance.now();
    let spawnAcc = 0;
    let raf = 0;

    const loop = (now) => {
      if (!running) return;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      timeLeft = Math.max(0, timeLeft - dt);

      spawnAcc += dt;
      if (spawnAcc > 0.42) {
        spawnAcc = 0;
        notes.push({ lane: Math.floor(Math.random() * 4), y: -18 });
      }

      ctx.fillStyle = '#fff5fa';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Lane dividers & target circles
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = 'rgba(255, 158, 201, 0.35)';
        ctx.beginPath();
        ctx.moveTo(i * laneW, 0);
        ctx.lineTo(i * laneW, canvas.height);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 198, 222, 0.45)';
        ctx.beginPath();
        ctx.arc(i * laneW + laneW / 2, hitY, 18, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = notes.length - 1; i >= 0; i--) {
        const n = notes[i];
        n.y += 175 * dt;
        ctx.fillStyle = laneColors[n.lane];
        ctx.beginPath();
        ctx.arc(n.lane * laneW + laneW / 2, n.y, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('♥', n.lane * laneW + laneW / 2, n.y + 1);

        if (n.y > canvas.height + 16) {
          notes.splice(i, 1);
          combo = 0;
        }
      }

      if (feedback) {
        ctx.fillStyle = '#ff3e96';
        ctx.font = '700 18px Fredoka, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(feedback, canvas.width / 2, 34);
      }

      hud.textContent = `Score: ${score} • Combo: ${combo} • ${Math.ceil(timeLeft)}s`;

      if (timeLeft <= 0) {
        running = false;
        const earned = Math.max(2, Math.floor(score / 35));
        this.addStars(earned);
        this.musicPlayer.playSfx('win');
        ctx.fillStyle = 'rgba(92, 40, 68, 0.72)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 24px Fredoka, sans-serif';
        ctx.fillText(`Rhythm Score: ${score}!`, canvas.width / 2, 136);
        ctx.font = '700 18px Fredoka, sans-serif';
        ctx.fillStyle = '#ffd6ec';
        ctx.fillText(`+${earned} Cutie Stars earned!`, canvas.width / 2, 174);
        return;
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    this.activeCleanup = () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
    };
    document.getElementById('mg-back-btn').addEventListener('click', () => this.showMenu());
  }

  startMemoryMatch() {
    const icons = ['🍓', '🧁', '🧋', '🎀', '🐰', '🌸', '💖', '⭐'];
    const deck = [...icons, ...icons].sort(() => Math.random() - 0.5);
    let flipped = [];
    let matched = new Set();
    let moves = 0;
    let locked = false;

    this.stageEl.innerHTML = `
      <div class="mg-topbar">
        <button class="chip-btn" id="mg-back-btn" type="button">&larr; Games</button>
        <span id="mem-hud" class="mg-hud-pill">Moves: 0 &bull; Pairs: 0 / 8</span>
      </div>
      <div id="mem-grid" class="mem-grid"></div>
    `;

    const grid = document.getElementById('mem-grid');
    const hud = document.getElementById('mem-hud');

    const render = () => {
      grid.innerHTML = '';
      deck.forEach((icon, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const isUp = flipped.includes(idx) || matched.has(idx);
        btn.className = 'mem-card' + (isUp ? ' open' : '') + (matched.has(idx) ? ' matched' : '');
        btn.textContent = isUp ? icon : '♡';
        btn.addEventListener('click', () => {
          if (locked || isUp) return;
          flipped.push(idx);
          this.musicPlayer.playSfx('pop');
          render();

          if (flipped.length === 2) {
            moves++;
            const [a, b] = flipped;
            if (deck[a] === deck[b]) {
              matched.add(a);
              matched.add(b);
              flipped = [];
              this.musicPlayer.playSfx('checkpoint');
              render();
              if (matched.size === deck.length) {
                const earned = Math.max(3, 12 - Math.floor(moves / 4));
                this.addStars(earned);
                this.musicPlayer.playSfx('win');
                hud.textContent = `You won in ${moves} moves! (+${earned} ★)`;
                return;
              }
            } else {
              locked = true;
              window.setTimeout(() => {
                flipped = [];
                locked = false;
                render();
              }, 620);
            }
          }
          hud.textContent = `Moves: ${moves} • Pairs: ${matched.size / 2} / 8`;
        });
        grid.appendChild(btn);
      });
    };
    render();

    this.activeCleanup = null;
    document.getElementById('mg-back-btn').addEventListener('click', () => this.showMenu());
  }
}
