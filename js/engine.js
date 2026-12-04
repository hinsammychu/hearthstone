// ============================================================================
// 爐石戰記核心戰鬥與規則引擎 (Hearthstone Core Rules & Combat Engine)
// 完整支援：起手調度、幸運幣、法力水晶、超載、疲勞、爆牌、嘲諷、聖盾、衝鋒、突襲、
// 風怒、潛行、劇毒、生命竊取、魔免、冰凍、沉默、戰吼、死亡之聲、連擊、抉擇、秘密、武器、光環
// ============================================================================
(function (global) {
  'use strict';

  const MAX_HAND = 10;
  const MAX_BOARD = 7;
  const MAX_MANA = 10;
  const MAX_SECRETS = 5;
  const HERO_START_HP = 30;

  function shuffleWithRng(arr, randFn) {
    const rnd = randFn || Math.random;
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function cloneEffects(eff) {
    return eff ? JSON.parse(JSON.stringify(eff)) : {};
  }

  class GameEngine {
    constructor(config) {
      this.uidCounter = 1;
      this.events = [];
      this.combatLog = [];
      this.phase = 'init'; // 'mulligan' | 'playing' | 'gameover'
      this.winner = null; // 0 | 1 | 'draw'
      this.turnNumber = 0;
      this.activePlayer = 0;
      this.firstPlayer = 0;
      this.minionsDiedThisTurn = 0;
      this.isOnlinePvP = !!(config && config.isOnlinePvP);

      const rawSeed = (config && typeof config.seed === 'number')
        ? (config.seed >>> 0)
        : ((Math.random() * 0xFFFFFFFF) >>> 0);
      this.seed = rawSeed || 987654321;
      this.rngState = this.seed;

      this.mulliganSubmitted = [false, false];
      this.mulliganSelections = [[], []];

      const p0Class = (config && config.playerClass) || 'mage';
      const p1Class = (config && config.aiClass) || 'warrior';
      const p0DeckIds = (config && config.playerDeck) || global.CardDB.getStarterDeck(p0Class).cards;
      const p1DeckIds = (config && config.aiDeck) || global.CardDB.getStarterDeck(p1Class).cards;
      const p0Name = config && config.player0Name;
      const p1Name = config && config.player1Name;

      this.players = [
        this.createPlayer(0, p0Class, p0DeckIds, false, p0Name),
        this.createPlayer(1, p1Class, p1DeckIds, !this.isOnlinePvP, p1Name)
      ];

      const firstP = (config && typeof config.firstPlayer === 'number')
        ? config.firstPlayer
        : Math.floor(this.nextRandom() * 2);
      this.setupMatch(firstP);
    }

    nextRandom() {
      let t = (this.rngState = (this.rngState + 0x6D2B79F5) >>> 0);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    shuffleArray(arr) {
      return shuffleWithRng(arr, () => this.nextRandom());
    }

    nextUid(prefix) {
      return (prefix || 'u') + '_' + (this.uidCounter++);
    }

    emit(type, payload) {
      this.events.push(Object.assign({ type, ts: Date.now() }, payload || {}));
    }

    flushEvents() {
      const ev = this.events.slice();
      this.events.length = 0;
      return ev;
    }

    log(text, playerIdx) {
      this.combatLog.unshift({
        id: this.nextUid('log'),
        turn: this.turnNumber,
        player: playerIdx,
        text
      });
      if (this.combatLog.length > 60) this.combatLog.length = 60;
    }

    createPlayer(idx, classId, deckCardIds, isAI, customName) {
      const heroMeta = global.CardDB.HERO_CLASSES[classId] || global.CardDB.HERO_CLASSES.mage;
      const shuffledIds = this.shuffleArray(deckCardIds);
      const deck = shuffledIds.map(cardId => ({
        uid: this.nextUid('card'),
        cardId,
        costMod: 0
      }));

      return {
        idx,
        isAI: !!isAI,
        classId,
        heroName: customName ? `${customName}（${heroMeta.name}）` : heroMeta.heroName,
        rawHeroName: heroMeta.heroName,
        customName: customName || '',
        hp: HERO_START_HP,
        maxHp: HERO_START_HP,
        armor: 0,
        tempAtk: 0,
        weapon: null,
        mana: 0,
        maxMana: 0,
        overloadCurrent: 0,
        overloadNext: 0,
        deck,
        hand: [],
        board: [],
        secrets: [],
        graveyard: [],
        deadFriendlyMinionIds: [],
        spellsCastThisGame: 0,
        fatigue: 0,
        heroPowerUsed: false,
        heroAttacksThisTurn: 0,
        frozen: false,
        cardsPlayedThisTurn: 0,
        mulliganChoices: []
      };
    }

    setupMatch(firstPlayerIdx) {
      this.firstPlayer = firstPlayerIdx;
      this.activePlayer = firstPlayerIdx;
      this.phase = 'mulligan';

      const secondPlayerIdx = 1 - firstPlayerIdx;
      // 先手抽 3 張，後手抽 4 張供起手調度
      for (let i = 0; i < 3; i++) this.drawInitialCard(firstPlayerIdx);
      for (let i = 0; i < 4; i++) this.drawInitialCard(secondPlayerIdx);

      // 單機模式下 AI 自動提交換牌選擇（待玩家確認後按固定順序 0 -> 1 結算）
      if (!this.isOnlinePvP) {
        this.performAIMulligan(1);
      }
    }

    drawInitialCard(playerIdx) {
      const p = this.players[playerIdx];
      if (p.deck.length > 0) {
        p.hand.push(p.deck.shift());
      }
    }

    performAIMulligan(aiIdx) {
      const ai = this.players[aiIdx];
      const replaceIndices = [];
      ai.hand.forEach((hc, i) => {
        const def = global.CardDB.getCard(hc.cardId);
        if (def && def.cost >= 4) replaceIndices.push(i);
      });
      this.mulliganSubmitted[aiIdx] = true;
      this.mulliganSelections[aiIdx] = replaceIndices;
    }

    applyMulliganSwap(playerIdx, indicesToReplace) {
      const p = this.players[playerIdx];
      if (!indicesToReplace || indicesToReplace.length === 0) return;

      const idxSet = new Set(indicesToReplace);
      const returned = [];
      const kept = [];

      p.hand.forEach((hc, idx) => {
        if (idxSet.has(idx)) {
          returned.push(hc);
        } else {
          kept.push(hc);
        }
      });

      p.hand = kept;
      for (let i = 0; i < returned.length; i++) {
        if (p.deck.length > 0) {
          p.hand.push(p.deck.shift());
        }
      }
      p.deck = this.shuffleArray(p.deck.concat(returned));
    }

    submitMulligan(seatIdx, indicesToReplace) {
      if (this.phase !== 'mulligan') return { ok: false, started: false };
      if (this.mulliganSubmitted[seatIdx]) return { ok: true, started: false };

      this.mulliganSubmitted[seatIdx] = true;
      this.mulliganSelections[seatIdx] = (indicesToReplace || []).slice();

      if (this.mulliganSubmitted[0] && this.mulliganSubmitted[1]) {
        // 固定以座位 0 -> 座位 1 順序執行洗牌，確保雙端亂數序列 100% 一致！
        this.applyMulliganSwap(0, this.mulliganSelections[0]);
        this.applyMulliganSwap(1, this.mulliganSelections[1]);

        const secondIdx = 1 - this.firstPlayer;
        this.addCardToHand(secondIdx, 't_coin', 0, true);
        this.log(`${this.players[secondIdx].heroName}（後手）獲得了「幸運幣」。`, secondIdx);

        this.phase = 'playing';
        this.turnNumber = 1;
        this.startTurn(this.firstPlayer);
        return { ok: true, started: true };
      }
      return { ok: true, started: false };
    }

    confirmPlayerMulligan(indicesToReplace) {
      return this.submitMulligan(0, indicesToReplace || []);
    }

    // ========================================================================
    // 回合開始與結束
    // ========================================================================
    startTurn(playerIdx) {
      if (this.phase === 'gameover') return;
      this.activePlayer = playerIdx;
      const p = this.players[playerIdx];

      p.maxMana = Math.min(MAX_MANA, p.maxMana + 1);
      p.overloadCurrent = p.overloadNext;
      p.overloadNext = 0;
      p.mana = Math.max(0, p.maxMana - p.overloadCurrent);

      p.heroPowerUsed = false;
      p.heroAttacksThisTurn = 0;
      p.cardsPlayedThisTurn = 0;
      p.tempAtk = 0;
      this.minionsDiedThisTurn = 0;

      p.board.forEach(m => {
        m.summonedThisTurn = false;
        m.attacksThisTurn = 0;
        m.tempAtk = 0;
      });

      this.emit('turn_start', { player: playerIdx, turn: this.turnNumber });
      this.log(`=== ${p.heroName} 的回合（${p.mana}/${p.maxMana} 法力）===`, playerIdx);

      // 回合開始觸發
      for (const m of p.board.slice()) {
        if (!m.silenced && m.effects && m.effects.turnStart) {
          this.resolveEffects(m.effects.turnStart, {
            playerIdx,
            sourceMinion: m,
            isSpell: false
          });
        }
      }

      this.drawCard(playerIdx);
      this.recalculateAuras();
      this.checkHeroDeaths();
    }

    endTurn() {
      if (this.phase !== 'playing') return;
      const playerIdx = this.activePlayer;
      const p = this.players[playerIdx];

      // 回合結束效果觸發 (例如：治療圖騰、法力之潮圖騰、年輕的女祭司、炎魔拉格納)
      for (const m of p.board.slice()) {
        if (m.hp > 0 && !m.silenced && m.effects && m.effects.turnEnd) {
          this.emit('minion_trigger', { minionUid: m.uid, cardId: m.cardId });
          this.resolveEffects(m.effects.turnEnd, {
            playerIdx,
            sourceMinion: m,
            isSpell: false
          });
          this.processDeaths();
          if (this.phase === 'gameover') return;
        }
      }

      // 解凍判定（符合爐石規則：若本回合被冰凍且尚有未使用的攻擊次數，於回合結束解凍）
      const heroMaxAtk = this.getHeroMaxAttacks(playerIdx);
      if (p.frozen && p.heroAttacksThisTurn < heroMaxAtk) {
        p.frozen = false;
        this.emit('unfreeze', { targetRef: this.heroRef(playerIdx) });
      }
      p.board.forEach(m => {
        if (m.frozen) {
          const canSwingBase = !m.summonedThisTurn || this.hasKeyword(m, 'charge') || this.hasKeyword(m, 'rush');
          const maxAtk = canSwingBase ? (this.hasKeyword(m, 'windfury') ? 2 : 1) : 0;
          if (canSwingBase && m.attacksThisTurn < maxAtk) {
            m.frozen = false;
            this.emit('unfreeze', { targetRef: this.minionRef(m) });
          }
        }
        m.tempAtk = 0;
      });
      p.tempAtk = 0;

      this.recalculateAuras();
      this.processDeaths();
      if (this.phase === 'gameover') return;

      this.turnNumber++;
      const nextPlayer = 1 - playerIdx;
      this.startTurn(nextPlayer);
    }

    // ========================================================================
    // 數值查詢與關鍵字輔助
    // ========================================================================
    heroRef(playerIdx) {
      return { kind: 'hero', player: playerIdx, uid: 'hero_' + playerIdx };
    }

    minionRef(minion) {
      return { kind: 'minion', player: minion.owner, uid: minion.uid };
    }

    findMinion(uid) {
      for (let p = 0; p < 2; p++) {
        const m = this.players[p].board.find(x => x.uid === uid);
        if (m) return m;
      }
      return null;
    }

    resolveTargetRef(ref) {
      if (!ref) return null;
      if (ref.kind === 'hero') return { kind: 'hero', player: ref.player, obj: this.players[ref.player] };
      if (ref.kind === 'minion') {
        const m = this.findMinion(ref.uid);
        return m ? { kind: 'minion', player: m.owner, obj: m } : null;
      }
      return null;
    }

    hasKeyword(minion, kw) {
      if (!minion) return false;
      if (kw === 'windfury' && !minion.silenced && minion.effects && minion.effects.enrage && minion.effects.enrage.windfury) {
        if (minion.hp < this.getMinionMaxHp(minion)) return true;
      }
      return Array.isArray(minion.keywords) && minion.keywords.includes(kw);
    }

    getMinionMaxHp(m) {
      return Math.max(1, m.maxHp + (m.auraHp || 0));
    }

    getMinionAttack(m) {
      if (m.setAtkOverride !== null && m.setAtkOverride !== undefined) {
        // setAtkOverride handled via baseAtk+buffAtk reset, so normal formula works:
      }
      let atk = m.baseAtk + m.buffAtk + m.tempAtk + (m.auraAtk || 0);
      if (!m.silenced && m.effects && m.effects.enrage && m.effects.enrage.atk) {
        if (m.hp < this.getMinionMaxHp(m)) {
          atk += m.effects.enrage.atk;
        }
      }
      return Math.max(0, atk);
    }

    getHeroAttack(playerIdx) {
      const p = this.players[playerIdx];
      // 只有當前行動回合英雄的武器才會展開產生攻擊力
      const weaponAtk = (this.activePlayer === playerIdx && p.weapon) ? p.weapon.atk : 0;
      return Math.max(0, p.tempAtk + weaponAtk);
    }

    getHeroMaxAttacks(playerIdx) {
      const p = this.players[playerIdx];
      if (p.weapon && Array.isArray(p.weapon.keywords) && p.weapon.keywords.includes('windfury')) {
        return 2;
      }
      return 1;
    }

    getSpellDamage(playerIdx) {
      const p = this.players[playerIdx];
      let bonus = 0;
      for (const m of p.board) {
        if (!m.silenced && m.spellDamage) bonus += m.spellDamage;
      }
      return bonus;
    }

    getEffectiveCardCost(playerIdx, handCard) {
      const def = global.CardDB.getCard(handCard.cardId);
      if (!def) return 0;
      const p = this.players[playerIdx];
      const e = this.players[1 - playerIdx];
      let cost = def.cost + (handCard.costMod || 0);

      // 動態自身減費機制（海巨人、山嶺巨人、熔核巨人、祕法巨人、恐怖海盜、火山幼龍等）
      if (def.dynamicCost === 'sea_giant') {
        cost -= (p.board.length + e.board.length);
      } else if (def.dynamicCost === 'mountain_giant') {
        cost -= Math.max(0, p.hand.filter(x => x.uid !== handCard.uid).length);
      } else if (def.dynamicCost === 'molten_giant') {
        cost -= Math.max(0, p.maxHp - p.hp);
      } else if (def.dynamicCost === 'arcane_giant') {
        cost -= (p.spellsCastThisGame || 0);
      } else if (def.dynamicCost === 'dread_corsair') {
        cost -= (p.weapon ? p.weapon.atk : 0);
      } else if (def.dynamicCost === 'died_this_turn') {
        cost -= (this.minionsDiedThisTurn || 0);
      }

      if (def.type === 'spell' || def.type === 'secret') {
        for (const m of p.board) {
          if (!m.silenced && m.effects && m.effects.aura && m.effects.aura.scope === 'spells_cost') {
            cost += (m.effects.aura.costDelta || 0);
          }
        }
      } else if (def.type === 'minion') {
        for (const m of p.board) {
          if (!m.silenced && m.effects && m.effects.aura) {
            if (m.effects.aura.scope === 'minions_cost') {
              cost += (m.effects.aura.costDelta || 0);
            } else if (m.effects.aura.scope === 'mechs_cost' && def.tribe === 'mech') {
              cost += (m.effects.aura.costDelta || 0);
            }
          }
        }
      }
      return Math.max(0, cost);
    }

    formatCardText(playerIdx, cardDef) {
      if (!cardDef || !cardDef.text) return '';
      const sd = (cardDef.type === 'spell' || cardDef.type === 'secret') ? this.getSpellDamage(playerIdx) : 0;
      return cardDef.text.replace(/\$(\d+)/g, (_, numStr) => {
        const base = parseInt(numStr, 10);
        const total = base + sd;
        return sd > 0 ? `*${total}*` : `${total}`;
      });
    }

    // ========================================================================
    // 光環即時重算 (Auras)
    // ========================================================================
    recalculateAuras() {
      for (let pIdx = 0; pIdx < 2; pIdx++) {
        const board = this.players[pIdx].board;
        const newAuraAtk = new Array(board.length).fill(0);
        const newAuraHp = new Array(board.length).fill(0);

        board.forEach((src, i) => {
          if (src.silenced || !src.effects || !src.effects.aura) return;
          const aura = src.effects.aura;
          const aAtk = aura.atk || 0;
          const aHp = aura.hp || 0;

          if (aura.scope === 'other_friendly_minions') {
            board.forEach((_, j) => {
              if (i !== j) {
                newAuraAtk[j] += aAtk;
                newAuraHp[j] += aHp;
              }
            });
          } else if (aura.scope === 'adjacent_minions') {
            if (i - 1 >= 0) {
              newAuraAtk[i - 1] += aAtk;
              newAuraHp[i - 1] += aHp;
            }
            if (i + 1 < board.length) {
              newAuraAtk[i + 1] += aAtk;
              newAuraHp[i + 1] += aHp;
            }
          } else if (aura.scope === 'friendly_beasts') {
            board.forEach((dst, j) => {
              if (i !== j && dst.tribe === 'beast') {
                newAuraAtk[j] += aAtk;
                newAuraHp[j] += aHp;
              }
            });
          } else if (aura.scope === 'friendly_murlocs') {
            board.forEach((dst, j) => {
              if (i !== j && dst.tribe === 'murloc') {
                newAuraAtk[j] += aAtk;
                newAuraHp[j] += aHp;
              }
            });
          } else if (aura.scope === 'friendly_pirates') {
            board.forEach((dst, j) => {
              if (i !== j && dst.tribe === 'pirate') {
                newAuraAtk[j] += aAtk;
                newAuraHp[j] += aHp;
              }
            });
          } else if (aura.scope === 'friendly_demons') {
            board.forEach((dst, j) => {
              if (i !== j && dst.tribe === 'demon') {
                newAuraAtk[j] += aAtk;
                newAuraHp[j] += aHp;
              }
            });
          } else if (aura.scope === 'friendly_mechs') {
            board.forEach((dst, j) => {
              if (i !== j && dst.tribe === 'mech') {
                newAuraAtk[j] += aAtk;
                newAuraHp[j] += aHp;
              }
            });
          } else if (aura.scope === 'friendly_totems') {
            board.forEach((dst, j) => {
              if (i !== j && dst.tribe === 'totem') {
                newAuraAtk[j] += aAtk;
                newAuraHp[j] += aHp;
              }
            });
          }
        });

        board.forEach((m, idx) => {
          const prevHpBonus = m.auraHp || 0;
          const nextHpBonus = newAuraHp[idx];
          m.auraAtk = newAuraAtk[idx];
          m.auraHp = nextHpBonus;

          if (nextHpBonus > prevHpBonus) {
            m.hp += (nextHpBonus - prevHpBonus);
          } else if (nextHpBonus < prevHpBonus) {
            const maxAllowed = m.maxHp + nextHpBonus;
            if (m.hp > maxAllowed) m.hp = maxAllowed;
          }
        });
      }
    }

    // ========================================================================
    // 抽牌、爆牌、疲勞與衍生入手
    // ========================================================================
    drawCard(playerIdx) {
      if (this.phase === 'gameover') return;
      const p = this.players[playerIdx];

      if (p.deck.length === 0) {
        p.fatigue += 1;
        this.log(`${p.heroName} 牌庫已空！受到 ${p.fatigue} 點疲勞傷害！`, playerIdx);
        this.emit('fatigue', { player: playerIdx, damage: p.fatigue });
        this.dealDamageToHero(playerIdx, p.fatigue, { isFatigue: true });
        this.checkHeroDeaths();
        return;
      }

      const drawn = p.deck.shift();
      const def = global.CardDB.getCard(drawn.cardId);

      if (p.hand.length >= MAX_HAND) {
        p.graveyard.push(drawn.cardId);
        this.log(`${p.heroName} 手牌已滿，燒毀了「${def ? def.name : drawn.cardId}」！`, playerIdx);
        this.emit('mill_card', { player: playerIdx, cardId: drawn.cardId });
        return;
      }

      p.hand.push(drawn);
      this.emit('draw_card', { player: playerIdx, cardId: drawn.cardId, uid: drawn.uid });
    }

    addCardToHand(playerIdx, cardId, costMod, allowCoinAt10) {
      const p = this.players[playerIdx];
      if (p.hand.length >= MAX_HAND && !allowCoinAt10) {
        this.emit('mill_card', { player: playerIdx, cardId });
        return false;
      }
      const hc = {
        uid: this.nextUid('card'),
        cardId,
        costMod: costMod || 0
      };
      p.hand.push(hc);
      this.emit('add_hand', { player: playerIdx, cardId, uid: hc.uid });
      return true;
    }

    // ========================================================================
    // 合法目標查詢 (卡牌、抉擇、英雄技能、戰鬥攻擊)
    // ========================================================================
    getValidTargetsByType(playerIdx, targetType, opts) {
      if (!targetType || targetType === 'none') return [];
      const isSpellOrHeroPower = !!(opts && opts.isSpellOrHeroPower);
      const excludeMinionUid = opts && opts.excludeMinionUid;
      const enemyIdx = 1 - playerIdx;
      const p = this.players[playerIdx];
      const e = this.players[enemyIdx];
      const targets = [];

      const canTargetMinion = (m) => {
        if (m.uid === excludeMinionUid) return false;
        if (m.hp <= 0) return false;
        // 敵方潛行手下不可被指定
        if (m.owner !== playerIdx && this.hasKeyword(m, 'stealth')) return false;
        // 魔免 (精靈龍) 不可被法術或英雄技能指定
        if (isSpellOrHeroPower && this.hasKeyword(m, 'elusive')) return false;
        return true;
      };

      const allFriendlyMinions = p.board.filter(canTargetMinion);
      const allEnemyMinions = e.board.filter(canTargetMinion);
      const allMinions = allFriendlyMinions.concat(allEnemyMinions);

      switch (targetType) {
        case 'any_character':
          targets.push(this.heroRef(playerIdx), this.heroRef(enemyIdx));
          allMinions.forEach(m => targets.push(this.minionRef(m)));
          break;
        case 'enemy_character':
          targets.push(this.heroRef(enemyIdx));
          allEnemyMinions.forEach(m => targets.push(this.minionRef(m)));
          break;
        case 'friendly_character':
          targets.push(this.heroRef(playerIdx));
          allFriendlyMinions.forEach(m => targets.push(this.minionRef(m)));
          break;
        case 'any_hero':
          targets.push(this.heroRef(playerIdx), this.heroRef(enemyIdx));
          break;
        case 'any_minion':
          allMinions.forEach(m => targets.push(this.minionRef(m)));
          break;
        case 'friendly_minion':
          allFriendlyMinions.forEach(m => targets.push(this.minionRef(m)));
          break;
        case 'enemy_minion':
          allEnemyMinions.forEach(m => targets.push(this.minionRef(m)));
          break;
        case 'damaged_enemy_minion':
          allEnemyMinions.forEach(m => {
            if (m.hp < this.getMinionMaxHp(m)) targets.push(this.minionRef(m));
          });
          break;
        case 'undamaged_minion':
          allMinions.forEach(m => {
            if (m.hp >= this.getMinionMaxHp(m)) targets.push(this.minionRef(m));
          });
          break;
        case 'attack_le_3_enemy_minion':
          allEnemyMinions.forEach(m => {
            if (this.getMinionAttack(m) <= 3) targets.push(this.minionRef(m));
          });
          break;
        case 'attack_ge_5_enemy_minion':
          allEnemyMinions.forEach(m => {
            if (this.getMinionAttack(m) >= 5) targets.push(this.minionRef(m));
          });
          break;
        case 'friendly_beast':
          allFriendlyMinions.forEach(m => {
            if (m.tribe === 'beast') targets.push(this.minionRef(m));
          });
          break;
        case 'friendly_demon':
          allFriendlyMinions.forEach(m => {
            if (m.tribe === 'demon') targets.push(this.minionRef(m));
          });
          break;
        case 'friendly_mech':
          allFriendlyMinions.forEach(m => {
            if (m.tribe === 'mech') targets.push(this.minionRef(m));
          });
          break;
        case 'damaged_minion':
          allMinions.forEach(m => {
            if (m.hp < this.getMinionMaxHp(m)) targets.push(this.minionRef(m));
          });
          break;
        case 'damaged_friendly_minion':
          allFriendlyMinions.forEach(m => {
            if (m.hp < this.getMinionMaxHp(m)) targets.push(this.minionRef(m));
          });
          break;
        case 'enemy_minion_atk_le_2':
          allEnemyMinions.forEach(m => {
            if (this.getMinionAttack(m) <= 2) targets.push(this.minionRef(m));
          });
          break;
      }
      return targets;
    }

    canPlayCard(playerIdx, handUid) {
      if (this.phase !== 'playing' || this.activePlayer !== playerIdx) {
        return { ok: false, reason: '現在不是你的回合。' };
      }
      const p = this.players[playerIdx];
      const e = this.players[1 - playerIdx];
      const hc = p.hand.find(c => c.uid === handUid);
      if (!hc) return { ok: false, reason: '找不到該手牌。' };

      const def = global.CardDB.getCard(hc.cardId);
      if (!def) return { ok: false, reason: '無效的卡牌資料。' };

      const cost = this.getEffectiveCardCost(playerIdx, hc);
      if (p.mana < cost) return { ok: false, reason: '法力水晶不足！' };

      if (def.type === 'minion' && p.board.length >= MAX_BOARD) {
        return { ok: false, reason: '戰場已滿（最多 7 個手下）！' };
      }

      if (def.type === 'secret') {
        if (p.secrets.length >= MAX_SECRETS) {
          return { ok: false, reason: '秘密欄位已滿！' };
        }
        if (p.secrets.some(s => s.cardId === def.id)) {
          return { ok: false, reason: '無法同時掛載兩個相同的秘密！' };
        }
      }

      // 特殊法術前置條件檢查
      if (def.id === 'c073' || def.id === 'c081') {
        if (!p.weapon) return { ok: false, reason: '你必須先裝備一把武器！' };
      }
      if (def.id === 'c020' || def.id === 'c041') {
        if (e.board.length === 0) return { ok: false, reason: '敵方場上沒有手下！' };
      }
      if (def.id === 'c038') {
        if (e.board.length === 0) return { ok: false, reason: '敵方場上沒有手下！' };
        if (p.board.length >= MAX_BOARD) return { ok: false, reason: '戰場已滿！' };
      }

      // 抉擇法術檢查至少一個選項可施放
      if (def.effects && def.effects.chooseOne && def.type === 'spell') {
        const anyChoiceValid = def.effects.chooseOne.some(ch => {
          if (!ch.targetType || ch.targetType === 'none') return true;
          return this.getValidTargetsByType(playerIdx, ch.targetType, { isSpellOrHeroPower: true }).length > 0;
        });
        if (!anyChoiceValid) return { ok: false, reason: '場上沒有合法目標！' };
      } else if (def.type === 'spell' && def.targetType && def.targetType !== 'none') {
        const valid = this.getValidTargetsByType(playerIdx, def.targetType, { isSpellOrHeroPower: true });
        if (valid.length === 0) return { ok: false, reason: '場上沒有合法目標！' };
      }

      return { ok: true };
    }

    // 判斷打出此牌是否需要選擇目標或抉擇
    getCardPlayRequirements(playerIdx, handUid, choiceIndex) {
      const p = this.players[playerIdx];
      const hc = p.hand.find(c => c.uid === handUid);
      if (!hc) return { needsChooseOne: false, needsTarget: false, validTargets: [] };
      const def = global.CardDB.getCard(hc.cardId);
      const comboActive = p.cardsPlayedThisTurn > 0;

      if (def.effects && def.effects.chooseOne && (choiceIndex === undefined || choiceIndex === null)) {
        return {
          needsChooseOne: true,
          choices: def.effects.chooseOne.map((ch, idx) => {
            const validTargets = (ch.targetType && ch.targetType !== 'none')
              ? this.getValidTargetsByType(playerIdx, ch.targetType, { isSpellOrHeroPower: def.type === 'spell' })
              : [];
            const available = def.type !== 'spell' || !ch.targetType || ch.targetType === 'none' || validTargets.length > 0;
            return { idx, label: ch.label, desc: ch.desc, available, validTargets };
          })
        };
      }

      let tType = def.targetType || 'none';
      if (def.effects && def.effects.chooseOne && choiceIndex !== undefined && choiceIndex !== null) {
        const chosen = def.effects.chooseOne[choiceIndex];
        tType = (chosen && chosen.targetType) || 'none';
      }

      // 連擊專屬目標（例如軍情七處特工 c080 只有觸發連擊時才需指定目標）
      if (def.effects && def.effects.comboTargetOnly && !comboActive) {
        tType = 'none';
      }

      if (tType && tType !== 'none') {
        const validTargets = this.getValidTargetsByType(playerIdx, tType, {
          isSpellOrHeroPower: def.type === 'spell'
        });
        // 手下若場上無合法目標，仍可直接無目標進場！
        if (def.type === 'minion' && validTargets.length === 0) {
          return { needsChooseOne: false, needsTarget: false, validTargets: [] };
        }
        return { needsChooseOne: false, needsTarget: true, validTargets };
      }

      return { needsChooseOne: false, needsTarget: false, validTargets: [] };
    }

    // ========================================================================
    // 打出卡牌主流程
    // ========================================================================
    playCard(playerIdx, handUid, options) {
      const check = this.canPlayCard(playerIdx, handUid);
      if (!check.ok) return check;

      const opts = options || {};
      const p = this.players[playerIdx];
      const handIdx = p.hand.findIndex(c => c.uid === handUid);
      const hc = p.hand[handIdx];
      const def = global.CardDB.getCard(hc.cardId);
      const cost = this.getEffectiveCardCost(playerIdx, hc);
      const wasCombo = p.cardsPlayedThisTurn > 0;

      // 驗證選擇與目標
      const req = this.getCardPlayRequirements(playerIdx, handUid, opts.choiceIndex);
      if (req.needsChooseOne) {
        return { ok: false, reason: '請先選擇抉擇效果。' };
      }
      if (req.needsTarget) {
        if (!opts.targetRef || !req.validTargets.some(t => t.uid === opts.targetRef.uid)) {
          return { ok: false, reason: '請選擇一個合法的目標。' };
        }
      }

      // 扣除法力並從手牌移除
      p.mana -= cost;
      p.hand.splice(handIdx, 1);
      p.cardsPlayedThisTurn += 1;

      if (def.overload) {
        p.overloadNext += def.overload;
        this.triggerBoardEvent('overload_card_played', { playerIdx });
      }

      this.emit('card_played', {
        player: playerIdx,
        cardId: def.id,
        cardType: def.type,
        cost,
        targetRef: opts.targetRef || null
      });

      if (def.type === 'minion') {
        const boardIndex = typeof opts.boardIndex === 'number' ? opts.boardIndex : p.board.length;
        const minion = this.createMinionInstance(playerIdx, def);
        const clampedIdx = Math.max(0, Math.min(p.board.length, boardIndex));
        p.board.splice(clampedIdx, 0, minion);
        this.recalculateAuras();

        this.log(`${p.heroName} 打出了手下「${def.name}」。`, playerIdx);
        this.emit('summon_minion', { player: playerIdx, minionUid: minion.uid, cardId: def.id });

        // 抉擇手下效果（如利爪德魯伊變形、叢林守護者）
        if (def.effects && def.effects.chooseOne && opts.choiceIndex !== undefined) {
          const chosen = def.effects.chooseOne[opts.choiceIndex];
          if (chosen && chosen.effects) {
            this.resolveEffects(chosen.effects, {
              playerIdx,
              sourceMinion: minion,
              targetRef: opts.targetRef,
              isSpell: false
            });
          }
        } else {
          // 一般戰吼與連擊
          if (def.effects && def.effects.battlecry) {
            this.resolveEffects(def.effects.battlecry, {
              playerIdx,
              sourceMinion: minion,
              targetRef: opts.targetRef,
              isSpell: false
            });
          }
          if (wasCombo && def.effects && def.effects.combo) {
            this.resolveEffects(def.effects.combo, {
              playerIdx,
              sourceMinion: minion,
              targetRef: opts.targetRef,
              isSpell: false
            });
          }
        }

        // 觸發友方召喚與魚人進場事件
        this.triggerBoardEvent('minion_summoned_friendly', { playerIdx, summonedMinion: minion });
        if (minion.tribe === 'murloc') {
          this.triggerBoardEvent('murloc_summoned', { playerIdx, summonedMinion: minion });
        }

        // 檢查敵方「當對手打出手下時」秘密（鏡像體、狙擊、懺悔）
        if (minion.hp > 0 && !minion.mortallyWounded) {
          this.checkAndTriggerSecrets(1 - playerIdx, 'enemy_plays_minion', { playedMinion: minion });
        }
      } else if (def.type === 'weapon') {
        this.log(`${p.heroName} 裝備了武器「${def.name}」。`, playerIdx);
        this.equipWeapon(playerIdx, def);
        if (def.effects && def.effects.battlecry) {
          this.resolveEffects(def.effects.battlecry, {
            playerIdx,
            targetRef: opts.targetRef,
            isSpell: false
          });
        }
      } else if (def.type === 'secret') {
        p.spellsCastThisGame += 1;
        p.secrets.push({ uid: this.nextUid('sec'), cardId: def.id });
        this.log(`${p.heroName} 掛載了一個秘密！`, playerIdx);
        this.emit('secret_played', { player: playerIdx, classId: def.class });
        this.triggerBoardEvent('spell_cast_friendly', { playerIdx, spellDef: def });
      } else if (def.type === 'spell') {
        p.spellsCastThisGame += 1;
        this.log(`${p.heroName} 施放了法術「${def.name}」。`, playerIdx);

        // 先觸發「每當你施放一個法術」（法力龍鰻、紫羅蘭教師）
        this.triggerBoardEvent('spell_cast_friendly', { playerIdx, spellDef: def });

        // 檢查敵方是否有「法術反制」(Counterspell) 秘密！
        const countered = this.checkAndTriggerSecrets(1 - playerIdx, 'enemy_casts_spell', {});
        if (countered && countered.counteredSpell) {
          this.log(`「${def.name}」遭到法術反制，效果無效！`, 1 - playerIdx);
          p.graveyard.push(def.id);
          this.recalculateAuras();
          this.processDeaths();
          return { ok: true, countered: true };
        }

        let effectsToRun = (def.effects && def.effects.spell) || [];
        if (def.effects && def.effects.chooseOne && opts.choiceIndex !== undefined) {
          const chosen = def.effects.chooseOne[opts.choiceIndex];
          effectsToRun = (chosen && chosen.effects) || [];
        } else if (wasCombo && def.effects && def.effects.combo) {
          if (def.effects.comboMode === 'replace') {
            effectsToRun = def.effects.combo;
          } else {
            effectsToRun = effectsToRun.concat(def.effects.combo);
          }
        }

        this.resolveEffects(effectsToRun, {
          playerIdx,
          targetRef: opts.targetRef,
          isSpell: true
        });
        p.graveyard.push(def.id);
      }

      this.recalculateAuras();
      this.processDeaths();
      return { ok: true };
    }

    // ========================================================================
    // 英雄技能 (Hero Power)
    // ========================================================================
    canUseHeroPower(playerIdx) {
      if (this.phase !== 'playing' || this.activePlayer !== playerIdx) {
        return { ok: false, reason: '現在不是你的回合。' };
      }
      const p = this.players[playerIdx];
      const hpDef = global.CardDB.HERO_CLASSES[p.classId].heroPower;
      if (p.heroPowerUsed) return { ok: false, reason: '本回合已使用過英雄技能。' };
      if (p.mana < hpDef.cost) return { ok: false, reason: '法力水晶不足！' };

      if (p.classId === 'paladin' && p.board.length >= MAX_BOARD) {
        return { ok: false, reason: '戰場已滿！' };
      }
      if (p.classId === 'shaman') {
        if (p.board.length >= MAX_BOARD) return { ok: false, reason: '戰場已滿！' };
        const basicIds = ['t_totem_heal', 't_totem_searing', 't_totem_stoneclaw', 't_totem_wrath'];
        const remaining = basicIds.filter(tid => !p.board.some(m => m.cardId === tid));
        if (remaining.length === 0) return { ok: false, reason: '場上已擁有全部四種基礎圖騰！' };
      }
      if (hpDef.targetType && hpDef.targetType !== 'none') {
        const valid = this.getValidTargetsByType(playerIdx, hpDef.targetType, { isSpellOrHeroPower: true });
        if (valid.length === 0) return { ok: false, reason: '沒有合法的目標！' };
      }
      return { ok: true };
    }

    useHeroPower(playerIdx, targetRef) {
      const check = this.canUseHeroPower(playerIdx);
      if (!check.ok) return check;
      const p = this.players[playerIdx];
      const hpDef = global.CardDB.HERO_CLASSES[p.classId].heroPower;

      if (hpDef.targetType && hpDef.targetType !== 'none') {
        const valid = this.getValidTargetsByType(playerIdx, hpDef.targetType, { isSpellOrHeroPower: true });
        if (!targetRef || !valid.some(t => t.uid === targetRef.uid)) {
          return { ok: false, reason: '請選擇合法目標。' };
        }
      }

      p.mana -= hpDef.cost;
      p.heroPowerUsed = true;
      this.log(`${p.heroName} 使用了英雄技能「${hpDef.name}」。`, playerIdx);
      this.emit('hero_power', { player: playerIdx, targetRef: targetRef || null });

      this.resolveEffects(hpDef.effects, {
        playerIdx,
        targetRef,
        isSpell: false
      });

      this.recalculateAuras();
      this.processDeaths();
      return { ok: true };
    }

    // ========================================================================
    // 戰鬥攻擊系統 (Minion & Hero Combat)
    // ========================================================================
    canAttackerSwing(attackerRef) {
      if (this.phase !== 'playing' || !attackerRef) return { ok: false, reason: '無法攻擊。' };
      if (attackerRef.player !== this.activePlayer) return { ok: false, reason: '不是你的回合。' };

      const p = this.players[attackerRef.player];
      if (attackerRef.kind === 'hero') {
        if (p.frozen) return { ok: false, reason: '英雄已被冰凍！' };
        const atk = this.getHeroAttack(attackerRef.player);
        if (atk <= 0) return { ok: false, reason: '英雄沒有攻擊力。' };
        const maxAtk = this.getHeroMaxAttacks(attackerRef.player);
        if (p.heroAttacksThisTurn >= maxAtk) return { ok: false, reason: '本回合已攻擊過了。' };
        return { ok: true };
      }

      const m = this.findMinion(attackerRef.uid);
      if (!m || m.owner !== this.activePlayer) return { ok: false, reason: '找不到該手下。' };
      if (!m.silenced && m.effects && m.effects.cantAttack) {
        return { ok: false, reason: '這個手下無法主動攻擊！' };
      }
      if (m.frozen) return { ok: false, reason: '這個手下已被冰凍！' };
      if (this.getMinionAttack(m) <= 0) return { ok: false, reason: '沒有攻擊力的手下無法攻擊。' };

      const hasCharge = this.hasKeyword(m, 'charge');
      const hasRush = this.hasKeyword(m, 'rush');
      if (m.summonedThisTurn && !hasCharge && !hasRush) {
        return { ok: false, reason: '剛進場的手下需要準備一回合才能攻擊（召喚失調）！' };
      }

      const maxAtk = this.hasKeyword(m, 'windfury') ? 2 : 1;
      if (m.attacksThisTurn >= maxAtk) {
        return { ok: false, reason: '這個手下本回合已經攻擊過了！' };
      }
      return { ok: true };
    }

    getValidAttackTargets(attackerRef) {
      const swing = this.canAttackerSwing(attackerRef);
      if (!swing.ok) return [];

      const enemyIdx = 1 - attackerRef.player;
      const e = this.players[enemyIdx];
      let rushMinionOnly = false;

      if (attackerRef.kind === 'minion') {
        const m = this.findMinion(attackerRef.uid);
        if (m && m.summonedThisTurn && this.hasKeyword(m, 'rush') && !this.hasKeyword(m, 'charge')) {
          rushMinionOnly = true;
        }
      }

      // 有效嘲諷：具有 taunt 且「未處於潛行」
      const activeTaunts = e.board.filter(m => m.hp > 0 && this.hasKeyword(m, 'taunt') && !this.hasKeyword(m, 'stealth'));
      if (activeTaunts.length > 0) {
        return activeTaunts.map(m => this.minionRef(m));
      }

      const targets = [];
      if (!rushMinionOnly) {
        targets.push(this.heroRef(enemyIdx));
      }
      e.board.forEach(m => {
        if (m.hp > 0 && !this.hasKeyword(m, 'stealth')) {
          targets.push(this.minionRef(m));
        }
      });
      return targets;
    }

    performAttack(attackerRef, defenderRef) {
      const valid = this.getValidAttackTargets(attackerRef);
      if (!defenderRef || !valid.some(t => t.uid === defenderRef.uid)) {
        return { ok: false, reason: '必須先攻擊具有嘲諷的敵人，或選擇合法的攻擊目標！' };
      }

      const atkPlayerIdx = attackerRef.player;
      const defPlayerIdx = 1 - atkPlayerIdx;
      const atkPlayer = this.players[atkPlayerIdx];

      // 標記消耗攻擊次數並解除潛行
      let attackerMinion = null;
      if (attackerRef.kind === 'hero') {
        atkPlayer.heroAttacksThisTurn += 1;
      } else {
        attackerMinion = this.findMinion(attackerRef.uid);
        attackerMinion.attacksThisTurn += 1;
        if (this.hasKeyword(attackerMinion, 'stealth')) {
          attackerMinion.keywords = attackerMinion.keywords.filter(k => k !== 'stealth');
        }
      }

      // 1. 攻擊前觸發防守方秘密！
      let currentDefenderRef = defenderRef;
      const secretCtx = { attackerRef, defenderRef: currentDefenderRef };

      if (currentDefenderRef.kind === 'hero') {
        this.checkAndTriggerSecrets(defPlayerIdx, 'enemy_attacks_hero', secretCtx);
      } else {
        this.checkAndTriggerSecrets(defPlayerIdx, 'friendly_minion_attacked', secretCtx);
      }
      if (attackerRef.kind === 'minion' && this.findMinion(attackerRef.uid)) {
        this.checkAndTriggerSecrets(defPlayerIdx, 'enemy_minion_attacks', secretCtx);
      }
      if (this.isRefAlive(attackerRef)) {
        const redirectRes = this.checkAndTriggerSecrets(defPlayerIdx, 'enemy_attacks_any', secretCtx);
        if (redirectRes && redirectRes.newDefenderRef) {
          currentDefenderRef = redirectRes.newDefenderRef;
        }
      }

      this.processDeaths();
      if (this.phase === 'gameover') return { ok: true };

      // 若攻擊者已死亡或被冰凍陷阱移回手牌，中止傷害交換
      if (!this.isRefAlive(attackerRef) || !this.isRefAlive(currentDefenderRef)) {
        return { ok: true };
      }

      // 2. 英雄武器攻擊前特效（例如真銀聖劍回 2 血）
      if (attackerRef.kind === 'hero' && atkPlayer.weapon && atkPlayer.weapon.effects && atkPlayer.weapon.effects.onHeroAttack) {
        this.resolveEffects(atkPlayer.weapon.effects.onHeroAttack, {
          playerIdx: atkPlayerIdx,
          isSpell: false
        });
      }

      const atkName = attackerRef.kind === 'hero' ? atkPlayer.heroName : attackerMinion.name;
      const defResolved = this.resolveTargetRef(currentDefenderRef);
      const defName = defResolved.kind === 'hero' ? defResolved.obj.heroName : defResolved.obj.name;
      this.log(`${atkName} 攻擊了 ${defName}！`, atkPlayerIdx);
      this.emit('attack', { attackerRef, defenderRef: currentDefenderRef });

      // 3. 同時結算戰鬥傷害
      const atkDmg = attackerRef.kind === 'hero' ? this.getHeroAttack(atkPlayerIdx) : this.getMinionAttack(attackerMinion);
      const defDmg = defResolved.kind === 'minion' ? this.getMinionAttack(defResolved.obj) : 0;

      const atkSourceOpts = attackerMinion ? {
        sourceMinion: attackerMinion,
        poisonous: this.hasKeyword(attackerMinion, 'poisonous'),
        lifesteal: this.hasKeyword(attackerMinion, 'lifesteal'),
        freezeOnDamage: !attackerMinion.silenced && attackerMinion.effects && attackerMinion.effects.freezeOnDamage,
        ownerIdx: atkPlayerIdx
      } : { ownerIdx: atkPlayerIdx };

      if (currentDefenderRef.kind === 'hero') {
        this.dealDamageToHero(currentDefenderRef.player, atkDmg, atkSourceOpts);
      } else {
        this.dealDamageToMinion(defResolved.obj, atkDmg, atkSourceOpts);
      }

      // 若目標為手下，進行反擊傷害（英雄被攻擊不會造成反傷）
      if (defResolved.kind === 'minion' && defDmg > 0) {
        const defMinion = defResolved.obj;
        const defSourceOpts = {
          sourceMinion: defMinion,
          poisonous: this.hasKeyword(defMinion, 'poisonous'),
          lifesteal: this.hasKeyword(defMinion, 'lifesteal'),
          freezeOnDamage: !defMinion.silenced && defMinion.effects && defMinion.effects.freezeOnDamage,
          ownerIdx: defMinion.owner
        };
        if (attackerRef.kind === 'hero') {
          this.dealDamageToHero(atkPlayerIdx, defDmg, defSourceOpts);
        } else {
          this.dealDamageToMinion(attackerMinion, defDmg, defSourceOpts);
        }
      }

      // 4. 消耗英雄武器耐久度
      if (attackerRef.kind === 'hero' && atkPlayer.weapon) {
        atkPlayer.weapon.durability -= 1;
        if (atkPlayer.weapon.durability <= 0) {
          this.destroyWeapon(atkPlayerIdx);
        }
      }

      this.recalculateAuras();
      this.processDeaths();
      return { ok: true };
    }

    isRefAlive(ref) {
      if (!ref) return false;
      if (ref.kind === 'hero') return this.players[ref.player].hp > 0;
      const m = this.findMinion(ref.uid);
      return !!(m && m.hp > 0 && !m.mortallyWounded);
    }

    // ========================================================================
    // 效果指令直譯器 (Effect DSL Interpreter — 支援全部 34 種運算子)
    // ========================================================================
    resolveEffects(effectList, ctx) {
      if (!Array.isArray(effectList)) return;
      const playerIdx = ctx.playerIdx;
      const enemyIdx = 1 - playerIdx;
      const p = this.players[playerIdx];
      const e = this.players[enemyIdx];
      const spellBonus = ctx.isSpell ? this.getSpellDamage(playerIdx) : 0;

      for (const eff of effectList) {
        if (this.phase === 'gameover') return;

        switch (eff.op) {
          case 'damage': {
            let amt = 0;
            if (eff.amount === 'hero_armor') {
              amt = p.armor + spellBonus;
            } else if (eff.amount === 'weapon_attack') {
              amt = (p.weapon ? p.weapon.atk : 0) + spellBonus;
            } else {
              amt = (eff.amount || 0) + spellBonus;
            }
            const targets = this.collectEffectTargets(eff.target, ctx);
            for (const t of targets) {
              if (t.kind === 'hero') {
                this.dealDamageToHero(t.player, amt, { ownerIdx: playerIdx, lifesteal: !!eff.lifesteal });
              } else if (t.kind === 'minion') {
                this.dealDamageToMinion(t.obj, amt, { ownerIdx: playerIdx, lifesteal: !!eff.lifesteal });
              }
            }
            break;
          }

          case 'missiles': {
            const count = (eff.count || 1) + spellBonus;
            for (let i = 0; i < count; i++) {
              const pool = this.collectEffectTargets(eff.target, ctx).filter(t =>
                t.kind === 'hero' ? this.players[t.player].hp > 0 : (t.obj.hp > 0 && !t.obj.mortallyWounded)
              );
              if (pool.length === 0) break;
              const pick = pool[Math.floor(this.nextRandom() * pool.length)];
              this.emit('missile', { player: playerIdx, targetRef: pick.kind === 'hero' ? this.heroRef(pick.player) : this.minionRef(pick.obj) });
              if (pick.kind === 'hero') {
                this.dealDamageToHero(pick.player, 1, { ownerIdx: playerIdx });
              } else {
                this.dealDamageToMinion(pick.obj, 1, { ownerIdx: playerIdx });
              }
            }
            break;
          }

          case 'multi_target_damage': {
            const amt = (eff.amount || 1) + spellBonus;
            const pool = this.shuffleArray(e.board.filter(m => m.hp > 0 && !m.mortallyWounded));
            const picked = pool.slice(0, eff.count || 2);
            for (const m of picked) {
              this.dealDamageToMinion(m, amt, { ownerIdx: playerIdx });
            }
            break;
          }

          case 'swipe': {
            const primary = (eff.primary || 4) + spellBonus;
            const secondary = (eff.secondary || 1) + spellBonus;
            const main = this.resolveTargetRef(ctx.targetRef);
            if (main) {
              if (main.kind === 'hero') {
                this.dealDamageToHero(main.player, primary, { ownerIdx: playerIdx });
                for (const m of e.board.slice()) {
                  this.dealDamageToMinion(m, secondary, { ownerIdx: playerIdx });
                }
              } else {
                this.dealDamageToMinion(main.obj, primary, { ownerIdx: playerIdx });
                this.dealDamageToHero(enemyIdx, secondary, { ownerIdx: playerIdx });
                for (const m of e.board.slice()) {
                  if (m.uid !== main.obj.uid) {
                    this.dealDamageToMinion(m, secondary, { ownerIdx: playerIdx });
                  }
                }
              }
            }
            break;
          }

          case 'mortal_coil': {
            const amt = (eff.amount || 1) + spellBonus;
            const main = this.resolveTargetRef(ctx.targetRef);
            if (main && main.kind === 'minion') {
              this.dealDamageToMinion(main.obj, amt, { ownerIdx: playerIdx });
              if (main.obj.hp <= 0 || main.obj.mortallyWounded) {
                this.drawCard(playerIdx);
              }
            }
            break;
          }

          case 'demonfire': {
            const main = this.resolveTargetRef(ctx.targetRef);
            if (main && main.kind === 'minion') {
              if (main.obj.owner === playerIdx && main.obj.tribe === 'demon') {
                this.buffMinion(main.obj, eff.atk || 2, eff.hp || 2, [], false);
              } else {
                this.dealDamageToMinion(main.obj, (eff.dmg || 2) + spellBonus, { ownerIdx: playerIdx });
              }
            }
            break;
          }

          case 'heal': {
            const targets = this.collectEffectTargets(eff.target, ctx);
            for (const t of targets) {
              if (t.kind === 'hero') {
                this.healHero(t.player, eff.amount || 0);
              } else if (t.kind === 'minion') {
                this.healMinion(t.obj, eff.amount || 0);
              }
            }
            break;
          }

          case 'buff': {
            if (eff.target === 'friendly_hero_temp') {
              p.tempAtk += (eff.atk || 0);
              this.emit('buff_hero', { player: playerIdx, atk: eff.atk || 0 });
            } else if (eff.target === 'friendly_weapon') {
              if (p.weapon) {
                p.weapon.atk += (eff.atk || 0);
                p.weapon.durability += (eff.hp || 0);
                p.weapon.maxDurability += (eff.hp || 0);
                this.emit('buff_weapon', { player: playerIdx });
              }
            } else {
              const targets = this.collectEffectTargets(eff.target, ctx);
              for (const t of targets) {
                if (t.kind === 'minion') {
                  this.buffMinion(t.obj, eff.atk || 0, eff.hp || 0, eff.keywords || [], !!eff.temp);
                } else if (t.kind === 'hero') {
                  this.players[t.player].tempAtk += (eff.atk || 0);
                }
              }
            }
            break;
          }

          case 'set_stats': {
            const targets = this.collectEffectTargets(eff.target, ctx);
            for (const t of targets) {
              if (t.kind === 'minion') {
                const m = t.obj;
                if (typeof eff.atk === 'number') {
                  m.baseAtk = eff.atk;
                  m.buffAtk = 0;
                  m.tempAtk = 0;
                }
                if (typeof eff.hp === 'number') {
                  m.baseHp = eff.hp;
                  m.maxHp = eff.hp;
                  m.hp = eff.hp + (m.auraHp || 0);
                }
                this.emit('stat_change', { minionUid: m.uid });
              }
            }
            break;
          }

          case 'set_hero_hp': {
            const main = this.resolveTargetRef(ctx.targetRef);
            if (main && main.kind === 'hero') {
              const hpTarget = this.players[main.player];
              hpTarget.hp = eff.hp || 15;
              if (hpTarget.maxHp < hpTarget.hp) hpTarget.maxHp = hpTarget.hp;
              this.emit('hero_hp_set', { player: main.player, hp: hpTarget.hp });
            }
            break;
          }

          case 'double_health': {
            const main = this.resolveTargetRef(ctx.targetRef);
            if (main && main.kind === 'minion') {
              const m = main.obj;
              const currentTotal = m.hp;
              m.maxHp += currentTotal;
              m.hp += currentTotal;
              this.emit('buff_minion', { minionUid: m.uid });
            }
            break;
          }

          case 'inner_fire': {
            const main = this.resolveTargetRef(ctx.targetRef);
            if (main && main.kind === 'minion') {
              const m = main.obj;
              m.baseAtk = m.hp;
              m.buffAtk = 0;
              m.tempAtk = 0;
              m.auraAtk = 0;
              this.recalculateAuras();
              this.emit('buff_minion', { minionUid: m.uid });
            }
            break;
          }

          case 'scale_self': {
            const m = ctx.sourceMinion;
            if (m) {
              let factor = 0;
              if (eff.mode === 'hand_size') {
                factor = p.hand.length;
              } else if (eff.mode === 'other_friendly_minions') {
                factor = p.board.filter(x => x.uid !== m.uid && x.hp > 0).length;
              }
              if (factor > 0) {
                this.buffMinion(m, factor * (eff.atkPer || 0), factor * (eff.hpPer || 0), [], false);
              }
            }
            break;
          }

          case 'summon': {
            const sideIdx = eff.side === 'enemy' ? enemyIdx : playerIdx;
            const count = eff.count || 1;
            for (let i = 0; i < count; i++) {
              this.summonMinionById(sideIdx, eff.cardId);
            }
            break;
          }

          case 'summon_random': {
            const pool = eff.pool || [];
            if (pool.length > 0) {
              const pick = pool[Math.floor(this.nextRandom() * pool.length)];
              this.summonMinionById(playerIdx, pick);
            }
            break;
          }

          case 'summon_basic_totem': {
            const basicIds = ['t_totem_heal', 't_totem_searing', 't_totem_stoneclaw', 't_totem_wrath'];
            const available = basicIds.filter(tid => !p.board.some(m => m.cardId === tid));
            if (available.length > 0 && p.board.length < MAX_BOARD) {
              const pick = available[Math.floor(this.nextRandom() * available.length)];
              this.summonMinionById(playerIdx, pick);
            }
            break;
          }

          case 'summon_per_enemy_minion': {
            const count = e.board.length;
            for (let i = 0; i < count; i++) {
              if (p.board.length >= MAX_BOARD) break;
              this.summonMinionById(playerIdx, eff.cardId);
            }
            break;
          }

          case 'summon_custom': {
            const count = eff.count || 1;
            for (let i = 0; i < count; i++) {
              if (p.board.length >= MAX_BOARD) break;
              const customDef = {
                id: 't_custom_' + eff.name,
                name: eff.name,
                cost: eff.atk || 2,
                class: 'neutral',
                type: 'minion',
                tribe: eff.tribe || null,
                attack: eff.atk || 1,
                health: eff.hp || 1,
                keywords: eff.keywords || [],
                text: '',
                artTheme: eff.artTheme || 'beast'
              };
              const m = this.createMinionInstance(playerIdx, customDef);
              p.board.push(m);
              this.emit('summon_minion', { player: playerIdx, minionUid: m.uid, cardId: m.cardId });
              this.triggerBoardEvent('minion_summoned_friendly', { playerIdx, summonedMinion: m });
            }
            break;
          }

          case 'transform': {
            const main = this.resolveTargetRef(ctx.targetRef);
            if (main && main.kind === 'minion') {
              this.transformMinion(main.obj, eff.cardId);
            }
            break;
          }

          case 'transform_self': {
            if (ctx.sourceMinion) {
              this.transformMinion(ctx.sourceMinion, eff.cardId);
            }
            break;
          }

          case 'destroy': {
            if (eff.target === 'enemy_weapon') {
              if (e.weapon) this.destroyWeapon(enemyIdx);
            } else if (eff.target === 'friendly_weapon') {
              if (p.weapon) this.destroyWeapon(playerIdx);
            } else {
              const targets = this.collectEffectTargets(eff.target, ctx);
              for (const t of targets) {
                if (t.kind === 'minion') {
                  t.obj.mortallyWounded = true;
                }
              }
            }
            break;
          }

          case 'return_to_hand': {
            const targets = this.collectEffectTargets(eff.target, ctx);
            for (const t of targets) {
              if (t.kind === 'minion') {
                this.bounceMinionToHand(t.obj, eff.costDelta || 0);
              }
            }
            break;
          }

          case 'mind_control': {
            const targets = this.collectEffectTargets(eff.target, ctx);
            for (const t of targets) {
              if (t.kind === 'minion' && t.obj.owner !== playerIdx) {
                const m = t.obj;
                const oldOwner = this.players[m.owner];
                const newOwner = this.players[playerIdx];
                const idxOnOld = oldOwner.board.findIndex(x => x.uid === m.uid);
                if (idxOnOld >= 0) oldOwner.board.splice(idxOnOld, 1);
                if (newOwner.board.length < MAX_BOARD) {
                  m.owner = playerIdx;
                  m.summonedThisTurn = true;
                  m.attacksThisTurn = 0;
                  newOwner.board.push(m);
                  this.log(`${newOwner.heroName} 控制了「${m.name}」！`, playerIdx);
                  this.emit('mind_control', { minionUid: m.uid, newOwner: playerIdx });
                } else {
                  m.mortallyWounded = true;
                }
              }
            }
            break;
          }

          case 'silence': {
            const targets = this.collectEffectTargets(eff.target, ctx);
            for (const t of targets) {
              if (t.kind === 'minion') {
                this.silenceMinion(t.obj);
              }
            }
            break;
          }

          case 'freeze': {
            const targets = this.collectEffectTargets(eff.target, ctx);
            for (const t of targets) {
              if (t.kind === 'hero') {
                this.players[t.player].frozen = true;
                this.emit('freeze', { targetRef: this.heroRef(t.player) });
              } else if (t.kind === 'minion') {
                t.obj.frozen = true;
                this.emit('freeze', { targetRef: this.minionRef(t.obj) });
              }
            }
            break;
          }

          case 'draw': {
            const n = eff.count || 1;
            for (let i = 0; i < n; i++) this.drawCard(playerIdx);
            break;
          }

          case 'discard_random': {
            const n = eff.count || 1;
            for (let i = 0; i < n; i++) {
              if (p.hand.length === 0) break;
              const rIdx = Math.floor(this.nextRandom() * p.hand.length);
              const removed = p.hand.splice(rIdx, 1)[0];
              const rDef = global.CardDB.getCard(removed.cardId);
              p.graveyard.push(removed.cardId);
              this.log(`${p.heroName} 棄掉了「${rDef ? rDef.name : removed.cardId}」。`, playerIdx);
              this.emit('discard', { player: playerIdx, cardId: removed.cardId });
            }
            break;
          }

          case 'copy_enemy_cards': {
            const pool = eff.source === 'hand' ? e.hand : e.deck;
            if (pool.length > 0) {
              const picks = this.shuffleArray(pool).slice(0, eff.count || 1);
              picks.forEach(item => this.addCardToHand(playerIdx, item.cardId, 0));
            }
            break;
          }

          case 'gain_mana': {
            const amt = eff.amount || 1;
            if (eff.mode === 'temp') {
              p.mana = Math.min(MAX_MANA, p.mana + amt);
            } else if (eff.mode === 'empty_crystal') {
              if (p.maxMana >= MAX_MANA) {
                this.addCardToHand(playerIdx, 't_excess_mana', 0);
              } else {
                p.maxMana = Math.min(MAX_MANA, p.maxMana + amt);
              }
            } else if (eff.mode === 'full_crystal') {
              p.maxMana = Math.min(MAX_MANA, p.maxMana + amt);
              p.mana = Math.min(MAX_MANA, p.mana + amt);
            }
            this.emit('mana_gain', { player: playerIdx, mana: p.mana, maxMana: p.maxMana });
            break;
          }

          case 'gain_armor': {
            p.armor += (eff.amount || 0);
            this.emit('armor_gain', { player: playerIdx, amount: eff.amount || 0, total: p.armor });
            break;
          }

          case 'equip_weapon': {
            const wDef = global.CardDB.getCard(eff.cardId);
            if (wDef) this.equipWeapon(playerIdx, wDef);
            break;
          }

          case 'conditional': {
            let passed = false;
            if (eff.cond === 'has_beast') {
              passed = p.board.some(m => m.hp > 0 && m.tribe === 'beast');
            } else if (eff.cond === 'has_mech') {
              passed = p.board.some(m => m.hp > 0 && m.tribe === 'mech');
            } else if (eff.cond === 'has_demon') {
              passed = p.board.some(m => m.hp > 0 && m.tribe === 'demon');
            } else if (eff.cond === 'has_totem') {
              passed = p.board.some(m => m.hp > 0 && m.tribe === 'totem');
            } else if (eff.cond === 'has_pirate') {
              passed = p.board.some(m => m.hp > 0 && m.tribe === 'pirate');
            } else if (eff.cond === 'holding_dragon') {
              passed = p.hand.some(hc => {
                const d = global.CardDB.getCard(hc.cardId);
                return d && d.tribe === 'dragon';
              });
            } else if (eff.cond === 'hero_hp_le_15') {
              passed = p.hp <= 15;
            } else if (eff.cond === 'has_weapon') {
              passed = !!p.weapon;
            } else if (eff.cond === 'enemy_minions_ge_4') {
              passed = e.board.filter(m => m.hp > 0).length >= 4;
            }
            const branch = passed ? eff.then : eff.else;
            if (branch) this.resolveEffects(branch, ctx);
            break;
          }

          case 'brawl': {
            const allAlive = p.board.filter(m => m.hp > 0 && !m.mortallyWounded)
              .concat(e.board.filter(m => m.hp > 0 && !m.mortallyWounded));
            if (allAlive.length >= 2) {
              const winner = allAlive[Math.floor(this.nextRandom() * allAlive.length)];
              allAlive.forEach(m => {
                if (m.uid !== winner.uid) m.mortallyWounded = true;
              });
            }
            break;
          }

          case 'shadowflame': {
            const main = this.resolveTargetRef(ctx.targetRef);
            if (main && main.kind === 'minion' && main.obj.owner === playerIdx) {
              const power = this.getMinionAttack(main.obj) + spellBonus;
              main.obj.mortallyWounded = true;
              for (const em of e.board.slice()) {
                this.dealDamageToMinion(em, power, { ownerIdx: playerIdx });
              }
            }
            break;
          }

          case 'lightbomb': {
            const allM = p.board.slice().concat(e.board.slice());
            for (const m of allM) {
              if (m.hp > 0 && !m.mortallyWounded) {
                const dmg = this.getMinionAttack(m) + spellBonus;
                this.dealDamageToMinion(m, dmg, { ownerIdx: playerIdx });
              }
            }
            break;
          }

          case 'swap_atk_hp': {
            const main = this.resolveTargetRef(ctx.targetRef);
            if (main && main.kind === 'minion') {
              const m = main.obj;
              const curAtk = this.getMinionAttack(m);
              const curHp = m.hp;
              m.baseAtk = curHp;
              m.buffAtk = 0;
              m.tempAtk = 0;
              m.baseHp = curAtk;
              m.maxHp = curAtk;
              m.hp = curAtk;
              if (m.hp <= 0) m.mortallyWounded = true;
              this.emit('stat_change', { minionUid: m.uid });
            }
            break;
          }

          case 'faceless_copy': {
            const main = this.resolveTargetRef(ctx.targetRef);
            if (ctx.sourceMinion && main && main.kind === 'minion' && main.obj.uid !== ctx.sourceMinion.uid) {
              const src = main.obj;
              const dst = ctx.sourceMinion;
              dst.cardId = src.cardId;
              dst.name = src.name;
              dst.tribe = src.tribe;
              dst.artTheme = src.artTheme;
              dst.baseAtk = src.baseAtk;
              dst.buffAtk = src.buffAtk;
              dst.tempAtk = src.tempAtk;
              dst.baseHp = src.baseHp;
              dst.maxHp = src.maxHp;
              dst.hp = src.hp;
              dst.keywords = src.keywords.slice();
              dst.spellDamage = src.spellDamage;
              dst.text = src.text;
              dst.effects = cloneEffects(src.effects);
              dst.silenced = src.silenced;
              dst.frozen = src.frozen;
              this.emit('transform', { oldUid: dst.uid, newMinionUid: dst.uid, cardId: dst.cardId });
            }
            break;
          }

          case 'copy_minion': {
            const targetList = this.collectEffectTargets(eff.target || 'selected', ctx);
            for (const t of targetList) {
              if (t.kind === 'minion' && p.board.length < MAX_BOARD) {
                const src = t.obj;
                const def = global.CardDB.getCard(src.cardId) || src;
                const copy = this.createMinionInstance(playerIdx, def);
                copy.baseAtk = src.baseAtk;
                copy.buffAtk = src.buffAtk;
                copy.maxHp = src.maxHp;
                copy.hp = src.hp;
                copy.keywords = src.keywords.slice();
                copy.spellDamage = src.spellDamage;
                copy.effects = cloneEffects(src.effects);
                copy.silenced = src.silenced;
                p.board.push(copy);
                this.emit('summon_minion', { player: playerIdx, minionUid: copy.uid, cardId: copy.cardId });
              }
            }
            break;
          }

          case 'resurrect_friendly': {
            const count = eff.count || 1;
            for (let i = 0; i < count; i++) {
              if (p.board.length >= MAX_BOARD || p.deadFriendlyMinionIds.length === 0) break;
              const pickId = p.deadFriendlyMinionIds[Math.floor(this.nextRandom() * p.deadFriendlyMinionIds.length)];
              this.summonMinionById(playerIdx, pickId);
            }
            break;
          }

          case 'reduce_hand_cost': {
            const delta = typeof eff.delta === 'number' ? eff.delta : -1;
            const filterType = eff.cardType || 'all';
            p.hand.forEach(hc => {
              const d = global.CardDB.getCard(hc.cardId);
              if (d && (filterType === 'all' || d.type === filterType)) {
                hc.costMod = (hc.costMod || 0) + delta;
              }
            });
            break;
          }

          case 'add_card': {
            const count = eff.count || 1;
            for (let i = 0; i < count; i++) {
              this.addCardToHand(playerIdx, eff.cardId, eff.costMod || 0);
            }
            break;
          }

          case 'add_random_card': {
            const count = eff.count || 1;
            const allCol = global.CardDB.COLLECTIBLE_CARDS;
            let candidates = [];
            if (eff.pool === 'mage_spell') {
              candidates = allCol.filter(c => c.class === 'mage' && c.type === 'spell');
            } else if (eff.pool === 'enemy_class_card') {
              candidates = allCol.filter(c => c.class === e.classId);
            } else if (eff.pool === 'enemy_class_spell') {
              candidates = allCol.filter(c => c.class === e.classId && c.type === 'spell');
            } else if (eff.pool === 'beast' || eff.pool === 'demon' || eff.pool === 'mech' || eff.pool === 'dragon' || eff.pool === 'murloc' || eff.pool === 'pirate') {
              candidates = allCol.filter(c => c.tribe === eff.pool);
            } else if (eff.pool === 'legendary') {
              candidates = allCol.filter(c => c.rarity === 'legendary');
            } else if (eff.pool === 'dream_card') {
              candidates = global.CardDB.TOKEN_CARDS.filter(c => c.id.startsWith('t_dream_'));
            } else {
              candidates = allCol;
            }
            if (candidates.length > 0) {
              for (let i = 0; i < count; i++) {
                const pick = candidates[Math.floor(this.nextRandom() * candidates.length)];
                this.addCardToHand(playerIdx, pick.id, eff.costMod || 0);
              }
            }
            break;
          }

          case 'edwin_scale': {
            if (ctx.sourceMinion) {
              const prior = Math.max(0, p.cardsPlayedThisTurn - 1);
              if (prior > 0) {
                this.buffMinion(ctx.sourceMinion, prior * 2, prior * 2, [], false);
              }
            }
            break;
          }

          case 'blood_knight': {
            if (ctx.sourceMinion) {
              let shields = 0;
              const both = p.board.concat(e.board);
              both.forEach(m => {
                if (m.uid !== ctx.sourceMinion.uid && this.hasKeyword(m, 'divineShield')) {
                  m.keywords = m.keywords.filter(k => k !== 'divineShield');
                  this.emit('shield_break', { targetRef: this.minionRef(m) });
                  shields += 1;
                }
              });
              if (shields > 0) {
                this.buffMinion(ctx.sourceMinion, shields * 3, shields * 3, [], false);
              }
            }
            break;
          }

          case 'harrison': {
            if (e.weapon) {
              const cardsToDraw = e.weapon.durability;
              this.destroyWeapon(enemyIdx);
              for (let i = 0; i < cardsToDraw; i++) this.drawCard(playerIdx);
            }
            break;
          }

          case 'discard_all': {
            while (p.hand.length > 0) {
              const rem = p.hand.pop();
              p.graveyard.push(rem.cardId);
              this.emit('discard', { player: playerIdx, cardId: rem.cardId });
            }
            break;
          }

          case 'unlock_overload': {
            if (p.overloadCurrent > 0) {
              p.mana = Math.min(MAX_MANA, p.mana + p.overloadCurrent);
              p.overloadCurrent = 0;
            }
            p.overloadNext = 0;
            break;
          }

          case 'grant_resummon_dr': {
            const main = this.resolveTargetRef(ctx.targetRef);
            if (main && main.kind === 'minion') {
              const m = main.obj;
              if (!m.effects) m.effects = {};
              if (!Array.isArray(m.effects.deathrattle)) m.effects.deathrattle = [];
              m.effects.deathrattle.push({ op: 'summon', cardId: m.cardId, count: 1 });
              this.emit('buff_minion', { minionUid: m.uid, atk: 0, hp: 0 });
            }
            break;
          }

          case 'random_range_damage': {
            const minV = eff.min || 1;
            const maxV = eff.max || 4;
            const targets = this.collectEffectTargets(eff.target, ctx);
            for (const t of targets) {
              const roll = minV + Math.floor(this.nextRandom() * (maxV - minV + 1));
              const dmg = roll + spellBonus;
              if (t.kind === 'hero') {
                this.dealDamageToHero(t.player, dmg, { ownerIdx: playerIdx });
              } else if (t.kind === 'minion') {
                this.dealDamageToMinion(t.obj, dmg, { ownerIdx: playerIdx });
              }
            }
            break;
          }

          case 'equalize_all_atk_1': {
            e.board.forEach(m => {
              if (m.hp > 0) {
                m.baseAtk = 1;
                m.buffAtk = 0;
                m.tempAtk = 0;
              }
            });
            break;
          }
        }
      }
      this.recalculateAuras();
    }

    collectEffectTargets(targetSpec, ctx) {
      const playerIdx = ctx.playerIdx;
      const enemyIdx = 1 - playerIdx;
      const p = this.players[playerIdx];
      const e = this.players[enemyIdx];
      const res = [];

      switch (targetSpec) {
        case 'selected': {
          const r = this.resolveTargetRef(ctx.targetRef);
          if (r) res.push(r);
          break;
        }
        case 'self':
          if (ctx.sourceMinion && ctx.sourceMinion.hp > 0) {
            res.push({ kind: 'minion', player: ctx.sourceMinion.owner, obj: ctx.sourceMinion });
          }
          break;
        case 'attacker': {
          const r = this.resolveTargetRef(ctx.attackerRef);
          if (r) res.push(r);
          break;
        }
        case 'played_minion': {
          if (ctx.playedMinion && ctx.playedMinion.hp > 0 && !ctx.playedMinion.mortallyWounded) {
            res.push({ kind: 'minion', player: ctx.playedMinion.owner, obj: ctx.playedMinion });
          }
          break;
        }
        case 'all_other_minions': {
          p.board.slice().forEach(m => {
            if (m.hp > 0 && (!ctx.sourceMinion || m.uid !== ctx.sourceMinion.uid)) {
              res.push({ kind: 'minion', player: playerIdx, obj: m });
            }
          });
          e.board.slice().forEach(m => {
            if (m.hp > 0 && (!ctx.sourceMinion || m.uid !== ctx.sourceMinion.uid)) {
              res.push({ kind: 'minion', player: enemyIdx, obj: m });
            }
          });
          break;
        }
        case 'friendly_hero':
          res.push({ kind: 'hero', player: playerIdx, obj: p });
          break;
        case 'enemy_hero':
          res.push({ kind: 'hero', player: enemyIdx, obj: e });
          break;
        case 'all_enemy_minions':
          e.board.slice().forEach(m => { if (m.hp > 0) res.push({ kind: 'minion', player: enemyIdx, obj: m }); });
          break;
        case 'all_friendly_minions':
          p.board.slice().forEach(m => { if (m.hp > 0) res.push({ kind: 'minion', player: playerIdx, obj: m }); });
          break;
        case 'all_minions':
          p.board.slice().forEach(m => { if (m.hp > 0) res.push({ kind: 'minion', player: playerIdx, obj: m }); });
          e.board.slice().forEach(m => { if (m.hp > 0) res.push({ kind: 'minion', player: enemyIdx, obj: m }); });
          break;
        case 'all_enemies':
          res.push({ kind: 'hero', player: enemyIdx, obj: e });
          e.board.slice().forEach(m => { if (m.hp > 0) res.push({ kind: 'minion', player: enemyIdx, obj: m }); });
          break;
        case 'all_friendly_characters':
          res.push({ kind: 'hero', player: playerIdx, obj: p });
          p.board.slice().forEach(m => { if (m.hp > 0) res.push({ kind: 'minion', player: playerIdx, obj: m }); });
          break;
        case 'all_characters':
          res.push({ kind: 'hero', player: playerIdx, obj: p });
          res.push({ kind: 'hero', player: enemyIdx, obj: e });
          p.board.slice().forEach(m => { if (m.hp > 0) res.push({ kind: 'minion', player: playerIdx, obj: m }); });
          e.board.slice().forEach(m => { if (m.hp > 0) res.push({ kind: 'minion', player: enemyIdx, obj: m }); });
          break;
        case 'all_other_characters':
          res.push({ kind: 'hero', player: playerIdx, obj: p });
          res.push({ kind: 'hero', player: enemyIdx, obj: e });
          p.board.slice().forEach(m => {
            if (m.hp > 0 && (!ctx.sourceMinion || m.uid !== ctx.sourceMinion.uid)) {
              res.push({ kind: 'minion', player: playerIdx, obj: m });
            }
          });
          e.board.slice().forEach(m => {
            if (m.hp > 0 && (!ctx.sourceMinion || m.uid !== ctx.sourceMinion.uid)) {
              res.push({ kind: 'minion', player: enemyIdx, obj: m });
            }
          });
          break;
        case 'adjacent_minions': {
          if (ctx.sourceMinion) {
            const idx = p.board.findIndex(x => x.uid === ctx.sourceMinion.uid);
            if (idx > 0) res.push({ kind: 'minion', player: playerIdx, obj: p.board[idx - 1] });
            if (idx >= 0 && idx + 1 < p.board.length) res.push({ kind: 'minion', player: playerIdx, obj: p.board[idx + 1] });
          }
          break;
        }
        case 'random_enemy': {
          const pool = [{ kind: 'hero', player: enemyIdx, obj: e }];
          e.board.forEach(m => { if (m.hp > 0 && !m.mortallyWounded) pool.push({ kind: 'minion', player: enemyIdx, obj: m }); });
          res.push(pool[Math.floor(this.nextRandom() * pool.length)]);
          break;
        }
        case 'random_enemy_minion': {
          const pool = e.board.filter(m => m.hp > 0 && !m.mortallyWounded);
          if (pool.length > 0) {
            res.push({ kind: 'minion', player: enemyIdx, obj: pool[Math.floor(this.nextRandom() * pool.length)] });
          }
          break;
        }
        case 'random_enemy_minion_atk_le_2': {
          const pool = e.board.filter(m => m.hp > 0 && !m.mortallyWounded && this.getMinionAttack(m) <= 2);
          if (pool.length > 0) {
            res.push({ kind: 'minion', player: enemyIdx, obj: pool[Math.floor(this.nextRandom() * pool.length)] });
          }
          break;
        }
        case 'random_friendly_minion': {
          const pool = p.board.filter(m => m.hp > 0 && !m.mortallyWounded && (!ctx.deadMinionUid || m.uid !== ctx.deadMinionUid));
          if (pool.length > 0) {
            res.push({ kind: 'minion', player: playerIdx, obj: pool[Math.floor(this.nextRandom() * pool.length)] });
          }
          break;
        }
        case 'random_other_friendly_minion': {
          const pool = p.board.filter(m => m.hp > 0 && !m.mortallyWounded && (!ctx.sourceMinion || m.uid !== ctx.sourceMinion.uid));
          if (pool.length > 0) {
            res.push({ kind: 'minion', player: playerIdx, obj: pool[Math.floor(this.nextRandom() * pool.length)] });
          }
          break;
        }
      }
      return res;
    }

    // ========================================================================
    // 原子狀態變更（傷害、治療、召喚、變形、沉默、秘密、死亡結算）
    // ========================================================================
    createMinionInstance(ownerIdx, def) {
      return {
        uid: this.nextUid('m'),
        owner: ownerIdx,
        cardId: def.id,
        name: def.name,
        tribe: def.tribe || null,
        artTheme: def.artTheme || 'arcane',
        baseAtk: def.attack || 0,
        baseHp: def.health || 1,
        buffAtk: 0,
        tempAtk: 0,
        auraAtk: 0,
        maxHp: def.health || 1,
        hp: def.health || 1,
        auraHp: 0,
        keywords: (def.keywords || []).slice(),
        spellDamage: def.spellDamage || 0,
        text: def.text || '',
        effects: cloneEffects(def.effects),
        silenced: false,
        frozen: false,
        summonedThisTurn: true,
        attacksThisTurn: 0,
        mortallyWounded: false
      };
    }

    summonMinionById(playerIdx, cardId) {
      const p = this.players[playerIdx];
      if (p.board.length >= MAX_BOARD) return null;
      const def = global.CardDB.getCard(cardId);
      if (!def) return null;

      const m = this.createMinionInstance(playerIdx, def);
      p.board.push(m);
      this.recalculateAuras();
      this.emit('summon_minion', { player: playerIdx, minionUid: m.uid, cardId: def.id });

      this.triggerBoardEvent('minion_summoned_friendly', { playerIdx, summonedMinion: m });
      if (m.tribe === 'murloc') {
        this.triggerBoardEvent('murloc_summoned', { playerIdx, summonedMinion: m });
      }
      return m;
    }

    equipWeapon(playerIdx, weaponDef) {
      const p = this.players[playerIdx];
      p.weapon = {
        uid: this.nextUid('w'),
        cardId: weaponDef.id,
        name: weaponDef.name,
        atk: weaponDef.attack || 1,
        durability: weaponDef.health || 2,
        maxDurability: weaponDef.health || 2,
        keywords: (weaponDef.keywords || []).slice(),
        effects: cloneEffects(weaponDef.effects),
        artTheme: weaponDef.artTheme
      };
      this.emit('equip_weapon', { player: playerIdx, cardId: weaponDef.id });
    }

    destroyWeapon(playerIdx) {
      const p = this.players[playerIdx];
      if (!p.weapon) return;
      const w = p.weapon;
      p.weapon = null;
      this.emit('destroy_weapon', { player: playerIdx, cardId: w.cardId });
    }

    dealDamageToHero(playerIdx, amount, opts) {
      if (amount <= 0) return 0;
      const p = this.players[playerIdx];
      let rem = amount;
      if (p.armor > 0) {
        const absorbed = Math.min(p.armor, rem);
        p.armor -= absorbed;
        rem -= absorbed;
      }
      p.hp -= rem;

      this.emit('damage', {
        targetRef: this.heroRef(playerIdx),
        amount
      });

      if (opts && opts.freezeOnDamage) {
        p.frozen = true;
        this.emit('freeze', { targetRef: this.heroRef(playerIdx) });
      }
      if (opts && opts.lifesteal && typeof opts.ownerIdx === 'number') {
        this.healHero(opts.ownerIdx, amount);
      }
      return amount;
    }

    dealDamageToMinion(minion, amount, opts) {
      if (!minion || amount <= 0) return 0;
      if (this.hasKeyword(minion, 'divineShield')) {
        minion.keywords = minion.keywords.filter(k => k !== 'divineShield');
        this.emit('shield_break', { targetRef: this.minionRef(minion) });
        return 0;
      }

      minion.hp -= amount;
      this.emit('damage', {
        targetRef: this.minionRef(minion),
        amount
      });

      if (opts && opts.poisonous) {
        minion.mortallyWounded = true;
      }
      if (opts && opts.freezeOnDamage) {
        minion.frozen = true;
        this.emit('freeze', { targetRef: this.minionRef(minion) });
      }
      if (opts && opts.lifesteal && typeof opts.ownerIdx === 'number') {
        this.healHero(opts.ownerIdx, amount);
      }

      // 觸發受傷事件（苦痛侍僧、小鬼首領、古拉巴什狂戰士、鑄甲師、暴亂狂戰士）
      if (!minion.silenced && minion.effects && minion.effects.trigger && minion.effects.trigger.event === 'self_damaged') {
        if (minion.hp > 0 && !minion.mortallyWounded) {
          this.resolveEffects(minion.effects.trigger.effects, {
            playerIdx: minion.owner,
            sourceMinion: minion,
            isSpell: false
          });
        }
      }
      this.triggerBoardEvent('friendly_minion_damaged', { playerIdx: minion.owner, damagedMinion: minion });
      this.triggerBoardEvent('any_minion_damaged', { damagedMinion: minion });

      return amount;
    }

    healHero(playerIdx, amount) {
      if (amount <= 0) return 0;
      const p = this.players[playerIdx];
      const before = p.hp;
      p.hp = Math.min(p.maxHp, p.hp + amount);
      const healed = p.hp - before;
      if (healed > 0) {
        this.emit('heal', { targetRef: this.heroRef(playerIdx), amount: healed });
      }
      return healed;
    }

    healMinion(minion, amount) {
      if (!minion || amount <= 0 || minion.hp <= 0) return 0;
      const maxHp = this.getMinionMaxHp(minion);
      const before = minion.hp;
      minion.hp = Math.min(maxHp, minion.hp + amount);
      const healed = minion.hp - before;
      if (healed > 0) {
        this.emit('heal', { targetRef: this.minionRef(minion), amount: healed });
        this.triggerBoardEvent('minion_healed', { healedMinion: minion });
      }
      return healed;
    }

    buffMinion(minion, atk, hp, keywords, isTemp) {
      if (!minion || minion.hp <= 0) return;
      if (isTemp) {
        minion.tempAtk += atk;
      } else {
        minion.buffAtk += atk;
        if (hp > 0) {
          minion.maxHp += hp;
          minion.hp += hp;
        }
      }
      if (Array.isArray(keywords)) {
        keywords.forEach(kw => {
          if (!minion.keywords.includes(kw)) minion.keywords.push(kw);
        });
      }
      this.emit('buff_minion', { minionUid: minion.uid, atk, hp });
    }

    silenceMinion(minion) {
      if (!minion) return;
      const def = global.CardDB.getCard(minion.cardId);
      minion.silenced = true;
      minion.keywords = [];
      minion.spellDamage = 0;
      minion.effects = {};
      minion.frozen = false;
      minion.buffAtk = 0;
      minion.tempAtk = 0;
      minion.baseAtk = def ? (def.attack || 0) : minion.baseAtk;
      minion.baseHp = def ? (def.health || 1) : minion.baseHp;
      minion.maxHp = minion.baseHp;
      if (minion.hp > minion.maxHp + (minion.auraHp || 0)) {
        minion.hp = minion.maxHp + (minion.auraHp || 0);
      }
      this.log(`「${minion.name}」被沉默了！`, minion.owner);
      this.emit('silence', { targetRef: this.minionRef(minion) });
      this.recalculateAuras();
    }

    transformMinion(minion, newCardId) {
      const newDef = global.CardDB.getCard(newCardId);
      if (!minion || !newDef) return;
      const ownerBoard = this.players[minion.owner].board;
      const idx = ownerBoard.findIndex(x => x.uid === minion.uid);
      if (idx < 0) return;

      const replacement = this.createMinionInstance(minion.owner, newDef);
      ownerBoard[idx] = replacement;
      this.log(`「${minion.name}」變形為「${newDef.name}」！`, minion.owner);
      this.emit('transform', { oldUid: minion.uid, newMinionUid: replacement.uid, cardId: newCardId });
      this.recalculateAuras();
    }

    bounceMinionToHand(minion, costDelta) {
      const owner = this.players[minion.owner];
      const idx = owner.board.findIndex(x => x.uid === minion.uid);
      if (idx < 0) return;
      owner.board.splice(idx, 1);

      if (owner.hand.length >= MAX_HAND) {
        // 手牌已滿時退回手牌等同於直接摧毀！
        owner.graveyard.push(minion.cardId);
        this.log(`${owner.heroName} 手牌已滿，「${minion.name}」無法退回手牌而被消滅！`, minion.owner);
        this.emit('minion_died', { minionUid: minion.uid, cardId: minion.cardId });
      } else {
        this.addCardToHand(minion.owner, minion.cardId, costDelta || 0);
        this.log(`「${minion.name}」被移回了手牌。`, minion.owner);
      }
      this.recalculateAuras();
    }

    // 場上被動監聽事件觸發
    triggerBoardEvent(eventName, payload) {
      for (let pIdx = 0; pIdx < 2; pIdx++) {
        const p = this.players[pIdx];

        // 武器監聽器（例如鷹角長弓：友方秘密觸發 +1 耐久）
        if (p.weapon && p.weapon.effects && p.weapon.effects.trigger) {
          const wTrig = p.weapon.effects.trigger;
          if (wTrig.event === eventName && payload.playerIdx === pIdx) {
            this.resolveEffects(wTrig.effects, { playerIdx: pIdx, isSpell: false });
          }
        }

        for (const m of p.board.slice()) {
          if (m.hp <= 0 || m.mortallyWounded || m.silenced || !m.effects || !m.effects.trigger) continue;
          const trig = m.effects.trigger;
          if (trig.event !== eventName) continue;

          // 針對擁有者過濾
          if (eventName === 'spell_cast_friendly' && payload.playerIdx !== pIdx) continue;
          if (eventName === 'overload_card_played' && payload.playerIdx !== pIdx) continue;
          if (eventName === 'friendly_minion_damaged' && payload.playerIdx !== pIdx) continue;
          if (eventName === 'friendly_beast_died' && payload.playerIdx !== pIdx) continue;
          if (eventName === 'minion_summoned_friendly') {
            if (payload.playerIdx !== pIdx) continue;
            if (payload.summonedMinion && payload.summonedMinion.uid === m.uid) continue;
          }
          if (eventName === 'murloc_summoned') {
            if (payload.summonedMinion && payload.summonedMinion.uid === m.uid) continue;
          }

          this.emit('minion_trigger', { minionUid: m.uid, cardId: m.cardId });
          this.resolveEffects(trig.effects, {
            playerIdx: pIdx,
            sourceMinion: m,
            isSpell: false
          });
        }
      }
    }

    // 秘密檢查與觸發（只在對手回合觸發，符合爐石規則！）
    checkAndTriggerSecrets(secretOwnerIdx, triggerType, ctx) {
      if (this.activePlayer === secretOwnerIdx) return null;
      const owner = this.players[secretOwnerIdx];
      if (owner.secrets.length === 0) return null;

      let result = {};
      for (let i = 0; i < owner.secrets.length; i++) {
        const sec = owner.secrets[i];
        const def = global.CardDB.getCard(sec.cardId);
        if (!def || !def.effects || !def.effects.secret) continue;
        if (def.effects.secret.trigger !== triggerType) continue;

        // 特殊條件檢查：崇高犧牲需要戰場未滿，復仇需要場上至少還有另一個存活手下
        if (def.id === 'c046' && owner.board.length >= MAX_BOARD) continue;
        if (def.id === 'c047') {
          const aliveOthers = owner.board.filter(m => m.hp > 0 && !m.mortallyWounded && m.uid !== ctx.deadMinionUid);
          if (aliveOthers.length === 0) continue;
        }
        if (def.id === 'c034' && owner.board.length >= MAX_BOARD) continue;

        // 揭露並移除此秘密
        owner.secrets.splice(i, 1);
        i--;
        owner.graveyard.push(def.id);

        this.log(`秘密觸發！【${def.name}】！`, secretOwnerIdx);
        this.emit('secret_revealed', { player: secretOwnerIdx, cardId: def.id, name: def.name });
        this.triggerBoardEvent('friendly_secret_revealed', { playerIdx: secretOwnerIdx });

        for (const eff of def.effects.secret.effects) {
          if (eff.op === 'counter_spell') {
            result.counteredSpell = true;
          } else if (eff.op === 'redirect_to_new_minion') {
            const defender = this.summonMinionById(secretOwnerIdx, eff.cardId);
            if (defender) {
              result.newDefenderRef = this.minionRef(defender);
            }
          } else {
            this.resolveEffects([eff], {
              playerIdx: secretOwnerIdx,
              attackerRef: ctx.attackerRef,
              playedMinion: ctx.playedMinion,
              deadMinionUid: ctx.deadMinionUid,
              isSpell: true
            });
          }
        }
      }
      return result;
    }

    // ========================================================================
    // 死亡結算與死亡之聲 (Death Processing & Deathrattles)
    // ========================================================================
    processDeaths() {
      let loopGuard = 0;
      while (loopGuard++ < 12) {
        this.checkHeroDeaths();
        if (this.phase === 'gameover') return;

        const dying = [];
        for (let pIdx = 0; pIdx < 2; pIdx++) {
          const board = this.players[pIdx].board;
          for (let i = 0; i < board.length; i++) {
            const m = board[i];
            if (m.hp <= 0 || m.mortallyWounded) {
              dying.push(m);
            }
          }
        }

        if (dying.length === 0) break;

        // 先從雙方戰場移除所有已死亡手下
        for (const dead of dying) {
          const owner = this.players[dead.owner];
          const idx = owner.board.findIndex(x => x.uid === dead.uid);
          if (idx >= 0) owner.board.splice(idx, 1);
          owner.graveyard.push(dead.cardId);
          if (global.CardDB.getCard(dead.cardId)) {
            owner.deadFriendlyMinionIds.push(dead.cardId);
          }
          this.minionsDiedThisTurn += 1;
          this.emit('minion_died', { minionUid: dead.uid, cardId: dead.cardId, player: dead.owner });
        }

        this.recalculateAuras();

        // 依序觸發死亡之聲、野獸死亡監聽（食腐土狼）、友方死亡秘密（復仇）
        for (const dead of dying) {
          if (!dead.silenced && dead.effects && dead.effects.deathrattle) {
            this.log(`「${dead.name}」的死亡之聲觸發！`, dead.owner);
            this.resolveEffects(dead.effects.deathrattle, {
              playerIdx: dead.owner,
              sourceMinion: dead,
              isSpell: false
            });
          }
          if (dead.tribe === 'beast') {
            this.triggerBoardEvent('friendly_beast_died', { playerIdx: dead.owner, deadMinion: dead });
          }
          this.checkAndTriggerSecrets(dead.owner, 'friendly_minion_dies', { deadMinionUid: dead.uid });
        }

        this.recalculateAuras();
      }
      this.checkHeroDeaths();
    }

    checkHeroDeaths() {
      const p0Dead = this.players[0].hp <= 0;
      const p1Dead = this.players[1].hp <= 0;
      if (!p0Dead && !p1Dead) return;

      this.phase = 'gameover';
      if (p0Dead && p1Dead) {
        this.winner = 'draw';
        this.log('雙方英雄同時倒下，平手！', null);
      } else if (p1Dead) {
        this.winner = 0;
        this.log(`${this.players[0].heroName} 獲得了勝利！`, 0);
      } else {
        this.winner = 1;
        this.log(`${this.players[1].heroName} 獲得了勝利！`, 1);
      }
      this.emit('game_over', { winner: this.winner });
    }

    concede(playerIdx) {
      if (this.phase === 'gameover') return;
      this.players[playerIdx].hp = 0;
      this.phase = 'gameover';
      this.winner = 1 - playerIdx;
      const p = this.players[playerIdx];
      const quote = global.CardDB.HERO_CLASSES[p.classId].quotes.concede;
      this.log(`${p.heroName}：「${quote}」（投降）`, playerIdx);
      this.emit('game_over', { winner: this.winner, conceded: playerIdx });
    }
  }

  global.GameEngine = GameEngine;
})(typeof window !== 'undefined' ? window : globalThis);
