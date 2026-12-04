// ============================================================================
// 爐石傳奇：旅店對決 — 400 獨立彩繪、Firebase 房間對戰與 60fps 雙模式互動控制器
// ============================================================================
(function (global) {
  'use strict';

  const STORAGE_DECKS_KEY = 'hs_custom_decks_v1';
  const STORAGE_NICK_KEY = 'hs_player_nickname_v1';

  const TYPE_LABELS = {
    minion: '手下',
    spell: '法術',
    weapon: '武器',
    secret: '秘密'
  };

  const RARITY_LABELS = {
    basic: '基礎',
    common: '普通',
    rare: '精良',
    epic: '史詩',
    legendary: '傳說',
    token: '衍生'
  };

  const state = {
    currentScreen: 'lobby',
    lobbyMode: 'ai', // 'ai' | 'online'
    selectedLobbyClass: 'mage',
    savedDecks: loadSavedDecks(),
    playerNickname: loadNickname(),

    // 收藏館篩選狀態
    colClassFilter: 'all',
    colManaFilter: 'all',
    colTypeFilter: 'all',
    colRarityFilter: 'all',
    colSearch: '',
    builderClass: 'mage',
    builderName: '',
    builderCards: [],

    // 對戰與連線狀態
    engine: null,
    isOnlineMatch: false,
    mySeat: 0, // 0 = 單機玩家或房主, 1 = 線上挑戰者
    roomCode: null,
    matchSessionId: 0,
    mulliganSelected: new Set(),
    mulliganWaitingOpponent: false,
    interaction: null,
    dragSession: null,
    isAnimatingAction: false,
    knownMinionUids: new Set(),
    pendingDrawHideUids: new Set(),
    freshLandedUids: new Set(),
    drawStaggerUntil: 0,
    mousePos: { x: 500, y: 500 },
    lastMatchConfig: null,
    remoteQueue: Promise.resolve()
  };

  function meIdx() {
    return state.mySeat;
  }

  function oppIdx() {
    return 1 - state.mySeat;
  }

  function loadSavedDecks() {
    try {
      const raw = localStorage.getItem(STORAGE_DECKS_KEY);
      if (raw) return JSON.parse(raw) || {};
    } catch (_) {}
    return {};
  }

  function persistSavedDecks() {
    try {
      localStorage.setItem(STORAGE_DECKS_KEY, JSON.stringify(state.savedDecks));
    } catch (_) {}
  }

  function loadNickname() {
    try {
      const saved = localStorage.getItem(STORAGE_NICK_KEY);
      if (saved) return saved;
    } catch (_) {}
    return '旅店勇者' + Math.floor(100 + Math.random() * 900);
  }

  function saveNickname(name) {
    state.playerNickname = name;
    try {
      localStorage.setItem(STORAGE_NICK_KEY, name);
    } catch (_) {}
  }

  function waitMs(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // ==========================================================================
  // 初始化入口
  // ==========================================================================
  function init() {
    injectStaticIcons();
    initTopNav();
    initLobby();
    initOnlineLobby();
    initCollection();
    initBattleEvents();
    loadBuilderDeckForClass('mage');
    renderLobby();
  }

  function injectStaticIcons() {
    const brandSlot = document.getElementById('brand-crest-slot');
    if (brandSlot) brandSlot.innerHTML = global.ArtGen.icon('brandCrest');

    const startIcon = document.getElementById('start-btn-icon');
    if (startIcon) startIcon.innerHTML = global.ArtGen.icon('swords');

    const tabAiIcon = document.getElementById('icon-tab-ai');
    if (tabAiIcon) tabAiIcon.innerHTML = global.ArtGen.icon('swords');

    const tabOnIcon = document.getElementById('icon-tab-online');
    if (tabOnIcon) tabOnIcon.innerHTML = global.ArtGen.icon('globe');

    const copyBtn = document.getElementById('btn-copy-room-code');
    if (copyBtn) copyBtn.innerHTML = `${global.ArtGen.icon('copy')} <span>複製房號</span>`;

    const emoteBtn = document.getElementById('btn-emote-toggle');
    if (emoteBtn) emoteBtn.innerHTML = `${global.ArtGen.icon('emote')} <span>表情語音</span>`;

    const concedeBtn = document.getElementById('btn-concede');
    if (concedeBtn) concedeBtn.innerHTML = `${global.ArtGen.icon('flag')} <span>認輸投降</span>`;
  }

  function updateOnlineStatusPill() {
    const pill = document.getElementById('online-status-pill');
    if (!pill || !global.Multiplayer) return;
    const info = global.Multiplayer.getSessionInfo();
    pill.classList.remove('connected', 'in-room');

    if (info.roomCode) {
      pill.classList.add('in-room');
      pill.textContent = `連線房號：${info.roomCode}`;
    } else if (info.isConnected) {
      pill.classList.add('connected');
      pill.textContent = '伺服器連線就緒';
    } else {
      pill.textContent = '單機 / 待連線';
    }
  }

  function switchScreen(screenName) {
    state.currentScreen = screenName;
    hideHoverPreview();
    document.querySelectorAll('.screen').forEach(el => el.classList.remove('active'));
    const target = document.getElementById('screen-' + screenName);
    if (target) target.classList.add('active');

    document.getElementById('nav-lobby').classList.toggle('active', screenName === 'lobby');
    document.getElementById('nav-collection').classList.toggle('active', screenName === 'collection');

    if (screenName === 'lobby') {
      renderLobby();
      if (state.lobbyMode === 'online') refreshOpenRoomsSubscription();
    } else {
      if (global.Multiplayer) global.Multiplayer.unsubscribeOpenRooms();
    }

    if (screenName === 'collection') {
      renderCollectionFilters();
      renderCollectionGrid();
      renderBuilderSidebar();
    }
  }

  function initTopNav() {
    document.getElementById('btn-home-logo').addEventListener('click', async () => {
      global.AudioFX.play('click');
      if (state.isOnlineMatch && global.Multiplayer.isActive()) {
        await global.Multiplayer.leaveRoom();
        state.isOnlineMatch = false;
        state.roomCode = null;
        updateOnlineStatusPill();
      }
      switchScreen('lobby');
    });

    document.getElementById('nav-lobby').addEventListener('click', () => {
      global.AudioFX.play('click');
      switchScreen('lobby');
    });

    document.getElementById('nav-collection').addEventListener('click', () => {
      global.AudioFX.play('click');
      switchScreen('collection');
    });

    const rulesModal = document.getElementById('rules-modal');
    document.getElementById('btn-rules').addEventListener('click', () => {
      global.AudioFX.play('click');
      rulesModal.classList.remove('hidden');
    });
    document.getElementById('btn-close-rules').addEventListener('click', () => {
      rulesModal.classList.add('hidden');
    });
    rulesModal.addEventListener('click', (e) => {
      if (e.target === rulesModal) rulesModal.classList.add('hidden');
    });

    const soundBtn = document.getElementById('btn-sound');
    const syncSoundBtn = () => {
      const muted = global.AudioFX.isMuted();
      soundBtn.innerHTML = `${global.ArtGen.icon(muted ? 'soundOff' : 'soundOn')} <span>${muted ? '靜音' : '音效'}</span>`;
    };
    syncSoundBtn();
    soundBtn.addEventListener('click', () => {
      global.AudioFX.toggleMute();
      syncSoundBtn();
      global.AudioFX.play('click');
    });

    const inspectModal = document.getElementById('card-inspect-modal');
    document.getElementById('btn-close-inspect').addEventListener('click', () => {
      inspectModal.classList.add('hidden');
    });
    inspectModal.addEventListener('click', (e) => {
      if (e.target === inspectModal) inspectModal.classList.add('hidden');
    });
  }

  // ==========================================================================
  // 精雕爐石卡牌元件建構器（嚴格載入每張卡獨立彩繪 assets/cards/<id>.jpg）
  // ==========================================================================
  function formatCardRichHtml(rawText) {
    if (!rawText) return '';
    let html = rawText
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    html = html.replace(/\*(\d+)\*/g, '<span class="spell-boost">$1</span>');
    html = html.replace(/\$(\d+)/g, '$1');

    const kwWords = [
      '戰吼：', '死亡之聲：', '連擊：', '抉擇：', '秘密：', '超載：',
      '嘲諷', '聖盾術', '衝鋒', '突襲', '風怒', '潛行', '劇毒', '生命竊取', '魔免', '冰凍', '沉默', '法術傷害'
    ];
    kwWords.forEach(w => {
      html = html.split(w).join(`<strong>${w}</strong>`);
    });
    return html;
  }

  function createCardElement(cardDef, opts) {
    const o = opts || {};
    const el = document.createElement('div');
    const rarity = cardDef.rarity || 'basic';
    el.className = `hs-card cls-${cardDef.class || 'neutral'} type-${cardDef.type || 'minion'} rar-${rarity}`;
    if (o.playable) el.classList.add('playable');
    if (o.comboGlow) el.classList.add('combo-glow');
    if (o.selected) el.classList.add('selected-card');
    if (o.freshLand) el.classList.add('hand-card-fresh-land');

    const effectiveCost = typeof o.effectiveCost === 'number' ? o.effectiveCost : (cardDef.cost || 0);
    let costCls = 'card-cost-gem';
    if (effectiveCost < (cardDef.cost || 0)) costCls += ' cost-lower';
    else if (effectiveCost > (cardDef.cost || 0)) costCls += ' cost-higher';

    const rawText = typeof o.formattedText === 'string' ? o.formattedText : (cardDef.text || '');
    const richText = formatCardRichHtml(rawText);
    const tribeLabel = cardDef.tribe ? global.CardDB.TRIBE_NAMES[cardDef.tribe] : '';

    let statsHtml = '';
    if (cardDef.type === 'minion' || cardDef.type === 'weapon') {
      const rightGemIcon = cardDef.type === 'weapon' ? 'weaponDurability' : 'healthDrop';
      statsHtml = `
        <div class="card-atk-orb">
          ${global.ArtGen.icon('attackSword')}
          <span class="gem-num">${cardDef.attack || 0}</span>
        </div>
        <div class="card-hp-orb">
          ${global.ArtGen.icon(rightGemIcon)}
          <span class="gem-num">${cardDef.health || 0}</span>
        </div>
      `;
    }

    el.innerHTML = `
      <div class="${costCls}">
        ${global.ArtGen.icon('manaCrystal')}
        <span class="gem-num">${effectiveCost}</span>
      </div>
      <div class="card-type-tag">${TYPE_LABELS[cardDef.type] || '技能'}</div>
      <div class="card-art-frame">${global.ArtGen.renderCardArt(cardDef)}</div>
      <div class="card-banner-name">${cardDef.name}</div>
      ${rarity !== 'token' ? `<div class="card-rarity-gem gem-${rarity}" title="${RARITY_LABELS[rarity] || '基礎'}"></div>` : ''}
      <div class="card-text-box"><span>${richText}</span></div>
      ${tribeLabel ? `<div class="card-tribe-ribbon">${tribeLabel}</div>` : ''}
      ${statsHtml}
    `;

    if (!o.noContextMenu) {
      el.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        if (state.interaction) {
          cancelInteraction();
        } else {
          openCardInspector(cardDef);
        }
      });
    }

    return el;
  }

  function openCardInspector(cardDef) {
    if (!cardDef) return;
    hideHoverPreview();
    const modal = document.getElementById('card-inspect-modal');
    const holder = document.getElementById('inspect-card-holder');
    holder.innerHTML = '';
    holder.appendChild(createCardElement(cardDef, { noContextMenu: true }));

    const clsMeta = cardDef.class === 'neutral'
      ? { name: '中立' }
      : (global.CardDB.HERO_CLASSES[cardDef.class] || { name: '中立' });
    const tribeStr = cardDef.tribe ? `・種族：${global.CardDB.TRIBE_NAMES[cardDef.tribe]}` : '';
    const rarStr = RARITY_LABELS[cardDef.rarity || 'basic'] || '基礎';

    document.getElementById('inspect-title').textContent = `${cardDef.name} (${(cardDef.id || '').toUpperCase()})`;
    document.getElementById('inspect-meta').textContent =
      `職業：${clsMeta.name}・類型：${TYPE_LABELS[cardDef.type] || '專屬'}${tribeStr}・稀有度：${rarStr}`;

    const kwBox = document.getElementById('inspect-keywords');
    kwBox.innerHTML = '';
    const detected = new Set(cardDef.keywords || []);
    if (cardDef.spellDamage) detected.add('spellDamage');
    if (cardDef.overload) detected.add('overload');
    if (cardDef.type === 'secret') detected.add('secret');
    if (cardDef.effects) {
      if (cardDef.effects.battlecry) detected.add('battlecry');
      if (cardDef.effects.deathrattle) detected.add('deathrattle');
      if (cardDef.effects.combo) detected.add('combo');
      if (cardDef.effects.chooseOne) detected.add('chooseOne');
    }
    if (/冰凍/.test(cardDef.text || '')) detected.add('freeze');
    if (/沉默/.test(cardDef.text || '')) detected.add('silence');

    if (detected.size === 0) {
      kwBox.innerHTML = `<div class="kw-explain-item">標準戰鬥單位／直接效果卡牌，擁有獨立專屬彩繪原畫。</div>`;
    } else {
      detected.forEach(k => {
        const info = global.CardDB.KEYWORD_INFO[k];
        if (info) {
          const item = document.createElement('div');
          item.className = 'kw-explain-item';
          item.innerHTML = `<strong>${info.name}</strong>：${info.desc}`;
          kwBox.appendChild(item);
        }
      });
    }

    modal.classList.remove('hidden');
  }

  function showHoverPreview(cardDef, anchorEl, customStats) {
    if (!cardDef || state.interaction || state.dragSession) return;
    const previewBox = document.getElementById('hover-card-preview');
    const stage = document.getElementById('board-stage');
    if (!previewBox || !stage || !anchorEl) return;

    const previewDef = customStats ? Object.assign({}, cardDef, customStats) : cardDef;
    previewBox.innerHTML = '';
    previewBox.appendChild(createCardElement(previewDef, { noContextMenu: true }));
    previewBox.classList.remove('hidden');

    const sRect = stage.getBoundingClientRect();
    const aRect = anchorEl.getBoundingClientRect();
    const cardW = 166;
    const cardH = 240;

    let left = aRect.right - sRect.left + 14;
    if (left + cardW > sRect.width - 12) {
      left = aRect.left - sRect.left - cardW - 14;
    }
    let top = aRect.top - sRect.top + aRect.height / 2 - cardH / 2;
    top = Math.max(10, Math.min(sRect.height - cardH - 10, top));

    previewBox.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
    previewBox.style.left = '0px';
    previewBox.style.top = '0px';
  }

  function hideHoverPreview() {
    const previewBox = document.getElementById('hover-card-preview');
    if (previewBox) previewBox.classList.add('hidden');
  }

  // 法力水晶預覽高亮（滑鼠懸停手牌時即時閃爍將消耗的水晶，不重繪整面 DOM！）
  function previewManaSpend(costAmount) {
    const g = state.engine;
    if (!g) return;
    const pMe = g.players[meIdx()];
    const gems = document.querySelectorAll('#player-mana-crystals .mana-gem');
    gems.forEach((gem, idx) => {
      const shouldPulse = costAmount > 0 && idx >= Math.max(0, pMe.mana - costAmount) && idx < pMe.mana;
      gem.classList.toggle('preview-spend', shouldPulse);
    });
  }

  // ==========================================================================
  // 畫面 1：旅店大廳（單機 AI + Firebase 線上房間對戰）
  // ==========================================================================
  function getSelectedPlayerDeck() {
    const playerClass = state.selectedLobbyClass;
    const deckMode = document.getElementById('select-deck-source').value;
    if (deckMode === 'custom' && state.savedDecks[playerClass] && state.savedDecks[playerClass].cards.length === 30) {
      return state.savedDecks[playerClass].cards.slice();
    }
    return global.CardDB.getStarterDeck(playerClass).cards.slice();
  }

  function initLobby() {
    const aiSelect = document.getElementById('select-ai-class');
    Object.values(global.CardDB.HERO_CLASSES).forEach(cls => {
      const opt = document.createElement('option');
      opt.value = cls.id;
      opt.textContent = `${cls.name} — ${cls.heroName}`;
      aiSelect.appendChild(opt);
    });

    document.getElementById('tab-mode-ai').addEventListener('click', () => {
      global.AudioFX.play('click');
      setLobbyMode('ai');
    });
    document.getElementById('tab-mode-online').addEventListener('click', () => {
      global.AudioFX.play('click');
      setLobbyMode('online');
    });

    document.getElementById('btn-edit-selected-deck').addEventListener('click', () => {
      global.AudioFX.play('click');
      loadBuilderDeckForClass(state.selectedLobbyClass);
      state.colClassFilter = state.selectedLobbyClass;
      switchScreen('collection');
    });

    document.getElementById('btn-start-match').addEventListener('click', () => {
      global.AudioFX.play('turnStart');
      startOfflineAIMatch();
    });
  }

  function setLobbyMode(mode) {
    state.lobbyMode = mode;
    document.getElementById('tab-mode-ai').classList.toggle('active', mode === 'ai');
    document.getElementById('tab-mode-online').classList.toggle('active', mode === 'online');
    document.getElementById('panel-setup-ai').classList.toggle('hidden', mode !== 'ai');
    document.getElementById('panel-setup-online').classList.toggle('hidden', mode !== 'online');

    if (mode === 'online') {
      refreshOpenRoomsSubscription();
    } else if (global.Multiplayer) {
      global.Multiplayer.unsubscribeOpenRooms();
    }
  }

  function initOnlineLobby() {
    if (!global.Multiplayer) return;

    global.Multiplayer.onConnectionChange(() => {
      updateOnlineStatusPill();
    });

    const nickInput = document.getElementById('input-player-nickname');
    nickInput.value = state.playerNickname;
    nickInput.addEventListener('input', () => {
      saveNickname(nickInput.value.trim() || '旅店勇者');
    });

    document.getElementById('btn-create-room').addEventListener('click', async () => {
      const btn = document.getElementById('btn-create-room');
      btn.disabled = true;
      try {
        global.AudioFX.play('click');
        const nickname = (nickInput.value || '').trim() || state.playerNickname;
        saveNickname(nickname);
        const roomTitle = document.getElementById('input-room-title').value.trim();

        const res = await global.Multiplayer.createRoom({
          playerName: nickname,
          roomName: roomTitle,
          classId: state.selectedLobbyClass,
          deck: getSelectedPlayerDeck()
        }, createMultiplayerCallbacks());

        state.roomCode = res.code;
        updateOnlineStatusPill();
        openWaitingRoomModal(res.code, nickname, state.selectedLobbyClass);
      } catch (err) {
        global.AudioFX.play('error');
        alert('開設房間失敗：' + (err.message || err));
      } finally {
        btn.disabled = false;
      }
    });

    document.getElementById('btn-join-room').addEventListener('click', async () => {
      const code = document.getElementById('input-join-code').value.trim();
      await attemptJoinRoomByCode(code);
    });

    document.getElementById('input-join-code').addEventListener('keydown', async (e) => {
      if (e.key === 'Enter') {
        const code = document.getElementById('input-join-code').value.trim();
        await attemptJoinRoomByCode(code);
      }
    });

    document.getElementById('btn-copy-room-code').addEventListener('click', () => {
      if (!state.roomCode) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(state.roomCode).catch(() => {});
      }
      global.AudioFX.play('heal');
      const copyBtn = document.getElementById('btn-copy-room-code');
      copyBtn.innerHTML = `${global.ArtGen.icon('copy')} <span>已複製！</span>`;
      setTimeout(() => {
        copyBtn.innerHTML = `${global.ArtGen.icon('copy')} <span>複製房號</span>`;
      }, 1500);
    });

    document.getElementById('btn-cancel-waiting-room').addEventListener('click', async () => {
      global.AudioFX.play('click');
      document.getElementById('waiting-room-modal').classList.add('hidden');
      await global.Multiplayer.leaveRoom();
      state.roomCode = null;
      updateOnlineStatusPill();
    });
  }

  async function attemptJoinRoomByCode(code) {
    const joinBtn = document.getElementById('btn-join-room');
    joinBtn.disabled = true;
    try {
      global.AudioFX.play('click');
      const nickInput = document.getElementById('input-player-nickname');
      const nickname = (nickInput.value || '').trim() || state.playerNickname;
      saveNickname(nickname);

      const res = await global.Multiplayer.joinRoom({
        code,
        playerName: nickname,
        classId: state.selectedLobbyClass,
        deck: getSelectedPlayerDeck()
      }, createMultiplayerCallbacks());

      state.roomCode = res.code;
      updateOnlineStatusPill();
    } catch (err) {
      global.AudioFX.play('error');
      alert('加入房間失敗：' + (err.message || err));
    } finally {
      joinBtn.disabled = false;
    }
  }

  function refreshOpenRoomsSubscription() {
    if (!global.Multiplayer) return;
    const listBox = document.getElementById('open-rooms-list');
    const countTag = document.getElementById('open-rooms-count');

    global.Multiplayer.subscribeOpenRooms((rooms, errMsg) => {
      if (errMsg) {
        listBox.innerHTML = `<div class="empty-rooms-hint">連線異常：${errMsg}</div>`;
        countTag.textContent = '離線';
        return;
      }
      countTag.textContent = `${rooms.length} 間`;
      if (rooms.length === 0) {
        listBox.innerHTML = `<div class="empty-rooms-hint">目前尚無等待中的房間，點擊上方「開設房間」建立第一桌吧！</div>`;
        return;
      }
      listBox.innerHTML = '';
      rooms.forEach(rm => {
        const clsMeta = global.CardDB.HERO_CLASSES[rm.hostClass] || global.CardDB.HERO_CLASSES.mage;
        const row = document.createElement('div');
        row.className = 'open-room-row';
        row.innerHTML = `
          <div class="open-room-info">
            <div class="open-room-title">${rm.roomName}</div>
            <div class="open-room-meta">房號 ${rm.code}・房主：${rm.hostName}（${clsMeta.name}）</div>
          </div>
          <button class="primary-btn small-btn">加入對戰</button>
        `;
        row.querySelector('button').addEventListener('click', () => {
          document.getElementById('input-join-code').value = rm.code;
          attemptJoinRoomByCode(rm.code);
        });
        listBox.appendChild(row);
      });
    });
  }

  function openWaitingRoomModal(code, hostName, classId) {
    const clsMeta = global.CardDB.HERO_CLASSES[classId] || global.CardDB.HERO_CLASSES.mage;
    document.getElementById('waiting-room-code').textContent = code;
    document.getElementById('waiting-host-card').innerHTML = `
      <div class="waiting-slot-avatar">${global.ArtGen.renderHeroPortrait(classId)}</div>
      <div>${hostName}</div>
      <div style="font-size:11px;color:#93c5fd;">${clsMeta.name}・已準備</div>
    `;
    document.getElementById('waiting-room-modal').classList.remove('hidden');
  }

  function createMultiplayerCallbacks() {
    return {
      onMatchStart(info) {
        document.getElementById('waiting-room-modal').classList.add('hidden');
        global.AudioFX.play('turnStart');
        launchMatch({
          isOnlinePvP: true,
          roomCode: info.roomCode,
          round: info.round,
          mySeat: info.mySeat,
          seed: info.seed,
          firstPlayer: info.firstPlayer,
          playerClass: info.host.classId,
          playerDeck: info.host.deck,
          player0Name: info.host.name,
          aiClass: info.guest.classId,
          aiDeck: info.guest.deck,
          player1Name: info.guest.name
        });
      },
      onRemoteAction(act) {
        state.remoteQueue = state.remoteQueue.then(() => handleIncomingRemoteAction(act)).catch(console.error);
      },
      onOpponentDisconnected() {
        if (!state.engine || state.engine.phase === 'gameover') return;
        showBannerToast('對手已離線，你獲得了本局勝利！', 2600);
        state.engine.concede(oppIdx());
        drainAndAnimateEvents({});
        renderBattlefield();
      },
      onRoomClosed(msg) {
        document.getElementById('waiting-room-modal').classList.add('hidden');
        if (state.currentScreen === 'battle' && state.engine && state.engine.phase !== 'gameover') {
          alert(msg || '房間已關閉');
          switchScreen('lobby');
        }
      }
    };
  }

  function renderLobby() {
    const grid = document.getElementById('lobby-class-grid');
    grid.innerHTML = '';

    Object.values(global.CardDB.HERO_CLASSES).forEach(cls => {
      const tile = document.createElement('div');
      tile.className = 'hero-tile' + (state.selectedLobbyClass === cls.id ? ' selected' : '');
      const hasCustom = state.savedDecks[cls.id] && state.savedDecks[cls.id].cards.length === 30;
      tile.innerHTML = `
        <div class="hero-tile-art">${global.ArtGen.renderHeroPortrait(cls.id)}</div>
        <div class="hero-tile-class">${cls.name}</div>
        <div class="hero-tile-name">${cls.heroName}${hasCustom ? ' ★' : ''}</div>
      `;
      tile.addEventListener('click', () => {
        global.AudioFX.play('click');
        state.selectedLobbyClass = cls.id;
        renderLobby();
      });
      grid.appendChild(tile);
    });

    const cls = global.CardDB.HERO_CLASSES[state.selectedLobbyClass];
    const deckSelect = document.getElementById('select-deck-source');
    deckSelect.innerHTML = '';

    const starterRecipe = global.CardDB.getStarterDeck(cls.id);
    const optStarter = document.createElement('option');
    optStarter.value = 'starter';
    optStarter.textContent = `推薦套牌：${starterRecipe.name} (30張)`;
    deckSelect.appendChild(optStarter);

    const custom = state.savedDecks[cls.id];
    if (custom && Array.isArray(custom.cards) && custom.cards.length === 30) {
      const optCustom = document.createElement('option');
      optCustom.value = 'custom';
      optCustom.textContent = `自訂套牌：${custom.name} (30張)`;
      deckSelect.appendChild(optCustom);
      deckSelect.value = 'custom';
    }

    const hpArtHtml = global.ArtGen.renderCardArt({ id: cls.heroPower.id, name: cls.heroPower.name, class: cls.id });
    const preview = document.getElementById('selected-hero-preview');
    preview.innerHTML = `
      <div class="showcase-top">
        <div class="showcase-portrait">${global.ArtGen.renderHeroPortrait(cls.id)}</div>
        <div class="showcase-info">
          <h3>${cls.name}・${cls.heroName}</h3>
          <div class="hero-sub">${cls.title}</div>
          <div class="showcase-quote">「${cls.quotes.start}」</div>
        </div>
      </div>
      <div class="hp-preview-box">
        <div class="hp-preview-thumb">${hpArtHtml}</div>
        <div>
          <strong>英雄技能（2 費）— ${cls.heroPower.name}</strong>
          <div style="margin-top:2px;color:#bae6fd;">${cls.heroPower.text}</div>
        </div>
      </div>
    `;
  }

  function startOfflineAIMatch() {
    const playerClass = state.selectedLobbyClass;
    const playerDeck = getSelectedPlayerDeck();

    const aiChoice = document.getElementById('select-ai-class').value;
    const allClassIds = Object.keys(global.CardDB.HERO_CLASSES);
    const aiClass = aiChoice === 'random'
      ? allClassIds[Math.floor(Math.random() * allClassIds.length)]
      : aiChoice;

    const turnPref = document.getElementById('select-turn-order').value;
    let firstPlayer = Math.floor(Math.random() * 2);
    if (turnPref === 'first') firstPlayer = 0;
    else if (turnPref === 'second') firstPlayer = 1;

    launchMatch({
      isOnlinePvP: false,
      mySeat: 0,
      playerClass,
      playerDeck,
      aiClass,
      aiDeck: global.CardDB.getStarterDeck(aiClass).cards,
      firstPlayer
    });
  }

  // ==========================================================================
  // 畫面 2：400 張獨立彩繪收藏館與 30 張套牌構築器
  // ==========================================================================
  function initCollection() {
    document.getElementById('collection-count-pill').textContent = String(global.CardDB.COLLECTIBLE_CARDS.length);

    const builderSelect = document.getElementById('builder-class-select');
    Object.values(global.CardDB.HERO_CLASSES).forEach(cls => {
      const opt = document.createElement('option');
      opt.value = cls.id;
      opt.textContent = `${cls.name}（${cls.heroName}）`;
      builderSelect.appendChild(opt);
    });

    builderSelect.addEventListener('change', () => {
      loadBuilderDeckForClass(builderSelect.value);
      state.colClassFilter = builderSelect.value;
      renderCollectionFilters();
      renderCollectionGrid();
      renderBuilderSidebar();
    });

    document.getElementById('builder-deck-name').addEventListener('input', (e) => {
      state.builderName = e.target.value;
    });

    document.querySelectorAll('#filter-mana-pills .mana-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        state.colManaFilter = btn.dataset.mana;
        document.querySelectorAll('#filter-mana-pills .mana-pill').forEach(b => b.classList.toggle('active', b === btn));
        renderCollectionGrid();
      });
    });

    document.getElementById('filter-card-type').addEventListener('change', (e) => {
      state.colTypeFilter = e.target.value;
      renderCollectionGrid();
    });

    const raritySel = document.getElementById('filter-card-rarity');
    if (raritySel) {
      raritySel.addEventListener('change', (e) => {
        state.colRarityFilter = e.target.value;
        renderCollectionGrid();
      });
    }

    document.getElementById('filter-search').addEventListener('input', (e) => {
      state.colSearch = e.target.value.trim().toLowerCase();
      renderCollectionGrid();
    });

    document.getElementById('btn-deck-starter').addEventListener('click', () => {
      global.AudioFX.play('click');
      const starter = global.CardDB.getStarterDeck(state.builderClass);
      state.builderCards = starter.cards.slice();
      state.builderName = starter.name;
      renderCollectionGrid();
      renderBuilderSidebar();
    });

    document.getElementById('btn-deck-autocomplete').addEventListener('click', () => {
      global.AudioFX.play('spell');
      state.builderCards = global.CardDB.autoCompleteDeck(state.builderClass, state.builderCards);
      renderCollectionGrid();
      renderBuilderSidebar();
    });

    document.getElementById('btn-deck-clear').addEventListener('click', () => {
      global.AudioFX.play('click');
      state.builderCards = [];
      renderCollectionGrid();
      renderBuilderSidebar();
    });

    document.getElementById('btn-deck-save').addEventListener('click', () => {
      if (state.builderCards.length !== 30) {
        global.AudioFX.play('error');
        alert(`套牌必須剛好為 30 張卡牌（目前 ${state.builderCards.length} / 30 張）！可點擊「智能補滿」快速完成。`);
        return;
      }
      const clsMeta = global.CardDB.HERO_CLASSES[state.builderClass];
      const deckName = (state.builderName || '').trim() || `自訂${clsMeta.name}套牌`;
      state.savedDecks[state.builderClass] = {
        name: deckName,
        cards: state.builderCards.slice()
      };
      persistSavedDecks();
      state.selectedLobbyClass = state.builderClass;
      global.AudioFX.play('heal');
      alert(`已成功儲存【${deckName}】(30/30)！單機與線上開房對戰皆可使用此套牌。`);
    });
  }

  function loadBuilderDeckForClass(classId) {
    state.builderClass = classId;
    const saved = state.savedDecks[classId];
    if (saved && Array.isArray(saved.cards)) {
      state.builderName = saved.name;
      state.builderCards = saved.cards.slice();
    } else {
      const starter = global.CardDB.getStarterDeck(classId);
      state.builderName = starter.name;
      state.builderCards = starter.cards.slice();
    }
    const sel = document.getElementById('builder-class-select');
    if (sel) sel.value = classId;
    const nameInput = document.getElementById('builder-deck-name');
    if (nameInput) nameInput.value = state.builderName;
  }

  function renderCollectionFilters() {
    const tabsBox = document.getElementById('filter-class-tabs');
    tabsBox.innerHTML = '';

    const tabs = [
      { id: 'all', label: `全部卡牌 (${global.CardDB.COLLECTIBLE_CARDS.length})` }
    ];
    Object.values(global.CardDB.HERO_CLASSES).forEach(cls => {
      const cnt = global.CardDB.COLLECTIBLE_CARDS.filter(c => c.class === cls.id).length;
      tabs.push({ id: cls.id, label: `${cls.name} (${cnt})` });
    });
    const neutralCnt = global.CardDB.COLLECTIBLE_CARDS.filter(c => c.class === 'neutral').length;
    tabs.push({ id: 'neutral', label: `中立 (${neutralCnt})` });
    tabs.push({ id: 'tokens', label: `衍生卡 (${global.CardDB.TOKEN_CARDS.length})` });

    tabs.forEach(t => {
      const btn = document.createElement('button');
      btn.className = 'class-tab' + (state.colClassFilter === t.id ? ' active' : '');
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        state.colClassFilter = t.id;
        renderCollectionFilters();
        renderCollectionGrid();
      });
      tabsBox.appendChild(btn);
    });
  }

  function renderCollectionGrid() {
    const grid = document.getElementById('collection-cards-grid');
    grid.innerHTML = '';

    const sourcePool = state.colClassFilter === 'tokens'
      ? global.CardDB.TOKEN_CARDS
      : global.CardDB.COLLECTIBLE_CARDS;

    const deckCounts = {};
    state.builderCards.forEach(id => { deckCounts[id] = (deckCounts[id] || 0) + 1; });

    const filtered = sourcePool.filter(c => {
      if (state.colClassFilter !== 'all' && state.colClassFilter !== 'tokens') {
        if (c.class !== state.colClassFilter) return false;
      }
      if (state.colManaFilter !== 'all') {
        if (state.colManaFilter === '7+') {
          if (c.cost < 7) return false;
        } else if (c.cost !== parseInt(state.colManaFilter, 10)) {
          return false;
        }
      }
      if (state.colTypeFilter !== 'all' && c.type !== state.colTypeFilter) return false;
      if (state.colRarityFilter !== 'all' && (c.rarity || 'basic') !== state.colRarityFilter) return false;

      if (state.colSearch) {
        const tribeName = c.tribe ? global.CardDB.TRIBE_NAMES[c.tribe] : '';
        const clsName = c.class === 'neutral' ? '中立' : (global.CardDB.HERO_CLASSES[c.class]?.name || '');
        const hay = `${c.id} ${c.name} ${c.text || ''} ${tribeName} ${clsName} ${TYPE_LABELS[c.type]}`.toLowerCase();
        if (!hay.includes(state.colSearch)) return false;
      }
      return true;
    }).sort((a, b) => a.cost - b.cost || a.id.localeCompare(b.id));

    document.getElementById('collection-result-stat').textContent = `顯示 ${filtered.length} 張`;

    const frag = document.createDocumentFragment();
    filtered.forEach(card => {
      const wrap = document.createElement('div');
      wrap.className = 'collection-card-wrap';
      const el = createCardElement(card);

      el.addEventListener('click', () => {
        if (!card.collectible) {
          openCardInspector(card);
          return;
        }
        if (card.class !== 'neutral' && card.class !== state.builderClass) {
          global.AudioFX.play('error');
          openCardInspector(card);
          return;
        }
        const curQty = deckCounts[card.id] || 0;
        if (state.builderCards.length >= 30 || curQty >= 2) {
          global.AudioFX.play('error');
          return;
        }
        global.AudioFX.play('click');
        state.builderCards.push(card.id);
        renderCollectionGrid();
        renderBuilderSidebar();
      });

      const qty = deckCounts[card.id] || 0;
      const pill = document.createElement('div');
      pill.className = 'in-deck-pill';
      if (!card.collectible) {
        pill.textContent = '衍生卡（點擊檢視）';
      } else if (card.class !== 'neutral' && card.class !== state.builderClass) {
        const cName = global.CardDB.HERO_CLASSES[card.class]?.name || '';
        pill.textContent = `${cName}專屬（右鍵檢視）`;
        pill.style.color = '#94a3b8';
      } else {
        pill.textContent = qty > 0 ? `已入套牌：${qty} / 2` : '點擊加入套牌';
      }

      wrap.appendChild(el);
      wrap.appendChild(pill);
      frag.appendChild(wrap);
    });

    grid.appendChild(frag);
  }

  function renderBuilderSidebar() {
    document.getElementById('builder-card-count').textContent = `${state.builderCards.length} / 30`;
    document.getElementById('builder-deck-name').value = state.builderName;

    const buckets = [0, 0, 0, 0, 0, 0, 0, 0];
    const counts = {};
    state.builderCards.forEach(id => {
      counts[id] = (counts[id] || 0) + 1;
      const c = global.CardDB.getCard(id);
      if (c) buckets[Math.min(7, c.cost)] += 1;
    });

    const maxBucket = Math.max(6, ...buckets);
    const curveBox = document.getElementById('builder-mana-curve');
    curveBox.innerHTML = '';
    buckets.forEach((val, idx) => {
      const col = document.createElement('div');
      col.className = 'curve-col';
      const pct = Math.round((val / maxBucket) * 36);
      col.innerHTML = `
        <div class="curve-bar" style="height:${Math.max(2, pct)}px" title="${val} 張"></div>
        <div class="curve-lbl">${idx === 7 ? '7+' : idx}</div>
      `;
      curveBox.appendChild(col);
    });

    const listEl = document.getElementById('builder-deck-list');
    listEl.innerHTML = '';
    const uniqueIds = Object.keys(counts).sort((a, b) => {
      const ca = global.CardDB.getCard(a);
      const cb = global.CardDB.getCard(b);
      return (ca.cost - cb.cost) || ca.name.localeCompare(cb.name);
    });

    uniqueIds.forEach(id => {
      const c = global.CardDB.getCard(id);
      const artFile = global.ArtGen.resolveArtworkFile(c);
      const row = document.createElement('div');
      row.className = 'deck-tile';
      row.title = '左鍵點擊移除 1 張，右鍵檢視卡牌詳情';
      row.innerHTML = `
        <div class="deck-tile-art-strip" style="background:url('assets/cards/${artFile}') center 38%/cover no-repeat;"></div>
        <div class="deck-tile-cost">${c.cost}</div>
        <div class="deck-tile-name">${c.name}</div>
        <div class="deck-tile-qty">${counts[id] === 2 ? '×2' : '×1'}</div>
      `;
      row.addEventListener('click', () => {
        const idx = state.builderCards.indexOf(id);
        if (idx >= 0) {
          global.AudioFX.play('click');
          state.builderCards.splice(idx, 1);
          renderCollectionGrid();
          renderBuilderSidebar();
        }
      });
      row.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        openCardInspector(c);
      });
      listEl.appendChild(row);
    });
  }

  // ==========================================================================
  // 畫面 3：對戰啟動、雙人視角切換、拖曳與點擊雙操作、60fps 流暢動畫
  // ==========================================================================
  function launchMatch(config) {
    state.lastMatchConfig = config;
    state.isOnlineMatch = !!config.isOnlinePvP;
    state.mySeat = typeof config.mySeat === 'number' ? config.mySeat : 0;
    state.roomCode = config.roomCode || null;
    state.matchSessionId += 1;
    state.interaction = null;
    state.dragSession = null;
    state.isAnimatingAction = false;
    state.mulliganWaitingOpponent = false;
    state.knownMinionUids.clear();
    state.pendingDrawHideUids.clear();
    state.freshLandedUids.clear();
    state.drawStaggerUntil = 0;
    state.mulliganSelected.clear();
    state.remoteQueue = Promise.resolve();

    const animLayer = document.getElementById('anim-stage-layer');
    if (animLayer) animLayer.innerHTML = '';
    const fxLayer = document.getElementById('fx-layer');
    if (fxLayer) fxLayer.innerHTML = '';

    state.engine = new global.GameEngine(config);
    updateOnlineStatusPill();
    switchScreen('battle');

    const roomBadge = document.getElementById('ui-room-badge');
    if (state.isOnlineMatch && state.roomCode) {
      roomBadge.textContent = `房號 ${state.roomCode}・第 ${config.round || 1} 局`;
      roomBadge.classList.remove('hidden');
    } else {
      roomBadge.classList.add('hidden');
    }

    document.getElementById('gameover-modal').classList.add('hidden');
    document.getElementById('choose-one-modal').classList.add('hidden');
    document.getElementById('btn-confirm-mulligan').disabled = false;

    renderMulliganModal();
    renderBattlefield();
  }

  function renderMulliganModal() {
    const modal = document.getElementById('mulligan-modal');
    const row = document.getElementById('mulligan-cards-row');
    const sub = document.getElementById('mulligan-subtitle');
    const confirmBtn = document.getElementById('btn-confirm-mulligan');
    const g = state.engine;
    if (!g || g.phase !== 'mulligan') {
      modal.classList.add('hidden');
      return;
    }

    const mySeat = meIdx();
    const isFirst = g.firstPlayer === mySeat;

    if (state.mulliganWaitingOpponent) {
      sub.textContent = '✓ 已確認起手牌，正在等待對手完成調度...';
      confirmBtn.disabled = true;
      confirmBtn.textContent = '等待對手中...';
    } else {
      sub.textContent = isFirst
        ? '你是【先手】（起始 3 張手牌）— 點擊卡牌標記替換'
        : '你是【後手】（起始 4 張手牌，開局額外獲得「幸運幣」）— 點擊卡牌標記替換';
      confirmBtn.disabled = false;
      confirmBtn.textContent = '確認起手牌';
    }

    row.innerHTML = '';
    g.players[mySeat].hand.forEach((hc, idx) => {
      const def = global.CardDB.getCard(hc.cardId);
      const slot = document.createElement('div');
      slot.className = 'mulligan-slot' + (state.mulliganSelected.has(idx) ? ' marked-replace' : '');
      const cardEl = createCardElement(def);
      slot.appendChild(cardEl);
      slot.addEventListener('click', () => {
        if (state.mulliganWaitingOpponent) return;
        global.AudioFX.play('click');
        if (state.mulliganSelected.has(idx)) state.mulliganSelected.delete(idx);
        else state.mulliganSelected.add(idx);
        renderMulliganModal();
      });
      row.appendChild(slot);
    });

    modal.classList.remove('hidden');
  }

  function initBattleEvents() {
    document.getElementById('btn-confirm-mulligan').addEventListener('click', () => {
      const g = state.engine;
      if (!g || g.phase !== 'mulligan' || state.mulliganWaitingOpponent) return;
      global.AudioFX.play('draw');
      const indices = Array.from(state.mulliganSelected);
      const mySeat = meIdx();

      if (state.isOnlineMatch) {
        global.Multiplayer.sendAction('mulligan', { indices });
      }

      const res = g.submitMulligan(mySeat, indices);
      if (res.started) {
        document.getElementById('mulligan-modal').classList.add('hidden');
        drainAndAnimateEvents({});
        renderBattlefield();
        if (!state.isOnlineMatch) checkAndRunAITurn();
      } else {
        state.mulliganWaitingOpponent = true;
        renderMulliganModal();
      }
    });

    document.getElementById('btn-end-turn').addEventListener('click', () => {
      const g = state.engine;
      const mySeat = meIdx();
      if (!g || g.phase !== 'playing' || g.activePlayer !== mySeat) return;
      state.isAnimatingAction = false;
      cancelInteraction();
      hideHoverPreview();
      global.AudioFX.play('click');

      if (state.isOnlineMatch) {
        global.Multiplayer.sendAction('end_turn', {});
      }

      const preSnap = snapshotBoardElements();
      g.endTurn();
      drainAndAnimateEvents(preSnap);
      renderBattlefield();
      if (!state.isOnlineMatch) checkAndRunAITurn();
    });

    // 點擊我方戰場空白處，當處於手下擺放模式時直接放最右側
    document.getElementById('player-board').addEventListener('click', (e) => {
      if (state.interaction && state.interaction.mode === 'place_minion' && e.target.id === 'player-board') {
        proceedCardAfterPlacement(state.interaction.handUid, state.engine.players[meIdx()].board.length);
      }
    });

    document.getElementById('btn-cancel-target').addEventListener('click', () => {
      cancelInteraction();
    });

    document.getElementById('btn-cancel-choose').addEventListener('click', () => {
      document.getElementById('choose-one-modal').classList.add('hidden');
      cancelInteraction();
    });

    document.getElementById('btn-concede').addEventListener('click', () => {
      if (!state.engine || state.engine.phase === 'gameover') return;
      const mySeat = meIdx();
      state.matchSessionId += 1;
      cancelInteraction();
      if (state.isOnlineMatch) {
        global.Multiplayer.sendAction('concede', {});
      }
      state.engine.concede(mySeat);
      drainAndAnimateEvents({});
      renderBattlefield();
    });

    const emoteMenu = document.getElementById('emote-menu');
    document.getElementById('btn-emote-toggle').addEventListener('click', (e) => {
      e.stopPropagation();
      emoteMenu.classList.toggle('hidden');
    });
    emoteMenu.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        emoteMenu.classList.add('hidden');
        if (!state.engine) return;
        const key = btn.dataset.emote;
        const mySeat = meIdx();
        const myCls = global.CardDB.HERO_CLASSES[state.engine.players[mySeat].classId];
        showEmoteBubble(mySeat, myCls.quotes[key]);

        if (state.isOnlineMatch) {
          global.Multiplayer.sendAction('emote', { key });
        } else {
          setTimeout(() => {
            if (!state.engine) return;
            const aiCls = global.CardDB.HERO_CLASSES[state.engine.players[oppIdx()].classId];
            const replyKey = key === 'threaten' ? 'threaten' : (key === 'wellPlayed' ? 'thanks' : 'start');
            showEmoteBubble(oppIdx(), aiCls.quotes[replyKey]);
          }, 900);
        }
      });
    });

    document.getElementById('btn-rematch').addEventListener('click', async () => {
      if (state.isOnlineMatch && global.Multiplayer.isActive()) {
        global.AudioFX.play('click');
        await global.Multiplayer.startRematchInRoom();
      } else if (state.lastMatchConfig) {
        const cfg = Object.assign({}, state.lastMatchConfig, { firstPlayer: Math.floor(Math.random() * 2) });
        launchMatch(cfg);
      }
    });

    document.getElementById('btn-back-lobby').addEventListener('click', async () => {
      state.matchSessionId += 1;
      if (state.isOnlineMatch && global.Multiplayer.isActive()) {
        await global.Multiplayer.leaveRoom();
        state.isOnlineMatch = false;
        state.roomCode = null;
        updateOnlineStatusPill();
      }
      switchScreen('lobby');
    });

    const myHeroBox = document.getElementById('player-hero-box');
    const oppHeroBox = document.getElementById('enemy-hero-box');

    myHeroBox.addEventListener('click', () => {
      handleCharacterTargetOrSelect(state.engine ? state.engine.heroRef(meIdx()) : null);
    });
    myHeroBox.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || !state.engine) return;
      beginPotentialDrag(e, { kind: 'attacker', ref: state.engine.heroRef(meIdx()), elemId: 'player-hero-box' });
    });

    oppHeroBox.addEventListener('click', () => {
      handleCharacterTargetOrSelect(state.engine ? state.engine.heroRef(oppIdx()) : null);
    });

    document.getElementById('player-heropower-slot').addEventListener('click', async () => {
      const g = state.engine;
      const mySeat = meIdx();
      if (!g || g.phase !== 'playing' || g.activePlayer !== mySeat) return;
      const check = g.canUseHeroPower(mySeat);
      if (!check.ok) {
        global.AudioFX.play('error');
        showBannerToast(check.reason, 1100);
        return;
      }
      const hpDef = global.CardDB.HERO_CLASSES[g.players[mySeat].classId].heroPower;
      if (hpDef.targetType && hpDef.targetType !== 'none') {
        const validTargets = g.getValidTargetsByType(mySeat, hpDef.targetType, { isSpellOrHeroPower: true });
        state.interaction = {
          mode: 'hero_power_target',
          sourceElemId: 'player-heropower-slot',
          validTargets
        };
        hideHoverPreview();
        renderBattlefield();
      } else {
        cancelInteraction();
        if (state.isOnlineMatch) {
          global.Multiplayer.sendAction('hero_power', { targetRef: null });
        }
        const preSnap = snapshotBoardElements();
        g.useHeroPower(mySeat, null);
        drainAndAnimateEvents(preSnap);
        renderBattlefield();
      }
    });

    // 全域滑鼠拖曳與瞄準追蹤（支援順暢拖曳放開即出牌／攻擊！）
    const stage = document.getElementById('board-stage');
    window.addEventListener('mousemove', (e) => {
      if (state.currentScreen !== 'battle') return;
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      state.mousePos.x = ((e.clientX - rect.left) / rect.width) * 1000;
      state.mousePos.y = ((e.clientY - rect.top) / rect.height) * 1000;

      if (state.dragSession && !state.dragSession.activated) {
        const dist = Math.hypot(e.clientX - state.dragSession.startX, e.clientY - state.dragSession.startY);
        if (dist > 14) {
          activateDragSession();
        }
      }
      if (state.interaction) {
        updateAimingArrow();
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (!state.dragSession) return;
      const ds = state.dragSession;
      state.dragSession = null;
      if (!ds.activated) return;
      completeDragRelease(e, ds);
    });

    stage.addEventListener('contextmenu', (e) => {
      if (state.interaction) {
        e.preventDefault();
        cancelInteraction();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.getElementById('choose-one-modal').classList.add('hidden');
        document.getElementById('card-inspect-modal').classList.add('hidden');
        document.getElementById('rules-modal').classList.add('hidden');
        cancelInteraction();
      }
    });
  }

  // 拖曳手牌或隨從直覺操作支援
  function beginPotentialDrag(e, info) {
    const g = state.engine;
    if (!g || g.phase !== 'playing' || g.activePlayer !== meIdx()) return;
    // 已經處於瞄準選目標狀態時，點擊場上任何角色不可啟動新的攻擊拖曳，避免搶走目標點擊
    if (state.interaction && (
      state.interaction.mode === 'card_target' ||
      state.interaction.mode === 'hero_power_target' ||
      state.interaction.mode === 'attack_target'
    )) {
      return;
    }
    state.dragSession = Object.assign({
      startX: e.clientX,
      startY: e.clientY,
      activated: false
    }, info);
  }

  function activateDragSession() {
    const ds = state.dragSession;
    const g = state.engine;
    if (!ds || !g) return;
    const mySeat = meIdx();
    hideHoverPreview();

    if (ds.kind === 'hand_card') {
      if (!g.canPlayCard(mySeat, ds.hc.uid).ok) {
        state.dragSession = null;
        return;
      }
      ds.activated = true;
      const req = g.getCardPlayRequirements(mySeat, ds.hc.uid, null);
      if (req.needsTarget && !req.needsChooseOne) {
        state.interaction = {
          mode: 'card_target',
          handUid: ds.hc.uid,
          boardIndex: g.players[mySeat].board.length,
          choiceIndex: undefined,
          sourceElemId: 'player-hero-box',
          validTargets: req.validTargets
        };
        renderBattlefield();
        updateAimingArrow();
      } else {
        state.interaction = {
          mode: 'drag_play_card',
          handUid: ds.hc.uid,
          sourceElemId: 'player-hero-box',
          validTargets: []
        };
        updateAimingArrow();
      }
    } else if (ds.kind === 'attacker') {
      if (!g.canAttackerSwing(ds.ref).ok) {
        state.dragSession = null;
        return;
      }
      const validTargets = g.getValidAttackTargets(ds.ref);
      if (validTargets.length === 0) {
        state.dragSession = null;
        return;
      }
      ds.activated = true;
      state.interaction = {
        mode: 'attack_target',
        attackerRef: ds.ref,
        sourceElemId: ds.elemId,
        validTargets
      };
      renderBattlefield();
      updateAimingArrow();
    }
  }

  function completeDragRelease(e, ds) {
    const g = state.engine;
    if (!g || g.phase !== 'playing' || g.activePlayer !== meIdx()) {
      cancelInteraction();
      return;
    }

    const hitEl = document.elementFromPoint(e.clientX, e.clientY);
    const hitRef = findTargetRefFromElement(hitEl);

    if (state.interaction && state.interaction.validTargets && state.interaction.validTargets.length > 0) {
      if (hitRef && state.interaction.validTargets.some(t => t.uid === hitRef.uid)) {
        handleCharacterTargetOrSelect(hitRef);
        return;
      }
      return;
    }

    if (ds.kind === 'hand_card' && state.interaction && state.interaction.mode === 'drag_play_card') {
      const handEl = document.getElementById('player-hand');
      const hRect = handEl ? handEl.getBoundingClientRect() : { top: window.innerHeight - 150 };
      if (e.clientY < hRect.top - 15) {
        const boardIdx = computeBoardDropIndex(e.clientX);
        state.interaction = null;
        document.getElementById('aim-path').classList.add('hidden');
        proceedCardAfterPlacement(ds.hc.uid, boardIdx, ds.cardRect);
        return;
      }
      cancelInteraction();
    }
  }

  function computeBoardDropIndex(clientX) {
    const g = state.engine;
    const boardEls = Array.from(document.querySelectorAll('#player-board .board-minion'));
    for (let i = 0; i < boardEls.length; i++) {
      const r = boardEls[i].getBoundingClientRect();
      if (clientX < r.left + r.width / 2) return i;
    }
    return g ? g.players[meIdx()].board.length : 0;
  }

  function findTargetRefFromElement(el) {
    if (!el || !state.engine) return null;
    const minionBox = el.closest('.board-minion');
    if (minionBox && minionBox.id.startsWith('minion-el-')) {
      const uid = minionBox.id.replace('minion-el-', '');
      const m = state.engine.findMinion(uid);
      if (m) return state.engine.minionRef(m);
    }
    const pHero = el.closest('#player-hero-box');
    if (pHero) return state.engine.heroRef(meIdx());
    const eHero = el.closest('#enemy-hero-box');
    if (eHero) return state.engine.heroRef(oppIdx());
    return null;
  }

  // 處理來自 Firebase 遠端真人對手的同步動作（包含完整展示與打擊動畫！）
  async function handleIncomingRemoteAction(act) {
    const g = state.engine;
    if (!g || !act || act.seat === meIdx()) return;
    const remoteSeat = act.seat;
    const payload = act.payload || {};

    switch (act.type) {
      case 'mulligan': {
        const res = g.submitMulligan(remoteSeat, payload.indices || []);
        if (res.started) {
          state.mulliganWaitingOpponent = false;
          document.getElementById('mulligan-modal').classList.add('hidden');
          drainAndAnimateEvents({});
          renderBattlefield();
        }
        break;
      }
      case 'play_card': {
        const hc = g.players[remoteSeat].hand.find(c => c.uid === payload.handUid);
        const def = hc ? global.CardDB.getCard(hc.cardId) : null;
        if (def && def.type !== 'secret') {
          showAICardShowcase(def);
          await waitMs(440);
        }
        await executeAnimatedCardPlay(remoteSeat, payload.handUid, payload.options || {}, true);
        break;
      }
      case 'hero_power': {
        if (payload.targetRef) {
          const elem = g.players[remoteSeat].classId === 'priest' ? 'holy' : 'fire';
          await animateSpellProjectile(g.heroRef(remoteSeat), payload.targetRef, elem);
        }
        const preSnap = snapshotBoardElements();
        g.useHeroPower(remoteSeat, payload.targetRef || null);
        drainAndAnimateEvents(preSnap);
        renderBattlefield();
        break;
      }
      case 'attack': {
        await executeAnimatedAttack(payload.attackerRef, payload.defenderRef, true);
        break;
      }
      case 'end_turn': {
        const preSnap = snapshotBoardElements();
        g.endTurn();
        drainAndAnimateEvents(preSnap);
        renderBattlefield();
        break;
      }
      case 'emote': {
        const rCls = global.CardDB.HERO_CLASSES[g.players[remoteSeat].classId];
        if (rCls && rCls.quotes[payload.key]) {
          showEmoteBubble(remoteSeat, rCls.quotes[payload.key]);
        }
        break;
      }
      case 'concede': {
        g.concede(remoteSeat);
        drainAndAnimateEvents({});
        renderBattlefield();
        break;
      }
    }
  }

  function showEmoteBubble(playerIdx, text) {
    const id = playerIdx === meIdx() ? 'player-emote-bubble' : 'enemy-emote-bubble';
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(el._hideTimer);
    el._hideTimer = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  function cancelInteraction() {
    previewManaSpend(0);
    if (!state.interaction) return;
    state.interaction = null;
    document.getElementById('aim-path').classList.add('hidden');
    renderBattlefield();
  }

  // ==========================================================================
  // 出牌、抉擇與目標互動
  // ==========================================================================
  function onPlayerHandCardClick(hc, cardRect) {
    const g = state.engine;
    const mySeat = meIdx();
    if (!g || g.phase !== 'playing' || g.activePlayer !== mySeat) return;
    hideHoverPreview();
    previewManaSpend(0);

    if (state.interaction && state.interaction.handUid === hc.uid && state.interaction.mode === 'place_minion') {
      proceedCardAfterPlacement(hc.uid, g.players[mySeat].board.length, cardRect);
      return;
    }

    const check = g.canPlayCard(mySeat, hc.uid);
    if (!check.ok) {
      global.AudioFX.play('error');
      showBannerToast(check.reason, 1200);
      return;
    }

    const def = global.CardDB.getCard(hc.cardId);
    if (def.type === 'minion' && g.players[mySeat].board.length > 0) {
      state.interaction = {
        mode: 'place_minion',
        handUid: hc.uid,
        cardRect
      };
      renderBattlefield();
      return;
    }

    proceedCardAfterPlacement(hc.uid, g.players[mySeat].board.length, cardRect);
  }

  function proceedCardAfterPlacement(handUid, boardIndex, cardRect) {
    const g = state.engine;
    const mySeat = meIdx();
    const req = g.getCardPlayRequirements(mySeat, handUid, null);

    if (req.needsChooseOne) {
      openChooseOneModal(handUid, boardIndex, req.choices);
      return;
    }

    if (req.needsTarget) {
      state.interaction = {
        mode: 'card_target',
        handUid,
        boardIndex,
        choiceIndex: undefined,
        sourceElemId: 'player-hero-box',
        validTargets: req.validTargets
      };
      renderBattlefield();
      return;
    }

    executeAnimatedCardPlay(mySeat, handUid, { boardIndex }, false, cardRect);
  }

  function openChooseOneModal(handUid, boardIndex, choices) {
    const g = state.engine;
    const mySeat = meIdx();
    const hc = g.players[mySeat].hand.find(c => c.uid === handUid);
    const def = global.CardDB.getCard(hc.cardId);

    const modal = document.getElementById('choose-one-modal');
    document.getElementById('choose-one-title').textContent = `${def.name} — 請選擇一種效果`;
    const box = document.getElementById('choose-one-options');
    box.innerHTML = '';

    choices.forEach(ch => {
      const cardBtn = document.createElement('div');
      cardBtn.className = 'choice-card';
      if (!ch.available) {
        cardBtn.style.opacity = '0.45';
        cardBtn.style.cursor = 'not-allowed';
      }
      cardBtn.innerHTML = `
        <h3>${ch.label}</h3>
        <p>${formatCardRichHtml(g.formatCardText(mySeat, { type: def.type, text: ch.desc }))}</p>
      `;
      cardBtn.addEventListener('click', () => {
        if (!ch.available) {
          global.AudioFX.play('error');
          return;
        }
        modal.classList.add('hidden');
        const nextReq = g.getCardPlayRequirements(mySeat, handUid, ch.idx);
        if (nextReq.needsTarget) {
          state.interaction = {
            mode: 'card_target',
            handUid,
            boardIndex,
            choiceIndex: ch.idx,
            sourceElemId: 'player-hero-box',
            validTargets: nextReq.validTargets
          };
          renderBattlefield();
        } else {
          executeAnimatedCardPlay(mySeat, handUid, { boardIndex, choiceIndex: ch.idx }, false);
        }
      });
      box.appendChild(cardBtn);
    });

    modal.classList.remove('hidden');
  }

  async function executeAnimatedCardPlay(playerIdx, handUid, options, isRemote, fromRect) {
    const g = state.engine;
    if (!g) return;
    const session = state.matchSessionId;
    state.interaction = null;
    document.getElementById('aim-path').classList.add('hidden');
    hideHoverPreview();
    previewManaSpend(0);

    if (state.isOnlineMatch && !isRemote && playerIdx === meIdx()) {
      global.Multiplayer.sendAction('play_card', { handUid, options });
    }

    const hc = g.players[playerIdx].hand.find(c => c.uid === handUid);
    const def = hc ? global.CardDB.getCard(hc.cardId) : null;

    state.isAnimatingAction = true;
    try {
      // 我方無指向牌飛入桌面滑順過渡動畫
      if (def && playerIdx === meIdx() && !(options && options.targetRef)) {
        await animateHandCardToBoard(def, fromRect);
        if (session !== state.matchSessionId) return;
      }

      if (def && options && options.targetRef && (def.type === 'spell' || def.effects?.battlecry || def.effects?.combo)) {
        const fromRef = g.heroRef(playerIdx);
        await animateSpellProjectile(fromRef, options.targetRef, pickSpellElement(def));
        if (session !== state.matchSessionId) return;
      } else if (def && def.type === 'spell' && isAoeSpell(def)) {
        animateAoeWave(playerIdx);
        await waitMs(200);
        if (session !== state.matchSessionId) return;
      }

      const preSnap = snapshotBoardElements();
      const res = g.playCard(playerIdx, handUid, options);
      if (!res.ok && playerIdx === meIdx()) {
        global.AudioFX.play('error');
        showBannerToast(res.reason, 1200);
      }
      drainAndAnimateEvents(preSnap);
    } finally {
      state.isAnimatingAction = false;
      if (session === state.matchSessionId) {
        renderBattlefield();
      }
    }
  }

  async function handleCharacterTargetOrSelect(ref) {
    const g = state.engine;
    const mySeat = meIdx();
    if (!g || !ref || g.phase !== 'playing' || g.activePlayer !== mySeat) return;
    hideHoverPreview();

    if (state.interaction && state.interaction.validTargets) {
      const matched = state.interaction.validTargets.find(t => t.uid === ref.uid);
      if (matched) {
        const inter = state.interaction;
        state.interaction = null;
        document.getElementById('aim-path').classList.add('hidden');

        if (inter.mode === 'card_target') {
          const playOpts = {
            boardIndex: inter.boardIndex,
            targetRef: matched
          };
          if (inter.choiceIndex !== undefined && inter.choiceIndex !== null) {
            playOpts.choiceIndex = inter.choiceIndex;
          }
          await executeAnimatedCardPlay(mySeat, inter.handUid, playOpts, false);
        } else if (inter.mode === 'hero_power_target') {
          if (state.isOnlineMatch) {
            global.Multiplayer.sendAction('hero_power', { targetRef: matched });
          }
          state.isAnimatingAction = true;
          try {
            const elem = g.players[mySeat].classId === 'priest' ? 'holy' : 'fire';
            await animateSpellProjectile(g.heroRef(mySeat), matched, elem);
            const preSnap = snapshotBoardElements();
            g.useHeroPower(mySeat, matched);
            drainAndAnimateEvents(preSnap);
          } finally {
            state.isAnimatingAction = false;
            renderBattlefield();
          }
        } else if (inter.mode === 'attack_target') {
          await executeAnimatedAttack(inter.attackerRef, matched, false);
        }
        return;
      }

      // 若目前正在選擇目標，但點到了不合法的角色，給予明確原因提示（而非靜默無反應）
      global.AudioFX.play('error');
      let reason = '此目標無法被指定，請選擇紅光標示的合法目標（右鍵取消）！';
      if (ref.kind === 'minion') {
        const m = g.findMinion(ref.uid);
        if (m) {
          if (m.owner !== mySeat && g.hasKeyword(m, 'stealth')) {
            reason = `「${m.name}」處於潛行狀態，無法被指定！`;
          } else if ((state.interaction.mode === 'card_target' || state.interaction.mode === 'hero_power_target') && g.hasKeyword(m, 'elusive')) {
            reason = `「${m.name}」具有魔免，無法成為法術或英雄技能的目標！`;
          } else if (state.interaction.mode === 'attack_target') {
            reason = '必須先攻擊具有「嘲諷」的敵方手下！';
          }
        }
      } else if (ref.kind === 'hero' && state.interaction.mode === 'card_target') {
        reason = '此卡牌只能指定手下作為目標！';
      } else if (ref.kind === 'hero' && state.interaction.mode === 'attack_target') {
        reason = '必須先攻擊具有「嘲諷」的手下，或突襲手下進場回合無法攻擊英雄！';
      }
      showBannerToast(reason, 1500);
      return;
    }

    if (ref.player === mySeat) {
      const canSwing = g.canAttackerSwing(ref);
      if (!canSwing.ok) {
        global.AudioFX.play('error');
        showBannerToast(canSwing.reason, 1100);
        return;
      }
      const validTargets = g.getValidAttackTargets(ref);
      if (validTargets.length === 0) {
        global.AudioFX.play('error');
        showBannerToast('目前沒有可攻擊的合法目標！', 1100);
        return;
      }
      global.AudioFX.play('click');
      state.interaction = {
        mode: 'attack_target',
        attackerRef: ref,
        sourceElemId: ref.kind === 'hero' ? 'player-hero-box' : `minion-el-${ref.uid}`,
        validTargets
      };
      renderBattlefield();
    }
  }

  function updateAimingArrow() {
    const pathEl = document.getElementById('aim-path');
    if (!state.interaction) {
      pathEl.classList.add('hidden');
      return;
    }
    if (state.interaction.mode === 'place_minion') {
      pathEl.classList.add('hidden');
      return;
    }
    const stage = document.getElementById('board-stage');
    const srcEl = document.getElementById(state.interaction.sourceElemId) || document.getElementById('player-hero-box');
    if (!stage || !srcEl) return;

    const sRect = stage.getBoundingClientRect();
    const aRect = srcEl.getBoundingClientRect();
    const x1 = ((aRect.left + aRect.width / 2 - sRect.left) / sRect.width) * 1000;
    const y1 = ((aRect.top + aRect.height / 2 - sRect.top) / sRect.height) * 1000;
    const x2 = state.mousePos.x;
    const y2 = state.mousePos.y;
    const cx = (x1 + x2) / 2;
    const cy = Math.min(y1, y2) - 85;

    pathEl.setAttribute('d', `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`);
    pathEl.classList.remove('hidden');
  }

  // ==========================================================================
  // 60fps 硬體加速物理動畫群（純 transform3d + opacity，零布局重排抖動！）
  // ==========================================================================
  function getDomElementForRef(ref) {
    if (!ref) return null;
    if (ref.kind === 'hero') {
      return document.getElementById(ref.player === meIdx() ? 'player-hero-box' : 'enemy-hero-box');
    }
    return document.getElementById(`minion-el-${ref.uid}`);
  }

  function snapshotBoardElements() {
    const stage = document.getElementById('board-stage');
    if (!stage) return {};
    const sRect = stage.getBoundingClientRect();
    const map = {};
    document.querySelectorAll('.board-minion').forEach(el => {
      const uid = el.id.replace('minion-el-', '');
      const r = el.getBoundingClientRect();
      map[uid] = {
        left: r.left - sRect.left,
        top: r.top - sRect.top,
        width: r.width,
        height: r.height,
        cx: r.left + r.width / 2 - sRect.left,
        cy: r.top + r.height / 2 - sRect.top,
        html: el.outerHTML
      };
    });
    return map;
  }

  async function animateHandCardToBoard(def, fromRect) {
    const stage = document.getElementById('board-stage');
    const animLayer = document.getElementById('anim-stage-layer');
    if (!stage || !animLayer || !def) return;

    const sRect = stage.getBoundingClientRect();
    const startX = fromRect ? (fromRect.left - sRect.left) : (sRect.width * 0.5 - 64);
    const startY = fromRect ? (fromRect.top - sRect.top) : (sRect.height - 170);
    const endX = sRect.width * 0.5 - 73;
    const endY = sRect.height * 0.54 - 106;

    const actor = document.createElement('div');
    actor.className = 'hand-play-flight';
    actor.appendChild(createCardElement(def, { noContextMenu: true }));
    animLayer.appendChild(actor);

    if (actor.animate) {
      await actor.animate([
        { transform: `translate3d(${startX}px, ${startY}px, 0) scale(0.8)`, opacity: 0.95 },
        { transform: `translate3d(${endX}px, ${endY}px, 0) scale(0.96)`, opacity: 1, offset: 0.72 },
        { transform: `translate3d(${endX}px, ${endY + 8}px, 0) scale(0.65)`, opacity: 0 }
      ], { duration: 210, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }).finished.catch(() => {});
    }
    actor.remove();
  }

  async function executeAnimatedAttack(attackerRef, defenderRef, isRemote) {
    const g = state.engine;
    if (!g) return;
    const session = state.matchSessionId;
    hideHoverPreview();

    if (state.isOnlineMatch && !isRemote && attackerRef.player === meIdx()) {
      global.Multiplayer.sendAction('attack', { attackerRef, defenderRef });
    }

    state.isAnimatingAction = true;
    try {
      const stage = document.getElementById('board-stage');
      const animLayer = document.getElementById('anim-stage-layer');
      const atkEl = getDomElementForRef(attackerRef);
      const defEl = getDomElementForRef(defenderRef);

      let atkPower = 3;
      if (attackerRef.kind === 'hero') atkPower = g.getHeroAttack(attackerRef.player);
      else {
        const m = g.findMinion(attackerRef.uid);
        if (m) atkPower = g.getMinionAttack(m);
      }

      if (stage && animLayer && atkEl && defEl) {
        const sRect = stage.getBoundingClientRect();
        const aRect = atkEl.getBoundingClientRect();
        const dRect = defEl.getBoundingClientRect();

        const startX = aRect.left - sRect.left;
        const startY = aRect.top - sRect.top;
        const dx = (dRect.left + dRect.width / 2) - (aRect.left + aRect.width / 2);
        const dy = (dRect.top + dRect.height / 2) - (aRect.top + aRect.height / 2);

        const clone = atkEl.cloneNode(true);
        clone.removeAttribute('id');
        clone.classList.add('attack-lunge-clone');
        clone.style.left = '0px';
        clone.style.top = '0px';
        clone.style.width = `${aRect.width}px`;
        clone.style.height = `${aRect.height}px`;
        clone.style.transform = `translate3d(${startX}px, ${startY}px, 0)`;
        animLayer.appendChild(clone);
        atkEl.style.visibility = 'hidden';

        if (clone.animate) {
          clone.animate([
            { transform: `translate3d(${startX}px, ${startY}px, 0) scale(1)`, offset: 0 },
            { transform: `translate3d(${startX - dx * 0.13}px, ${startY - dy * 0.13 - 9}px, 0) scale(1.15)`, offset: 0.28 },
            { transform: `translate3d(${startX + dx * 0.85}px, ${startY + dy * 0.85}px, 0) scale(1.12)`, offset: 0.62 },
            { transform: `translate3d(${startX}px, ${startY}px, 0) scale(1)`, offset: 1 }
          ], {
            duration: 380,
            easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)'
          });
        }

        await waitMs(235);
        if (session !== state.matchSessionId) {
          clone.remove();
          atkEl.style.visibility = '';
          return;
        }

        const hitX = dRect.left + dRect.width / 2 - sRect.left;
        const hitY = dRect.top + dRect.height / 2 - sRect.top;
        spawnImpactBurst(hitX, hitY);
        triggerBoardShake(atkPower >= 5);

        const preSnap = snapshotBoardElements();
        g.performAttack(attackerRef, defenderRef);
        drainAndAnimateEvents(preSnap);

        await waitMs(145);
        clone.remove();
        atkEl.style.visibility = '';
      } else {
        const preSnap = snapshotBoardElements();
        g.performAttack(attackerRef, defenderRef);
        drainAndAnimateEvents(preSnap);
      }
    } finally {
      state.isAnimatingAction = false;
      if (session === state.matchSessionId) {
        renderBattlefield();
        const postDefEl = getDomElementForRef(defenderRef);
        if (postDefEl) {
          postDefEl.classList.remove('hit-flash-recoil');
          void postDefEl.offsetWidth;
          postDefEl.classList.add('hit-flash-recoil');
        }
      }
    }
  }

  function spawnImpactBurst(x, y) {
    const fxLayer = document.getElementById('fx-layer');
    if (!fxLayer) return;
    const burst = document.createElement('div');
    burst.className = 'impact-burst';
    burst.style.left = `${x}px`;
    burst.style.top = `${y}px`;
    burst.innerHTML = `
      <div class="impact-ring"></div>
      <svg viewBox="0 0 100 100" class="impact-slash-svg">
        <polygon points="12,86 48,44 88,14 56,54" fill="#fef08a" />
        <polygon points="22,20 54,48 82,82 46,54" fill="#fb923c" opacity="0.88" />
      </svg>
    `;
    fxLayer.appendChild(burst);
    setTimeout(() => burst.remove(), 400);
  }

  function triggerBoardShake(heavy) {
    const stage = document.getElementById('board-stage');
    if (!stage) return;
    const cls = heavy ? 'board-shake-heavy' : 'board-shake-light';
    stage.classList.remove('board-shake-light', 'board-shake-heavy');
    void stage.offsetWidth;
    stage.classList.add(cls);
    setTimeout(() => stage.classList.remove(cls), 400);
  }

  // 零閃爍 60fps 3D 抽牌飛行演出（落地時直接顯現對應手牌節點，不觸發全場 DOM 重建！）
  function schedulePlayerCardDrawAnim(cardId, handUid) {
    const stage = document.getElementById('board-stage');
    const animLayer = document.getElementById('anim-stage-layer');
    const deckEl = document.getElementById('player-deck-box');
    const def = global.CardDB.getCard(cardId);
    if (!stage || !animLayer || !deckEl || !def) return;

    if (handUid) state.pendingDrawHideUids.add(handUid);

    const now = Date.now();
    const delay = Math.max(0, state.drawStaggerUntil - now);
    state.drawStaggerUntil = Math.max(now, state.drawStaggerUntil) + 240;
    const session = state.matchSessionId;

    setTimeout(() => {
      if (session !== state.matchSessionId) return;
      const sRect = stage.getBoundingClientRect();
      const dRect = deckEl.getBoundingClientRect();

      const startX = dRect.left + dRect.width / 2 - sRect.left - 73;
      const startY = dRect.top + dRect.height / 2 - sRect.top - 106;
      const showX = sRect.width * 0.68 - 73;
      const showY = sRect.height * 0.43 - 106;

      const actor = document.createElement('div');
      actor.className = 'draw-flight-actor';
      actor.style.left = '0px';
      actor.style.top = '0px';
      actor.style.transform = `translate3d(${startX}px, ${startY}px, 0) scale(0.28) rotate(-14deg)`;

      const inner3d = document.createElement('div');
      inner3d.className = 'draw-card-3d';
      inner3d.style.transform = 'rotateY(180deg)';

      const backFace = document.createElement('div');
      backFace.className = 'draw-face draw-face-back';
      backFace.innerHTML = global.ArtGen.renderCardBack();

      const frontFace = document.createElement('div');
      frontFace.className = 'draw-face draw-face-front';
      frontFace.appendChild(createCardElement(def, { noContextMenu: true }));

      inner3d.appendChild(backFace);
      inner3d.appendChild(frontFace);
      actor.appendChild(inner3d);
      animLayer.appendChild(actor);

      if (actor.animate) {
        actor.animate([
          { transform: `translate3d(${startX}px, ${startY}px, 0) scale(0.28) rotate(-14deg)` },
          { transform: `translate3d(${showX}px, ${showY}px, 0) scale(1.03) rotate(0deg)` }
        ], { duration: 290, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' });
      }

      setTimeout(() => {
        inner3d.style.transform = 'rotateY(0deg)';
      }, 85);

      setTimeout(() => {
        if (session !== state.matchSessionId) { actor.remove(); return; }
        const targetHandEl = handUid ? document.querySelector(`[data-hand-uid="${handUid}"]`) : null;
        let endX = sRect.width * 0.5 - 73;
        let endY = sRect.height - 175;
        if (targetHandEl) {
          const hRect = targetHandEl.getBoundingClientRect();
          endX = hRect.left + hRect.width / 2 - sRect.left - 73;
          endY = hRect.top + hRect.height / 2 - sRect.top - 106;
        }

        if (actor.animate) {
          actor.animate([
            { transform: `translate3d(${showX}px, ${showY}px, 0) scale(1.03) rotate(0deg)`, opacity: 1 },
            { transform: `translate3d(${endX}px, ${endY}px, 0) scale(0.84) rotate(0deg)`, opacity: 0.94 }
          ], { duration: 250, easing: 'cubic-bezier(0.25, 0.1, 0.25, 1)', fill: 'forwards' });
        }

        setTimeout(() => {
          actor.remove();
          if (handUid) {
            state.pendingDrawHideUids.delete(handUid);
            const liveHandEl = document.querySelector(`[data-hand-uid="${handUid}"]`);
            if (liveHandEl) {
              liveHandEl.style.opacity = '1';
              liveHandEl.style.pointerEvents = '';
              liveHandEl.classList.add('hand-card-fresh-land');
              setTimeout(() => liveHandEl.classList.remove('hand-card-fresh-land'), 400);
            } else if (session === state.matchSessionId) {
              renderBattlefield();
            }
          }
        }, 250);
      }, 480);
    }, delay);
  }

  function scheduleEnemyCardDrawAnim() {
    const stage = document.getElementById('board-stage');
    const animLayer = document.getElementById('anim-stage-layer');
    const deckEl = document.getElementById('enemy-deck-box');
    const handEl = document.getElementById('enemy-hand');
    if (!stage || !animLayer || !deckEl || !handEl) return;

    const sRect = stage.getBoundingClientRect();
    const dRect = deckEl.getBoundingClientRect();
    const hRect = handEl.getBoundingClientRect();

    const startX = dRect.left - sRect.left;
    const startY = dRect.top - sRect.top;
    const endX = hRect.left + hRect.width / 2 - sRect.left - 20;
    const endY = hRect.top - sRect.top;

    const cardBack = document.createElement('div');
    cardBack.className = 'enemy-card-back';
    cardBack.style.position = 'absolute';
    cardBack.style.margin = '0';
    cardBack.style.width = '42px';
    cardBack.style.height = '60px';
    cardBack.innerHTML = global.ArtGen.renderCardBack();
    animLayer.appendChild(cardBack);

    if (cardBack.animate) {
      cardBack.animate([
        { transform: `translate3d(${startX}px, ${startY}px, 0) scale(0.7) rotate(18deg)`, opacity: 0.9 },
        { transform: `translate3d(${endX}px, ${endY}px, 0) scale(1) rotate(0deg)`, opacity: 1 }
      ], { duration: 330, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' });
    }
    setTimeout(() => cardBack.remove(), 340);
  }

  function animateMillBurnCard(cardId) {
    const stage = document.getElementById('board-stage');
    const animLayer = document.getElementById('anim-stage-layer');
    const def = global.CardDB.getCard(cardId);
    if (!stage || !animLayer || !def) return;

    const sRect = stage.getBoundingClientRect();
    const holder = document.createElement('div');
    holder.style.position = 'absolute';
    holder.style.left = `${sRect.width * 0.72 - 80}px`;
    holder.style.top = `${sRect.height * 0.42 - 115}px`;
    holder.appendChild(createCardElement(def, { noContextMenu: true }));
    animLayer.appendChild(holder);

    setTimeout(() => holder.classList.add('burn-dissolve-fx'), 240);
    setTimeout(() => holder.remove(), 900);
  }

  function pickSpellElement(def) {
    const t = (def.artTheme || '').toLowerCase();
    if (/frost|ice|cold|water/.test(t)) return 'frost';
    if (/holy|light|heal|divine|smite|crown/.test(t)) return 'holy';
    if (/arcane|mind|shadow|void|soul|drain|siphon|mortal/.test(t)) return 'arcane';
    return 'fire';
  }

  function isAoeSpell(def) {
    return [
      'c005', 'c008', 'c014', 'c015', 'c049', 'c053', 'c057', 'c068', 'c079', 'c081',
      'c093', 'c096', 'c107', 'c112', 'c120', 'c211', 'c225', 'c253', 'c265', 'c266',
      'c268', 'c283', 'c296', 'c303', 'c304', 't_dream_awakens'
    ].includes(def.id);
  }

  async function animateSpellProjectile(fromRef, toRef, elemType) {
    const stage = document.getElementById('board-stage');
    const animLayer = document.getElementById('anim-stage-layer');
    if (!stage || !animLayer) return;

    const p1 = getRefCenterInStage(fromRef);
    const p2 = getRefCenterInStage(toRef);
    const orb = document.createElement('div');
    orb.className = `spell-projectile-orb elem-${elemType || 'fire'}`;
    orb.style.left = '0px';
    orb.style.top = '0px';
    animLayer.appendChild(orb);

    if (orb.animate) {
      orb.animate([
        { transform: `translate3d(${p1.x}px, ${p1.y}px, 0) scale(0.55)`, opacity: 0.85 },
        { transform: `translate3d(${p2.x}px, ${p2.y}px, 0) scale(1.22)`, opacity: 1 }
      ], { duration: 230, easing: 'cubic-bezier(0.2, 0.85, 0.3, 1)', fill: 'forwards' });
    }
    await waitMs(230);
    orb.remove();
    spawnImpactBurst(p2.x, p2.y);
  }

  function animateAoeWave(casterIdx) {
    const stage = document.getElementById('board-stage');
    const animLayer = document.getElementById('anim-stage-layer');
    if (!stage || !animLayer) return;
    const wave = document.createElement('div');
    wave.className = 'aoe-wave-ring';
    wave.style.top = casterIdx === meIdx() ? '36%' : '60%';
    animLayer.appendChild(wave);
    triggerBoardShake(false);
    setTimeout(() => wave.remove(), 540);
  }

  function showAICardShowcase(cardDef) {
    const animLayer = document.getElementById('anim-stage-layer');
    if (!animLayer || !cardDef) return;
    const wrap = document.createElement('div');
    wrap.className = 'ai-play-showcase';
    wrap.appendChild(createCardElement(cardDef, { noContextMenu: true }));
    animLayer.appendChild(wrap);
    setTimeout(() => wrap.remove(), 880);
  }

  // ==========================================================================
  // 單機模式 AI 對手逐步動作排程器
  // ==========================================================================
  function checkAndRunAITurn() {
    if (state.isOnlineMatch) return;
    const g = state.engine;
    if (!g || g.phase !== 'playing' || g.activePlayer !== 1) return;
    const session = state.matchSessionId;

    const stepAI = async () => {
      if (session !== state.matchSessionId || state.isOnlineMatch) return;
      if (!state.engine || state.engine.phase !== 'playing' || state.engine.activePlayer !== 1) return;

      const act = global.AIController.computeNextAction(state.engine, 1);
      if (act.type === 'play_card') {
        const hc = state.engine.players[1].hand.find(c => c.uid === act.handUid);
        const def = hc ? global.CardDB.getCard(hc.cardId) : null;
        if (def && def.type !== 'secret') {
          showAICardShowcase(def);
          await waitMs(440);
          if (session !== state.matchSessionId) return;
        }
        await executeAnimatedCardPlay(1, act.handUid, act.options, false);
      } else if (act.type === 'hero_power') {
        if (act.targetRef) {
          const elem = state.engine.players[1].classId === 'priest' ? 'holy' : 'fire';
          await animateSpellProjectile(state.engine.heroRef(1), act.targetRef, elem);
          if (session !== state.matchSessionId) return;
        }
        const preSnap = snapshotBoardElements();
        const res = state.engine.useHeroPower(1, act.targetRef);
        if (!res.ok) state.engine.endTurn();
        drainAndAnimateEvents(preSnap);
        renderBattlefield();
      } else if (act.type === 'attack') {
        await executeAnimatedAttack(act.attackerRef, act.defenderRef, false);
      } else {
        const preSnap = snapshotBoardElements();
        state.engine.endTurn();
        drainAndAnimateEvents(preSnap);
        renderBattlefield();
      }

      if (session === state.matchSessionId && state.engine.phase === 'playing' && state.engine.activePlayer === 1) {
        setTimeout(stepAI, 480);
      }
    };

    setTimeout(stepAI, 680);
  }

  // ==========================================================================
  // 戰場完整繪製（自動依 meIdx / oppIdx 翻轉雙人座位視角！）
  // ==========================================================================
  function renderBattlefield() {
    const g = state.engine;
    if (!g) return;

    const mySeat = meIdx();
    const opSeat = oppIdx();
    const pMe = g.players[mySeat];
    const pOpp = g.players[opSeat];
    const isMyTurn = g.phase === 'playing' && g.activePlayer === mySeat;

    document.getElementById('ui-turn-num').textContent = `第 ${Math.max(1, g.turnNumber)} 回合`;
    document.getElementById('ui-turn-owner').textContent =
      g.phase === 'mulligan' ? '起手調度中' : (isMyTurn ? '你的回合' : '對手行動中...');

    const logBox = document.getElementById('combat-log-list');
    logBox.innerHTML = '';
    g.combatLog.slice(0, 25).forEach(entry => {
      const item = document.createElement('div');
      const clsTag = entry.player === mySeat ? ' p0' : (entry.player === opSeat ? ' p1' : '');
      item.className = 'log-entry' + clsTag;
      item.textContent = entry.text;
      logBox.appendChild(item);
    });

    const hintBar = document.getElementById('targeting-hint-bar');
    if (state.interaction && state.interaction.mode !== 'drag_play_card') {
      hintBar.classList.remove('hidden');
      const txt = state.interaction.mode === 'place_minion'
        ? '點擊下方戰場「＋」位置放置手下（或點擊戰場空白處放最右側）'
        : '請點擊或拖曳至發紅光的合法目標（按右鍵或 Esc 取消）';
      document.getElementById('targeting-hint-text').textContent = txt;
    } else {
      hintBar.classList.add('hidden');
    }

    renderHeroCluster('player', mySeat, pMe, isMyTurn);
    renderHeroCluster('enemy', opSeat, pOpp, false);

    // 對手卡背與法力牌庫
    const enemyHandEl = document.getElementById('enemy-hand');
    enemyHandEl.innerHTML = '';
    pOpp.hand.forEach(() => {
      const cb = document.createElement('div');
      cb.className = 'enemy-card-back';
      cb.innerHTML = global.ArtGen.renderCardBack();
      enemyHandEl.appendChild(cb);
    });
    document.getElementById('enemy-mana-text').innerHTML = `${global.ArtGen.icon('manaCrystal')} <span>${pOpp.mana} / ${pOpp.maxMana}</span>`;
    document.getElementById('enemy-deck-count').textContent = String(pOpp.deck.length);
    document.getElementById('enemy-deck-box').title = `對手牌庫剩餘 ${pOpp.deck.length} 張（疲勞值：${pOpp.fatigue}）`;

    // 我方法力水晶與牌庫
    document.getElementById('player-mana-nums').textContent = `${pMe.mana}/${pMe.maxMana}`;
    const crystalRow = document.getElementById('player-mana-crystals');
    crystalRow.innerHTML = '';
    const totalGems = Math.max(pMe.maxMana, pMe.mana);
    for (let i = 0; i < 10; i++) {
      const gem = document.createElement('div');
      gem.className = 'mana-gem';
      if (i < pMe.mana) gem.classList.add('filled');
      else if (i >= pMe.maxMana - pMe.overloadCurrent && i < pMe.maxMana) gem.classList.add('locked');
      else if (i >= totalGems) gem.style.opacity = '0.25';
      crystalRow.appendChild(gem);
    }

    const ovBadge = document.getElementById('player-overload-badge');
    if (pMe.overloadNext > 0) {
      ovBadge.innerHTML = `${global.ArtGen.icon('lock')} <span>下回超載: ${pMe.overloadNext}</span>`;
      ovBadge.classList.remove('hidden');
    } else {
      ovBadge.classList.add('hidden');
    }
    document.getElementById('player-deck-count').textContent = String(pMe.deck.length);
    document.getElementById('player-deck-box').title = `我方牌庫剩餘 ${pMe.deck.length} 張（疲勞值：${pMe.fatigue}）`;

    // 雙排手下戰場
    renderMinionRow(opSeat, pOpp.board, document.getElementById('enemy-board'), false);
    renderMinionRow(mySeat, pMe.board, document.getElementById('player-board'), isMyTurn);

    // 我方扇形手牌（支援拖曳、點擊與法力消耗即時預覽！）
    const handRow = document.getElementById('player-hand');
    handRow.innerHTML = '';
    const totalHand = pMe.hand.length;
    pMe.hand.forEach((hc, idx) => {
      const def = global.CardDB.getCard(hc.cardId);
      const effCost = g.getEffectiveCardCost(mySeat, hc);
      const canPlay = isMyTurn && g.canPlayCard(mySeat, hc.uid).ok;
      const hasCombo = pMe.cardsPlayedThisTurn > 0 && def.effects && def.effects.combo;
      const holdingDragon = pMe.hand.some(x => {
        if (x.uid === hc.uid) return false;
        const d = global.CardDB.getCard(x.cardId);
        return d && d.tribe === 'dragon';
      });
      const condGlow = canPlay && (
        hasCombo ||
        (['c259', 'c343', 'c350', 'c363', 'c375'].includes(def.id) && holdingDragon) ||
        (['c332', 'c351'].includes(def.id) && pMe.board.some(m => m.tribe === 'mech')) ||
        (['c037', 'c316'].includes(def.id) && pMe.board.some(m => m.tribe === 'beast')) ||
        (['c140', 'c217', 'c344'].includes(def.id) && !!pMe.weapon) ||
        (['c223', 'c309'].includes(def.id) && pMe.hp <= 15) ||
        (def.id === 'c167' && pOpp.board.length >= 4)
      );

      const isSelected = state.interaction && state.interaction.handUid === hc.uid;
      const el = createCardElement(def, {
        effectiveCost: effCost,
        formattedText: g.formatCardText(mySeat, def),
        playable: canPlay && !condGlow,
        comboGlow: condGlow,
        selected: isSelected,
        freshLand: state.freshLandedUids.has(hc.uid)
      });
      el.dataset.handUid = hc.uid;

      if (state.pendingDrawHideUids.has(hc.uid)) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
      }

      const mid = (totalHand - 1) / 2;
      const deg = (idx - mid) * 2.3;
      const yOff = Math.abs(idx - mid) * 2.1;
      if (!isSelected) {
        el.style.transform = `rotate(${deg}deg) translateY(${yOff}px)`;
      }

      el.addEventListener('mouseenter', () => {
        if (canPlay) previewManaSpend(effCost);
      });
      el.addEventListener('mouseleave', () => {
        previewManaSpend(0);
      });
      el.addEventListener('mousedown', (e) => {
        if (e.button !== 0 || !canPlay) return;
        beginPotentialDrag(e, { kind: 'hand_card', hc, cardRect: el.getBoundingClientRect() });
      });
      el.addEventListener('click', () => {
        onPlayerHandCardClick(hc, el.getBoundingClientRect());
      });
      handRow.appendChild(el);
    });

    // 結束回合按鈕永不因動畫鎖死！
    const endBtn = document.getElementById('btn-end-turn');
    endBtn.disabled = !isMyTurn;
    if (!isMyTurn) {
      endBtn.textContent = '對手回合';
      endBtn.classList.remove('all-done');
    } else {
      const anyCardPlayable = pMe.hand.some(hc => g.canPlayCard(mySeat, hc.uid).ok);
      const hpPlayable = g.canUseHeroPower(mySeat).ok;
      const anySwing = pMe.board.some(m => g.canAttackerSwing(g.minionRef(m)).ok) || g.canAttackerSwing(g.heroRef(mySeat)).ok;
      const noMovesLeft = !anyCardPlayable && !hpPlayable && !anySwing;
      endBtn.textContent = noMovesLeft ? '回合結束 ✓' : '結束回合';
      endBtn.classList.toggle('all-done', noMovesLeft);
    }

    if (g.phase === 'gameover') {
      const goModal = document.getElementById('gameover-modal');
      const titleEl = document.getElementById('gameover-title');
      const descEl = document.getElementById('gameover-desc');
      const embEl = document.getElementById('gameover-emblem');
      const rematchBtn = document.getElementById('btn-rematch');
      rematchBtn.textContent = state.isOnlineMatch ? '房內再戰一局' : '再戰一局';

      if (g.winner === mySeat) {
        embEl.innerHTML = global.ArtGen.icon('victoryCrest');
        titleEl.textContent = '榮耀勝利！';
        descEl.textContent = `你成功擊敗了【${pOpp.heroName}】！`;
      } else if (g.winner === opSeat) {
        embEl.innerHTML = global.ArtGen.icon('defeatCrest');
        titleEl.textContent = '戰敗';
        descEl.textContent = `【${pOpp.heroName}】贏得了這場對決，調整策略再戰一局吧！`;
      } else {
        embEl.innerHTML = global.ArtGen.icon('defeatCrest');
        titleEl.textContent = '雙方平手！';
        descEl.textContent = '兩位英雄在烈焰中同時倒下！';
      }
      goModal.classList.remove('hidden');
    }
  }

  function renderHeroCluster(prefix, seatIdx, playerObj, isInteractiveTurn) {
    const g = state.engine;
    const clsMeta = global.CardDB.HERO_CLASSES[playerObj.classId];

    const heroBox = document.getElementById(`${prefix}-hero-box`);
    document.getElementById(`${prefix}-hero-art`).innerHTML = global.ArtGen.renderHeroPortrait(playerObj.classId);
    document.getElementById(`${prefix}-hero-name`).textContent = playerObj.customName
      ? `${playerObj.customName}・${clsMeta.name}`
      : `${clsMeta.name}・${playerObj.heroName}`;

    const hpOrb = document.getElementById(`${prefix}-hero-hp`);
    hpOrb.innerHTML = `${global.ArtGen.icon('healthDrop')}<span class="gem-num">${playerObj.hp}</span>`;

    const atkVal = g.getHeroAttack(seatIdx);
    const atkOrb = document.getElementById(`${prefix}-hero-atk`);
    atkOrb.innerHTML = `${global.ArtGen.icon('attackSword')}<span class="gem-num">${atkVal}</span>`;
    atkOrb.classList.toggle('hidden', atkVal <= 0);

    const armorOrb = document.getElementById(`${prefix}-hero-armor`);
    armorOrb.innerHTML = `${global.ArtGen.icon('armorShield')}<span class="gem-num">${playerObj.armor}</span>`;
    armorOrb.classList.toggle('hidden', playerObj.armor <= 0);

    const oldFreeze = heroBox.querySelector('.freeze-corner-badge');
    if (oldFreeze) oldFreeze.remove();
    if (playerObj.frozen) {
      const fBadge = document.createElement('div');
      fBadge.className = 'freeze-corner-badge';
      fBadge.innerHTML = global.ArtGen.icon('freeze');
      heroBox.appendChild(fBadge);
    }

    const heroRef = g.heroRef(seatIdx);
    const canSwing = isInteractiveTurn && g.canAttackerSwing(heroRef).ok;
    const isTarget = !!(state.interaction && state.interaction.validTargets && state.interaction.validTargets.some(t => t.uid === heroRef.uid));
    const isSelectedAttacker = !!(state.interaction && state.interaction.mode === 'attack_target' && state.interaction.attackerRef.uid === heroRef.uid);

    heroBox.classList.toggle('ready-attacker', canSwing);
    heroBox.classList.toggle('valid-target', isTarget);
    heroBox.classList.toggle('selected-attacker', isSelectedAttacker);
    heroBox.classList.toggle('frozen-state', !!playerObj.frozen);

    const secRow = document.getElementById(`${prefix}-secrets-row`);
    secRow.innerHTML = '';
    playerObj.secrets.forEach(sec => {
      const sDef = global.CardDB.getCard(sec.cardId);
      const orb = document.createElement('div');
      orb.className = `secret-orb sec-${sDef ? sDef.class : 'mage'}`;
      orb.textContent = '?';
      if (seatIdx === meIdx() && sDef) {
        orb.addEventListener('mouseenter', () => showHoverPreview(sDef, orb));
        orb.addEventListener('mouseleave', hideHoverPreview);
      } else {
        orb.title = '敵方秘密：在你的回合達成特定條件時自動觸發！';
      }
      secRow.appendChild(orb);
    });

    const wSlot = document.getElementById(`${prefix}-weapon-slot`);
    wSlot.innerHTML = '';
    if (playerObj.weapon) {
      const w = playerObj.weapon;
      const wDef = global.CardDB.getCard(w.cardId) || w;
      const med = document.createElement('div');
      med.className = 'weapon-medallion';
      med.innerHTML = `
        <div class="medallion-art-clip">${global.ArtGen.renderCardArt(wDef)}</div>
        <div class="mini-stat mini-atk">${global.ArtGen.icon('attackSword')}<span class="gem-num">${w.atk}</span></div>
        <div class="mini-stat mini-dur">${global.ArtGen.icon('weaponDurability')}<span class="gem-num">${w.durability}</span></div>
      `;
      med.addEventListener('mouseenter', () => showHoverPreview(wDef, med, { attack: w.atk, health: w.durability }));
      med.addEventListener('mouseleave', hideHoverPreview);
      med.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        if (wDef.id) openCardInspector(wDef);
      });
      wSlot.appendChild(med);
    }

    const hpSlot = document.getElementById(`${prefix}-heropower-slot`);
    hpSlot.innerHTML = '';
    const hpDef = clsMeta.heroPower;
    const usable = isInteractiveTurn && g.canUseHeroPower(seatIdx).ok;
    const hpCardLike = {
      id: hpDef.id,
      name: hpDef.name,
      cost: hpDef.cost,
      class: playerObj.classId,
      type: 'spell',
      text: hpDef.text
    };
    const hpMed = document.createElement('div');
    hpMed.className = 'hp-medallion' + (usable ? ' usable' : '') + (playerObj.heroPowerUsed ? ' used' : '');
    hpMed.innerHTML = `
      <div class="hp-cost-badge">${global.ArtGen.icon('manaCrystal')}<span class="gem-num">${hpDef.cost}</span></div>
      <div class="medallion-art-clip">${global.ArtGen.renderCardArt(hpCardLike)}</div>
    `;
    hpMed.addEventListener('mouseenter', () => showHoverPreview(hpCardLike, hpMed));
    hpMed.addEventListener('mouseleave', hideHoverPreview);
    hpSlot.appendChild(hpMed);
  }

  function renderMinionRow(ownerSeat, board, rowEl, isInteractiveTurn) {
    const g = state.engine;
    rowEl.innerHTML = '';

    const showInsertSlots = ownerSeat === meIdx() && state.interaction && state.interaction.mode === 'place_minion';

    const createInsertSlot = (idx) => {
      const slot = document.createElement('div');
      slot.className = 'board-slot-insert';
      slot.textContent = '+';
      slot.title = `放置於位置 ${idx + 1}`;
      slot.addEventListener('click', (e) => {
        e.stopPropagation();
        proceedCardAfterPlacement(state.interaction.handUid, idx, state.interaction.cardRect);
      });
      return slot;
    };

    if (showInsertSlots) rowEl.appendChild(createInsertSlot(0));

    board.forEach((m, i) => {
      const def = global.CardDB.getCard(m.cardId) || m;
      const ref = g.minionRef(m);
      const atk = g.getMinionAttack(m);
      const maxHp = g.getMinionMaxHp(m);

      const el = document.createElement('div');
      el.id = `minion-el-${m.uid}`;
      el.className = 'board-minion';
      if (!state.knownMinionUids.has(m.uid)) {
        state.knownMinionUids.add(m.uid);
        el.classList.add('summon-slam-in');
      }
      if (g.hasKeyword(m, 'taunt')) el.classList.add('kw-taunt');
      if (g.hasKeyword(m, 'divineShield')) el.classList.add('kw-divineshield');
      if (g.hasKeyword(m, 'stealth')) el.classList.add('kw-stealth');
      if (m.frozen) el.classList.add('frozen-state');

      const canSwing = isInteractiveTurn && g.canAttackerSwing(ref).ok;
      const isValidTarget = !!(state.interaction && state.interaction.validTargets && state.interaction.validTargets.some(t => t.uid === m.uid));
      const isSelectedAttacker = !!(state.interaction && state.interaction.mode === 'attack_target' && state.interaction.attackerRef.uid === m.uid);

      if (canSwing) el.classList.add('ready-attacker');
      if (isValidTarget) el.classList.add('valid-target');
      if (isSelectedAttacker) el.classList.add('selected-attacker');

      const atkBuffed = atk > (def.attack || 0);
      const hpDamaged = m.hp < maxHp;
      const hpBuffed = !hpDamaged && maxHp > (def.health || 1);

      const badgeHtmls = [];
      if (m.silenced) badgeHtmls.push(global.ArtGen.icon('silenced'));
      else {
        if (m.effects && m.effects.deathrattle) badgeHtmls.push(global.ArtGen.icon('deathrattle'));
        if (g.hasKeyword(m, 'poisonous')) badgeHtmls.push(global.ArtGen.icon('poisonous'));
        if (g.hasKeyword(m, 'lifesteal')) badgeHtmls.push(global.ArtGen.icon('lifesteal'));
        if (g.hasKeyword(m, 'windfury')) badgeHtmls.push(global.ArtGen.icon('windfury'));
        if (m.spellDamage) badgeHtmls.push(global.ArtGen.icon('spellDamage'));
        if (m.effects && (m.effects.aura || m.effects.trigger || m.effects.turnEnd)) badgeHtmls.push(global.ArtGen.icon('trigger'));
      }

      const showSleep = m.summonedThisTurn && !g.hasKeyword(m, 'charge') && !g.hasKeyword(m, 'rush') && !(m.effects && m.effects.cantAttack);

      el.innerHTML = `
        <div class="minion-name-tag">${m.name}</div>
        ${m.frozen ? `<div class="freeze-corner-badge">${global.ArtGen.icon('freeze')}</div>` : ''}
        ${showSleep ? '<div class="zzz-sleep">Zzz</div>' : ''}
        <div class="minion-art-wrap">${global.ArtGen.renderCardArt(def)}</div>
        <div class="minion-atk ${atkBuffed ? 'stat-buffed' : ''}">
          ${global.ArtGen.icon('attackSword')}
          <span class="gem-num">${atk}</span>
        </div>
        <div class="minion-hp ${hpDamaged ? 'stat-damaged' : (hpBuffed ? 'stat-buffed' : '')}">
          ${global.ArtGen.icon('healthDrop')}
          <span class="gem-num">${m.hp}</span>
        </div>
        <div class="minion-badges-row">${badgeHtmls.join('')}</div>
      `;

      el.addEventListener('mouseenter', () => {
        showHoverPreview(def, el, {
          attack: atk,
          health: m.hp,
          text: m.silenced ? '（已被沉默）' : (def.text || '')
        });
      });
      el.addEventListener('mouseleave', hideHoverPreview);

      if (ownerSeat === meIdx() && canSwing) {
        el.addEventListener('mousedown', (e) => {
          if (e.button !== 0) return;
          beginPotentialDrag(e, { kind: 'attacker', ref, elemId: el.id });
        });
      }

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        handleCharacterTargetOrSelect(ref);
      });
      el.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        if (state.interaction) cancelInteraction();
        else openCardInspector(def);
      });

      rowEl.appendChild(el);
      if (showInsertSlots) rowEl.appendChild(createInsertSlot(i + 1));
    });
  }

  // ==========================================================================
  // 事件佇列音效與浮動動畫
  // ==========================================================================
  function getRefCenterInStage(ref, preSnap) {
    const stage = document.getElementById('board-stage');
    if (!stage || !ref) return { x: 500, y: 300 };
    if (ref.kind === 'minion' && preSnap && preSnap[ref.uid]) {
      return { x: preSnap[ref.uid].cx, y: preSnap[ref.uid].cy };
    }
    const targetEl = getDomElementForRef(ref);
    if (!targetEl) {
      return { x: stage.clientWidth / 2, y: ref.player === meIdx() ? stage.clientHeight * 0.65 : stage.clientHeight * 0.30 };
    }
    const sRect = stage.getBoundingClientRect();
    const tRect = targetEl.getBoundingClientRect();
    return {
      x: tRect.left + tRect.width / 2 - sRect.left,
      y: tRect.top + tRect.height / 2 - sRect.top
    };
  }

  function spawnFloatPop(ref, text, cls, preSnap) {
    const fxLayer = document.getElementById('fx-layer');
    if (!fxLayer) return;
    const pos = getRefCenterInStage(ref, preSnap);
    const pop = document.createElement('div');
    pop.className = `float-pop ${cls}`;
    pop.style.left = `${pos.x + (Math.random() * 14 - 7)}px`;
    pop.style.top = `${pos.y}px`;
    pop.textContent = text;
    fxLayer.appendChild(pop);
    setTimeout(() => pop.remove(), 1000);
  }

  function spawnDeathSoulGhost(deadSnap) {
    const animLayer = document.getElementById('anim-stage-layer');
    if (!animLayer || !deadSnap) return;
    const wrap = document.createElement('div');
    wrap.innerHTML = deadSnap.html;
    const ghost = wrap.firstElementChild;
    if (!ghost) return;
    ghost.removeAttribute('id');
    ghost.classList.add('death-soul-ghost');
    ghost.style.left = `${deadSnap.left}px`;
    ghost.style.top = `${deadSnap.top}px`;
    animLayer.appendChild(ghost);
    setTimeout(() => ghost.remove(), 520);
  }

  function showBannerToast(text, duration) {
    const toast = document.getElementById('banner-toast');
    if (!toast) return;
    toast.textContent = text;
    toast.classList.remove('hidden');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.add('hidden'), duration || 1500);
  }

  function drainAndAnimateEvents(preSnap) {
    if (!state.engine) return;
    const snap = preSnap || {};
    const mySeat = meIdx();
    const events = state.engine.flushEvents();

    events.forEach(ev => {
      switch (ev.type) {
        case 'turn_start':
          if (ev.player === mySeat) {
            global.AudioFX.play('turnStart');
            showBannerToast('你的回合！', 1250);
          }
          break;
        case 'draw_card':
        case 'add_hand':
          global.AudioFX.play('draw');
          if (ev.player === mySeat) {
            schedulePlayerCardDrawAnim(ev.cardId, ev.uid);
          } else {
            scheduleEnemyCardDrawAnim();
          }
          break;
        case 'mill_card': {
          const c = global.CardDB.getCard(ev.cardId);
          global.AudioFX.play('error');
          animateMillBurnCard(ev.cardId);
          showBannerToast(`手牌已滿！燒毀了【${c ? c.name : ''}】`, 1750);
          break;
        }
        case 'fatigue':
          global.AudioFX.play('attack', 6);
          triggerBoardShake(true);
          showBannerToast(`牌庫枯竭！疲勞傷害 -${ev.damage}`, 1650);
          break;
        case 'card_played':
          if (ev.cardType === 'minion' || ev.cardType === 'weapon') {
            global.AudioFX.play('playMinion');
          } else if (ev.cardType === 'secret') {
            global.AudioFX.play('secret');
          } else {
            global.AudioFX.play('spell');
          }
          break;
        case 'attack':
          global.AudioFX.play('attack', 4);
          break;
        case 'damage':
          spawnFloatPop(ev.targetRef, `-${ev.amount}`, 'dmg', snap);
          break;
        case 'heal':
          global.AudioFX.play('heal');
          spawnFloatPop(ev.targetRef, `+${ev.amount}`, 'heal', snap);
          break;
        case 'armor_gain':
          global.AudioFX.play('armor');
          spawnFloatPop(state.engine.heroRef(ev.player), `+${ev.amount} 護甲`, 'armor', snap);
          break;
        case 'shield_break':
          global.AudioFX.play('shieldBreak');
          spawnFloatPop(ev.targetRef, '聖盾破裂!', 'armor', snap);
          break;
        case 'freeze':
          global.AudioFX.play('freeze');
          break;
        case 'transform': {
          global.AudioFX.play('spell');
          const mNew = state.engine.findMinion(ev.newMinionUid);
          if (mNew) {
            spawnFloatPop(state.engine.minionRef(mNew), '變形！', 'armor', snap);
          }
          break;
        }
        case 'minion_died':
          if (snap[ev.minionUid]) {
            spawnDeathSoulGhost(snap[ev.minionUid]);
          }
          break;
        case 'secret_revealed':
          global.AudioFX.play('secret');
          showBannerToast(`秘密觸發：【${ev.name}】！`, 1900);
          break;
        case 'game_over':
          if (ev.winner === mySeat) global.AudioFX.play('victory');
          else global.AudioFX.play('defeat');
          break;
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
