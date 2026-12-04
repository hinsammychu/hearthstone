// ============================================================================
// 爐石傳奇：旅店對決 — 精繪介面、3D 抽牌飛行、物理衝撞與法術動畫控制器
// ============================================================================
(function (global) {
  'use strict';

  const STORAGE_DECKS_KEY = 'hs_custom_decks_v1';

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
    selectedLobbyClass: 'mage',
    savedDecks: loadSavedDecks(),

    // 收藏館篩選狀態
    colClassFilter: 'all',
    colManaFilter: 'all',
    colTypeFilter: 'all',
    colRarityFilter: 'all',
    colSearch: '',
    builderClass: 'mage',
    builderName: '',
    builderCards: [],

    // 對戰與動畫狀態
    engine: null,
    matchSessionId: 0,
    mulliganSelected: new Set(),
    interaction: null,
    isAnimatingAction: false,
    knownMinionUids: new Set(),
    pendingDrawHideUids: new Set(),
    freshLandedUids: new Set(),
    drawStaggerUntil: 0,
    mousePos: { x: 500, y: 500 },
    lastMatchConfig: null
  };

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

    const emoteBtn = document.getElementById('btn-emote-toggle');
    if (emoteBtn) emoteBtn.innerHTML = `${global.ArtGen.icon('emote')} <span>表情語音</span>`;

    const concedeBtn = document.getElementById('btn-concede');
    if (concedeBtn) concedeBtn.innerHTML = `${global.ArtGen.icon('flag')} <span>認輸投降</span>`;
  }

  function switchScreen(screenName) {
    state.currentScreen = screenName;
    hideHoverPreview();
    document.querySelectorAll('.screen').forEach(el => el.classList.remove('active'));
    const target = document.getElementById('screen-' + screenName);
    if (target) target.classList.add('active');

    document.getElementById('nav-lobby').classList.toggle('active', screenName === 'lobby');
    document.getElementById('nav-collection').classList.toggle('active', screenName === 'collection');

    if (screenName === 'lobby') renderLobby();
    if (screenName === 'collection') {
      renderCollectionFilters();
      renderCollectionGrid();
      renderBuilderSidebar();
    }
  }

  function initTopNav() {
    document.getElementById('btn-home-logo').addEventListener('click', () => {
      global.AudioFX.play('click');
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
  // 精雕爐石卡牌元件建構器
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
      kwBox.innerHTML = `<div class="kw-explain-item">標準戰鬥單位／直接效果卡牌，無額外複合關鍵字。</div>`;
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

  // 戰場懸停放大預覽浮窗
  function showHoverPreview(cardDef, anchorEl, customStats) {
    if (!cardDef || state.interaction || state.isAnimatingAction) return;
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

    previewBox.style.left = `${left}px`;
    previewBox.style.top = `${top}px`;
  }

  function hideHoverPreview() {
    const previewBox = document.getElementById('hover-card-preview');
    if (previewBox) previewBox.classList.add('hidden');
  }

  // ==========================================================================
  // 畫面 1：旅店大廳邏輯
  // ==========================================================================
  function initLobby() {
    const aiSelect = document.getElementById('select-ai-class');
    Object.values(global.CardDB.HERO_CLASSES).forEach(cls => {
      const opt = document.createElement('option');
      opt.value = cls.id;
      opt.textContent = `${cls.name} — ${cls.heroName}`;
      aiSelect.appendChild(opt);
    });

    document.getElementById('btn-edit-selected-deck').addEventListener('click', () => {
      global.AudioFX.play('click');
      loadBuilderDeckForClass(state.selectedLobbyClass);
      state.colClassFilter = state.selectedLobbyClass;
      switchScreen('collection');
    });

    document.getElementById('btn-start-match').addEventListener('click', () => {
      global.AudioFX.play('turnStart');
      startNewMatchFromLobby();
    });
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

  function startNewMatchFromLobby() {
    const playerClass = state.selectedLobbyClass;
    const deckMode = document.getElementById('select-deck-source').value;
    let playerDeck = global.CardDB.getStarterDeck(playerClass).cards;
    if (deckMode === 'custom' && state.savedDecks[playerClass] && state.savedDecks[playerClass].cards.length === 30) {
      playerDeck = state.savedDecks[playerClass].cards.slice();
    }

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
      playerClass,
      playerDeck,
      aiClass,
      aiDeck: global.CardDB.getStarterDeck(aiClass).cards,
      firstPlayer
    });
  }

  // ==========================================================================
  // 畫面 2：200 張卡牌收藏館與 30 張套牌構築器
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
      alert(`已成功儲存【${deckName}】(30/30)！現在可返回旅店大廳使用此套牌出戰。`);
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
        <div class="deck-tile-art-strip" style="background:url('assets/art/${artFile}') center 35%/cover no-repeat;"></div>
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
  // 畫面 3：對戰系統、物理抽牌翻轉、近戰衝撞與法術動畫舞台
  // ==========================================================================
  function launchMatch(config) {
    state.lastMatchConfig = config;
    state.matchSessionId += 1;
    state.interaction = null;
    state.isAnimatingAction = false;
    state.knownMinionUids.clear();
    state.pendingDrawHideUids.clear();
    state.freshLandedUids.clear();
    state.drawStaggerUntil = 0;
    state.mulliganSelected.clear();

    const animLayer = document.getElementById('anim-stage-layer');
    if (animLayer) animLayer.innerHTML = '';
    const fxLayer = document.getElementById('fx-layer');
    if (fxLayer) fxLayer.innerHTML = '';

    state.engine = new global.GameEngine(config);
    switchScreen('battle');

    document.getElementById('gameover-modal').classList.add('hidden');
    document.getElementById('choose-one-modal').classList.add('hidden');

    renderMulliganModal();
    renderBattlefield();
  }

  function renderMulliganModal() {
    const modal = document.getElementById('mulligan-modal');
    const row = document.getElementById('mulligan-cards-row');
    const sub = document.getElementById('mulligan-subtitle');
    const g = state.engine;
    if (!g || g.phase !== 'mulligan') {
      modal.classList.add('hidden');
      return;
    }

    const isFirst = g.firstPlayer === 0;
    sub.textContent = isFirst
      ? '你是【先手】（起始 3 張手牌）— 點擊卡牌標記替換'
      : '你是【後手】（起始 4 張手牌，確認後額外獲得「幸運幣」）— 點擊卡牌標記替換';

    row.innerHTML = '';
    g.players[0].hand.forEach((hc, idx) => {
      const def = global.CardDB.getCard(hc.cardId);
      const slot = document.createElement('div');
      slot.className = 'mulligan-slot' + (state.mulliganSelected.has(idx) ? ' marked-replace' : '');
      const cardEl = createCardElement(def);
      slot.appendChild(cardEl);
      slot.addEventListener('click', () => {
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
      if (!state.engine || state.engine.phase !== 'mulligan') return;
      global.AudioFX.play('draw');
      const indices = Array.from(state.mulliganSelected);
      state.engine.confirmPlayerMulligan(indices);
      document.getElementById('mulligan-modal').classList.add('hidden');
      drainAndAnimateEvents({});
      renderBattlefield();
      checkAndRunAITurn();
    });

    document.getElementById('btn-end-turn').addEventListener('click', () => {
      const g = state.engine;
      if (!g || g.phase !== 'playing' || g.activePlayer !== 0) return;
      state.isAnimatingAction = false;
      cancelInteraction();
      hideHoverPreview();
      global.AudioFX.play('click');
      const preSnap = snapshotBoardElements();
      g.endTurn();
      drainAndAnimateEvents(preSnap);
      renderBattlefield();
      checkAndRunAITurn();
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
      state.matchSessionId += 1;
      cancelInteraction();
      state.engine.concede(0);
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
        const p0Cls = global.CardDB.HERO_CLASSES[state.engine.players[0].classId];
        showEmoteBubble(0, p0Cls.quotes[key]);
        setTimeout(() => {
          if (!state.engine) return;
          const p1Cls = global.CardDB.HERO_CLASSES[state.engine.players[1].classId];
          const replyKey = key === 'threaten' ? 'threaten' : (key === 'wellPlayed' ? 'thanks' : 'start');
          showEmoteBubble(1, p1Cls.quotes[replyKey]);
        }, 900);
      });
    });

    document.getElementById('btn-rematch').addEventListener('click', () => {
      if (state.lastMatchConfig) {
        const cfg = Object.assign({}, state.lastMatchConfig, { firstPlayer: Math.floor(Math.random() * 2) });
        launchMatch(cfg);
      }
    });

    document.getElementById('btn-back-lobby').addEventListener('click', () => {
      state.matchSessionId += 1;
      switchScreen('lobby');
    });

    document.getElementById('player-hero-box').addEventListener('click', () => {
      handleCharacterTargetOrSelect(state.engine ? state.engine.heroRef(0) : null);
    });
    document.getElementById('enemy-hero-box').addEventListener('click', () => {
      handleCharacterTargetOrSelect(state.engine ? state.engine.heroRef(1) : null);
    });

    document.getElementById('player-heropower-slot').addEventListener('click', async () => {
      const g = state.engine;
      if (!g || g.phase !== 'playing' || g.activePlayer !== 0 || state.isAnimatingAction) return;
      const check = g.canUseHeroPower(0);
      if (!check.ok) {
        global.AudioFX.play('error');
        showBannerToast(check.reason, 1100);
        return;
      }
      const hpDef = global.CardDB.HERO_CLASSES[g.players[0].classId].heroPower;
      if (hpDef.targetType && hpDef.targetType !== 'none') {
        const validTargets = g.getValidTargetsByType(0, hpDef.targetType, { isSpellOrHeroPower: true });
        state.interaction = {
          mode: 'hero_power_target',
          sourceElemId: 'player-heropower-slot',
          validTargets
        };
        hideHoverPreview();
        renderBattlefield();
      } else {
        cancelInteraction();
        const preSnap = snapshotBoardElements();
        g.useHeroPower(0, null);
        drainAndAnimateEvents(preSnap);
        renderBattlefield();
      }
    });

    const stage = document.getElementById('board-stage');
    stage.addEventListener('mousemove', (e) => {
      if (!state.interaction) return;
      const rect = stage.getBoundingClientRect();
      state.mousePos.x = ((e.clientX - rect.left) / rect.width) * 1000;
      state.mousePos.y = ((e.clientY - rect.top) / rect.height) * 1000;
      updateAimingArrow();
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

  function showEmoteBubble(playerIdx, text) {
    const id = playerIdx === 0 ? 'player-emote-bubble' : 'enemy-emote-bubble';
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(el._hideTimer);
    el._hideTimer = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  function cancelInteraction() {
    if (!state.interaction) return;
    state.interaction = null;
    document.getElementById('aim-path').classList.add('hidden');
    renderBattlefield();
  }

  // ==========================================================================
  // 出牌、抉擇與目標互動（整合法術彈道與近戰衝撞動畫）
  // ==========================================================================
  function onPlayerHandCardClick(hc) {
    const g = state.engine;
    if (!g || g.phase !== 'playing' || g.activePlayer !== 0 || state.isAnimatingAction) return;
    hideHoverPreview();

    if (state.interaction && state.interaction.handUid === hc.uid && state.interaction.mode === 'place_minion') {
      proceedCardAfterPlacement(hc.uid, g.players[0].board.length);
      return;
    }

    const check = g.canPlayCard(0, hc.uid);
    if (!check.ok) {
      global.AudioFX.play('error');
      showBannerToast(check.reason, 1200);
      return;
    }

    const def = global.CardDB.getCard(hc.cardId);
    if (def.type === 'minion' && g.players[0].board.length > 0) {
      state.interaction = {
        mode: 'place_minion',
        handUid: hc.uid
      };
      renderBattlefield();
      return;
    }

    proceedCardAfterPlacement(hc.uid, g.players[0].board.length);
  }

  function proceedCardAfterPlacement(handUid, boardIndex) {
    const g = state.engine;
    const req = g.getCardPlayRequirements(0, handUid, null);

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

    executeAnimatedCardPlay(0, handUid, { boardIndex });
  }

  function openChooseOneModal(handUid, boardIndex, choices) {
    const g = state.engine;
    const hc = g.players[0].hand.find(c => c.uid === handUid);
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
        <p>${formatCardRichHtml(g.formatCardText(0, { type: def.type, text: ch.desc }))}</p>
      `;
      cardBtn.addEventListener('click', () => {
        if (!ch.available) {
          global.AudioFX.play('error');
          return;
        }
        modal.classList.add('hidden');
        const nextReq = g.getCardPlayRequirements(0, handUid, ch.idx);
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
          executeAnimatedCardPlay(0, handUid, { boardIndex, choiceIndex: ch.idx });
        }
      });
      box.appendChild(cardBtn);
    });

    modal.classList.remove('hidden');
  }

  async function executeAnimatedCardPlay(playerIdx, handUid, options) {
    const g = state.engine;
    if (!g) return;
    const session = state.matchSessionId;
    state.interaction = null;
    document.getElementById('aim-path').classList.add('hidden');
    hideHoverPreview();

    const hc = g.players[playerIdx].hand.find(c => c.uid === handUid);
    const def = hc ? global.CardDB.getCard(hc.cardId) : null;

    state.isAnimatingAction = true;
    try {
      // 若為指向性法術／傷害戰吼，先發射元素彈道光球至目標！
      if (def && options && options.targetRef && (def.type === 'spell' || def.effects?.battlecry || def.effects?.combo)) {
        const fromRef = g.heroRef(playerIdx);
        await animateSpellProjectile(fromRef, options.targetRef, pickSpellElement(def));
        if (session !== state.matchSessionId) return;
      } else if (def && def.type === 'spell' && isAoeSpell(def)) {
        animateAoeWave(playerIdx);
        await waitMs(220);
        if (session !== state.matchSessionId) return;
      }

      const preSnap = snapshotBoardElements();
      const res = g.playCard(playerIdx, handUid, options);
      if (!res.ok && playerIdx === 0) {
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
    if (!g || !ref || g.phase !== 'playing' || g.activePlayer !== 0 || state.isAnimatingAction) return;
    hideHoverPreview();

    if (state.interaction && state.interaction.validTargets) {
      const matched = state.interaction.validTargets.find(t => t.uid === ref.uid);
      if (matched) {
        const inter = state.interaction;
        state.interaction = null;
        document.getElementById('aim-path').classList.add('hidden');

        if (inter.mode === 'card_target') {
          await executeAnimatedCardPlay(0, inter.handUid, {
            boardIndex: inter.boardIndex,
            choiceIndex: inter.choiceIndex,
            targetRef: matched
          });
        } else if (inter.mode === 'hero_power_target') {
          state.isAnimatingAction = true;
          try {
            const elem = g.players[0].classId === 'priest' ? 'holy' : 'fire';
            await animateSpellProjectile(g.heroRef(0), matched, elem);
            const preSnap = snapshotBoardElements();
            g.useHeroPower(0, matched);
            drainAndAnimateEvents(preSnap);
          } finally {
            state.isAnimatingAction = false;
            renderBattlefield();
          }
        } else if (inter.mode === 'attack_target') {
          await executeAnimatedAttack(inter.attackerRef, matched);
        }
        return;
      }
    }

    if (ref.player === 0) {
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
    if (!state.interaction || !state.interaction.validTargets) {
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
    const cy = Math.min(y1, y2) - 90;

    pathEl.setAttribute('d', `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`);
    pathEl.classList.remove('hidden');
  }

  // ==========================================================================
  // 核心物理動畫引擎：1. 近戰衝撞  2. 3D 翻轉抽牌  3. 法術彈道  4. 死亡碎裂
  // ==========================================================================
  function getDomElementForRef(ref) {
    if (!ref) return null;
    if (ref.kind === 'hero') {
      return document.getElementById(ref.player === 0 ? 'player-hero-box' : 'enemy-hero-box');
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

  // 近戰助跑、高速衝撞、刀光震波、牌桌震動與回彈動畫
  async function executeAnimatedAttack(attackerRef, defenderRef) {
    const g = state.engine;
    if (!g) return;
    const session = state.matchSessionId;
    state.isAnimatingAction = true;
    hideHoverPreview();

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
      clone.style.left = `${startX}px`;
      clone.style.top = `${startY}px`;
      clone.style.width = `${aRect.width}px`;
      clone.style.height = `${aRect.height}px`;
      animLayer.appendChild(clone);
      atkEl.style.visibility = 'hidden';

      if (clone.animate) {
        clone.animate([
          { transform: 'translate(0px, 0px) scale(1)', offset: 0 },
          { transform: `translate(${-dx * 0.14}px, ${-dy * 0.14 - 10}px) scale(1.16)`, offset: 0.3 },
          { transform: `translate(${dx * 0.84}px, ${dy * 0.84}px) scale(1.12)`, offset: 0.64 },
          { transform: 'translate(0px, 0px) scale(1)', offset: 1 }
        ], {
          duration: 420,
          easing: 'cubic-bezier(0.22, 0.88, 0.32, 1)'
        });
      }

      // 等待至撞擊瞬間 (260ms)
      await waitMs(260);
      if (session !== state.matchSessionId) {
        clone.remove();
        atkEl.style.visibility = '';
        state.isAnimatingAction = false;
        return;
      }

      // 產生撞擊震波與刀光！
      const hitX = dRect.left + dRect.width / 2 - sRect.left;
      const hitY = dRect.top + dRect.height / 2 - sRect.top;
      spawnImpactBurst(hitX, hitY);
      triggerBoardShake(atkPower >= 5);

      const preSnap = snapshotBoardElements();
      g.performAttack(attackerRef, defenderRef);
      drainAndAnimateEvents(preSnap);

      await waitMs(160);
      clone.remove();
      atkEl.style.visibility = '';
    } else {
      const preSnap = snapshotBoardElements();
      g.performAttack(attackerRef, defenderRef);
      drainAndAnimateEvents(preSnap);
    }

    state.isAnimatingAction = false;
    if (session === state.matchSessionId) {
      renderBattlefield();
      // 給受擊存活目標加上閃白震退效果
      const postDefEl = getDomElementForRef(defenderRef);
      if (postDefEl) {
        postDefEl.classList.remove('hit-flash-recoil');
        void postDefEl.offsetWidth;
        postDefEl.classList.add('hit-flash-recoil');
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
    setTimeout(() => burst.remove(), 420);
  }

  function triggerBoardShake(heavy) {
    const stage = document.getElementById('board-stage');
    if (!stage) return;
    const cls = heavy ? 'board-shake-heavy' : 'board-shake-light';
    stage.classList.remove('board-shake-light', 'board-shake-heavy');
    void stage.offsetWidth;
    stage.classList.add(cls);
    setTimeout(() => stage.classList.remove(cls), 420);
  }

  // 3D 翻轉抽牌飛行演出（牌庫 -> 中右翻牌展示 -> 滑入扇形手牌定位）
  function schedulePlayerCardDrawAnim(cardId, handUid) {
    const stage = document.getElementById('board-stage');
    const animLayer = document.getElementById('anim-stage-layer');
    const deckEl = document.getElementById('player-deck-box');
    const def = global.CardDB.getCard(cardId);
    if (!stage || !animLayer || !deckEl || !def) return;

    if (handUid) state.pendingDrawHideUids.add(handUid);

    const now = Date.now();
    const delay = Math.max(0, state.drawStaggerUntil - now);
    state.drawStaggerUntil = Math.max(now, state.drawStaggerUntil) + 270;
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
      actor.style.transform = `translate(${startX}px, ${startY}px) scale(0.28) rotate(-14deg)`;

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

      // 第一階段：從牌庫飛向展示區並進行 3D Y 軸翻轉為正面
      if (actor.animate) {
        actor.animate([
          { transform: `translate(${startX}px, ${startY}px) scale(0.28) rotate(-14deg)` },
          { transform: `translate(${showX}px, ${showY}px) scale(1.04) rotate(0deg)` }
        ], { duration: 320, easing: 'cubic-bezier(0.2, 0.85, 0.25, 1)', fill: 'forwards' });
      } else {
        actor.style.transform = `translate(${showX}px, ${showY}px) scale(1.04)`;
      }

      setTimeout(() => {
        inner3d.style.transform = 'rotateY(0deg)';
      }, 95);

      // 第二階段：展示短暫停留後，精準飛入下方對應手牌槽位！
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
            { transform: `translate(${showX}px, ${showY}px) scale(1.04) rotate(0deg)`, opacity: 1 },
            { transform: `translate(${endX}px, ${endY}px) scale(0.84) rotate(0deg)`, opacity: 0.92 }
          ], { duration: 280, easing: 'cubic-bezier(0.3, 0.1, 0.25, 1)', fill: 'forwards' });
        }

        setTimeout(() => {
          actor.remove();
          if (handUid) {
            state.pendingDrawHideUids.delete(handUid);
            state.freshLandedUids.add(handUid);
            setTimeout(() => state.freshLandedUids.delete(handUid), 420);
          }
          if (session === state.matchSessionId) renderBattlefield();
        }, 280);
      }, 540);
    }, delay);
  }

  // 對手抽牌卡背滑行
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
        { transform: `translate(${startX}px, ${startY}px) scale(0.7) rotate(18deg)`, opacity: 0.9 },
        { transform: `translate(${endX}px, ${endY}px) scale(1) rotate(0deg)`, opacity: 1 }
      ], { duration: 360, easing: 'cubic-bezier(0.2, 0.85, 0.3, 1)', fill: 'forwards' });
    }
    setTimeout(() => cardBack.remove(), 370);
  }

  // 爆牌烈焰燒毀演出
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

    setTimeout(() => holder.classList.add('burn-dissolve-fx'), 260);
    setTimeout(() => holder.remove(), 940);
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
        { transform: `translate(${p1.x}px, ${p1.y}px) scale(0.55)`, opacity: 0.8 },
        { transform: `translate(${p2.x}px, ${p2.y}px) scale(1.22)`, opacity: 1 }
      ], { duration: 250, easing: 'cubic-bezier(0.25, 0.8, 0.3, 1)', fill: 'forwards' });
    }
    await waitMs(250);
    orb.remove();
    spawnImpactBurst(p2.x, p2.y);
  }

  function animateAoeWave(casterIdx) {
    const stage = document.getElementById('board-stage');
    const animLayer = document.getElementById('anim-stage-layer');
    if (!stage || !animLayer) return;
    const wave = document.createElement('div');
    wave.className = 'aoe-wave-ring';
    wave.style.top = casterIdx === 0 ? '36%' : '60%';
    animLayer.appendChild(wave);
    triggerBoardShake(false);
    setTimeout(() => wave.remove(), 560);
  }

  function showAICardShowcase(cardDef) {
    const animLayer = document.getElementById('anim-stage-layer');
    if (!animLayer || !cardDef) return;
    const wrap = document.createElement('div');
    wrap.className = 'ai-play-showcase';
    wrap.appendChild(createCardElement(cardDef, { noContextMenu: true }));
    animLayer.appendChild(wrap);
    setTimeout(() => wrap.remove(), 900);
  }

  // ==========================================================================
  // AI 對手逐步動作排程器（完整搭配展示、彈道與近戰衝撞動畫！）
  // ==========================================================================
  function checkAndRunAITurn() {
    const g = state.engine;
    if (!g || g.phase !== 'playing' || g.activePlayer !== 1) return;
    const session = state.matchSessionId;

    const stepAI = async () => {
      if (session !== state.matchSessionId) return;
      if (!state.engine || state.engine.phase !== 'playing' || state.engine.activePlayer !== 1) return;

      const act = global.AIController.computeNextAction(state.engine, 1);
      if (act.type === 'play_card') {
        const hc = state.engine.players[1].hand.find(c => c.uid === act.handUid);
        const def = hc ? global.CardDB.getCard(hc.cardId) : null;
        if (def && def.type !== 'secret') {
          showAICardShowcase(def);
          await waitMs(480);
          if (session !== state.matchSessionId) return;
        }
        await executeAnimatedCardPlay(1, act.handUid, act.options);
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
        await executeAnimatedAttack(act.attackerRef, act.defenderRef);
      } else {
        const preSnap = snapshotBoardElements();
        state.engine.endTurn();
        drainAndAnimateEvents(preSnap);
        renderBattlefield();
      }

      if (session === state.matchSessionId && state.engine.phase === 'playing' && state.engine.activePlayer === 1) {
        setTimeout(stepAI, 520);
      }
    };

    setTimeout(stepAI, 760);
  }

  // ==========================================================================
  // 戰場完整繪製
  // ==========================================================================
  function renderBattlefield() {
    const g = state.engine;
    if (!g) return;

    const p0 = g.players[0];
    const p1 = g.players[1];
    const isMyTurn = g.phase === 'playing' && g.activePlayer === 0;

    document.getElementById('ui-turn-num').textContent = `第 ${Math.max(1, g.turnNumber)} 回合`;
    document.getElementById('ui-turn-owner').textContent =
      g.phase === 'mulligan' ? '起手調度中' : (isMyTurn ? '你的回合' : '對手行動中...');

    const logBox = document.getElementById('combat-log-list');
    logBox.innerHTML = '';
    g.combatLog.slice(0, 25).forEach(entry => {
      const item = document.createElement('div');
      item.className = 'log-entry' + (entry.player === 0 ? ' p0' : (entry.player === 1 ? ' p1' : ''));
      item.textContent = entry.text;
      logBox.appendChild(item);
    });

    const hintBar = document.getElementById('targeting-hint-bar');
    if (state.interaction) {
      hintBar.classList.remove('hidden');
      const txt = state.interaction.mode === 'place_minion'
        ? '請點擊下方戰場「＋」位置放置手下（或再次點擊手牌放最右側）'
        : '請點擊發紅光的合法目標（按右鍵或 Esc 取消）';
      document.getElementById('targeting-hint-text').textContent = txt;
    } else {
      hintBar.classList.add('hidden');
    }

    renderHeroCluster(0, p0, isMyTurn);
    renderHeroCluster(1, p1, false);

    // 對手精繪牌背手牌與法力牌庫
    const enemyHandEl = document.getElementById('enemy-hand');
    enemyHandEl.innerHTML = '';
    p1.hand.forEach(() => {
      const cb = document.createElement('div');
      cb.className = 'enemy-card-back';
      cb.innerHTML = global.ArtGen.renderCardBack();
      enemyHandEl.appendChild(cb);
    });
    document.getElementById('enemy-mana-text').innerHTML = `${global.ArtGen.icon('manaCrystal')} <span>${p1.mana} / ${p1.maxMana}</span>`;
    document.getElementById('enemy-deck-count').textContent = String(p1.deck.length);
    document.getElementById('enemy-deck-box').title = `對手牌庫剩餘 ${p1.deck.length} 張（疲勞值：${p1.fatigue}）`;

    // 我方法力水晶與牌庫
    document.getElementById('player-mana-nums').textContent = `${p0.mana}/${p0.maxMana}`;
    const crystalRow = document.getElementById('player-mana-crystals');
    crystalRow.innerHTML = '';
    const totalGems = Math.max(p0.maxMana, p0.mana);
    for (let i = 0; i < 10; i++) {
      const gem = document.createElement('div');
      gem.className = 'mana-gem';
      if (i < p0.mana) gem.classList.add('filled');
      else if (i >= p0.maxMana - p0.overloadCurrent && i < p0.maxMana) gem.classList.add('locked');
      else if (i >= totalGems) gem.style.opacity = '0.25';
      crystalRow.appendChild(gem);
    }

    const ovBadge = document.getElementById('player-overload-badge');
    if (p0.overloadNext > 0) {
      ovBadge.innerHTML = `${global.ArtGen.icon('lock')} <span>下回超載: ${p0.overloadNext}</span>`;
      ovBadge.classList.remove('hidden');
    } else {
      ovBadge.classList.add('hidden');
    }
    document.getElementById('player-deck-count').textContent = String(p0.deck.length);
    document.getElementById('player-deck-box').title = `我方牌庫剩餘 ${p0.deck.length} 張（疲勞值：${p0.fatigue}）`;

    // 雙排手下戰場
    renderMinionRow(1, p1.board, document.getElementById('enemy-board'), false);
    renderMinionRow(0, p0.board, document.getElementById('player-board'), isMyTurn);

    // 我方扇形手牌（飛行抽牌途中的卡片暫隱占位，落地時閃耀金光！）
    const handRow = document.getElementById('player-hand');
    handRow.innerHTML = '';
    const totalHand = p0.hand.length;
    p0.hand.forEach((hc, idx) => {
      const def = global.CardDB.getCard(hc.cardId);
      const effCost = g.getEffectiveCardCost(0, hc);
      const canPlay = isMyTurn && g.canPlayCard(0, hc.uid).ok;
      const hasCombo = p0.cardsPlayedThisTurn > 0 && def.effects && def.effects.combo;
      const holdingDragon = p0.hand.some(x => {
        if (x.uid === hc.uid) return false;
        const d = global.CardDB.getCard(x.cardId);
        return d && d.tribe === 'dragon';
      });
      const condGlow = canPlay && (
        hasCombo ||
        (['c259', 'c343', 'c350', 'c363', 'c375'].includes(def.id) && holdingDragon) ||
        (['c332', 'c351'].includes(def.id) && p0.board.some(m => m.tribe === 'mech')) ||
        (['c037', 'c316'].includes(def.id) && p0.board.some(m => m.tribe === 'beast')) ||
        (['c140', 'c217', 'c344'].includes(def.id) && !!p0.weapon) ||
        (['c223', 'c309'].includes(def.id) && p0.hp <= 15) ||
        (def.id === 'c167' && p1.board.length >= 4)
      );

      const isSelected = state.interaction && state.interaction.handUid === hc.uid;
      const el = createCardElement(def, {
        effectiveCost: effCost,
        formattedText: g.formatCardText(0, def),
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
      const deg = (idx - mid) * 2.4;
      const yOff = Math.abs(idx - mid) * 2.2;
      if (!isSelected) {
        el.style.transform = `rotate(${deg}deg) translateY(${yOff}px)`;
      }

      el.addEventListener('click', () => onPlayerHandCardClick(hc));
      handRow.appendChild(el);
    });

    const endBtn = document.getElementById('btn-end-turn');
    endBtn.disabled = !isMyTurn;
    if (!isMyTurn) {
      endBtn.textContent = '對手回合';
      endBtn.classList.remove('all-done');
    } else {
      const anyCardPlayable = p0.hand.some(hc => g.canPlayCard(0, hc.uid).ok);
      const hpPlayable = g.canUseHeroPower(0).ok;
      const anySwing = p0.board.some(m => g.canAttackerSwing(g.minionRef(m)).ok) || g.canAttackerSwing(g.heroRef(0)).ok;
      const noMovesLeft = !anyCardPlayable && !hpPlayable && !anySwing;
      endBtn.textContent = noMovesLeft ? '回合結束 ✓' : '結束回合';
      endBtn.classList.toggle('all-done', noMovesLeft);
    }

    if (g.phase === 'gameover') {
      const goModal = document.getElementById('gameover-modal');
      const titleEl = document.getElementById('gameover-title');
      const descEl = document.getElementById('gameover-desc');
      const embEl = document.getElementById('gameover-emblem');
      if (g.winner === 0) {
        embEl.innerHTML = global.ArtGen.icon('victoryCrest');
        titleEl.textContent = '榮耀勝利！';
        descEl.textContent = `你使用【${p0.heroName}】成功擊敗了【${p1.heroName}】！`;
      } else if (g.winner === 1) {
        embEl.innerHTML = global.ArtGen.icon('defeatCrest');
        titleEl.textContent = '戰敗';
        descEl.textContent = `【${p1.heroName}】贏得了這場旅店對決，調整策略再戰一局吧！`;
      } else {
        embEl.innerHTML = global.ArtGen.icon('defeatCrest');
        titleEl.textContent = '雙方平手！';
        descEl.textContent = '兩位英雄在烈焰中同時倒下！';
      }
      goModal.classList.remove('hidden');
    }
  }

  function renderHeroCluster(pIdx, playerObj, isInteractiveTurn) {
    const g = state.engine;
    const prefix = pIdx === 0 ? 'player' : 'enemy';
    const clsMeta = global.CardDB.HERO_CLASSES[playerObj.classId];

    const heroBox = document.getElementById(`${prefix}-hero-box`);
    document.getElementById(`${prefix}-hero-art`).innerHTML = global.ArtGen.renderHeroPortrait(playerObj.classId);
    document.getElementById(`${prefix}-hero-name`).textContent = `${clsMeta.name}・${playerObj.heroName}`;

    const hpOrb = document.getElementById(`${prefix}-hero-hp`);
    hpOrb.innerHTML = `${global.ArtGen.icon('healthDrop')}<span class="gem-num">${playerObj.hp}</span>`;

    const atkVal = g.getHeroAttack(pIdx);
    const atkOrb = document.getElementById(`${prefix}-hero-atk`);
    atkOrb.innerHTML = `${global.ArtGen.icon('attackSword')}<span class="gem-num">${atkVal}</span>`;
    atkOrb.classList.toggle('hidden', atkVal <= 0);

    const armorOrb = document.getElementById(`${prefix}-hero-armor`);
    armorOrb.innerHTML = `${global.ArtGen.icon('armorShield')}<span class="gem-num">${playerObj.armor}</span>`;
    armorOrb.classList.toggle('hidden', playerObj.armor <= 0);

    // 移除舊冰凍徽章並視狀態補上
    const oldFreeze = heroBox.querySelector('.freeze-corner-badge');
    if (oldFreeze) oldFreeze.remove();
    if (playerObj.frozen) {
      const fBadge = document.createElement('div');
      fBadge.className = 'freeze-corner-badge';
      fBadge.innerHTML = global.ArtGen.icon('freeze');
      heroBox.appendChild(fBadge);
    }

    const heroRef = g.heroRef(pIdx);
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
      if (pIdx === 0 && sDef) {
        orb.addEventListener('mouseenter', () => showHoverPreview(sDef, orb));
        orb.addEventListener('mouseleave', hideHoverPreview);
      } else {
        orb.title = '敵方秘密：在你的回合達成特定條件時觸發！';
      }
      secRow.appendChild(orb);
    });

    // 武器槽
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

    // 英雄技能槽
    const hpSlot = document.getElementById(`${prefix}-heropower-slot`);
    hpSlot.innerHTML = '';
    const hpDef = clsMeta.heroPower;
    const usable = isInteractiveTurn && g.canUseHeroPower(pIdx).ok;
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

  function renderMinionRow(ownerIdx, board, rowEl, isInteractiveTurn) {
    const g = state.engine;
    rowEl.innerHTML = '';

    const showInsertSlots = ownerIdx === 0 && state.interaction && state.interaction.mode === 'place_minion';

    const createInsertSlot = (idx) => {
      const slot = document.createElement('div');
      slot.className = 'board-slot-insert';
      slot.textContent = '+';
      slot.title = `放置於位置 ${idx + 1}`;
      slot.addEventListener('click', (e) => {
        e.stopPropagation();
        proceedCardAfterPlacement(state.interaction.handUid, idx);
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

      // 立體向量狀態小徽章列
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
  // 事件佇列音效、抽牌觸發、血花彈跳與死亡靈魂殘影
  // ==========================================================================
  function getRefCenterInStage(ref, preSnap) {
    const stage = document.getElementById('board-stage');
    if (!stage || !ref) return { x: 500, y: 300 };
    if (ref.kind === 'minion' && preSnap && preSnap[ref.uid]) {
      return { x: preSnap[ref.uid].cx, y: preSnap[ref.uid].cy };
    }
    const targetEl = getDomElementForRef(ref);
    if (!targetEl) {
      return { x: stage.clientWidth / 2, y: ref.player === 0 ? stage.clientHeight * 0.65 : stage.clientHeight * 0.30 };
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
    setTimeout(() => pop.remove(), 1050);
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
    setTimeout(() => ghost.remove(), 540);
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
    const events = state.engine.flushEvents();
    events.forEach(ev => {
      switch (ev.type) {
        case 'turn_start':
          if (ev.player === 0) {
            global.AudioFX.play('turnStart');
            showBannerToast('你的回合！', 1250);
          }
          break;
        case 'draw_card':
        case 'add_hand':
          global.AudioFX.play('draw');
          if (ev.player === 0) {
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
          if (ev.winner === 0) global.AudioFX.play('victory');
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
