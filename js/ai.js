// ============================================================================
// 智慧型 AI 對手決策系統 (Tactical Hearthstone AI Controller)
// 具備：斬殺判斷、優勢交換、法力曲線規劃、幸運幣/啟動控管、AOE 時機、正負向目標精準評估
// ============================================================================
(function (global) {
  'use strict';

  // 判斷效果清單主要屬於「攻擊敵方」還是「增益/治療友方」
  function classifyEffectsIntent(effects, cardDef) {
    if (!effects || effects.length === 0) return 'neutral';
    if (cardDef && cardDef.id === 'c021') return 'taskmaster';
    if (cardDef && cardDef.id === 'c103') return 'demonfire';
    if (cardDef && cardDef.id === 'c200') return 'alexstrasza';

    for (const e of effects) {
      if (['damage', 'random_range_damage', 'destroy', 'transform', 'silence', 'freeze', 'mind_control', 'swipe', 'mortal_coil'].includes(e.op)) {
        return 'hostile';
      }
      if (e.op === 'faceless_copy' || e.op === 'copy_minion') {
        return 'copy_best';
      }
      if (e.op === 'shadowflame') {
        return 'shadowflame';
      }
      if (e.op === 'swap_atk_hp') {
        return 'swap_stats';
      }
      if (e.op === 'set_stats') {
        if (e.atk === 1 || e.hp === 1) return 'hostile';
      }
      if (e.op === 'return_to_hand') {
        return cardDef && (cardDef.id === 'c077' || cardDef.targetType === 'enemy_minion') ? 'hostile' : 'bounce_friendly';
      }
      if (['heal', 'buff', 'double_health', 'inner_fire', 'grant_resummon_dr'].includes(e.op)) {
        return 'friendly';
      }
    }
    return 'neutral';
  }

  function evaluateMinionThreat(engine, m) {
    const atk = engine.getMinionAttack(m);
    const hp = m.hp;
    let val = atk * 1.6 + hp * 1.1;
    if (engine.hasKeyword(m, 'taunt')) val += 2.2;
    if (engine.hasKeyword(m, 'divineShield')) val += 2.5;
    if (engine.hasKeyword(m, 'windfury')) val += atk * 1.2;
    if (engine.hasKeyword(m, 'poisonous')) val += 3.5;
    if (engine.hasKeyword(m, 'lifesteal')) val += 2.0;
    if (!m.silenced && m.spellDamage) val += m.spellDamage * 2.5;
    if (!m.silenced && m.effects && (m.effects.aura || m.effects.trigger || m.effects.turnEnd)) val += 3.5;
    return val;
  }

  // 為特定效果挑選最佳目標；若無值得施放的目標則回傳 null（避免 AI 把火球砸自己臉或幫敵人加血！）
  function chooseBestTarget(engine, aiIdx, validTargets, effects, cardDef, isSpell) {
    if (!validTargets || validTargets.length === 0) return null;
    const enemyIdx = 1 - aiIdx;
    const ai = engine.players[aiIdx];
    const enemy = engine.players[enemyIdx];
    const intent = classifyEffectsIntent(effects, cardDef);
    const spellBonus = isSpell ? engine.getSpellDamage(aiIdx) : 0;

    if (intent === 'alexstrasza') {
      if (ai.hp <= 12 && validTargets.some(t => t.kind === 'hero' && t.player === aiIdx)) {
        return engine.heroRef(aiIdx);
      }
      if (enemy.hp >= 18 && validTargets.some(t => t.kind === 'hero' && t.player === enemyIdx)) {
        return engine.heroRef(enemyIdx);
      }
      return null;
    }

    if (intent === 'taskmaster') {
      // 1. 補刀 1 血無聖盾敵方手下
      for (const t of validTargets) {
        if (t.kind === 'minion' && t.player === enemyIdx) {
          const m = engine.findMinion(t.uid);
          if (m && m.hp === 1 && !engine.hasKeyword(m, 'divineShield')) return t;
        }
      }
      // 2. 強化我方高血量或激怒手下
      let bestFriendly = null;
      let bestScore = 0;
      for (const t of validTargets) {
        if (t.kind === 'minion' && t.player === aiIdx) {
          const m = engine.findMinion(t.uid);
          if (m && m.hp >= 3) {
            let sc = m.hp;
            if (!m.silenced && m.effects && (m.effects.enrage || m.effects.trigger)) sc += 8;
            if (sc > bestScore) { bestScore = sc; bestFriendly = t; }
          }
        }
      }
      return bestFriendly;
    }

    if (intent === 'demonfire') {
      for (const t of validTargets) {
        if (t.kind === 'minion' && t.player === aiIdx) {
          const m = engine.findMinion(t.uid);
          if (m && m.tribe === 'demon') return t;
        }
      }
      // 否則當作 2 點敵方傷害法術
      const enemyMinionTargets = validTargets.filter(t => t.kind === 'minion' && t.player === enemyIdx);
      if (enemyMinionTargets.length === 0) return null;
      return chooseBestHostileTarget(engine, aiIdx, enemyMinionTargets, [{ op: 'damage', amount: 2 }], cardDef, spellBonus);
    }

    if (intent === 'bounce_friendly') {
      // 年輕的釀酒大師 / 暗影步：優先收回受傷或具有戰吼的友方手下
      let best = null;
      let bestScore = -1;
      for (const t of validTargets) {
        if (t.kind === 'minion' && t.player === aiIdx) {
          const m = engine.findMinion(t.uid);
          const def = global.CardDB.getCard(m.cardId);
          let sc = 0;
          if (def && def.effects && (def.effects.battlecry || def.effects.combo)) sc += 5;
          if (m.hp < engine.getMinionMaxHp(m) && m.attacksThisTurn > 0) sc += 4;
          if (sc > bestScore) { bestScore = sc; best = t; }
        }
      }
      return bestScore > 0 ? best : null;
    }

    if (intent === 'copy_best') {
      let best = null;
      let bestScore = 6.5;
      for (const t of validTargets) {
        if (t.kind === 'minion') {
          const m = engine.findMinion(t.uid);
          if (!m) continue;
          const sc = evaluateMinionThreat(engine, m);
          if (sc > bestScore) { bestScore = sc; best = t; }
        }
      }
      return best;
    }

    if (intent === 'shadowflame') {
      if (enemy.board.length < 2) return null;
      let best = null;
      let bestGain = 3;
      for (const t of validTargets) {
        if (t.kind === 'minion' && t.player === aiIdx) {
          const m = engine.findMinion(t.uid);
          if (!m) continue;
          const pwr = engine.getMinionAttack(m) + spellBonus;
          const killedVal = enemy.board.reduce((s, em) => (em.hp <= pwr ? s + evaluateMinionThreat(engine, em) : s + pwr), 0);
          const gain = killedVal - evaluateMinionThreat(engine, m);
          if (gain > bestGain) { bestGain = gain; best = t; }
        }
      }
      return best;
    }

    if (intent === 'swap_stats') {
      for (const t of validTargets) {
        if (t.kind === 'minion' && t.player === enemyIdx) {
          const m = engine.findMinion(t.uid);
          if (m && engine.getMinionAttack(m) === 0) return t; // 直接秒殺 0 攻圖騰/手下！
        }
      }
      for (const t of validTargets) {
        if (t.kind === 'minion' && t.player === aiIdx) {
          const m = engine.findMinion(t.uid);
          if (m && m.hp - engine.getMinionAttack(m) >= 3 && engine.canAttackerSwing(t).ok) return t;
        }
      }
      return validTargets[0] || null;
    }

    if (intent === 'friendly') {
      return chooseBestFriendlyTarget(engine, aiIdx, validTargets, effects, cardDef);
    }

    // 預設敵對效果
    return chooseBestHostileTarget(engine, aiIdx, validTargets, effects, cardDef, spellBonus);
  }

  function chooseBestHostileTarget(engine, aiIdx, validTargets, effects, cardDef, spellBonus) {
    const enemyIdx = 1 - aiIdx;
    const enemy = engine.players[enemyIdx];
    const hostilePool = validTargets.filter(t => t.player === enemyIdx);
    if (hostilePool.length === 0) return null;

    const dmgEff = effects.find(e => e.op === 'damage' || e.op === 'swipe' || e.op === 'mortal_coil');
    let dmgVal = 0;
    if (dmgEff) {
      if (dmgEff.op === 'swipe') dmgVal = (dmgEff.primary || 4) + spellBonus;
      else if (dmgEff.amount === 'hero_armor') dmgVal = engine.players[aiIdx].armor + spellBonus;
      else dmgVal = (dmgEff.amount || 0) + spellBonus;
    }

    const isHardRemoval = effects.some(e => e.op === 'destroy' || e.op === 'transform' || e.op === 'mind_control');
    const isSilence = effects.some(e => e.op === 'silence');

    let best = null;
    let bestScore = -999;

    for (const t of hostilePool) {
      let score = 0;
      if (t.kind === 'hero') {
        const effHp = enemy.hp + enemy.armor;
        if (dmgVal >= effHp && dmgVal > 0) {
          score = 1000; // 直接法術斬殺！
        } else if (dmgVal > 0) {
          score = dmgVal * 1.4 + (effHp <= 12 ? 8 : 0);
        } else {
          score = -10;
        }
      } else {
        const m = engine.findMinion(t.uid);
        if (!m) continue;
        const threat = evaluateMinionThreat(engine, m);

        if (isSilence) {
          let silenceWorth = 0;
          if (m.keywords.length > 0) silenceWorth += 4;
          if (m.buffAtk > 0 || m.maxHp > m.baseHp) silenceWorth += (m.buffAtk + (m.maxHp - m.baseHp)) * 1.5;
          if (!m.silenced && m.effects && (m.effects.deathrattle || m.effects.aura || m.effects.trigger)) silenceWorth += 5;
          if (silenceWorth < 2 && (!dmgVal || m.hp > dmgVal)) continue;
          score = silenceWorth + (dmgVal >= m.hp ? 6 : 0);
        } else if (isHardRemoval) {
          if (threat < 5.5 && enemy.board.length === 1 && m.baseHp <= 2) {
            score = -5; // 不要把變形術/刺殺浪費在 1/1 小兵上
          } else {
            score = threat * 2.2;
          }
        } else if (dmgVal > 0) {
          if (engine.hasKeyword(m, 'divineShield')) {
            score = dmgVal <= 2 ? 4.5 : 1.5;
          } else if (m.hp <= dmgVal) {
            // 剛好擊殺高威脅手下，且不過度溢傷
            score = threat * 2.0 + 5 - Math.max(0, dmgVal - m.hp) * 0.6;
          } else {
            score = threat * 0.7 + dmgVal;
          }
        } else {
          score = threat;
        }
      }

      if (score > bestScore) {
        bestScore = score;
        best = t;
      }
    }

    return bestScore > 0 ? best : null;
  }

  function chooseBestFriendlyTarget(engine, aiIdx, validTargets, effects, cardDef) {
    const friendlyPool = validTargets.filter(t => t.player === aiIdx);
    if (friendlyPool.length === 0) return null;

    const isHeal = effects.some(e => e.op === 'heal');
    const isInnerFire = effects.some(e => e.op === 'inner_fire');
    const isDoubleHp = effects.some(e => e.op === 'double_health');
    const isTempBuff = effects.some(e => e.op === 'buff' && e.temp);

    let best = null;
    let bestScore = -999;

    for (const t of friendlyPool) {
      let score = 0;
      if (t.kind === 'hero') {
        const p = engine.players[aiIdx];
        if (isHeal) {
          const missing = p.maxHp - p.hp;
          if (missing <= 0) continue;
          score = missing * (p.hp <= 15 ? 2.2 : 1.0);
        } else {
          score = 4;
        }
      } else {
        const m = engine.findMinion(t.uid);
        if (!m) continue;
        const canSwingNow = engine.canAttackerSwing(t).ok;

        if (isHeal) {
          const missing = engine.getMinionMaxHp(m) - m.hp;
          if (missing <= 0) continue;
          score = missing * 2.2 + evaluateMinionThreat(engine, m) * 0.5;
        } else if (isInnerFire) {
          const gain = m.hp - engine.getMinionAttack(m);
          if (gain <= 1) continue;
          score = gain * 3 + (canSwingNow ? 6 : 0);
        } else if (isDoubleHp) {
          if (m.hp < 3) continue;
          score = m.hp * 2.5;
        } else if (isTempBuff) {
          if (!canSwingNow) continue;
          score = 8 + (engine.hasKeyword(m, 'windfury') ? 6 : 0);
        } else {
          score = 5 + (canSwingNow ? 4 : 1) + m.hp * 0.6;
        }
      }

      if (score > bestScore) {
        bestScore = score;
        best = t;
      }
    }

    return bestScore > 0 ? best : null;
  }

  // 判斷無目標法術（如 AOE、幸運幣、嗜血術、治療之環）當下是否值得施放
  function isUntargetedCardWorthPlaying(engine, aiIdx, handCard, def) {
    const ai = engine.players[aiIdx];
    const enemy = engine.players[1 - aiIdx];

    // 幸運幣 / 啟動：只有當額外法力能幫助本回合打出更貴的手牌，或觸發手上的盜賊連擊牌時才開！
    if (def.id === 't_coin' || def.id === 'c113') {
      const gain = def.id === 'c113' ? 2 : 1;
      const futureMana = Math.min(10, ai.mana + gain);
      const unlocksCard = ai.hand.some(other => {
        if (other.uid === handCard.uid) return false;
        const oDef = global.CardDB.getCard(other.cardId);
        if (!oDef || oDef.id === 't_coin' || oDef.id === 'c113') return false;
        const c = engine.getEffectiveCardCost(aiIdx, other);
        if (c > ai.mana && c <= futureMana) return true;
        if (oDef.effects && oDef.effects.combo && ai.cardsPlayedThisTurn === 0 && c <= futureMana) return true;
        return false;
      });
      return unlocksCard;
    }

    // 對敵方全體手下 AOE / 冰凍：至少要有敵方手下！
    if (['c005', 'c008', 'c014', 'c053', 'c068', 'c079', 'c081', 'c093'].includes(def.id)) {
      const minNeeded = (def.id === 'c014' || def.id === 'c093' || def.id === 'c008') ? 2 : 1;
      return enemy.board.length >= minNeeded || (enemy.board.length >= 1 && enemy.board.some(m => evaluateMinionThreat(engine, m) >= 6));
    }

    // 旋風斬：敵方有 1 血手下或我方有受傷觸發手下
    if (def.id === 'c015') {
      const killsEnemy = enemy.board.some(m => m.hp === 1 && !engine.hasKeyword(m, 'divineShield'));
      const buffsOwn = ai.board.some(m => m.hp >= 2 && !m.silenced && m.effects && (m.effects.enrage || m.effects.trigger));
      return killsEnemy || buffsOwn;
    }

    // 生而平等 / 扭曲虛空 / 地獄烈焰 / 絕命亂鬥 / 聖光炸彈：敵方場面明顯優於我方時才開
    const spEffs = (def.effects && def.effects.spell) || [];
    if (def.id === 'c049' || def.id === 'c112' || def.id === 'c107' || spEffs.some(e => e.op === 'brawl' || e.op === 'lightbomb')) {
      if (def.id === 'c107' && ai.hp <= 3 && enemy.hp > 3) return false;
      const aiPower = ai.board.reduce((s, m) => s + evaluateMinionThreat(engine, m), 0);
      const enPower = enemy.board.reduce((s, m) => s + evaluateMinionThreat(engine, m), 0);
      return enPower >= aiPower + 5;
    }

    // 復活術類法術：墓地必須有死過的友方手下
    if (spEffs.some(e => e.op === 'resurrect_friendly') && ai.deadFriendlyMinionIds.length === 0) {
      return false;
    }

    // 嗜血術 / 野蠻咆哮：場上至少有可攻擊角色
    if (def.id === 'c096' || def.id === 'c120') {
      const readyMinions = ai.board.filter(m => engine.canAttackerSwing(engine.minionRef(m)).ok).length;
      return readyMinions >= (def.id === 'c096' ? 2 : 1);
    }

    // 治療之環：我方受傷手下總治療量大於敵方
    if (def.id === 'c057') {
      const aiDamaged = ai.board.filter(m => m.hp < engine.getMinionMaxHp(m)).length;
      return aiDamaged >= 1;
    }

    // 先祖治療 / 盾牌猛擊 0 甲防呆
    if (def.id === 'c017' && ai.armor <= 0) return false;

    return true;
  }

  // 產生一張可出手牌的最佳打出參數；若當下不值得打出則回傳 null
  function buildCardPlayPlan(engine, aiIdx, hc) {
    const check = engine.canPlayCard(aiIdx, hc.uid);
    if (!check.ok) return null;

    const def = global.CardDB.getCard(hc.cardId);
    if (!isUntargetedCardWorthPlaying(engine, aiIdx, hc, def)) return null;

    const req = engine.getCardPlayRequirements(aiIdx, hc.uid, null);

    // 處理德魯伊「抉擇」牌
    if (req.needsChooseOne) {
      let bestChoice = null;
      let bestWeight = -999;

      for (const ch of req.choices) {
        if (!ch.available) continue;
        const chDef = def.effects.chooseOne[ch.idx];
        let targetRef = null;
        if (chDef.targetType && chDef.targetType !== 'none') {
          targetRef = chooseBestTarget(engine, aiIdx, ch.validTargets, chDef.effects, def, def.type === 'spell');
          if (!targetRef && def.type === 'spell') continue;
        }
        let w = 10;
        if (def.id === 'c118') {
          w = engine.players[aiIdx].board.length >= 2 && ch.idx === 0 ? 20 : (ch.idx === 1 ? 15 : 8);
        } else if (def.id === 'c124') {
          w = ch.idx === 1 ? 18 : 14; // 預設偏愛 4/6 嘲諷巨熊，若有斬殺機會選衝鋒
          if (engine.players[1 - aiIdx].hp <= 6 && ch.idx === 0) w = 30;
        } else if (def.id === 'c125') {
          w = engine.players[aiIdx].maxMana <= 7 && ch.idx === 0 ? 20 : (ch.idx === 1 ? 18 : 5);
        } else if (targetRef) {
          w = 16;
        }
        if (w > bestWeight) {
          bestWeight = w;
          bestChoice = { choiceIndex: ch.idx, targetRef };
        }
      }
      if (!bestChoice) return null;
      return {
        handUid: hc.uid,
        def,
        cost: engine.getEffectiveCardCost(aiIdx, hc),
        options: bestChoice
      };
    }

    if (req.needsTarget) {
      const comboActive = engine.players[aiIdx].cardsPlayedThisTurn > 0;
      let effList = [];
      if (def.type === 'spell') {
        effList = (comboActive && def.effects && def.effects.combo) ? def.effects.combo : ((def.effects && def.effects.spell) || []);
      } else {
        effList = (def.effects && def.effects.battlecry) || [];
        if (comboActive && def.effects && def.effects.combo) effList = effList.concat(def.effects.combo);
      }
      const targetRef = chooseBestTarget(engine, aiIdx, req.validTargets, effList, def, def.type === 'spell');
      if (!targetRef) {
        // 法術沒有好目標就扣在手上；純負向戰吼手下若只有友方目標也暫時別亂砸自己（除非無目標）
        if (def.type === 'spell') return null;
        return null;
      }
      return {
        handUid: hc.uid,
        def,
        cost: engine.getEffectiveCardCost(aiIdx, hc),
        options: { targetRef }
      };
    }

    return {
      handUid: hc.uid,
      def,
      cost: engine.getEffectiveCardCost(aiIdx, hc),
      options: {}
    };
  }

  // 計算單步最佳攻擊行動
  function findBestAttackAction(engine, aiIdx) {
    const ai = engine.players[aiIdx];
    const enemyIdx = 1 - aiIdx;
    const enemy = engine.players[enemyIdx];

    const attackers = [];
    ai.board.forEach(m => {
      const ref = engine.minionRef(m);
      if (engine.canAttackerSwing(ref).ok) {
        attackers.push({ ref, atk: engine.getMinionAttack(m), hp: m.hp, isHero: false, minion: m });
      }
    });
    const hRef = engine.heroRef(aiIdx);
    if (engine.canAttackerSwing(hRef).ok) {
      attackers.push({ ref: hRef, atk: engine.getHeroAttack(aiIdx), hp: ai.hp + ai.armor, isHero: true, minion: null });
    }

    if (attackers.length === 0) return null;

    // 檢查是否全體可直接打臉斬殺！
    const faceAttackers = attackers.filter(a => engine.getValidAttackTargets(a.ref).some(t => t.kind === 'hero' && t.player === enemyIdx));
    const totalFaceDmg = faceAttackers.reduce((sum, a) => {
      const swingsLeft = a.isHero
        ? (engine.getHeroMaxAttacks(aiIdx) - ai.heroAttacksThisTurn)
        : ((engine.hasKeyword(a.minion, 'windfury') ? 2 : 1) - a.minion.attacksThisTurn);
      return sum + a.atk * Math.max(1, swingsLeft);
    }, 0);

    if (totalFaceDmg >= enemy.hp + enemy.armor && faceAttackers.length > 0) {
      return {
        type: 'attack',
        attackerRef: faceAttackers[0].ref,
        defenderRef: engine.heroRef(enemyIdx)
      };
    }

    // 評估每一個 (攻擊者, 目標) 配對價值
    let bestPair = null;
    let bestScore = -999;

    for (const a of attackers) {
      const targets = engine.getValidAttackTargets(a.ref);
      for (const t of targets) {
        let score = 0;
        if (t.kind === 'hero') {
          score = a.atk * 1.35 + (enemy.hp <= 12 ? 4 : 0);
        } else {
          const defM = engine.findMinion(t.uid);
          if (!defM) continue;
          const defAtk = engine.getMinionAttack(defM);
          const defHp = defM.hp;
          const defShield = engine.hasKeyword(defM, 'divineShield');
          const threat = evaluateMinionThreat(engine, defM);

          const killsDef = !defShield && (a.atk >= defHp || (!a.isHero && engine.hasKeyword(a.minion, 'poisonous') && a.atk > 0));
          const aSurvives = (!a.isHero && engine.hasKeyword(a.minion, 'divineShield')) || a.hp > defAtk;

          if (a.isHero && ai.hp + ai.armor - defAtk <= 5) {
            score = -30; // 英雄血量危險時不拿臉硬撞大怪
          } else if (defShield && a.atk <= 2 && aSurvives) {
            score = 9; // 小怪破聖盾超賺
          } else if (killsDef && aSurvives) {
            score = threat * 2.4 + 8; // 白吃敵方手下！
          } else if (killsDef && !a.isHero) {
            const myVal = evaluateMinionThreat(engine, a.minion);
            score = (threat - myVal) * 2.0 + 4; // 以小換大或等值交換
          } else if (engine.hasKeyword(defM, 'taunt')) {
            score = a.atk * 1.2 + 2; // 必須合力拆嘲諷牆
          } else {
            score = a.atk * 0.7 - defAtk * 0.5;
          }
        }

        if (score > bestScore) {
          bestScore = score;
          bestPair = { type: 'attack', attackerRef: a.ref, defenderRef: t };
        }
      }
    }

    return bestPair;
  }

  function computeNextAction(engine, aiIdx) {
    if (engine.phase !== 'playing' || engine.activePlayer !== aiIdx) {
      return { type: 'end_turn' };
    }

    const ai = engine.players[aiIdx];

    // 1. 先檢查場上是否已經夠斬殺，避免多餘操作錯失斬殺
    const immediateAttack = findBestAttackAction(engine, aiIdx);
    if (immediateAttack && immediateAttack.defenderRef.kind === 'hero') {
      const enemy = engine.players[1 - aiIdx];
      const readyDmg = ai.board.reduce((s, m) => engine.canAttackerSwing(engine.minionRef(m)).ok ? s + engine.getMinionAttack(m) : s, 0)
        + (engine.canAttackerSwing(engine.heroRef(aiIdx)).ok ? engine.getHeroAttack(aiIdx) : 0);
      if (readyDmg >= enemy.hp + enemy.armor) {
        return immediateAttack;
      }
    }

    // 2. 評估手牌出牌（優先出幸運幣/啟動 -> 光環與觸發手下 -> 高費用滿水晶節奏牌）
    const plans = [];
    for (const hc of ai.hand) {
      const plan = buildCardPlayPlan(engine, aiIdx, hc);
      if (plan) plans.push(plan);
    }

    if (plans.length > 0) {
      plans.sort((a, b) => {
        // 幸運幣或啟動排第一
        if (a.def.id === 't_coin' || a.def.id === 'c113') return -1;
        if (b.def.id === 't_coin' || b.def.id === 'c113') return 1;
        // 若手上同時有連擊牌，先打低費牌觸發連擊！
        const hasComboWaiting = ai.cardsPlayedThisTurn === 0 && plans.some(p => p.def.effects && p.def.effects.combo);
        if (hasComboWaiting) return a.cost - b.cost;
        // 一般情況優先打高費用把法力打滿
        return b.cost - a.cost;
      });

      const chosen = plans[0];
      return {
        type: 'play_card',
        handUid: chosen.handUid,
        options: chosen.options
      };
    }

    // 3. 嘗試使用英雄技能（術士殘血時停止自殘抽牌）
    const hpCheck = engine.canUseHeroPower(aiIdx);
    if (hpCheck.ok) {
      const hpDef = global.CardDB.HERO_CLASSES[ai.classId].heroPower;
      const safeForWarlock = ai.classId !== 'warlock' || (ai.hp > 8 && ai.hand.length < 9 && ai.deck.length > 0);
      const usefulForRogue = ai.classId !== 'rogue' || !ai.weapon || ai.weapon.atk <= 1;

      if (safeForWarlock && usefulForRogue) {
        if (hpDef.targetType && hpDef.targetType !== 'none') {
          const valid = engine.getValidTargetsByType(aiIdx, hpDef.targetType, { isSpellOrHeroPower: true });
          const targetRef = chooseBestTarget(engine, aiIdx, valid, hpDef.effects, hpDef, false);
          if (targetRef) {
            return { type: 'hero_power', targetRef };
          }
        } else {
          return { type: 'hero_power', targetRef: null };
        }
      }
    }

    // 4. 進行戰鬥攻擊（因出完手牌可能賦予了衝鋒、突襲、武器或臨時攻擊力加成！）
    const attackAct = findBestAttackAction(engine, aiIdx);
    if (attackAct) return attackAct;

    // 5. 結束回合
    return { type: 'end_turn' };
  }

  global.AIController = {
    computeNextAction
  };
})(typeof window !== 'undefined' ? window : globalThis);
