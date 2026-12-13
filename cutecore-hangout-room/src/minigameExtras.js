/**
 * 20 Interactive Cutecore Minigames for MinigamesManager.
 */

export const EXTRA_MINIGAMES_META = [
  { id: 'reflex', emoji: '⏱️', title: 'Reaction Reflex', desc: 'Click the blossom the instant it turns emerald!' },
  { id: 'whack', emoji: '🐰', title: 'Whack-a-Bunny', desc: 'Boop popping bunnies, dodge bombs in 25s!' },
  { id: 'simon', emoji: '🔮', title: 'Simon Pastel', desc: 'Repeat the glowing 4-color melody sequence!' },
  { id: 'flappy', emoji: '☁️', title: 'Flappy Cloud', desc: 'Tap or Space to fly through candy pillars!' },
  { id: 'breakout', emoji: '🧱', title: 'Brick Breaker', desc: 'Bounce the star ball & smash 24 pastel bricks!' },
  { id: 'guess', emoji: '🔢', title: 'Number Quest', desc: 'Find the secret number (1-100) in 7 guesses!' },
  { id: 'slide2048', emoji: '🧩', title: 'Pastel 2048', desc: 'Slide & merge matching tiles up to 128+!' },
  { id: 'typing', emoji: '⌨️', title: 'Typing Dash', desc: 'Type cozy words fast within 25 seconds!' },
  { id: 'math', emoji: '➕', title: 'Math Sprint', desc: 'Solve quick math problems before time runs out!' },
  { id: 'rps', emoji: '✌️', title: 'Rock Paper Scissors', desc: 'Beat Mochi Bot in a Best-of-5 showdown!' },
  { id: 'tictactoe', emoji: '⭕', title: 'Tic-Tac-Toe', desc: 'Beat smart Mochi Bot on the 3x3 board!' },
  { id: 'snake', emoji: '🐍', title: 'Pastel Snake', desc: 'Eat floating strawberries without crashing!' },
  { id: 'coinflip', emoji: '🪙', title: 'Lucky Coin Streak', desc: 'Predict Heads/Tails & cash out your streak!' },
  { id: 'mines', emoji: '💎', title: 'Gem Sweeper', desc: 'Uncover safe diamonds on a 5x5 grid & cash out!' },
  { id: 'mastermind', emoji: '🔐', title: 'Code Cracker', desc: 'Crack the 4-color secret code in 7 tries!' },
  { id: 'sniper', emoji: '🎯', title: 'Target Sniper', desc: 'Click moving bullseyes cleanly for 20 seconds!' },
  { id: 'asteroid', emoji: '🚀', title: 'Meteor Dodger', desc: 'Steer the rocket left/right to dodge meteors!' },
  { id: 'colormatch', emoji: '🎨', title: 'Color Blend Match', desc: 'Mix RGB sliders to match the target shade!' },
  { id: 'bobarush', emoji: '🧋', title: 'Boba Order Rush', desc: 'Serve multi-ingredient drink orders super fast!' },
  { id: 'highlow', emoji: '🃏', title: 'High-Low Deck', desc: 'Guess Higher or Lower cleanly for 6 cards!' },
];

export function launchExtraMinigame(mgr, id) {
  const finishBanner = (title, stars) => {
    mgr.addStars(stars);
    mgr.musicPlayer.playSfx('win');
    return `<div style="margin-top:10px;padding:12px;border-radius:14px;background:#fff0f7;border:2px solid #ff9ec7;text-align:center;">
      <div style="font-family:Fredoka,sans-serif;font-size:17px;color:#5c2844;">${title}</div>
      <div style="font-weight:800;color:#ff3e96;margin-top:4px;">+${stars} Cutie Stars earned!</div>
    </div>`;
  };

  const backBtn = (hudText) => `
    <div class="mg-topbar">
      <button class="chip-btn" id="mg-back-btn" type="button">&larr; Games</button>
      <span id="mg-dyn-hud" class="mg-hud-pill">${hudText}</span>
    </div>`;

  const bindBack = () => {
    document.getElementById('mg-back-btn')?.addEventListener('click', () => mgr.showMenu());
  };

  // 1. REACTION REFLEX
  if (id === 'reflex') {
    let round = 0;
    let totalMs = 0;
    let state = 'wait';
    let greenAt = 0;
    let timer = 0;
    mgr.stageEl.innerHTML = `${backBtn('Round 1 / 5')}<button id="rx-pad" type="button" style="width:100%;height:220px;border-radius:18px;border:3px solid #fff;font-family:Fredoka,sans-serif;font-size:22px;font-weight:700;cursor:pointer;background:#ffd6e8;color:#5c2844;">Click to Start!</button><div id="rx-out"></div>`;
    const pad = document.getElementById('rx-pad');
    const hud = document.getElementById('mg-dyn-hud');
    const arm = () => {
      state = 'ready';
      pad.style.background = '#ff9eb8';
      pad.textContent = 'Wait for GREEN...';
      timer = window.setTimeout(() => {
        state = 'go';
        greenAt = performance.now();
        pad.style.background = '#66e8a8';
        pad.textContent = 'TAP NOW!';
      }, 900 + Math.random() * 1900);
    };
    pad.addEventListener('click', () => {
      if (state === 'wait') return arm();
      if (state === 'ready') {
        clearTimeout(timer);
        mgr.musicPlayer.playSfx('miss');
        pad.style.background = '#ffe680';
        pad.textContent = 'Too soon! Click to retry';
        state = 'wait';
        return;
      }
      if (state === 'go') {
        const ms = Math.round(performance.now() - greenAt);
        totalMs += ms;
        round++;
        mgr.musicPlayer.playSfx('pop');
        if (round >= 5) {
          state = 'done';
          const avg = Math.round(totalMs / 5);
          const earned = avg < 260 ? 6 : avg < 360 ? 4 : 2;
          pad.textContent = `Average: ${avg} ms!`;
          pad.style.background = '#e5d8ff';
          document.getElementById('rx-out').innerHTML = finishBanner(`⚡ Reaction Average: ${avg} ms`, earned);
        } else {
          hud.textContent = `Round ${round + 1} / 5 (Last: ${ms}ms)`;
          arm();
        }
      }
    });
    mgr.setCleanup(() => clearTimeout(timer));
    bindBack();
    return;
  }

  // 2. WHACK-A-BUNNY
  if (id === 'whack') {
    mgr.stageEl.innerHTML = `${backBtn('Score: 0 • 25s')}<div id="wk-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:8px;"></div>`;
    const grid = document.getElementById('wk-grid');
    const hud = document.getElementById('mg-dyn-hud');
    let score = 0;
    let time = 25;
    let activeIdx = -1;
    let activeKind = 'bunny';
    const cells = [];
    for (let i = 0; i < 9; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.style.cssText = 'height:76px;border-radius:16px;border:2px solid #ffc6de;background:#fff5fa;font-size:30px;cursor:pointer;';
      b.textContent = '🕳️';
      b.addEventListener('click', () => {
        if (i !== activeIdx || time <= 0) return;
        if (activeKind === 'bomb') { score = Math.max(0, score - 2); mgr.musicPlayer.playSfx('miss'); }
        else if (activeKind === 'gold') { score += 3; mgr.musicPlayer.playSfx('checkpoint'); }
        else { score += 1; mgr.musicPlayer.playSfx('pop'); }
        activeIdx = -1;
        b.textContent = '🕳️';
        hud.textContent = `Score: ${score} • ${time}s`;
      });
      grid.appendChild(b);
      cells.push(b);
    }
    const tick = window.setInterval(() => {
      time--;
      cells.forEach((c) => { c.textContent = '🕳️'; });
      if (time <= 0) {
        clearInterval(tick);
        clearInterval(popInt);
        const earned = Math.max(2, Math.floor(score / 3));
        mgr.stageEl.insertAdjacentHTML('beforeend', finishBanner(`🐰 Final Score: ${score}`, earned));
        return;
      }
      hud.textContent = `Score: ${score} • ${time}s`;
    }, 1000);
    const popInt = window.setInterval(() => {
      if (time <= 0) return;
      cells.forEach((c) => { c.textContent = '🕳️'; });
      activeIdx = Math.floor(Math.random() * 9);
      const r = Math.random();
      activeKind = r < 0.16 ? 'bomb' : r < 0.34 ? 'gold' : 'bunny';
      cells[activeIdx].textContent = activeKind === 'bomb' ? '💣' : activeKind === 'gold' ? '👑' : '🐰';
    }, 620);
    mgr.setCleanup(() => { clearInterval(tick); clearInterval(popInt); });
    bindBack();
    return;
  }

  // 3. SIMON PASTEL
  if (id === 'simon') {
    const cols = ['#ff5eb8', '#78c6ff', '#ffe066', '#8be8b6'];
    mgr.stageEl.innerHTML = `${backBtn('Level 1')}<div id="sm-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;"></div><div id="sm-out"></div>`;
    const grid = document.getElementById('sm-grid');
    const hud = document.getElementById('mg-dyn-hud');
    const seq = [];
    let userIdx = 0;
    let locked = true;
    const pads = cols.map((c, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.style.cssText = `height:110px;border-radius:18px;border:3px solid #fff;background:${c};opacity:0.62;cursor:pointer;font-size:28px;`;
      b.textContent = ['🌸', '💎', '⭐', '🍀'][idx];
      b.addEventListener('click', () => {
        if (locked) return;
        flash(idx, 220);
        if (seq[userIdx] === idx) {
          mgr.musicPlayer.playSfx('pop');
          userIdx++;
          if (userIdx >= seq.length) {
            if (seq.length >= 6) {
              locked = true;
              document.getElementById('sm-out').innerHTML = finishBanner('🔮 Mastered 6 Rounds!', 6);
            } else {
              locked = true;
              timers.push(window.setTimeout(nextRound, 600));
            }
          }
        } else {
          locked = true;
          mgr.musicPlayer.playSfx('miss');
          const earned = Math.max(1, seq.length - 1);
          document.getElementById('sm-out').innerHTML = finishBanner(`Reached Level ${seq.length}`, earned);
        }
      });
      grid.appendChild(b);
      return b;
    });
    const timers = [];
    const flash = (idx, dur = 380) => {
      pads[idx].style.opacity = '1';
      pads[idx].style.transform = 'scale(1.04)';
      timers.push(window.setTimeout(() => {
        pads[idx].style.opacity = '0.62';
        pads[idx].style.transform = 'scale(1)';
      }, dur));
    };
    const nextRound = () => {
      seq.push(Math.floor(Math.random() * 4));
      userIdx = 0;
      hud.textContent = `Level ${seq.length}`;
      locked = true;
      seq.forEach((padIdx, step) => {
        timers.push(window.setTimeout(() => {
          flash(padIdx, 360);
          mgr.musicPlayer.playSfx('pop');
          if (step === seq.length - 1) {
            timers.push(window.setTimeout(() => { locked = false; }, 420));
          }
        }, 450 + step * 520));
      });
    };
    nextRound();
    mgr.setCleanup(() => timers.forEach(clearTimeout));
    bindBack();
    return;
  }

  // 4. FLAPPY CLOUD
  if (id === 'flappy') {
    mgr.stageEl.innerHTML = `${backBtn('Score: 0')}<canvas id="fl-cv" width="440" height="300" class="mg-canvas"></canvas><div class="tiny-note" style="text-align:center;margin-top:6px;">Click canvas or press Space to flap!</div>`;
    const cv = document.getElementById('fl-cv');
    const ctx = cv.getContext('2d');
    const hud = document.getElementById('mg-dyn-hud');
    let by = 140, vy = 0, score = 0, alive = true, pipes = [{ x: 460, gap: 130, passed: false }];
    const flap = () => { if (alive) { vy = -245; mgr.musicPlayer.playSfx('pop'); } };
    const kd = (e) => { if (e.code === 'Space') { e.preventDefault(); flap(); } };
    window.addEventListener('keydown', kd);
    cv.addEventListener('pointerdown', flap);
    let last = performance.now(), raf = 0;
    const loop = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      if (alive) {
        vy += 640 * dt; by += vy * dt;
        if (pipes[pipes.length - 1].x < 260) pipes.push({ x: 470, gap: 75 + Math.random() * 145, passed: false });
        for (const p of pipes) {
          p.x -= 145 * dt;
          if (!p.passed && p.x + 24 < 90) { p.passed = true; score++; hud.textContent = `Score: ${score}`; mgr.musicPlayer.playSfx('checkpoint'); }
          if (90 + 14 > p.x && 90 - 14 < p.x + 42 && (by - 14 < p.gap - 52 || by + 14 > p.gap + 52)) alive = false;
        }
        pipes = pipes.filter((p) => p.x > -60);
        if (by < 10 || by > cv.height - 10) alive = false;
        if (!alive) {
          const earned = Math.max(1, Math.min(10, score + 1));
          mgr.stageEl.insertAdjacentHTML('beforeend', finishBanner(`☁️ Flappy Score: ${score}`, earned));
        }
      }
      ctx.fillStyle = '#e7f4ff'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#ff9ec7';
      pipes.forEach((p) => {
        ctx.fillRect(p.x, 0, 42, p.gap - 52);
        ctx.fillRect(p.x, p.gap + 52, 42, cv.height - (p.gap + 52));
      });
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(90, by, 15, 0, Math.PI * 2); ctx.fill();
      ctx.font = '20px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🐥', 90, by);
      if (alive) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    mgr.setCleanup(() => { alive = false; cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); });
    bindBack();
    return;
  }

  // 5. BRICK BREAKER ARCADE
  if (id === 'breakout') {
    mgr.stageEl.innerHTML = `${backBtn('Bricks: 24')}<canvas id="bk-cv" width="440" height="300" class="mg-canvas"></canvas>`;
    const cv = document.getElementById('bk-cv'), ctx = cv.getContext('2d'), hud = document.getElementById('mg-dyn-hud');
    let px = 180, bx = 220, by = 220, vx = 165, vy = -175, alive = true;
    const bricks = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) bricks.push({ x: 18 + c * 68, y: 24 + r * 26, alive: true, col: ['#ff6eb4', '#cbb0ff', '#78c6ff', '#8ee3b6'][r] });
    const mv = (e) => { const r = cv.getBoundingClientRect(); const cx = e.touches ? e.touches[0].clientX : e.clientX; px = Math.max(0, Math.min(cv.width - 84, ((cx - r.left) / r.width) * cv.width - 42)); };
    cv.addEventListener('mousemove', mv); cv.addEventListener('touchmove', mv, { passive: true });
    let last = performance.now(), raf = 0;
    const loop = (now) => {
      const dt = Math.min((now - last) / 1000, 0.04); last = now;
      bx += vx * dt; by += vy * dt;
      if (bx < 8 || bx > cv.width - 8) vx = -vx;
      if (by < 8) vy = Math.abs(vy);
      if (by > cv.height - 26 && by < cv.height - 12 && bx >= px && bx <= px + 84) { vy = -Math.abs(vy); vx = (bx - (px + 42)) * 4.5; mgr.musicPlayer.playSfx('pop'); }
      for (const b of bricks) {
        if (b.alive && bx >= b.x && bx <= b.x + 60 && by >= b.y && by <= b.y + 18) { b.alive = false; vy = -vy; mgr.musicPlayer.playSfx('checkpoint'); break; }
      }
      const left = bricks.filter((b) => b.alive).length;
      hud.textContent = `Bricks left: ${left}`;
      ctx.fillStyle = '#fff5fa'; ctx.fillRect(0, 0, cv.width, cv.height);
      bricks.forEach((b) => { if (b.alive) { ctx.fillStyle = b.col; ctx.fillRect(b.x, b.y, 60, 18); } });
      ctx.fillStyle = '#ff3e96'; ctx.fillRect(px, cv.height - 20, 84, 12);
      ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(bx, by, 8, 0, Math.PI * 2); ctx.fill();
      if (left === 0 || by > cv.height + 10) {
        alive = false;
        const broken = 24 - left;
        const earned = Math.max(1, Math.floor(broken / 4));
        mgr.stageEl.insertAdjacentHTML('beforeend', finishBanner(left === 0 ? '🧱 Cleared All 24 Bricks!' : `🧱 Smashed ${broken} Bricks`, earned));
        return;
      }
      if (alive) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    mgr.setCleanup(() => { alive = false; cancelAnimationFrame(raf); });
    bindBack();
    return;
  }

  // 6. NUMBER QUEST
  if (id === 'guess') {
    const target = 1 + Math.floor(Math.random() * 100);
    let tries = 0;
    mgr.stageEl.innerHTML = `${backBtn('Tries: 0 / 7')}<div style="text-align:center;padding:10px;"><p class="tiny-note">Guess a secret number from <b>1 to 100</b>!</p><div style="display:flex;gap:8px;justify-content:center;margin-top:10px;"><input id="nq-in" type="number" min="1" max="100" class="name-input" style="width:120px;" /><button id="nq-go" class="pastel-pill-btn" type="button">Guess</button></div><div id="nq-hint" style="margin-top:12px;font-weight:800;color:#5c2844;"></div></div>`;
    const inp = document.getElementById('nq-in'), hint = document.getElementById('nq-hint'), hud = document.getElementById('mg-dyn-hud');
    document.getElementById('nq-go').addEventListener('click', () => {
      const val = parseInt(inp.value, 10);
      if (!val || tries >= 7) return;
      tries++; hud.textContent = `Tries: ${tries} / 7`;
      if (val === target) {
        hint.innerHTML = finishBanner(`🔢 Found ${target} in ${tries} tries!`, Math.max(2, 9 - tries));
        tries = 99;
      } else if (tries >= 7) {
        hint.innerHTML = finishBanner(`Number was ${target}! Nice try`, 1);
      } else {
        mgr.musicPlayer.playSfx('pop');
        hint.textContent = val < target ? '📈 Too low — aim HIGHER!' : '📉 Too high — aim LOWER!';
      }
      inp.select();
    });
    mgr.setCleanup(null); bindBack(); return;
  }

  // 7. PASTEL 2048
  if (id === 'slide2048') {
    const board = Array(16).fill(0);
    const addTile = () => { const empty = board.map((v, i) => v === 0 ? i : -1).filter((i) => i >= 0); if (empty.length) board[empty[Math.floor(Math.random() * empty.length)]] = Math.random() < 0.85 ? 2 : 4; };
    addTile(); addTile();
    let won = false;
    mgr.stageEl.innerHTML = `${backBtn('Goal: 128 Tile!')}<div id="g2048" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;background:#ffd8eb;padding:10px;border-radius:14px;"></div><div class="chip-row" style="justify-content:center;margin-top:8px;"><button class="chip-btn" data-dir="L" type="button">◀</button><button class="chip-btn" data-dir="U" type="button">▲</button><button class="chip-btn" data-dir="D" type="button">▼</button><button class="chip-btn" data-dir="R" type="button">▶</button></div><div id="g2048-out"></div>`;
    const grid = document.getElementById('g2048');
    const render = () => {
      grid.innerHTML = '';
      board.forEach((v) => {
        const d = document.createElement('div');
        d.style.cssText = `height:56px;display:grid;place-items:center;border-radius:10px;font-family:Fredoka,sans-serif;font-weight:700;font-size:18px;background:${v ? '#fff' : '#ffeef6'};color:${v >= 64 ? '#ff3e96' : '#5c2844'};border:2px solid #ffc6de;`;
        d.textContent = v || '';
        grid.appendChild(d);
      });
    };
    const slideRow = (row) => {
      const f = row.filter((x) => x > 0);
      for (let i = 0; i < f.length - 1; i++) { if (f[i] === f[i + 1]) { f[i] *= 2; f[i + 1] = 0; } }
      const c = f.filter((x) => x > 0);
      while (c.length < 4) c.push(0);
      return c;
    };
    const move = (dir) => {
      if (won) return;
      const before = board.join(',');
      for (let i = 0; i < 4; i++) {
        let line = dir === 'L' || dir === 'R' ? [0,1,2,3].map((k) => board[i*4+k]) : [0,1,2,3].map((k) => board[k*4+i]);
        if (dir === 'R' || dir === 'D') line.reverse();
        line = slideRow(line);
        if (dir === 'R' || dir === 'D') line.reverse();
        for (let k = 0; k < 4; k++) { if (dir === 'L' || dir === 'R') board[i*4+k] = line[k]; else board[k*4+i] = line[k]; }
      }
      if (board.join(',') !== before) { addTile(); mgr.musicPlayer.playSfx('pop'); render(); }
      const maxT = Math.max(...board);
      if (maxT >= 128 && !won) { won = true; document.getElementById('g2048-out').innerHTML = finishBanner(`🧩 Reached ${maxT} Tile!`, 7); }
    };
    mgr.stageEl.querySelectorAll('[data-dir]').forEach((b) => b.addEventListener('click', () => move(b.dataset.dir)));
    const kd = (e) => { const m = { ArrowLeft:'L', ArrowRight:'R', ArrowUp:'U', ArrowDown:'D' }; if (m[e.code]) { e.preventDefault(); move(m[e.code]); } };
    window.addEventListener('keydown', kd);
    render();
    mgr.setCleanup(() => window.removeEventListener('keydown', kd));
    bindBack(); return;
  }

  // 8. TYPING DASH
  if (id === 'typing') {
    const words = ['sakura', 'boba', 'pastel', 'sunset', 'starlight', 'arcade', 'strawberry', 'cozyverse', 'clouds', 'ribbon', 'apartment', 'moonlight', 'rainbow', 'velvet'];
    let target = words[Math.floor(Math.random() * words.length)], count = 0, time = 25;
    mgr.stageEl.innerHTML = `${backBtn('Words: 0 • 25s')}<div style="text-align:center;padding:12px;"><div id="ty-w" style="font-family:Fredoka,sans-serif;font-size:28px;color:#ff3e96;letter-spacing:1px;">${target}</div><input id="ty-in" class="name-input" style="margin-top:12px;text-align:center;" placeholder="Type word here..." autocomplete="off" /><div id="ty-out"></div></div>`;
    const inp = document.getElementById('ty-in'), wordEl = document.getElementById('ty-w'), hud = document.getElementById('mg-dyn-hud');
    inp.focus();
    inp.addEventListener('input', () => {
      if (time <= 0) return;
      if (inp.value.trim().toLowerCase() === target) {
        count++; mgr.musicPlayer.playSfx('pop');
        target = words[Math.floor(Math.random() * words.length)];
        wordEl.textContent = target; inp.value = '';
        hud.textContent = `Words: ${count} • ${time}s`;
      }
    });
    const iv = window.setInterval(() => {
      if (!document.getElementById('ty-out')) { clearInterval(iv); return; }
      time--; hud.textContent = `Words: ${count} • ${time}s`;
      if (time <= 0) { clearInterval(iv); inp.disabled = true; document.getElementById('ty-out').innerHTML = finishBanner(`⌨️ Typed ${count} Words!`, Math.max(1, Math.floor(count / 2))); }
    }, 1000);
    mgr.setCleanup(() => clearInterval(iv)); bindBack(); return;
  }

  // 9. MATH SPRINT
  if (id === 'math') {
    let score = 0, time = 25, ans = 0;
    const nextQ = () => {
      const a = 2 + Math.floor(Math.random() * 14), b = 2 + Math.floor(Math.random() * 14);
      ans = a + b;
      document.getElementById('ms-q').textContent = `${a} + ${b} = ?`;
      const choices = new Set([ans]);
      while (choices.size < 4) choices.add(Math.max(2, ans + Math.floor(Math.random() * 9) - 4));
      const row = document.getElementById('ms-c'); row.innerHTML = '';
      Array.from(choices).sort(() => Math.random() - 0.5).forEach((v) => {
        const bt = document.createElement('button'); bt.className = 'pastel-pill-btn secondary'; bt.type = 'button'; bt.textContent = v;
        bt.addEventListener('click', () => {
          if (time <= 0) return;
          if (v === ans) { score++; mgr.musicPlayer.playSfx('pop'); } else { score = Math.max(0, score - 1); mgr.musicPlayer.playSfx('miss'); }
          document.getElementById('mg-dyn-hud').textContent = `Solved: ${score} • ${time}s`;
          nextQ();
        });
        row.appendChild(bt);
      });
    };
    mgr.stageEl.innerHTML = `${backBtn('Solved: 0 • 25s')}<div style="text-align:center;padding:12px;"><div id="ms-q" style="font-family:Fredoka,sans-serif;font-size:28px;color:#5c2844;"></div><div id="ms-c" class="chip-row" style="justify-content:center;margin-top:12px;"></div><div id="ms-out"></div></div>`;
    nextQ();
    const iv = window.setInterval(() => {
      const hudEl = document.getElementById('mg-dyn-hud');
      const outEl = document.getElementById('ms-out');
      if (!hudEl || !outEl) { clearInterval(iv); return; }
      time--; hudEl.textContent = `Solved: ${score} • ${time}s`;
      if (time <= 0) { clearInterval(iv); outEl.innerHTML = finishBanner(`➕ Solved ${score} Equations!`, Math.max(1, Math.floor(score / 2))); }
    }, 1000);
    mgr.setCleanup(() => clearInterval(iv)); bindBack(); return;
  }

  // 10. ROCK PAPER SCISSORS BO5
  if (id === 'rps') {
    let you = 0, bot = 0;
    const moves = ['🪨', '📄', '✂️'];
    mgr.stageEl.innerHTML = `${backBtn('You 0 - 0 Mochi')}<div style="text-align:center;padding:12px;"><div id="rps-log" style="min-height:48px;font-weight:800;color:#5c2844;">First to 3 wins!</div><div class="chip-row" style="justify-content:center;margin-top:12px;">${moves.map((m, i) => `<button class="pastel-pill-btn" data-m="${i}" type="button" style="font-size:24px;">${m}</button>`).join('')}</div><div id="rps-out"></div></div>`;
    mgr.stageEl.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => {
      if (you >= 3 || bot >= 3) return;
      const u = Number(b.dataset.m), c = Math.floor(Math.random() * 3);
      if ((u + 1) % 3 === c) { bot++; mgr.musicPlayer.playSfx('miss'); document.getElementById('rps-log').textContent = `You ${moves[u]} vs Mochi ${moves[c]} — Mochi wins!`; }
      else if (u === c) { mgr.musicPlayer.playSfx('pop'); document.getElementById('rps-log').textContent = `Both picked ${moves[u]} — Tie!`; }
      else { you++; mgr.musicPlayer.playSfx('checkpoint'); document.getElementById('rps-log').textContent = `You ${moves[u]} beats Mochi ${moves[c]}!`; }
      document.getElementById('mg-dyn-hud').textContent = `You ${you} - ${bot} Mochi`;
      if (you >= 3 || bot >= 3) document.getElementById('rps-out').innerHTML = finishBanner(you >= 3 ? '✌️ You Beat Mochi!' : 'Mochi Took the Match!', you >= 3 ? 5 : 1);
    }));
    mgr.setCleanup(null); bindBack(); return;
  }

  // 11. TIC-TAC-TOE
  if (id === 'tictactoe') {
    const bd = Array(9).fill('');
    let over = false;
    const winLine = () => [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]].find(([a,b,c]) => bd[a] && bd[a] === bd[b] && bd[a] === bd[c]);
    mgr.stageEl.innerHTML = `${backBtn('Your Turn (💗)')}<div id="ttt-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;max-width:260px;margin:0 auto;"></div><div id="ttt-out"></div>`;
    const grid = document.getElementById('ttt-grid');
    const render = () => {
      grid.innerHTML = '';
      bd.forEach((v, idx) => {
        const bt = document.createElement('button'); bt.type = 'button';
        bt.style.cssText = 'height:74px;border-radius:14px;border:2px solid #ffc6de;background:#fff5fa;font-size:28px;cursor:pointer;';
        bt.textContent = v;
        bt.addEventListener('click', () => {
          if (over || bd[idx]) return;
          bd[idx] = '💗'; mgr.musicPlayer.playSfx('pop');
          if (winLine()) { over = true; render(); document.getElementById('ttt-out').innerHTML = finishBanner('💗 You Won Tic-Tac-Toe!', 5); return; }
          const free = bd.map((c, i) => !c ? i : -1).filter((i) => i >= 0);
          if (!free.length) { over = true; render(); document.getElementById('ttt-out').innerHTML = finishBanner('Draw Match!', 2); return; }
          bd[free[Math.floor(Math.random() * free.length)]] = '⭐';
          if (winLine()) { over = true; document.getElementById('ttt-out').innerHTML = finishBanner('⭐ Mochi Won!', 1); }
          render();
        });
        grid.appendChild(bt);
      });
    };
    render(); mgr.setCleanup(null); bindBack(); return;
  }

  // 12. PASTEL SNAKE
  if (id === 'snake') {
    mgr.stageEl.innerHTML = `${backBtn('Apples: 0')}<canvas id="sn-cv" width="360" height="280" class="mg-canvas"></canvas><div class="tiny-note" style="text-align:center;margin-top:6px;">Arrow keys or WASD!</div>`;
    const cv = document.getElementById('sn-cv'), ctx = cv.getContext('2d'), G = 20, W = 18, H = 14;
    let snake = [{ x: 8, y: 7 }, { x: 7, y: 7 }], dir = { x: 1, y: 0 }, food = { x: 13, y: 7 }, score = 0, alive = true;
    const kd = (e) => {
      if ((e.code === 'ArrowUp' || e.code === 'KeyW') && dir.y === 0) dir = { x: 0, y: -1 };
      if ((e.code === 'ArrowDown' || e.code === 'KeyS') && dir.y === 0) dir = { x: 0, y: 1 };
      if ((e.code === 'ArrowLeft' || e.code === 'KeyA') && dir.x === 0) dir = { x: -1, y: 0 };
      if ((e.code === 'ArrowRight' || e.code === 'KeyD') && dir.x === 0) dir = { x: 1, y: 0 };
    };
    window.addEventListener('keydown', kd);
    const iv = window.setInterval(() => {
      if (!alive) return;
      const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
      if (head.x < 0 || head.y < 0 || head.x >= W || head.y >= H || snake.some((s) => s.x === head.x && s.y === head.y)) {
        alive = false; clearInterval(iv);
        mgr.stageEl.insertAdjacentHTML('beforeend', finishBanner(`🐍 Snake Ate ${score} Berries`, Math.max(1, score + 1)));
        return;
      }
      snake.unshift(head);
      if (head.x === food.x && head.y === food.y) {
        score++; mgr.musicPlayer.playSfx('pop');
        document.getElementById('mg-dyn-hud').textContent = `Apples: ${score}`;
        food = { x: Math.floor(Math.random() * W), y: Math.floor(Math.random() * H) };
      } else snake.pop();
      ctx.fillStyle = '#fff5fa'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#ff4d8d'; ctx.fillRect(food.x * G + 2, food.y * G + 2, G - 4, G - 4);
      snake.forEach((s, i) => { ctx.fillStyle = i === 0 ? '#7b4eb8' : '#b898ff'; ctx.fillRect(s.x * G + 1, s.y * G + 1, G - 2, G - 2); });
    }, 135);
    mgr.setCleanup(() => { clearInterval(iv); window.removeEventListener('keydown', kd); });
    bindBack(); return;
  }

  // 13. LUCKY COIN STREAK
  if (id === 'coinflip') {
    let streak = 0, done = false;
    mgr.stageEl.innerHTML = `${backBtn('Streak: 0')}<div style="text-align:center;padding:12px;"><div id="cf-msg" style="font-size:20px;font-weight:800;margin-bottom:12px;">🪙 Predict the coin flip!</div><div class="chip-row" style="justify-content:center;"><button id="cf-h" class="pastel-pill-btn" type="button">Heads</button><button id="cf-t" class="pastel-pill-btn secondary" type="button">Tails</button><button id="cf-cash" class="chip-btn active" type="button">Cash Out (+0 ★)</button></div><div id="cf-out"></div></div>`;
    const flip = (pick) => {
      if (done) return;
      const res = Math.random() < 0.5 ? 'H' : 'T';
      if (pick === res) { streak++; mgr.musicPlayer.playSfx('pop'); document.getElementById('cf-msg').textContent = `✨ Landed ${res === 'H' ? 'Heads' : 'Tails'}! Streak ${streak}!`; document.getElementById('cf-cash').textContent = `Cash Out (+${streak * 2} ★)`; document.getElementById('mg-dyn-hud').textContent = `Streak: ${streak}`; }
      else { done = true; mgr.musicPlayer.playSfx('miss'); document.getElementById('cf-out').innerHTML = finishBanner(`🪙 Missed on streak ${streak}`, Math.max(1, streak)); }
    };
    document.getElementById('cf-h').addEventListener('click', () => flip('H'));
    document.getElementById('cf-t').addEventListener('click', () => flip('T'));
    document.getElementById('cf-cash').addEventListener('click', () => { if (!done && streak > 0) { done = true; document.getElementById('cf-out').innerHTML = finishBanner(`🪙 Cashed Out Streak ${streak}!`, streak * 2); } });
    mgr.setCleanup(null); bindBack(); return;
  }

  // 14. GEM SWEEPER
  if (id === 'mines') {
    const bombs = new Set();
    while (bombs.size < 4) bombs.add(Math.floor(Math.random() * 25));
    let safe = 0, done = false;
    mgr.stageEl.innerHTML = `${backBtn('Gems: 0 • Cash out anytime')}<div id="msw-g" style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;max-width:280px;margin:0 auto;"></div><div style="text-align:center;margin-top:8px;"><button id="msw-cash" class="pastel-pill-btn" type="button">Collect Stars (+0)</button></div><div id="msw-out"></div>`;
    const g = document.getElementById('msw-g');
    for (let i = 0; i < 25; i++) {
      const b = document.createElement('button'); b.type = 'button';
      b.style.cssText = 'height:46px;border-radius:10px;border:2px solid #ffc6de;background:#fff5fa;font-size:18px;cursor:pointer;';
      b.textContent = '?';
      b.addEventListener('click', () => {
        if (done || b.disabled) return; b.disabled = true;
        if (bombs.has(i)) { b.textContent = '💣'; done = true; mgr.musicPlayer.playSfx('miss'); document.getElementById('msw-out').innerHTML = finishBanner('💣 Boom! Safe play next time', 1); }
        else { safe++; b.textContent = '💎'; mgr.musicPlayer.playSfx('pop'); document.getElementById('msw-cash').textContent = `Collect Stars (+${Math.ceil(safe / 2)})`; document.getElementById('mg-dyn-hud').textContent = `Gems: ${safe}`; }
      });
      g.appendChild(b);
    }
    document.getElementById('msw-cash').addEventListener('click', () => { if (!done && safe > 0) { done = true; document.getElementById('msw-out').innerHTML = finishBanner(`💎 Banked ${safe} Diamonds!`, Math.ceil(safe / 2)); } });
    mgr.setCleanup(null); bindBack(); return;
  }

  // 15. CODE CRACKER
  if (id === 'mastermind') {
    const palette = ['💗', '💙', '💛', '💚'];
    const secret = [0,1,2,3].map(() => Math.floor(Math.random() * 4));
    let cur = [0, 0, 0, 0], tries = 0, won = false;
    mgr.stageEl.innerHTML = `${backBtn('Guesses: 0 / 7')}<div id="mm-row" style="display:flex;gap:10px;justify-content:center;margin:8px 0;"></div><div style="text-align:center;"><button id="mm-go" class="pastel-pill-btn" type="button">Check Code</button></div><div id="mm-log" style="max-height:140px;overflow-y:auto;margin-top:8px;font-size:13px;"></div>`;
    const row = document.getElementById('mm-row');
    const drawSlots = () => {
      row.innerHTML = '';
      cur.forEach((ci, idx) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'mem-card'; b.style.width = '54px'; b.textContent = palette[ci];
        b.addEventListener('click', () => { cur[idx] = (cur[idx] + 1) % 4; drawSlots(); });
        row.appendChild(b);
      });
    };
    drawSlots();
    document.getElementById('mm-go').addEventListener('click', () => {
      if (won || tries >= 7) return; tries++;
      let exact = 0; const sc = [...secret], gc = [...cur];
      for (let i = 0; i < 4; i++) if (gc[i] === sc[i]) { exact++; sc[i] = -1; gc[i] = -2; }
      let close = 0;
      for (let i = 0; i < 4; i++) { const f = sc.indexOf(gc[i]); if (f >= 0) { close++; sc[f] = -1; } }
      document.getElementById('mg-dyn-hud').textContent = `Guesses: ${tries} / 7`;
      document.getElementById('mm-log').insertAdjacentHTML('afterbegin', `<div>#${tries}: ${cur.map((i) => palette[i]).join('')} — 🎯 ${exact} Exact, ✨ ${close} Close</div>`);
      if (exact === 4) { won = true; document.getElementById('mm-log').insertAdjacentHTML('afterbegin', finishBanner(`🔐 Cracked in ${tries} tries!`, Math.max(3, 9 - tries))); }
      else if (tries >= 7) document.getElementById('mm-log').insertAdjacentHTML('afterbegin', finishBanner(`Code was ${secret.map((i) => palette[i]).join('')}`, 1));
      else mgr.musicPlayer.playSfx('pop');
    });
    mgr.setCleanup(null); bindBack(); return;
  }

  // 16. TARGET SNIPER
  if (id === 'sniper') {
    mgr.stageEl.innerHTML = `${backBtn('Hits: 0 • 20s')}<canvas id="sp-cv" width="440" height="280" class="mg-canvas"></canvas>`;
    const cv = document.getElementById('sp-cv'), ctx = cv.getContext('2d');
    let tx = 220, ty = 140, vx = 130, vy = 95, hits = 0, time = 20, raf = 0, last = performance.now();
    cv.addEventListener('pointerdown', (e) => {
      if (time <= 0) return;
      const r = cv.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * cv.width, y = ((e.clientY - r.top) / r.height) * cv.height;
      if (Math.hypot(x - tx, y - ty) <= 28) { hits++; mgr.musicPlayer.playSfx('checkpoint'); tx = 40 + Math.random() * 360; ty = 40 + Math.random() * 200; }
      else mgr.musicPlayer.playSfx('miss');
    });
    const loop = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      time = Math.max(0, time - dt);
      tx += vx * dt; ty += vy * dt;
      if (tx < 28 || tx > cv.width - 28) vx = -vx;
      if (ty < 28 || ty > cv.height - 28) vy = -vy;
      ctx.fillStyle = '#fff5fa'; ctx.fillRect(0, 0, cv.width, cv.height);
      ['#ff3e96', '#ffffff', '#ff3e96'].forEach((c, idx) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(tx, ty, 26 - idx * 8, 0, Math.PI * 2); ctx.fill(); });
      const hudEl = document.getElementById('mg-dyn-hud');
      if (!hudEl) return;
      hudEl.textContent = `Hits: ${hits} • ${Math.ceil(time)}s`;
      if (time <= 0) { mgr.stageEl.insertAdjacentHTML('beforeend', finishBanner(`🎯 Hit ${hits} Bullseyes!`, Math.max(1, Math.floor(hits / 2)))); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop); mgr.setCleanup(() => cancelAnimationFrame(raf)); bindBack(); return;
  }

  // 17. METEOR DODGER
  if (id === 'asteroid') {
    mgr.stageEl.innerHTML = `${backBtn('Survive 22s')}<canvas id="as-cv" width="420" height="280" class="mg-canvas"></canvas>`;
    const cv = document.getElementById('as-cv'), ctx = cv.getContext('2d');
    let rx = 210, meteors = [], time = 22, alive = true, acc = 0, last = performance.now(), raf = 0;
    const mv = (e) => { const r = cv.getBoundingClientRect(); const cx = e.touches ? e.touches[0].clientX : e.clientX; rx = Math.max(20, Math.min(cv.width - 20, ((cx - r.left) / r.width) * cv.width)); };
    cv.addEventListener('mousemove', mv); cv.addEventListener('touchmove', mv, { passive: true });
    const loop = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      time = Math.max(0, time - dt); acc += dt;
      if (acc > 0.34) { acc = 0; meteors.push({ x: 18 + Math.random() * 384, y: -15, vy: 150 + Math.random() * 90 }); }
      ctx.fillStyle = '#14172b'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#ff9966';
      for (const m of meteors) {
        m.y += m.vy * dt; ctx.beginPath(); ctx.arc(m.x, m.y, 12, 0, Math.PI * 2); ctx.fill();
        if (Math.hypot(m.x - rx, m.y - (cv.height - 30)) < 22) alive = false;
      }
      meteors = meteors.filter((m) => m.y < cv.height + 20);
      ctx.font = '24px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🚀', rx, cv.height - 26);
      const hudEl = document.getElementById('mg-dyn-hud');
      if (!hudEl) return;
      hudEl.textContent = `Time left: ${Math.ceil(time)}s`;
      if (!alive || time <= 0) {
        const earned = alive ? 6 : Math.max(1, Math.floor((22 - time) / 5));
        mgr.stageEl.insertAdjacentHTML('beforeend', finishBanner(alive ? '🚀 Survived the Meteor Shower!' : '💥 Hit a Meteor!', earned));
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop); mgr.setCleanup(() => cancelAnimationFrame(raf)); bindBack(); return;
  }

  // 18. COLOR BLEND MATCH
  if (id === 'colormatch') {
    const t = [40 + Math.floor(Math.random() * 190), 40 + Math.floor(Math.random() * 190), 40 + Math.floor(Math.random() * 190)];
    mgr.stageEl.innerHTML = `${backBtn('Match the Shade >= 90%')}<div style="display:flex;gap:12px;margin:8px 0;"><div style="flex:1;height:76px;border-radius:14px;border:2px solid #fff;background:rgb(${t[0]},${t[1]},${t[2]});display:grid;place-items:center;font-weight:800;">Target</div><div id="cm-mix" style="flex:1;height:76px;border-radius:14px;border:2px solid #fff;background:rgb(128,128,128);display:grid;place-items:center;font-weight:800;">Yours</div></div><label class="slider-row">R <input id="cm-r" type="range" min="0" max="255" value="128"/></label><label class="slider-row">G <input id="cm-g" type="range" min="0" max="255" value="128"/></label><label class="slider-row">B <input id="cm-b" type="range" min="0" max="255" value="128"/></label><button id="cm-sub" class="pastel-pill-btn" style="width:100%;" type="button">Check Match</button><div id="cm-out"></div>`;
    const r = document.getElementById('cm-r'), g = document.getElementById('cm-g'), b = document.getElementById('cm-b'), mix = document.getElementById('cm-mix');
    const upd = () => { mix.style.background = `rgb(${r.value},${g.value},${b.value})`; };
    [r, g, b].forEach((s) => s.addEventListener('input', upd));
    document.getElementById('cm-sub').addEventListener('click', () => {
      const dist = Math.hypot(r.value - t[0], g.value - t[1], b.value - t[2]);
      const pct = Math.max(0, Math.round(100 - (dist / 442) * 100));
      document.getElementById('cm-out').innerHTML = finishBanner(`🎨 Color Match: ${pct}%!`, pct >= 90 ? 6 : pct >= 75 ? 3 : 1);
    });
    mgr.setCleanup(null); bindBack(); return;
  }

  // 19. BOBA ORDER RUSH
  if (id === 'bobarush') {
    const ings = ['🧋', '🍓', '🥛', '🧊', '🍯'];
    let order = [], made = [], served = 0, time = 25;
    const newOrder = () => {
      order = [0,1,2].map(() => ings[Math.floor(Math.random() * ings.length)]);
      made = [];
      document.getElementById('br-ord').textContent = `Order: ${order.join(' ')}`;
      document.getElementById('br-cup').textContent = 'Cup: (empty)';
    };
    mgr.stageEl.innerHTML = `${backBtn('Served: 0 • 25s')}<div style="text-align:center;padding:8px;"><div id="br-ord" style="font-size:24px;margin-bottom:6px;"></div><div id="br-cup" style="font-size:20px;color:#854d6a;margin-bottom:10px;"></div><div class="chip-row" style="justify-content:center;">${ings.map((i) => `<button class="pastel-pill-btn secondary" data-i="${i}" type="button" style="font-size:20px;">${i}</button>`).join('')}</div><div id="br-out"></div></div>`;
    newOrder();
    mgr.stageEl.querySelectorAll('[data-i]').forEach((bt) => bt.addEventListener('click', () => {
      if (time <= 0) return;
      made.push(bt.dataset.i);
      document.getElementById('br-cup').textContent = `Cup: ${made.join(' ')}`;
      if (made[made.length - 1] !== order[made.length - 1]) { mgr.musicPlayer.playSfx('miss'); newOrder(); return; }
      mgr.musicPlayer.playSfx('pop');
      if (made.length === order.length) { served++; mgr.musicPlayer.playSfx('checkpoint'); document.getElementById('mg-dyn-hud').textContent = `Served: ${served} • ${time}s`; newOrder(); }
    }));
    const iv = window.setInterval(() => {
      time--; document.getElementById('mg-dyn-hud').textContent = `Served: ${served} • ${time}s`;
      if (time <= 0) { clearInterval(iv); document.getElementById('br-out').innerHTML = finishBanner(`🧋 Served ${served} Boba Orders!`, Math.max(1, served)); }
    }, 1000);
    mgr.setCleanup(() => clearInterval(iv)); bindBack(); return;
  }

  // 20. HIGH-LOW DECK
  if (id === 'highlow') {
    let cur = 2 + Math.floor(Math.random() * 12), wins = 0, done = false;
    mgr.stageEl.innerHTML = `${backBtn('Streak: 0 / 6')}<div style="text-align:center;padding:12px;"><div id="hl-c" style="font-family:Fredoka,sans-serif;font-size:44px;color:#ff3e96;">🃏 ${cur}</div><p class="tiny-note">Next card (1-13) will be...</p><div class="chip-row" style="justify-content:center;margin-top:10px;"><button id="hl-hi" class="pastel-pill-btn" type="button">Higher ▲</button><button id="hl-lo" class="pastel-pill-btn secondary" type="button">Lower ▼</button></div><div id="hl-out"></div></div>`;
    const play = (wantHi) => {
      if (done) return;
      const nxt = 1 + Math.floor(Math.random() * 13);
      const ok = wantHi ? nxt >= cur : nxt <= cur;
      cur = nxt; document.getElementById('hl-c').textContent = `🃏 ${cur}`;
      if (ok) {
        wins++; mgr.musicPlayer.playSfx('pop'); document.getElementById('mg-dyn-hud').textContent = `Streak: ${wins} / 6`;
        if (wins >= 6) { done = true; document.getElementById('hl-out').innerHTML = finishBanner('🃏 6-Card High-Low Champion!', 6); }
      } else { done = true; mgr.musicPlayer.playSfx('miss'); document.getElementById('hl-out').innerHTML = finishBanner(`🃏 Card flipped ${cur}! Streak ${wins}`, Math.max(1, wins)); }
    };
    document.getElementById('hl-hi').addEventListener('click', () => play(true));
    document.getElementById('hl-lo').addEventListener('click', () => play(false));
    mgr.setCleanup(null); bindBack(); return;
  }
}
