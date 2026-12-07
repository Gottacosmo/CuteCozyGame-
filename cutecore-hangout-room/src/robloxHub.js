import { PLACES } from './places.js';
import { CUSTOMIZATION_OPTIONS } from './character.js';

function catEmoji(p) {
  if (p.id === 'sunset_speedway') return '🏎️';
  if (p.isObby) return '🏃';
  if (p.id === 'neighborhood') return '🏡';
  if (p.id === 'lobby') return '✨';
  if (p.hasFishing) return '🎣';
  if (p.hasGrocery) return '🛒';
  if (p.isApartmentHub) return '🏢';
  if (p.category === 'Sci-Fi & Retro') return '🛸';
  if (p.category === 'World Travel') return '✈️';
  return '🌍';
}

export function setupRobloxHub({
  accountClient,
  character,
  multiplayer,
  onJoinPlace,
  onOpenStudio,
  onOpenAvatarSidebar,
  onUploadRblxClick,
  onUploadObjClick,
  onOpenAccountModal,
  showToast,
}) {
  const hubEl = document.getElementById('roblox-hub-overlay');
  if (!hubEl) return null;

  const navBtns = hubEl.querySelectorAll('[data-htab]');
  const panes = hubEl.querySelectorAll('[data-hpane]');
  const gridEl = document.getElementById('hub-games-grid');
  const obbiesGridEl = document.getElementById('hub-obbies-grid');
  const searchInput = document.getElementById('hub-search-input');
  const catsRow = document.getElementById('hub-category-chips');
  const playerPillEl = document.getElementById('hub-player-badge');
  const starsBadgeEl = document.getElementById('hub-stars-badge');

  // Friends / Chat / Call DOM
  const friendSearchInput = document.getElementById('hub-friend-search-input');
  const friendAddInput = document.getElementById('hub-friend-add-input');
  const accountSearchResultsEl = document.getElementById('hub-account-search-results');
  const requestsListEl = document.getElementById('hub-friend-requests-list');
  const friendsListEl = document.getElementById('hub-friends-list');
  const dmHeaderEl = document.getElementById('hub-dm-header');
  const dmMessagesEl = document.getElementById('hub-dm-messages');
  const dmFormEl = document.getElementById('hub-dm-form');
  const dmInputEl = document.getElementById('hub-dm-input');
  const dmCallBtn = document.getElementById('hub-dm-call-btn');

  // Global Incoming/Active Friend Call Banner (visible both in Hub & in-game!)
  const callBannerEl = document.getElementById('friend-call-banner');
  const callStatusEl = document.getElementById('friend-call-status');
  const callAnswerBtn = document.getElementById('friend-call-answer-btn');
  const callHangupBtn = document.getElementById('friend-call-hangup-btn');
  const callMuteBtn = document.getElementById('friend-call-mute-btn');
  const remoteAudioEl = document.getElementById('friend-call-audio');

  let activeTab = 'discover';
  let activeCategory = 'All';
  let searchQuery = '';
  let cachedServers = [];
  let cachedFriends = [];
  let selectedDmFriend = null; // { username, displayName }

  // 1-on-1 WebRTC Voice Call State
  let callPc = null;
  let localCallStream = null;
  let callPeerUsername = null;
  let callPeerDisplay = '';
  let incomingOfferSdp = null;
  let callMuted = false;

  const CATEGORIES = [
    'All',
    'Obbies',
    'Games & Fun',
    'City & Shopping',
    'Nature & Fishing',
    'World Travel',
    'Sci-Fi & Retro',
    'Modern & Chill',
    'Community',
  ];

  function open(tab = null) {
    hubEl.classList.remove('hidden');
    document.body.classList.add('in-hub');
    if (tab) switchTab(tab);
    syncAccountHeader();
    renderAllGrids();
    renderHubAvatarQuick();
    if (accountClient.isSignedIn()) {
      refreshFriends();
    }
  }

  function close() {
    hubEl.classList.add('hidden');
    document.body.classList.remove('in-hub');
  }

  function switchTab(tab) {
    activeTab = tab;
    navBtns.forEach((b) => b.classList.toggle('active', b.dataset.htab === tab));
    panes.forEach((p) => p.classList.toggle('hidden', p.dataset.hpane !== tab));
    if (tab === 'discover') renderDiscoverGrid();
    if (tab === 'obbies') renderObbiesGrid();
    if (tab === 'avatar') renderHubAvatarQuick();
    if (tab === 'friends') refreshFriends();
  }

  navBtns.forEach((b) => {
    b.addEventListener('click', () => switchTab(b.dataset.htab));
  });

  document.getElementById('hub-resume-btn')?.addEventListener('click', close);
  document.getElementById('open-hub-btn')?.addEventListener('click', () => open('discover'));

  document.getElementById('hub-account-btn')?.addEventListener('click', () => {
    if (onOpenAccountModal) onOpenAccountModal();
  });

  // Hero Spotlight Play Buttons
  hubEl.querySelectorAll('[data-quick-play]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pid = btn.dataset.quickPlay;
      close();
      onJoinPlace?.(pid);
    });
  });

  // Create / Upload Shortcuts in Hub
  document.getElementById('hub-open-studio-btn')?.addEventListener('click', () => {
    close();
    onOpenStudio?.();
  });
  document.getElementById('hub-upload-rblx-btn')?.addEventListener('click', () => {
    onUploadRblxClick?.();
  });
  document.getElementById('hub-open-full-avatar-btn')?.addEventListener('click', () => {
    close();
    onOpenAvatarSidebar?.();
  });

  function syncAccountHeader() {
    if (playerPillEl) {
      playerPillEl.textContent = accountClient.isSignedIn()
        ? `👤 ${character.displayName} (@${accountClient.account.username})`
        : `👤 ${character.displayName} (Sign In)`;
    }
    const starsEl = document.getElementById('stars-count');
    if (starsBadgeEl && starsEl) starsBadgeEl.textContent = `⭐ ${starsEl.textContent}`;
  }

  function buildGameCard(item) {
    const meta = PLACES.find((p) => p.id === item.id) || item;
    const card = document.createElement('div');
    card.className = 'hub-game-card';

    const colTop = meta.skyTop || '#7cb5ff';
    const colBot = meta.wallAccent || meta.skyMid || '#ff8ec7';
    const emoji = catEmoji(meta);
    const players = item.players ?? 0;

    card.innerHTML = `
      <div class="hub-card-thumb" style="background:linear-gradient(135deg, ${colTop}, ${colBot});">
        <span class="hub-card-emoji">${emoji}</span>
        <span class="hub-card-cat">${meta.category || 'Community'}</span>
        <span class="hub-card-players">🟢 ${players} playing</span>
      </div>
      <div class="hub-card-body">
        <div class="hub-card-title">${item.name || meta.name}</div>
        <div class="hub-card-desc">${meta.desc || 'Custom uploaded 3D place by CozyVerse creator!'}</div>
        <button class="pastel-pill-btn hub-play-btn" type="button">&#9654;&#65039; Play</button>
      </div>
    `;

    card.querySelector('.hub-play-btn').addEventListener('click', (ev) => {
      ev.stopPropagation();
      close();
      onJoinPlace?.(item.id);
    });
    card.addEventListener('click', () => {
      close();
      onJoinPlace?.(item.id);
    });
    return card;
  }

  function renderCategoryChips() {
    if (!catsRow) return;
    catsRow.innerHTML = '';
    CATEGORIES.forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip-btn' + (activeCategory === cat ? ' active' : '');
      btn.textContent = cat === 'Obbies' ? 'Obbies (21)' : cat;
      btn.addEventListener('click', () => {
        activeCategory = cat;
        renderCategoryChips();
        renderDiscoverGrid();
      });
      catsRow.appendChild(btn);
    });
  }

  function renderDiscoverGrid() {
    if (!gridEl) return;
    renderCategoryChips();
    const q = searchQuery.trim().toLowerCase();
    const serverCountMap = new Map(cachedServers.map((s) => [s.id, s]));

    // Combine official places + any community/uploaded public servers
    const items = PLACES.map((p) => {
      const live = serverCountMap.get(p.id);
      return { ...p, players: live ? live.players : 0 };
    });
    cachedServers.forEach((srv) => {
      if (!PLACES.some((p) => p.id === srv.id)) {
        items.push({
          id: srv.id,
          name: srv.name,
          category: 'Community',
          desc: 'Player-created or .rblx uploaded multiplayer world!',
          players: srv.players || 0,
          skyTop: '#6ec4e8',
          wallAccent: '#ff70b3',
        });
      }
    });

    gridEl.innerHTML = '';
    const filtered = items.filter((it) => {
      if (activeCategory !== 'All' && it.category !== activeCategory) return false;
      if (q && !(it.name || '').toLowerCase().includes(q) && !(it.desc || '').toLowerCase().includes(q)) return false;
      return true;
    });

    if (filtered.length === 0) {
      gridEl.innerHTML = '<div class="tiny-note">No places match your search. Try another filter or upload your own .rblx!</div>';
      return;
    }
    filtered.forEach((it) => gridEl.appendChild(buildGameCard(it)));
  }

  function renderObbiesGrid() {
    if (!obbiesGridEl) return;
    const serverCountMap = new Map(cachedServers.map((s) => [s.id, s]));
    obbiesGridEl.innerHTML = '';
    PLACES.filter((p) => p.isObby).forEach((p) => {
      const live = serverCountMap.get(p.id);
      obbiesGridEl.appendChild(buildGameCard({ ...p, players: live ? live.players : 0 }));
    });
  }

  function renderAllGrids() {
    renderDiscoverGrid();
    renderObbiesGrid();
  }

  searchInput?.addEventListener('input', () => {
    searchQuery = searchInput.value;
    if (activeTab !== 'discover') switchTab('discover');
    else renderDiscoverGrid();
  });

  // HUB AVATAR QUICK WORKSHOP
  function renderHubAvatarQuick() {
    const nameInput = document.getElementById('hub-avatar-name');
    const summaryEl = document.getElementById('hub-avatar-summary');
    const quickSkinRow = document.getElementById('hub-skin-swatches');
    const quickHairRow = document.getElementById('hub-hair-chips');
    const quickAccRow = document.getElementById('hub-acc-chips');
    if (nameInput) nameInput.value = character.displayName || 'Player';
    if (summaryEl) {
      summaryEl.textContent = `Current Style: ${character.state.objModelId ? `3D OBJ (${character.state.objModelId})` : 'Classic Roblox Block'} • Skin ${character.state.skinTone} • Accessories (${character.state.accessories.length})`;
    }

    if (quickSkinRow) {
      quickSkinRow.innerHTML = '';
      CUSTOMIZATION_OPTIONS.skinTones.forEach((s) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'swatch-btn' + (character.state.skinTone === s.id ? ' active' : '');
        b.style.backgroundColor = s.color;
        b.title = s.label;
        b.addEventListener('click', () => {
          character.applyCustomization({ skinTone: s.id });
          multiplayer?.sendAvatarUpdate?.();
          renderHubAvatarQuick();
        });
        quickSkinRow.appendChild(b);
      });
    }

    if (quickHairRow) {
      quickHairRow.innerHTML = '';
      CUSTOMIZATION_OPTIONS.hairStyles.forEach((h) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip-btn' + (character.state.hairStyle === h.id ? ' active' : '');
        b.textContent = h.label;
        b.addEventListener('click', () => {
          character.applyCustomization({ objModelId: null, hairStyle: h.id });
          multiplayer?.sendAvatarUpdate?.();
          renderHubAvatarQuick();
        });
        quickHairRow.appendChild(b);
      });
    }

    if (quickAccRow) {
      quickAccRow.innerHTML = '';
      CUSTOMIZATION_OPTIONS.accessories.forEach((a) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip-btn' + (character.state.accessories.includes(a.id) ? ' active' : '');
        b.textContent = a.label;
        b.addEventListener('click', () => {
          character.applyCustomization({ toggleAccessory: a.id });
          multiplayer?.sendAvatarUpdate?.();
          renderHubAvatarQuick();
        });
        quickAccRow.appendChild(b);
      });
    }
  }

  document.getElementById('hub-avatar-name-btn')?.addEventListener('click', () => {
    const v = document.getElementById('hub-avatar-name')?.value.trim();
    if (!v) return;
    character.setDisplayName(v);
    multiplayer?.sendAvatarUpdate?.();
    syncAccountHeader();
    showToast(`Updated name to ${v}!`);
  });

  document.getElementById('hub-upload-obj-btn')?.addEventListener('click', () => {
    onUploadObjClick?.();
  });

  // FRIENDS, DIRECT CHAT & 1-ON-1 VOICE CALLS
  async function refreshFriends() {
    if (!friendsListEl || !requestsListEl) return;
    if (!accountClient.isSignedIn()) {
      friendsListEl.innerHTML = '<div class="tiny-note">Sign in (top-right Account button) to add friends, DM chat, join friends, and start voice calls!</div>';
      requestsListEl.innerHTML = '';
      return;
    }
    try {
      const data = await accountClient.listFriends();
      cachedFriends = data.friends || [];
      const incoming = data.incomingRequests || [];

      requestsListEl.innerHTML = '';
      if (incoming.length > 0) {
        const hdr = document.createElement('div');
        hdr.className = 'sub-label';
        hdr.textContent = `Incoming Friend Requests (${incoming.length})`;
        requestsListEl.appendChild(hdr);
        incoming.forEach((req) => {
          const card = document.createElement('div');
          card.className = 'server-card';
          card.innerHTML = `<div><div class="server-card-name">${req.displayName}</div><div class="server-card-meta">@${req.username}</div></div>`;
          const btns = document.createElement('div');
          btns.className = 'chip-row';
          const okB = document.createElement('button');
          okB.type = 'button';
          okB.className = 'chip-btn active';
          okB.textContent = 'Accept';
          okB.addEventListener('click', async () => {
            await accountClient.respondFriendRequest(req.username, true);
            showToast(`You and ${req.displayName} are now friends!`);
            refreshFriends();
          });
          const noB = document.createElement('button');
          noB.type = 'button';
          noB.className = 'chip-btn danger';
          noB.textContent = 'Decline';
          noB.addEventListener('click', async () => {
            await accountClient.respondFriendRequest(req.username, false);
            refreshFriends();
          });
          btns.append(okB, noB);
          card.appendChild(btns);
          requestsListEl.appendChild(card);
        });
      }

      friendsListEl.innerHTML = '';
      if (cachedFriends.length === 0) {
        friendsListEl.innerHTML = '<div class="tiny-note">No friends yet — add another account username above!</div>';
        return;
      }
      cachedFriends.forEach((f) => {
        const card = document.createElement('div');
        card.className = 'server-card' + (selectedDmFriend?.username === f.username ? ' active' : '');
        card.innerHTML = `
          <div>
            <div class="server-card-name">${f.online ? '🟢' : '⚪'} ${f.displayName} <span style="opacity:.6;font-size:11px;">@${f.username}</span></div>
            <div class="server-card-meta">${f.online ? `In ${f.roomName || f.roomId}` : 'Offline'}</div>
          </div>`;
        const btns = document.createElement('div');
        btns.className = 'chip-row';

        if (f.online && f.roomId) {
          const joinB = document.createElement('button');
          joinB.type = 'button';
          joinB.className = 'chip-btn active';
          joinB.textContent = 'Join';
          joinB.addEventListener('click', () => {
            close();
            onJoinPlace?.(f.roomId);
          });
          btns.appendChild(joinB);
        }

        const chatB = document.createElement('button');
        chatB.type = 'button';
        chatB.className = 'chip-btn';
        chatB.textContent = '💬 Chat';
        chatB.addEventListener('click', () => selectFriendForChat(f));

        const callB = document.createElement('button');
        callB.type = 'button';
        callB.className = 'chip-btn';
        callB.textContent = '📞 Call';
        callB.addEventListener('click', () => startFriendCall(f.username, f.displayName));

        const remB = document.createElement('button');
        remB.type = 'button';
        remB.className = 'chip-btn danger';
        remB.textContent = '✕';
        remB.title = 'Remove Friend';
        remB.addEventListener('click', async () => {
          await accountClient.removeFriend(f.username);
          refreshFriends();
        });

        btns.append(chatB, callB, remB);
        card.appendChild(btns);
        friendsListEl.appendChild(card);
      });
    } catch {}
  }

  async function selectFriendForChat(friend) {
    selectedDmFriend = friend;
    if (dmHeaderEl) dmHeaderEl.textContent = `💬 Chat with ${friend.displayName} (@${friend.username})`;
    if (dmCallBtn) dmCallBtn.classList.remove('hidden');
    refreshFriends();
    if (!dmMessagesEl) return;
    dmMessagesEl.innerHTML = '<div class="tiny-note">Loading messages...</div>';
    try {
      const data = await accountClient.getDmHistory(friend.username);
      renderDmThread(data.messages || []);
    } catch {
      dmMessagesEl.innerHTML = '<div class="tiny-note">Could not load messages.</div>';
    }
  }

  function renderDmThread(messages) {
    if (!dmMessagesEl) return;
    dmMessagesEl.innerHTML = '';
    if (!messages.length) {
      dmMessagesEl.innerHTML = '<div class="tiny-note">Say hi! Your direct messages are saved to your account.</div>';
      return;
    }
    const meKey = accountClient.account?.username?.toLowerCase();
    messages.forEach((m) => {
      const isMe = m.fromUsername?.toLowerCase() === meKey;
      const line = document.createElement('div');
      line.className = 'hub-dm-line ' + (isMe ? 'me' : 'them');
      line.innerHTML = `<strong>${m.fromDisplay}:</strong> `;
      const span = document.createElement('span');
      span.textContent = m.text;
      line.appendChild(span);
      dmMessagesEl.appendChild(line);
    });
    dmMessagesEl.scrollTop = dmMessagesEl.scrollHeight;
  }

  document.getElementById('hub-friend-add-btn')?.addEventListener('click', async () => {
    const uname = friendAddInput?.value.trim();
    if (!uname) return;
    try {
      const res = await accountClient.requestFriend(uname);
      showToast(res.message || 'Friend request sent!');
      friendAddInput.value = '';
      refreshFriends();
    } catch (err) {
      showToast(err.message || 'Could not send friend request.', 3400);
    }
  });

  friendSearchInput?.addEventListener('input', async () => {
    if (!accountSearchResultsEl) return;
    const q = friendSearchInput.value.trim();
    if (q.length < 1) {
      accountSearchResultsEl.innerHTML = '';
      return;
    }
    try {
      const res = await accountClient.searchAccounts(q);
      accountSearchResultsEl.innerHTML = '';
      (res.accounts || []).forEach((acc) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chip-btn';
        btn.textContent = `+ Add ${acc.displayName} (@${acc.username})`;
        btn.addEventListener('click', async () => {
          try {
            const r = await accountClient.requestFriend(acc.username);
            showToast(r.message || `Added @${acc.username}!`);
            accountSearchResultsEl.innerHTML = '';
            friendSearchInput.value = '';
            refreshFriends();
          } catch (err) {
            showToast(err.message || 'Could not add friend.', 3200);
          }
        });
        accountSearchResultsEl.appendChild(btn);
      });
    } catch {}
  });

  dmFormEl?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!selectedDmFriend) {
      showToast('Pick a friend on the left first!');
      return;
    }
    const text = dmInputEl?.value.trim();
    if (!text) return;
    try {
      await accountClient.sendDm(selectedDmFriend.username, text);
      dmInputEl.value = '';
      const hist = await accountClient.getDmHistory(selectedDmFriend.username);
      renderDmThread(hist.messages || []);
    } catch (err) {
      showToast(err.message || 'Message failed.', 3000);
    }
  });

  dmCallBtn?.addEventListener('click', () => {
    if (selectedDmFriend) startFriendCall(selectedDmFriend.username, selectedDmFriend.displayName);
  });

  // PEER-TO-PEER WEBRTC FRIEND VOICE CALLING
  function updateCallBanner(visible, statusText, showAnswer = false) {
    if (!callBannerEl) return;
    callBannerEl.classList.toggle('hidden', !visible);
    if (callStatusEl) callStatusEl.textContent = statusText || '';
    callAnswerBtn?.classList.toggle('hidden', !showAnswer);
    callMuteBtn?.classList.toggle('hidden', showAnswer);
  }

  async function ensureCallStream() {
    if (!localCallStream) {
      localCallStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
        video: false,
      });
    }
    return localCallStream;
  }

  function createCallPeerConnection(targetUsername) {
    const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    if (localCallStream) {
      localCallStream.getTracks().forEach((tr) => pc.addTrack(tr, localCallStream));
    }
    pc.ontrack = (ev) => {
      if (remoteAudioEl && ev.streams && ev.streams[0]) {
        remoteAudioEl.srcObject = ev.streams[0];
        remoteAudioEl.play?.().catch(() => {});
      }
    };
    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        multiplayer?.sendFriendCallSignal(targetUsername, { kind: 'ice', candidate: ev.candidate });
      }
    };
    return pc;
  }

  async function startFriendCall(targetUsername, displayName) {
    if (!accountClient.isSignedIn()) {
      showToast('Sign in first to call friends!');
      return;
    }
    try {
      endFriendCall(false);
      await ensureCallStream();
      callPeerUsername = targetUsername;
      callPeerDisplay = displayName || targetUsername;
      callPc = createCallPeerConnection(targetUsername);
      const offer = await callPc.createOffer();
      await callPc.setLocalDescription(offer);
      multiplayer?.sendFriendCallSignal(targetUsername, { kind: 'offer', sdp: offer });
      updateCallBanner(true, `📞 Calling ${callPeerDisplay}...`, false);
    } catch {
      showToast('Microphone permission required for voice calls!', 3400);
      endFriendCall(false);
    }
  }

  async function answerFriendCall() {
    if (!callPeerUsername || !incomingOfferSdp) return;
    try {
      await ensureCallStream();
      callPc = createCallPeerConnection(callPeerUsername);
      await callPc.setRemoteDescription(new RTCSessionDescription(incomingOfferSdp));
      const answer = await callPc.createAnswer();
      await callPc.setLocalDescription(answer);
      multiplayer?.sendFriendCallSignal(callPeerUsername, { kind: 'answer', sdp: answer });
      incomingOfferSdp = null;
      updateCallBanner(true, `🎙️ Connected with ${callPeerDisplay}`, false);
    } catch {
      showToast('Could not access microphone to answer call!', 3200);
      endFriendCall(true);
    }
  }

  function endFriendCall(notifyPeer = true) {
    if (notifyPeer && callPeerUsername) {
      multiplayer?.sendFriendCallSignal(callPeerUsername, { kind: 'hangup' });
    }
    if (callPc) {
      try { callPc.close(); } catch {}
      callPc = null;
    }
    if (localCallStream) {
      localCallStream.getTracks().forEach((t) => t.stop());
      localCallStream = null;
    }
    callPeerUsername = null;
    callPeerDisplay = '';
    incomingOfferSdp = null;
    callMuted = false;
    updateCallBanner(false, '');
  }

  callAnswerBtn?.addEventListener('click', answerFriendCall);
  callHangupBtn?.addEventListener('click', () => endFriendCall(true));
  callMuteBtn?.addEventListener('click', () => {
    callMuted = !callMuted;
    if (localCallStream) localCallStream.getAudioTracks().forEach((t) => { t.enabled = !callMuted; });
    callMuteBtn.textContent = callMuted ? '🔇 Unmute' : '🎤 Mute';
  });

  // Live WebSocket hooks
  function handleServersUpdate(servers) {
    cachedServers = Array.isArray(servers) ? servers : [];
    renderAllGrids();
  }

  function handleFriendEvent(msg) {
    showToast(msg.kind === 'request' ? `👋 Friend request from ${msg.fromDisplay}!` : `🤝 ${msg.fromDisplay} accepted your friend request!`);
    refreshFriends();
  }

  function handleDirectMessage(msg) {
    const meKey = accountClient.account?.username?.toLowerCase();
    const other = msg.fromUsername === meKey ? msg.toUsername : msg.fromUsername;
    if (selectedDmFriend && selectedDmFriend.username === other) {
      accountClient.getDmHistory(other).then((d) => renderDmThread(d.messages || [])).catch(() => {});
    } else if (msg.fromUsername !== meKey) {
      showToast(`💬 DM from ${msg.fromDisplay}: ${msg.text.slice(0, 48)}`);
    }
  }

  async function handleFriendCallSignal(msg) {
    const sig = msg.signal || {};
    if (sig.kind === 'offer') {
      callPeerUsername = msg.fromUsername;
      callPeerDisplay = msg.fromDisplay || msg.fromUsername;
      incomingOfferSdp = sig.sdp;
      updateCallBanner(true, `📞 Incoming Call from ${callPeerDisplay}!`, true);
    } else if (sig.kind === 'answer' && callPc) {
      await callPc.setRemoteDescription(new RTCSessionDescription(sig.sdp));
      updateCallBanner(true, `🎙️ Connected with ${callPeerDisplay}`, false);
    } else if (sig.kind === 'ice' && callPc && sig.candidate) {
      try { await callPc.addIceCandidate(new RTCIceCandidate(sig.candidate)); } catch {}
    } else if (sig.kind === 'hangup') {
      showToast(`📵 Call ended by ${msg.fromDisplay || 'friend'}.`);
      endFriendCall(false);
    }
  }

  return {
    open,
    close,
    isOpen: () => !hubEl.classList.contains('hidden'),
    syncAccountHeader,
    handleServersUpdate,
    handleFriendEvent,
    handleDirectMessage,
    handleFriendCallSignal,
    refreshFriends,
  };
}
