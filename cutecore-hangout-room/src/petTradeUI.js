import {
  PET_ARCHETYPES,
  PET_PATTERNS,
  PET_ACCESSORIES,
  PET_COLOR_SWATCHES,
  PET_RARITY_COLORS,
  PET_EGGS,
  PET_CATALOG,
  createPetInstance,
  rollEggPet,
} from './petCatalog.js';

export function setupPetWorldController({
  pet,
  minigames,
  multiplayer,
  musicPlayer,
  onPetChanged,
  onSaveAccount,
  showToast,
}) {
  const modal = document.getElementById('pets-modal');
  const stage = document.getElementById('pets-modal-body');
  const openBtn = document.getElementById('open-pets-btn');
  const openFromSidebarBtn = document.getElementById('open-pets-hub-sidebar-btn');
  const closeBtn = document.getElementById('close-pets-btn');
  const tradeBanner = document.getElementById('pet-trade-banner');
  const tradeBannerText = document.getElementById('pet-trade-banner-text');
  const tradeBannerOpenBtn = document.getElementById('pet-trade-banner-open-btn');
  const tradeBannerDeclineBtn = document.getElementById('pet-trade-banner-decline-btn');

  // Persistent pet inventory + PetDex discovery tracker
  const starter = createPetInstance(PET_CATALOG[24].id, { uid: 'starter_mochi', name: 'Mochi Bunny' });
  let petBag = [{ ...starter }];
  let discoveredIds = new Set([starter.catalogId]);

  let activeTab = 'eggs'; // 'eggs' | 'customize' | 'collection' | 'dex' | 'trade'
  let dexSearch = '';
  let dexRarity = 'All';
  let dexPage = 0;
  const pageSize = 30;
  let lastHatchResult = null;
  let pendingSentTrade = null; // { tradeId, targetId, targetName, offeredPet }
  let incomingTrade = null; // { tradeId, fromId, fromName, offeredPet }
  let selectedTradePeer = '';
  let selectedTradeMyUid = petBag[0]?.uid || '';

  // Ensure pet equipped matches something in petBag on startup
  function syncActivePetToBag() {
    if (!pet.state || !pet.state.species || pet.state.species === 'none') return;
    if (!pet.state.uid) pet.state.uid = `p_${Date.now().toString(36)}`;
    const idx = petBag.findIndex((p) => p.uid === pet.state.uid);
    const snapshot = { ...pet.state };
    if (idx >= 0) {
      petBag[idx] = snapshot;
    } else if (petBag.length === 0) {
      petBag.push(snapshot);
    }
    if (snapshot.catalogId) discoveredIds.add(snapshot.catalogId);
  }
  syncActivePetToBag();

  function persistAll(broadcast = true) {
    syncActivePetToBag();
    if (broadcast && onPetChanged) onPetChanged();
    if (onSaveAccount) onSaveAccount();
  }

  function equipPetInstance(inst) {
    if (!inst) return;
    pet.setState({ ...inst });
    persistAll(true);
    showToast(`Equipped ${inst.name}!`);
    render();
  }

  function addPetToBag(inst, autoEquip = false) {
    petBag.unshift({ ...inst });
    if (inst.catalogId) discoveredIds.add(inst.catalogId);
    if (autoEquip) pet.setState({ ...inst });
    persistAll(autoEquip);
  }

  function getSerializablePetBag() {
    syncActivePetToBag();
    return {
      pets: petBag.slice(0, 300),
      discovered: Array.from(discoveredIds).slice(0, 700),
    };
  }

  function applySerializablePetBag(bagData) {
    if (!bagData || !Array.isArray(bagData.pets) || bagData.pets.length === 0) return;
    petBag = bagData.pets.map((p) => ({ ...p }));
    discoveredIds = new Set(Array.isArray(bagData.discovered) ? bagData.discovered : []);
    petBag.forEach((p) => { if (p.catalogId) discoveredIds.add(p.catalogId); });
    if (!selectedTradeMyUid && petBag[0]) selectedTradeMyUid = petBag[0].uid;
    render();
  }

  function rarityBadge(rarity) {
    const col = PET_RARITY_COLORS[rarity] || '#7d8a9e';
    return `<span style="display:inline-block;padding:2px 7px;border-radius:999px;font-size:10px;font-weight:800;color:#fff;background:${col};">${rarity}</span>`;
  }

  function iconForSpecies(sp) {
    return PET_ARCHETYPES.find((a) => a.id === sp)?.icon || '🐾';
  }

  function openModal(tab = null) {
    if (tab) activeTab = tab;
    modal?.classList.remove('hidden');
    render();
  }

  function closeModal() {
    modal?.classList.add('hidden');
  }

  openBtn?.addEventListener('click', () => openModal());
  openFromSidebarBtn?.addEventListener('click', () => openModal('eggs'));
  closeBtn?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

  tradeBannerOpenBtn?.addEventListener('click', () => {
    tradeBanner?.classList.add('hidden');
    openModal('trade');
  });
  tradeBannerDeclineBtn?.addEventListener('click', () => {
    if (incomingTrade) {
      multiplayer?.sendPetTradeDecline(incomingTrade.fromId, incomingTrade.tradeId);
      incomingTrade = null;
    }
    tradeBanner?.classList.add('hidden');
    render();
  });

  function handleIncomingTradeOffer(msg) {
    incomingTrade = {
      tradeId: msg.tradeId,
      fromId: msg.fromId,
      fromName: msg.fromName || 'Player',
      offeredPet: msg.offeredPet,
    };
    if (tradeBanner && tradeBannerText) {
      tradeBannerText.textContent = `🤝 ${incomingTrade.fromName} offers ${incomingTrade.offeredPet?.name || 'a Pet'}!`;
      tradeBanner.classList.remove('hidden');
    }
    musicPlayer?.playSfx('checkpoint');
    if (modal && !modal.classList.contains('hidden')) render();
  }

  function handleTradeAccepted(msg) {
    const offeredUid = pendingSentTrade?.offeredPet?.uid;
    if (offeredUid) {
      petBag = petBag.filter((p) => p.uid !== offeredUid);
    }
    const received = {
      ...(msg.counterPet || createPetInstance(PET_CATALOG[0].id)),
      uid: `tr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    };
    addPetToBag(received, pet.state?.uid === offeredUid);
    pendingSentTrade = null;
    musicPlayer?.playSfx('win');
    showToast(`🤝 Trade complete with ${msg.fromName}! Received ${received.name}!`, 4000);
    render();
  }

  function handleTradeDeclined(msg) {
    pendingSentTrade = null;
    showToast(`Trade request declined by ${msg.fromName || 'player'}.`);
    render();
  }

  function render() {
    if (!stage || !modal || modal.classList.contains('hidden')) return;
    syncActivePetToBag();
    const stars = minigames ? minigames.stars : 0;

    stage.innerHTML = '';

    // Header bar: Stars + Discovered X/648 + Tabs
    const topBar = document.createElement('div');
    topBar.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;';
    topBar.innerHTML = `
      <div class="chip-row">
        <button class="chip-btn ${activeTab === 'eggs' ? 'active' : ''}" data-ptab="eggs" type="button">🥚 Star Eggs</button>
        <button class="chip-btn ${activeTab === 'customize' ? 'active' : ''}" data-ptab="customize" type="button">🎨 Color & Customize</button>
        <button class="chip-btn ${activeTab === 'collection' ? 'active' : ''}" data-ptab="collection" type="button">🐾 My Pets (${petBag.length})</button>
        <button class="chip-btn ${activeTab === 'lab' ? 'active' : ''}" data-ptab="lab" type="button">🧬 Craft & Mount</button>
        <button class="chip-btn ${activeTab === 'dex' ? 'active' : ''}" data-ptab="dex" type="button">📖 PetDex (${discoveredIds.size}/${PET_CATALOG.length})</button>
        <button class="chip-btn ${activeTab === 'trade' ? 'active' : ''}" data-ptab="trade" type="button">🤝 Trade Pets${incomingTrade ? ' (!)' : ''}</button>
      </div>
      <div class="stars-pill" style="font-size:13px;padding:5px 12px;">⭐ ${stars} Stars</div>
    `;
    topBar.querySelectorAll('[data-ptab]').forEach((b) => {
      b.addEventListener('click', () => { activeTab = b.dataset.ptab; dexPage = 0; render(); });
    });
    stage.appendChild(topBar);

    const body = document.createElement('div');
    body.style.cssText = 'max-height:62vh;overflow-y:auto;padding-right:4px;';
    stage.appendChild(body);

    if (activeTab === 'eggs') {
      if (lastHatchResult) {
        const banner = document.createElement('div');
        banner.style.cssText = 'background:linear-gradient(135deg,#fff0f7,#f0e8ff);border:2px solid #ff8ec7;border-radius:16px;padding:12px;margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;';
        banner.innerHTML = `
          <div style="display:flex;align-items:center;gap:10px;">
            <span style="font-size:30px;">${iconForSpecies(lastHatchResult.species)}</span>
            <div>
              <div style="font-weight:800;font-size:15px;">🎉 Hatched: ${lastHatchResult.name}! ${rarityBadge(lastHatchResult.rarity)}</div>
              <div class="tiny-note">Pet #${lastHatchResult.dexNumber} • Pattern: ${lastHatchResult.pattern} • Acc: ${lastHatchResult.accessory}</div>
            </div>
          </div>
          <div class="chip-row">
            <button id="hatch-equip-btn" class="pastel-pill-btn" type="button">✨ Equip Now</button>
            <button id="hatch-paint-btn" class="chip-btn active" type="button">🎨 Customize</button>
          </div>
        `;
        banner.querySelector('#hatch-equip-btn')?.addEventListener('click', () => equipPetInstance(lastHatchResult));
        banner.querySelector('#hatch-paint-btn')?.addEventListener('click', () => {
          equipPetInstance(lastHatchResult);
          activeTab = 'customize';
          render();
        });
        body.appendChild(banner);
      }

      const info = document.createElement('p');
      info.className = 'tiny-note';
      info.style.marginBottom = '10px';
      info.textContent = `Hatch ${PET_CATALOG.length} completely unique pets using Stars earned from Minigames, Obby runs, Racing & Fishing!`;
      body.appendChild(info);

      const grid = document.createElement('div');
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;';
      PET_EGGS.forEach((egg) => {
        const card = document.createElement('div');
        card.style.cssText = 'background:rgba(255,255,255,0.88);border:2px solid rgba(255,142,199,0.35);border-radius:16px;padding:12px;display:flex;flex-direction:column;gap:8px;';
        const canAfford = stars >= egg.cost;
        card.innerHTML = `
          <div style="display:flex;align-items:center;gap:10px;">
            <div style="width:46px;height:54px;border-radius:50% 50% 45% 45%;background:radial-gradient(circle at 35% 30%, ${egg.spotColor}, ${egg.shellColor});display:flex;align-items:center;justify-content:center;font-size:22px;box-shadow:0 4px 10px rgba(0,0,0,0.12);">${egg.emoji}</div>
            <div>
              <div style="font-weight:800;font-size:14px;">${egg.name}</div>
              <div style="color:#ff3e96;font-weight:800;font-size:13px;">⭐ ${egg.cost} Stars</div>
            </div>
          </div>
          <div class="tiny-note">${egg.desc}</div>
          <button class="pastel-pill-btn ${canAfford ? '' : 'secondary'}" type="button">${canAfford ? `🐣 Hatch (${egg.cost} ⭐)` : `Need ${egg.cost} ⭐ (Have ${stars})`}</button>
        `;
        card.querySelector('button').addEventListener('click', () => {
          if (minigames.stars < egg.cost) {
            showToast(`Need ${egg.cost} ⭐! Play Minigames, Speedway laps, or Obbies for Stars.`);
            return;
          }
          minigames.addStars(-egg.cost);
          const hatched = rollEggPet(egg.id, discoveredIds);
          lastHatchResult = hatched;
          addPetToBag(hatched, true);
          musicPlayer?.playSfx('win');
          showToast(`🐣 Hatched ${hatched.name} (${hatched.rarity})!`, 3400);
          render();
        });
        grid.appendChild(card);
      });
      body.appendChild(grid);
    } else if (activeTab === 'customize') {
      if (!pet.state || pet.state.species === 'none') {
        body.innerHTML = '<p class="tiny-note">No pet currently equipped! Equip one from My Pets first.</p>';
        return;
      }
      const box = document.createElement('div');
      box.style.cssText = 'display:grid;gap:12px;';
      box.innerHTML = `
        <div style="background:rgba(255,245,250,0.9);border-radius:14px;padding:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <div>
            <strong>${iconForSpecies(pet.state.species)} Customizing: ${pet.state.name}</strong> ${rarityBadge(pet.state.rarity || 'Common')}
            <span class="chip-btn active" style="font-size:11px;padding:2px 8px;">Lv.${pet.state.level || 1} (${pet.state.stage || 'Baby'}) • ${pet.state.xp || 0}/100 XP</span>
            <div class="tiny-note">Species: ${pet.state.species} • Feed Star Treats to evolve from Baby -> Grown -> Royal Evolved!</div>
          </div>
          <div class="chip-row">
            <button class="pastel-pill-btn" id="pet-feed-evolve-btn" type="button">🍖 Feed & Evolve (1 ⭐)</button>
            <button class="chip-btn ${pet.state.mounted ? 'active' : ''}" id="pet-cust-mount" type="button">${pet.state.mounted ? '🐎 Dismount' : '🐎 Ride Mount'}</button>
            <button class="chip-btn active" data-trick="jump" type="button">🐇 Hop</button>
            <button class="chip-btn active" data-trick="spin" type="button">🌀 Spin</button>
            <button class="chip-btn active" data-trick="flip" type="button">🤸 Flip</button>
            <button class="chip-btn ${pet.state.rainbow ? 'active' : ''}" id="pet-cust-rainbow" type="button">🌈 Rainbow</button>
          </div>
        </div>

        <div class="custom-section">
          <h3>Pet Nickname</h3>
          <div style="display:flex;gap:8px;">
            <input id="pet-cust-name" class="name-input" type="text" maxlength="22" value="${String(pet.state.name || '').replace(/"/g, '&quot;')}" />
            <button id="pet-cust-save-name" class="pastel-pill-btn" type="button">Rename</button>
          </div>
        </div>

        <div class="custom-section">
          <h3>Custom Colors (Body, Accent & Eyes)</h3>
          <div class="part-color-grid">
            <label>Body Color <input id="pet-cust-body" type="color" value="${pet.state.color || '#ffc2df'}" /></label>
            <label>Accent / Pattern <input id="pet-cust-accent" type="color" value="${pet.state.accentColor || '#ff77b7'}" /></label>
            <label>Eye Color <input id="pet-cust-eye" type="color" value="${pet.state.eyeColor || '#1b1018'}" /></label>
          </div>
          <div class="swatch-row" id="pet-cust-swatches" style="margin-top:8px;"></div>
        </div>

        <div class="custom-section">
          <h3>Pattern Style</h3>
          <div class="chip-row" id="pet-cust-patterns"></div>
        </div>

        <div class="custom-section">
          <h3>Pet Accessory</h3>
          <div class="chip-row" id="pet-cust-accessories"></div>
        </div>

        <div class="custom-section">
          <h3>Pet Size (${Number(pet.state.scale || 1).toFixed(2)}x)</h3>
          <input id="pet-cust-scale" type="range" min="0.65" max="1.65" step="0.05" value="${pet.state.scale || 1.0}" style="width:100%;" />
        </div>
      `;

      box.querySelectorAll('[data-trick]').forEach((b) => {
        b.addEventListener('click', () => pet.triggerTrick(b.dataset.trick));
      });
      box.querySelector('#pet-cust-mount')?.addEventListener('click', () => {
        const mounted = pet.setMounted(!pet.state.mounted);
        persistAll(true);
        showToast(mounted ? `🐎 Riding ${pet.state.name} Mount! (1.65x Speed!)` : `🚶 Dismounted ${pet.state.name}.`);
        render();
      });
      box.querySelector('#pet-feed-evolve-btn')?.addEventListener('click', () => {
        if (minigames.stars < 1) { showToast('Need 1 ⭐ for a Star Treat!'); return; }
        minigames.addStars(-1);
        let xp = (pet.state.xp || 0) + 35;
        let lvl = pet.state.level || 1;
        while (xp >= 100) { xp -= 100; lvl++; }
        const stage = lvl >= 4 ? 'Royal Evolved' : lvl >= 2 ? 'Grown' : 'Baby';
        const nextScale = Number(Math.min(1.65, (pet.state.scale || 1.0) + (lvl > (pet.state.level || 1) ? 0.12 : 0)).toFixed(2));
        pet.setState({
          xp,
          level: lvl,
          stage,
          scale: nextScale,
          accessory: stage === 'Royal Evolved' && pet.state.accessory === 'none' ? 'crown' : pet.state.accessory,
        });
        pet.triggerTrick('jump');
        persistAll(true);
        musicPlayer?.playSfx('win');
        showToast(`🍖 Fed ${pet.state.name}! Lv.${lvl} (${stage}) • ${xp}/100 XP`, 2800);
        render();
      });
      box.querySelector('#pet-cust-rainbow')?.addEventListener('click', () => {
        pet.setState({ rainbow: !pet.state.rainbow });
        persistAll(true);
        render();
      });
      box.querySelector('#pet-cust-save-name')?.addEventListener('click', () => {
        const val = box.querySelector('#pet-cust-name').value.trim() || 'Cozy Pet';
        pet.setState({ name: val });
        persistAll(true);
        showToast(`Renamed pet to "${val}"!`);
        render();
      });
      box.querySelector('#pet-cust-body')?.addEventListener('input', (e) => {
        pet.setState({ color: e.target.value, rainbow: false });
        persistAll(true);
      });
      box.querySelector('#pet-cust-accent')?.addEventListener('input', (e) => {
        pet.setState({ accentColor: e.target.value });
        persistAll(true);
      });
      box.querySelector('#pet-cust-eye')?.addEventListener('input', (e) => {
        pet.setState({ eyeColor: e.target.value });
        persistAll(true);
      });
      box.querySelector('#pet-cust-scale')?.addEventListener('input', (e) => {
        pet.setState({ scale: parseFloat(e.target.value) });
        persistAll(true);
      });

      const swRow = box.querySelector('#pet-cust-swatches');
      PET_COLOR_SWATCHES.forEach((sw) => {
        const sb = document.createElement('button');
        sb.type = 'button';
        sb.className = 'color-swatch' + (pet.state.color === sw.color ? ' active' : '');
        sb.style.background = sw.color;
        sb.title = sw.label;
        sb.addEventListener('click', () => {
          pet.setState({ color: sw.color, rainbow: false });
          persistAll(true);
          render();
        });
        swRow.appendChild(sb);
      });

      const patRow = box.querySelector('#pet-cust-patterns');
      PET_PATTERNS.forEach((pt) => {
        const pb = document.createElement('button');
        pb.type = 'button';
        pb.className = 'chip-btn' + (pet.state.pattern === pt.id ? ' active' : '');
        pb.textContent = pt.label;
        pb.addEventListener('click', () => {
          pet.setState({ pattern: pt.id });
          persistAll(true);
          render();
        });
        patRow.appendChild(pb);
      });

      const accRow = box.querySelector('#pet-cust-accessories');
      PET_ACCESSORIES.forEach((ac) => {
        const ab = document.createElement('button');
        ab.type = 'button';
        ab.className = 'chip-btn' + (pet.state.accessory === ac.id ? ' active' : '');
        ab.textContent = ac.label;
        ab.addEventListener('click', () => {
          pet.setState({ accessory: ac.id });
          persistAll(true);
          render();
        });
        accRow.appendChild(ab);
      });

      body.appendChild(box);
    } else if (activeTab === 'collection') {
      const grid = document.createElement('div');
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;';
      petBag.forEach((p) => {
        const isEq = pet.state?.uid === p.uid && pet.state?.species !== 'none';
        const card = document.createElement('div');
        card.style.cssText = `background:${isEq ? 'rgba(255,232,244,0.96)' : 'rgba(255,255,255,0.88)'};border:2px solid ${isEq ? '#ff3e96' : 'rgba(255,142,199,0.28)'};border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:6px;`;
        card.innerHTML = `
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="width:28px;height:28px;border-radius:50%;background:${p.color};border:2px solid ${p.accentColor || '#fff'};display:inline-flex;align-items:center;justify-content:center;font-size:15px;">${iconForSpecies(p.species)}</span>
            <div style="min-width:0;flex:1;">
              <div style="font-weight:800;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${p.name}</div>
              <div>${rarityBadge(p.rarity || 'Common')}</div>
            </div>
          </div>
          <div class="tiny-note">${p.species} • ${p.pattern || 'solid'} • ${p.accessory || 'none'}</div>
          <div class="chip-row">
            <button class="chip-btn ${isEq ? 'active' : ''}" data-eq="1" type="button">${isEq ? '✓ Equipped' : 'Equip'}</button>
            <button class="chip-btn" data-paint="1" type="button">🎨 Paint</button>
            ${petBag.length > 1 ? '<button class="chip-btn" data-sell="1" type="button">+1⭐</button>' : ''}
          </div>
        `;
        card.querySelector('[data-eq]')?.addEventListener('click', () => equipPetInstance(p));
        card.querySelector('[data-paint]')?.addEventListener('click', () => {
          equipPetInstance(p);
          activeTab = 'customize';
          render();
        });
        card.querySelector('[data-sell]')?.addEventListener('click', () => {
          petBag = petBag.filter((x) => x.uid !== p.uid);
          if (pet.state?.uid === p.uid && petBag[0]) pet.setState({ ...petBag[0] });
          minigames.addStars(1);
          persistAll(true);
          showToast(`Adopted out ${p.name} for +1 ⭐!`);
          render();
        });
        grid.appendChild(card);
      });
      body.appendChild(grid);
    } else if (activeTab === 'lab') {
      const card = document.createElement('div');
      card.style.cssText = 'background:rgba(255,255,255,0.92);border-radius:16px;padding:14px;display:grid;gap:12px;';
      const spOpts = PET_ARCHETYPES.map((a) => `<option value="${a.id}">${a.icon} ${a.label}</option>`).join('');
      const patOpts = PET_PATTERNS.map((p) => `<option value="${p.id}">${p.label}</option>`).join('');
      const accOpts = PET_ACCESSORIES.map((a) => `<option value="${a.id}">${a.label}</option>`).join('');
      const bagOpts = petBag.map((p) => `<option value="${p.uid}">${p.name} (${p.species})</option>`).join('');
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;background:rgba(255,240,248,0.95);padding:10px 12px;border-radius:12px;">
          <div>
            <strong>🐎 Pet Mount Controls</strong>
            <div class="tiny-note">Ride any large or equipped pet across open worlds at 1.65x mount speed!</div>
          </div>
          <button id="lab-mount-toggle" class="pastel-pill-btn" type="button">${pet.state?.mounted ? '🚶 Dismount Pet' : '🐎 Ride Equipped Pet'}</button>
        </div>

        <h3 style="margin:0;">🧬 Custom Pet & Mount Creator (Combine Parts, Colors & Accessories — 4 ⭐)</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;">
          <label class="tiny-note">Base Species <select id="lab-sp" class="pastel-select">${spOpts}</select></label>
          <label class="tiny-note">Parent B Blend <select id="lab-p2" class="pastel-select">${bagOpts}</select></label>
          <label class="tiny-note">Pattern <select id="lab-pat" class="pastel-select">${patOpts}</select></label>
          <label class="tiny-note">Accessory / Hat <select id="lab-acc" class="pastel-select">${accOpts}</select></label>
        </div>
        <div class="part-color-grid">
          <label>Main Color <input id="lab-col1" type="color" value="#ff9ed2" /></label>
          <label>Accent Color <input id="lab-col2" type="color" value="#7be0ff" /></label>
          <label>Mount Size <input id="lab-scale" type="range" min="0.8" max="1.65" step="0.05" value="1.35" /></label>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <input id="lab-name" class="name-input" type="text" maxlength="22" placeholder="Custom Pet / Mount Name..." style="flex:1;" />
          <button id="lab-craft-btn" class="pastel-pill-btn" type="button">✨ Craft Custom Pet (4 ⭐)</button>
        </div>
      `;
      card.querySelector('#lab-mount-toggle')?.addEventListener('click', () => {
        if (!pet.state || pet.state.species === 'none') { showToast('Equip a pet first!'); return; }
        const on = pet.setMounted(!pet.state.mounted);
        persistAll(true);
        showToast(on ? `🐎 Mounted ${pet.state.name}!` : `🚶 Dismounted.`);
        render();
      });
      card.querySelector('#lab-craft-btn')?.addEventListener('click', () => {
        if (minigames.stars < 4) { showToast('Need 4 ⭐ to craft a custom pet!'); return; }
        minigames.addStars(-4);
        const sp = card.querySelector('#lab-sp').value;
        const p2 = petBag.find((x) => x.uid === card.querySelector('#lab-p2').value);
        const crafted = {
          uid: `craft_${Date.now().toString(36)}`,
          catalogId: PET_CATALOG.find((x) => x.species === sp)?.id || PET_CATALOG[0].id,
          dexNumber: p2?.dexNumber || 649,
          species: sp,
          rarity: 'Mythic',
          name: card.querySelector('#lab-name').value.trim() || `Fused ${sp}`,
          color: card.querySelector('#lab-col1').value,
          accentColor: p2?.accentColor || card.querySelector('#lab-col2').value,
          eyeColor: '#1b1018',
          pattern: card.querySelector('#lab-pat').value,
          accessory: card.querySelector('#lab-acc').value,
          trait: 'crowned',
          scale: parseFloat(card.querySelector('#lab-scale').value) || 1.35,
          rainbow: false,
          mounted: false,
        };
        addPetToBag(crafted, true);
        musicPlayer?.playSfx('win');
        showToast(`🧬 Crafted custom ${crafted.name}!`, 3200);
        render();
      });
      body.appendChild(card);
    } else if (activeTab === 'dex') {
      const filters = document.createElement('div');
      filters.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;align-items:center;';
      filters.innerHTML = `
        <input id="dex-search-input" class="name-input" type="search" style="flex:1;min-width:160px;" placeholder="Search ${PET_CATALOG.length} unique pets..." value="${dexSearch.replace(/"/g, '&quot;')}" />
      `;
      const rarities = ['All', 'Common', 'Uncommon', 'Rare', 'Ultra-Rare', 'Epic', 'Legendary', 'Mythic'];
      rarities.forEach((r) => {
        const rb = document.createElement('button');
        rb.type = 'button';
        rb.className = 'chip-btn' + (dexRarity === r ? ' active' : '');
        rb.textContent = r;
        rb.addEventListener('click', () => { dexRarity = r; dexPage = 0; render(); });
        filters.appendChild(rb);
      });
      body.appendChild(filters);
      const srch = filters.querySelector('#dex-search-input');
      srch.addEventListener('input', () => { dexSearch = srch.value; dexPage = 0; render(); });
      if (dexSearch) { srch.focus(); srch.setSelectionRange(dexSearch.length, dexSearch.length); }

      const q = dexSearch.trim().toLowerCase();
      const matched = PET_CATALOG.filter((p) => {
        if (dexRarity !== 'All' && p.rarity !== dexRarity) return false;
        if (q && !p.name.toLowerCase().includes(q) && !p.speciesLabel.toLowerCase().includes(q) && !p.pattern.includes(q)) return false;
        return true;
      });
      const totalPages = Math.max(1, Math.ceil(matched.length / pageSize));
      dexPage = Math.max(0, Math.min(dexPage, totalPages - 1));
      const slice = matched.slice(dexPage * pageSize, (dexPage + 1) * pageSize);

      const pager = document.createElement('div');
      pager.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-size:12px;font-weight:700;';
      pager.innerHTML = `
        <span>Showing ${slice.length} of ${matched.length} Unique Pets • Discovered ${discoveredIds.size}/${PET_CATALOG.length}</span>
        <div class="chip-row">
          <button id="dex-prev" class="chip-btn" type="button">← Prev</button>
          <span>Page ${dexPage + 1}/${totalPages}</span>
          <button id="dex-next" class="chip-btn" type="button">Next →</button>
        </div>
      `;
      pager.querySelector('#dex-prev').addEventListener('click', () => { dexPage = Math.max(0, dexPage - 1); render(); });
      pager.querySelector('#dex-next').addEventListener('click', () => { dexPage = Math.min(totalPages - 1, dexPage + 1); render(); });
      body.appendChild(pager);

      const grid = document.createElement('div');
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:8px;';
      slice.forEach((p) => {
        const owned = discoveredIds.has(p.id);
        const card = document.createElement('div');
        card.style.cssText = `background:rgba(255,255,255,${owned ? '0.92' : '0.68'});border:1.5px solid ${owned ? '#34b876' : 'rgba(140,120,160,0.22)'};border-radius:12px;padding:8px;`;
        card.innerHTML = `
          <div style="display:flex;align-items:center;gap:7px;">
            <span style="width:24px;height:24px;border-radius:50%;background:${p.color};border:2px solid ${p.accentColor};display:inline-flex;align-items:center;justify-content:center;font-size:13px;">${p.icon}</span>
            <div style="min-width:0;flex:1;">
              <div style="font-weight:800;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">#${p.dexNumber} ${p.name}</div>
              <div>${rarityBadge(p.rarity)} ${owned ? '✓' : '🔒'}</div>
            </div>
          </div>
          <div class="tiny-note" style="margin-top:4px;">${p.desc}</div>
        `;
        grid.appendChild(card);
      });
      body.appendChild(grid);
    } else if (activeTab === 'trade') {
      // Incoming Offer Box
      if (incomingTrade) {
        const inc = document.createElement('div');
        inc.style.cssText = 'background:linear-gradient(135deg,#fff0f6,#efe8ff);border:2px solid #ff3e96;border-radius:14px;padding:12px;margin-bottom:12px;';
        const offerOptions = petBag.map((p) => `<option value="${p.uid}">${p.name} (${p.rarity})</option>`).join('');
        inc.innerHTML = `
          <div style="font-weight:800;font-size:14px;margin-bottom:6px;">🤝 Incoming Trade from ${incomingTrade.fromName}!</div>
          <div class="tiny-note" style="margin-bottom:8px;">They offer: <strong>${incomingTrade.offeredPet?.name || 'Pet'}</strong> (${incomingTrade.offeredPet?.rarity || 'Rare'}, ${incomingTrade.offeredPet?.species})</div>
          <label class="slider-row" style="margin-bottom:8px;"><span>Your pet to swap:</span><select id="inc-counter-select" class="pastel-select">${offerOptions}</select></label>
          <div class="chip-row">
            <button id="inc-accept-btn" class="pastel-pill-btn" type="button">✅ Accept & Swap Pets</button>
            <button id="inc-decline-btn" class="chip-btn danger" type="button">Decline</button>
          </div>
        `;
        inc.querySelector('#inc-accept-btn')?.addEventListener('click', () => {
          const myUid = inc.querySelector('#inc-counter-select')?.value;
          const myPet = petBag.find((p) => p.uid === myUid);
          if (!myPet) {
            showToast('You need at least 1 pet to trade!');
            return;
          }
          multiplayer?.sendPetTradeAccept(incomingTrade.fromId, incomingTrade.offeredPet, myPet, incomingTrade.tradeId);
          petBag = petBag.filter((p) => p.uid !== myPet.uid);
          const received = {
            ...incomingTrade.offeredPet,
            uid: `tr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          };
          addPetToBag(received, pet.state?.uid === myPet.uid);
          incomingTrade = null;
          tradeBanner?.classList.add('hidden');
          musicPlayer?.playSfx('win');
          showToast(`🤝 Swapped for ${received.name}!`, 3800);
          render();
        });
        inc.querySelector('#inc-decline-btn')?.addEventListener('click', () => {
          multiplayer?.sendPetTradeDecline(incomingTrade.fromId, incomingTrade.tradeId);
          incomingTrade = null;
          tradeBanner?.classList.add('hidden');
          render();
        });
        body.appendChild(inc);
      }

      // Send Multiplayer Trade Offer
      const peers = multiplayer ? multiplayer.getOnlineTradePeers() : [];
      const tradeCard = document.createElement('div');
      tradeCard.style.cssText = 'background:rgba(255,255,255,0.9);border-radius:14px;padding:12px;margin-bottom:12px;';
      const peerOpts = peers.length
        ? peers.map((pr) => `<option value="${pr.id}" ${pr.id === selectedTradePeer ? 'selected' : ''}>${pr.name} (Equipped: ${pr.petName})</option>`).join('')
        : '<option value="">No other players currently in room</option>';
      const myOpts = petBag.map((p) => `<option value="${p.uid}" ${p.uid === selectedTradeMyUid ? 'selected' : ''}>${p.name} (${p.rarity})</option>`).join('');

      tradeCard.innerHTML = `
        <h3 style="margin:0 0 8px 0;">🌐 Trade with Players in Your Room (${peers.length} Online)</h3>
        <label class="slider-row" style="margin-bottom:8px;"><span>Player:</span><select id="trade-peer-sel" class="pastel-select">${peerOpts}</select></label>
        <label class="slider-row" style="margin-bottom:8px;"><span>Offer Pet:</span><select id="trade-mypet-sel" class="pastel-select">${myOpts}</select></label>
        <button id="trade-send-btn" class="pastel-pill-btn" type="button" ${peers.length === 0 ? 'disabled style="opacity:0.55;"' : ''}>🤝 Send Trade Offer</button>
        ${pendingSentTrade ? `<div class="tiny-note" style="margin-top:8px;color:#ff3e96;">⏳ Waiting for ${pendingSentTrade.targetName} to accept ${pendingSentTrade.offeredPet.name}...</div>` : ''}
      `;
      tradeCard.querySelector('#trade-peer-sel')?.addEventListener('change', (e) => { selectedTradePeer = e.target.value; });
      tradeCard.querySelector('#trade-mypet-sel')?.addEventListener('change', (e) => { selectedTradeMyUid = e.target.value; });
      tradeCard.querySelector('#trade-send-btn')?.addEventListener('click', () => {
        const targetId = tradeCard.querySelector('#trade-peer-sel')?.value;
        const myUid = tradeCard.querySelector('#trade-mypet-sel')?.value;
        const offeredPet = petBag.find((p) => p.uid === myUid);
        const peer = peers.find((pr) => pr.id === targetId);
        if (!targetId || !offeredPet) return;
        const tradeId = `tr_${Date.now().toString(36)}`;
        pendingSentTrade = { tradeId, targetId, targetName: peer?.name || 'Player', offeredPet };
        multiplayer.sendPetTradeOffer(targetId, offeredPet, tradeId);
        showToast(`Sent pet trade offer for ${offeredPet.name} to ${pendingSentTrade.targetName}!`);
        render();
      });
      body.appendChild(tradeCard);

      // Quick CozyBot Solo Trader Booth (works anytime even offline/solo!)
      const npcCard = document.createElement('div');
      npcCard.style.cssText = 'background:rgba(246,248,255,0.92);border-radius:14px;padding:12px;';
      npcCard.innerHTML = `<h3 style="margin:0 0 8px 0;">✨ CozyBot Wonder Trade Booth (Always Open!)</h3><p class="tiny-note" style="margin-bottom:8px;">Swap any pet in your bag for a Mystery Painted Pet from our wandering collectors:</p>`;
      const npcGrid = document.createElement('div');
      npcGrid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;';
      const npcTraders = [
        { bot: 'Luna Bot', egg: 'egg_cosmos', title: 'Galaxy Collector' },
        { bot: 'Pixel Bot', egg: 'egg_cyber', title: 'Neon Gamer' },
        { bot: 'Queen Bot', egg: 'egg_royal', title: 'Royal Keeper' },
      ];
      npcTraders.forEach((nt) => {
        const bcard = document.createElement('div');
        bcard.style.cssText = 'background:#fff;border:1.5px solid rgba(155,114,207,0.3);border-radius:12px;padding:9px;';
        bcard.innerHTML = `
          <div style="font-weight:800;font-size:13px;">🤖 ${nt.bot}</div>
          <div class="tiny-note" style="margin-bottom:6px;">${nt.title}</div>
          <button class="chip-btn active" type="button">Swap Selected Pet</button>
        `;
        bcard.querySelector('button').addEventListener('click', () => {
          const myUid = tradeCard.querySelector('#trade-mypet-sel')?.value || petBag[0]?.uid;
          const outPet = petBag.find((p) => p.uid === myUid);
          if (!outPet) return;
          petBag = petBag.filter((p) => p.uid !== outPet.uid);
          const inPet = rollEggPet(nt.egg, discoveredIds);
          addPetToBag(inPet, pet.state?.uid === outPet.uid || petBag.length === 0);
          musicPlayer?.playSfx('win');
          showToast(`🤖 Traded ${outPet.name} with ${nt.bot} for ${inPet.name} (${inPet.rarity})!`, 3600);
          render();
        });
        npcGrid.appendChild(bcard);
      });
      npcCard.appendChild(npcGrid);
      body.appendChild(npcCard);
    }
  }

  return {
    openModal,
    closeModal,
    handleIncomingTradeOffer,
    handleTradeAccepted,
    handleTradeDeclined,
    getSerializablePetBag,
    applySerializablePetBag,
    render,
  };
}
