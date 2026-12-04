// ============================================================================
// 爐石戰記風格卡牌資料庫 (200 張獨特基礎卡牌 + 九大職業 + 衍生卡牌)
// ============================================================================
(function (global) {
  'use strict';

  const HERO_CLASSES = {
    mage: {
      id: 'mage',
      name: '法師',
      heroName: '珍娜・普勞德摩爾',
      title: '肯瑞托大法師',
      color: '#3b82f6',
      accent: '#93c5fd',
      bgGradient: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 60%, #06b6d4 100%)',
      emblem: 'arcane',
      heroPower: {
        id: 'hp_mage',
        name: '火焰衝擊',
        cost: 2,
        targetType: 'any_character',
        text: '造成 1 點傷害。',
        icon: 'fireball',
        effects: [{ op: 'damage', target: 'selected', amount: 1 }]
      },
      quotes: {
        start: '這是你自找的！',
        wellPlayed: '打得不錯。',
        thanks: '謝謝你。',
        oops: '糟糕，失誤了。',
        threaten: '我的魔法會把你撕成碎片！',
        concede: '這局算你贏了。'
      }
    },
    warrior: {
      id: 'warrior',
      name: '戰士',
      heroName: '卡爾洛斯・地獄吼',
      title: '部落大酋長',
      color: '#b91c1c',
      accent: '#fca5a5',
      bgGradient: 'linear-gradient(135deg, #450a0a 0%, #991b1b 60%, #dc2626 100%)',
      emblem: 'shield_axe',
      heroPower: {
        id: 'hp_warrior',
        name: '全副武裝',
        cost: 2,
        targetType: 'none',
        text: '獲得 2 點護甲值。',
        icon: 'armor',
        effects: [{ op: 'gain_armor', amount: 2 }]
      },
      quotes: {
        start: '不勝利，毋寧死！',
        wellPlayed: '值得一戰的對手！',
        thanks: '哼，謝了。',
        oops: '真是愚蠢的失誤。',
        threaten: '我會粉碎你！',
        concede: '我選擇死亡！'
      }
    },
    hunter: {
      id: 'hunter',
      name: '獵人',
      heroName: '雷克薩',
      title: '部落的勇士',
      color: '#15803d',
      accent: '#86efac',
      bgGradient: 'linear-gradient(135deg, #052e16 0%, #166534 60%, #22c55e 100%)',
      emblem: 'bow',
      heroPower: {
        id: 'hp_hunter',
        name: '穩固射擊',
        cost: 2,
        targetType: 'none',
        text: '對敵方英雄造成 2 點傷害。',
        icon: 'arrow',
        effects: [{ op: 'damage', target: 'enemy_hero', amount: 2 }]
      },
      quotes: {
        start: '狩獵開始了！',
        wellPlayed: '幹得好。',
        thanks: '謝啦。',
        oops: '失手了。',
        threaten: '我會把你當成獵物追捕！',
        concede: '打得好，我認輸。'
      }
    },
    paladin: {
      id: 'paladin',
      name: '聖騎士',
      heroName: '烏瑟・光明使者',
      title: '白銀之手騎士團長',
      color: '#d97706',
      accent: '#fde68a',
      bgGradient: 'linear-gradient(135deg, #78350f 0%, #d97706 60%, #fbbf24 100%)',
      emblem: 'hammer',
      heroPower: {
        id: 'hp_paladin',
        name: '援軍',
        cost: 2,
        targetType: 'none',
        text: '召喚一個 1/1 的白銀之手新兵。',
        icon: 'recruit',
        effects: [{ op: 'summon', cardId: 't_recruit', count: 1 }]
      },
      quotes: {
        start: '榮耀將賜予我力量！',
        wellPlayed: '打得非常精彩。',
        thanks: '願聖光感謝你。',
        oops: '真是遺憾的失誤。',
        threaten: '聖光會制裁你！',
        concede: '勝利屬於你。'
      }
    },
    priest: {
      id: 'priest',
      name: '牧師',
      heroName: '安杜因・烏瑞恩',
      title: '暴風城王子',
      color: '#cbd5e1',
      accent: '#f8fafc',
      bgGradient: 'linear-gradient(135deg, #334155 0%, #64748b 60%, #e2e8f0 100%)',
      emblem: 'light',
      heroPower: {
        id: 'hp_priest',
        name: '次級治療術',
        cost: 2,
        targetType: 'any_character',
        text: '恢復 2 點生命值。',
        icon: 'heal',
        effects: [{ op: 'heal', target: 'selected', amount: 2 }]
      },
      quotes: {
        start: '聖光將帶來勝利！',
        wellPlayed: '打得很好！',
        thanks: '非常感謝！',
        oops: '不太妙……',
        threaten: '聖光會灼燒你！',
        concede: '你擊敗了我。'
      }
    },
    rogue: {
      id: 'rogue',
      name: '盜賊',
      heroName: '瓦麗拉・桑古納爾',
      title: '暗影刺客大師',
      color: '#374151',
      accent: '#a78bfa',
      bgGradient: 'linear-gradient(135deg, #111827 0%, #374151 60%, #6b21a8 100%)',
      emblem: 'daggers',
      heroPower: {
        id: 'hp_rogue',
        name: '匕首專精',
        cost: 2,
        targetType: 'none',
        text: '裝備一把 1/2 的邪惡短刀。',
        icon: 'dagger',
        effects: [{ op: 'equip_weapon', cardId: 't_wicked_knife' }]
      },
      quotes: {
        start: '當心你的背後。',
        wellPlayed: '高招。',
        thanks: '謝囉。',
        oops: '失算了。',
        threaten: '我會成為你的夢魘！',
        concede: '我放棄。'
      }
    },
    shaman: {
      id: 'shaman',
      name: '薩滿',
      heroName: '索爾',
      title: '大地環先知',
      color: '#1d4ed8',
      accent: '#67e8f9',
      bgGradient: 'linear-gradient(135deg, #172554 0%, #1d4ed8 60%, #0891b2 100%)',
      emblem: 'lightning',
      heroPower: {
        id: 'hp_shaman',
        name: '圖騰召喚',
        cost: 2,
        targetType: 'none',
        text: '隨機召喚一個基礎圖騰。',
        icon: 'totem',
        effects: [{ op: 'summon_basic_totem' }]
      },
      quotes: {
        start: '為了末日錘！',
        wellPlayed: '打得好，朋友。',
        thanks: '感謝你的仁慈。',
        oops: '這可不在計畫之內。',
        threaten: '元素將毀滅你！',
        concede: '這場勝利歸於你，朋友。'
      }
    },
    warlock: {
      id: 'warlock',
      name: '術士',
      heroName: '古爾丹',
      title: '黑暗化身',
      color: '#7e22ce',
      accent: '#d8b4fe',
      bgGradient: 'linear-gradient(135deg, #2e1065 0%, #6b21a8 60%, #9333ea 100%)',
      emblem: 'skull_fel',
      heroPower: {
        id: 'hp_warlock',
        name: '生命分流',
        cost: 2,
        targetType: 'none',
        text: '抽一張牌並受到 2 點傷害。',
        icon: 'lifetap',
        effects: [
          { op: 'damage', target: 'friendly_hero', amount: 2 },
          { op: 'draw', count: 1 }
        ]
      },
      quotes: {
        start: '你的靈魂將受到折磨！',
        wellPlayed: '打得不錯……',
        thanks: '謝了。',
        oops: '真是個錯誤。',
        threaten: '你的靈魂歸我了！',
        concede: '這次是你贏了……'
      }
    },
    druid: {
      id: 'druid',
      name: '德魯伊',
      heroName: '瑪法里恩・怒風',
      title: '大德魯伊',
      color: '#92400e',
      accent: '#bef264',
      bgGradient: 'linear-gradient(135deg, #422006 0%, #854d0e 60%, #4d7c0f 100%)',
      emblem: 'claw_leaf',
      heroPower: {
        id: 'hp_druid',
        name: '變形',
        cost: 2,
        targetType: 'none',
        text: '本回合 +1 攻擊力。獲得 1 點護甲值。',
        icon: 'shapeshift',
        effects: [
          { op: 'buff', target: 'friendly_hero_temp', atk: 1, hp: 0, temp: true },
          { op: 'gain_armor', amount: 1 }
        ]
      },
      quotes: {
        start: '我必須守護大自然！',
        wellPlayed: '嗯，打得不錯。',
        thanks: '我的謝意。',
        oops: '自然的失誤。',
        threaten: '大自然將反撲你！',
        concede: '我承認你的實力。'
      }
    }
  };

  const TRIBE_NAMES = {
    beast: '野獸',
    elemental: '元素',
    mech: '機械',
    dragon: '龍類',
    demon: '惡魔',
    murloc: '魚人',
    pirate: '海盜',
    undead: '不死族',
    totem: '圖騰'
  };

  const KEYWORD_INFO = {
    taunt: { name: '嘲諷', desc: '敵人必須優先攻擊擁有嘲諷的角色（潛行時暫時失效）。' },
    divineShield: { name: '聖盾術', desc: '免疫這個手下下一次受到的任何傷害。' },
    charge: { name: '衝鋒', desc: '進場當回合即可立即攻擊任何敵方目標。' },
    rush: { name: '突襲', desc: '進場當回合即可攻擊敵方手下，但無法攻擊敵方英雄。' },
    windfury: { name: '風怒', desc: '每回合可以攻擊兩次。' },
    stealth: { name: '潛行', desc: '在發動攻擊前無法被敵方選為目標。' },
    poisonous: { name: '劇毒', desc: '消滅任何受到此手下傷害的手下。' },
    lifesteal: { name: '生命竊取', desc: '造成的傷害會為你的英雄恢復等量生命值。' },
    elusive: { name: '魔免', desc: '無法成為法術或英雄技能的目標。' },
    battlecry: { name: '戰吼', desc: '當你從手牌中打出此牌時觸發效果。' },
    deathrattle: { name: '死亡之聲', desc: '當此牌死亡或摧毀時觸發效果。' },
    combo: { name: '連擊', desc: '若你本回合已打出過其他牌，獲得額外效果。' },
    overload: { name: '超載', desc: '下個回合你將減少對應數量的可用法力水晶。' },
    chooseOne: { name: '抉擇', desc: '打出時從兩種不同的效果中選擇一種生效。' },
    secret: { name: '秘密', desc: '隱藏效果，直到在對手回合中達成特定條件時觸發。' },
    freeze: { name: '冰凍', desc: '被冰凍的角色將失去下一次攻擊機會。' },
    silence: { name: '沉默', desc: '移除所有卡牌文字效果、關鍵字與增益狀態。' },
    spellDamage: { name: '法術傷害', desc: '使你的法術牌造成額外傷害。' }
  };

  // ============================================================================
  // 衍生卡牌 (Token Cards) — 不計入 200 張可收集基礎卡，供戰吼/法術/英雄技能召喚
  // ============================================================================
  const TOKEN_CARDS = [
    {
      id: 't_coin', name: '幸運幣', cost: 0, class: 'neutral', type: 'spell',
      text: '本回合獲得 1 顆法力水晶。', artTheme: 'coin',
      effects: { spell: [{ op: 'gain_mana', amount: 1, mode: 'temp' }] }
    },
    {
      id: 't_excess_mana', name: '超額法力', cost: 0, class: 'druid', type: 'spell',
      text: '抽一張牌。', artTheme: 'nature_orb',
      effects: { spell: [{ op: 'draw', count: 1 }] }
    },
    {
      id: 't_mirror', name: '鏡像', cost: 0, class: 'mage', type: 'minion',
      attack: 0, health: 2, keywords: ['taunt'], text: '嘲諷', artTheme: 'mirror'
    },
    {
      id: 't_sheep', name: '綿羊', cost: 1, class: 'neutral', type: 'minion',
      tribe: 'beast', attack: 1, health: 1, keywords: [], text: '', artTheme: 'sheep'
    },
    {
      id: 't_frog', name: '青蛙', cost: 0, class: 'neutral', type: 'minion',
      tribe: 'beast', attack: 0, health: 1, keywords: ['taunt'], text: '嘲諷', artTheme: 'frog'
    },
    {
      id: 't_huffer', name: '霍弗', cost: 3, class: 'hunter', type: 'minion',
      tribe: 'beast', attack: 4, health: 2, keywords: ['charge'], text: '衝鋒', artTheme: 'boar'
    },
    {
      id: 't_leokk', name: '雷歐克', cost: 3, class: 'hunter', type: 'minion',
      tribe: 'beast', attack: 2, health: 4, keywords: [], text: '你的其他手下獲得 +1 攻擊力。', artTheme: 'wyvern',
      effects: { aura: { scope: 'other_friendly_minions', atk: 1, hp: 0 } }
    },
    {
      id: 't_misha', name: '米莎', cost: 3, class: 'hunter', type: 'minion',
      tribe: 'beast', attack: 4, health: 4, keywords: ['taunt'], text: '嘲諷', artTheme: 'bear'
    },
    {
      id: 't_snake', name: '毒蛇', cost: 1, class: 'hunter', type: 'minion',
      tribe: 'beast', attack: 1, health: 1, keywords: [], text: '', artTheme: 'snake'
    },
    {
      id: 't_hound', name: '獵犬', cost: 1, class: 'hunter', type: 'minion',
      tribe: 'beast', attack: 1, health: 1, keywords: ['charge'], text: '衝鋒', artTheme: 'wolf'
    },
    {
      id: 't_recruit', name: '白銀之手新兵', cost: 1, class: 'paladin', type: 'minion',
      attack: 1, health: 1, keywords: [], text: '', artTheme: 'paladin_shield'
    },
    {
      id: 't_noble_defender', name: '崇高防禦者', cost: 1, class: 'paladin', type: 'minion',
      attack: 2, health: 1, keywords: [], text: '', artTheme: 'paladin_shield'
    },
    {
      id: 't_battle_axe', name: '重型戰斧', cost: 1, class: 'warrior', type: 'weapon',
      attack: 2, health: 2, keywords: [], text: '', artTheme: 'axe'
    },
    {
      id: 't_wicked_knife', name: '邪惡短刀', cost: 1, class: 'rogue', type: 'weapon',
      attack: 1, health: 2, keywords: [], text: '', artTheme: 'dagger'
    },
    {
      id: 't_defias_bandit', name: '迪菲亞強盜', cost: 1, class: 'rogue', type: 'minion',
      attack: 2, health: 1, keywords: [], text: '', artTheme: 'rogue_mask'
    },
    {
      id: 't_totem_heal', name: '治療圖騰', cost: 1, class: 'shaman', type: 'minion',
      tribe: 'totem', attack: 0, health: 2, keywords: [],
      text: '在你的回合結束時，為所有友方手下恢復 1 點生命值。', artTheme: 'totem_water',
      effects: { turnEnd: [{ op: 'heal', target: 'all_friendly_minions', amount: 1 }] }
    },
    {
      id: 't_totem_searing', name: '灼熱圖騰', cost: 1, class: 'shaman', type: 'minion',
      tribe: 'totem', attack: 1, health: 1, keywords: [], text: '', artTheme: 'totem_fire'
    },
    {
      id: 't_totem_stoneclaw', name: '石爪圖騰', cost: 1, class: 'shaman', type: 'minion',
      tribe: 'totem', attack: 0, health: 2, keywords: ['taunt'], text: '嘲諷', artTheme: 'totem_earth'
    },
    {
      id: 't_totem_wrath', name: '空氣之怒圖騰', cost: 1, class: 'shaman', type: 'minion',
      tribe: 'totem', attack: 0, health: 2, spellDamage: 1, keywords: [],
      text: '法術傷害 +1', artTheme: 'totem_air'
    },
    {
      id: 't_spirit_wolf', name: '幽靈狼', cost: 2, class: 'shaman', type: 'minion',
      attack: 2, health: 3, keywords: ['taunt'], text: '嘲諷', artTheme: 'wolf_spirit'
    },
    {
      id: 't_imp', name: '小鬼', cost: 1, class: 'warlock', type: 'minion',
      tribe: 'demon', attack: 1, health: 1, keywords: [], text: '', artTheme: 'imp'
    },
    {
      id: 't_treant', name: '樹人', cost: 2, class: 'druid', type: 'minion',
      attack: 2, health: 2, keywords: [], text: '', artTheme: 'treant'
    },
    {
      id: 't_treant_taunt', name: '護林樹人', cost: 2, class: 'druid', type: 'minion',
      attack: 2, health: 2, keywords: ['taunt'], text: '嘲諷', artTheme: 'treant'
    },
    {
      id: 't_panther', name: '獵豹', cost: 2, class: 'druid', type: 'minion',
      tribe: 'beast', attack: 3, health: 2, keywords: [], text: '', artTheme: 'panther'
    },
    {
      id: 't_druid_cat', name: '獵豹形態', cost: 5, class: 'druid', type: 'minion',
      tribe: 'beast', attack: 4, health: 2, keywords: ['charge'], text: '衝鋒', artTheme: 'panther'
    },
    {
      id: 't_druid_bear', name: '巨熊形態', cost: 5, class: 'druid', type: 'minion',
      tribe: 'beast', attack: 4, health: 6, keywords: ['taunt'], text: '嘲諷', artTheme: 'bear'
    },
    {
      id: 't_boar_token', name: '剃刀野豬', cost: 1, class: 'neutral', type: 'minion',
      tribe: 'beast', attack: 1, health: 1, keywords: [], text: '', artTheme: 'boar'
    },
    {
      id: 't_damaged_golem', name: '受損的魔像', cost: 1, class: 'neutral', type: 'minion',
      tribe: 'mech', attack: 2, health: 1, keywords: [], text: '', artTheme: 'mech'
    },
    {
      id: 't_murloc_scout', name: '魚人斥候', cost: 1, class: 'neutral', type: 'minion',
      tribe: 'murloc', attack: 1, health: 1, keywords: [], text: '', artTheme: 'murloc'
    },
    {
      id: 't_violet_apprentice', name: '紫羅蘭學徒', cost: 1, class: 'neutral', type: 'minion',
      attack: 1, health: 1, keywords: [], text: '', artTheme: 'arcane'
    },
    {
      id: 't_dragonling', name: '機械幼龍', cost: 1, class: 'neutral', type: 'minion',
      tribe: 'mech', attack: 2, health: 1, keywords: [], text: '', artTheme: 'dragon_mech'
    },
    {
      id: 't_squire', name: '王城侍從', cost: 1, class: 'neutral', type: 'minion',
      attack: 2, health: 2, keywords: [], text: '', artTheme: 'knight'
    },
    {
      id: 't_ashbringer', name: '灰燼使者', cost: 5, class: 'paladin', type: 'weapon',
      attack: 5, health: 3, keywords: [], text: '', artTheme: 'ashbringer'
    },
    {
      id: 't_boom_bot', name: '砰砰機器人', cost: 1, class: 'neutral', type: 'minion',
      tribe: 'mech', attack: 1, health: 1, keywords: [],
      text: '死亡之聲：隨機對一個敵人造成 1 至 4 點傷害。', artTheme: 'boombots',
      effects: { deathrattle: [{ op: 'random_range_damage', target: 'random_enemy', min: 1, max: 4 }] }
    },
    {
      id: 't_spectral_spider', name: '鬼靈蜘蛛', cost: 1, class: 'neutral', type: 'minion',
      attack: 1, health: 1, keywords: [], text: '', artTheme: 'spider'
    },
    {
      id: 't_nerubian', name: '蛛魔戰士', cost: 3, class: 'neutral', type: 'minion',
      tribe: 'undead', attack: 4, health: 4, keywords: [], text: '', artTheme: 'undead'
    },
    {
      id: 't_slime', name: '腐臭軟泥', cost: 1, class: 'neutral', type: 'minion',
      attack: 1, health: 2, keywords: ['taunt'], text: '嘲諷', artTheme: 'ooze'
    },
    {
      id: 't_sapling', name: '活體樹苗', cost: 1, class: 'druid', type: 'minion',
      attack: 1, health: 1, keywords: [], text: '', artTheme: 'treant'
    },
    {
      id: 't_baine', name: '貝恩・血蹄', cost: 4, class: 'neutral', type: 'minion',
      attack: 4, health: 5, keywords: [], text: '', artTheme: 'orc_warrior'
    },
    {
      id: 't_trap_bear', name: '護主灰熊', cost: 3, class: 'hunter', type: 'minion',
      tribe: 'beast', attack: 3, health: 3, keywords: ['taunt'], text: '嘲諷', artTheme: 'bear'
    },
    {
      id: 't_dream_drake', name: '翡翠夢境幼龍', cost: 4, class: 'druid', type: 'minion',
      tribe: 'dragon', attack: 7, health: 6, keywords: [], text: '', artTheme: 'ysera'
    },
    {
      id: 't_dream_sister', name: '歡笑的林精姊妹', cost: 3, class: 'druid', type: 'minion',
      attack: 3, health: 5, keywords: ['elusive'], text: '魔免', artTheme: 'dryad'
    },
    {
      id: 't_dream_awakens', name: '夢境甦醒', cost: 2, class: 'druid', type: 'spell',
      text: '對所有敵人造成 $5 點傷害。', artTheme: 'ysera',
      effects: { spell: [{ op: 'damage', target: 'all_enemies', amount: 5 }] }
    },
    {
      id: 't_dream_nightmare', name: '翡翠祝福', cost: 0, class: 'druid', type: 'spell',
      targetType: 'any_minion',
      text: '賦予一個手下 +4/+4。', artTheme: 'ysera',
      effects: { spell: [{ op: 'buff', target: 'selected', atk: 4, hp: 4 }] }
    }
  ];

  // ============================================================================
  // 200 張可收集基礎卡牌 (c001 - c200)
  // 九大職業各 14 張 (共 126 張) + 中立基礎卡 74 張 = 200 張
  // ============================================================================
  const COLLECTIBLE_CARDS = [
    // ==================== 法師 MAGE (c001 - c014) ====================
    {
      id: 'c001', name: '祕法飛彈', cost: 1, class: 'mage', type: 'spell',
      text: '造成 $3 點傷害，隨機分配給所有敵人。', artTheme: 'arcane_missiles',
      effects: { spell: [{ op: 'missiles', target: 'all_enemies', count: 3 }] }
    },
    {
      id: 'c002', name: '鏡像術', cost: 1, class: 'mage', type: 'spell',
      text: '召喚兩個 0/2 並具有嘲諷的鏡像。', artTheme: 'mirror',
      effects: { spell: [{ op: 'summon', cardId: 't_mirror', count: 2 }] }
    },
    {
      id: 'c003', name: '法力龍鰻', cost: 1, class: 'mage', type: 'minion',
      attack: 1, health: 3, keywords: [],
      text: '每當你施放一個法術，獲得 +1 攻擊力。', artTheme: 'wyrm',
      effects: {
        trigger: { event: 'spell_cast_friendly', effects: [{ op: 'buff', target: 'self', atk: 1, hp: 0 }] }
      }
    },
    {
      id: 'c004', name: '寒冰箭', cost: 2, class: 'mage', type: 'spell',
      targetType: 'any_character',
      text: '對一個角色造成 $3 點傷害，並使其冰凍。', artTheme: 'frost',
      effects: {
        spell: [
          { op: 'damage', target: 'selected', amount: 3 },
          { op: 'freeze', target: 'selected' }
        ]
      }
    },
    {
      id: 'c005', name: '魔爆術', cost: 2, class: 'mage', type: 'spell',
      text: '對所有敵方手下造成 $1 點傷害。', artTheme: 'arcane',
      effects: { spell: [{ op: 'damage', target: 'all_enemy_minions', amount: 1 }] }
    },
    {
      id: 'c006', name: '巫師學徒', cost: 2, class: 'mage', type: 'minion',
      attack: 3, health: 2, keywords: [],
      text: '你的法術消耗減少 (1) 點。', artTheme: 'mage_scholar',
      effects: { aura: { scope: 'spells_cost', costDelta: -1 } }
    },
    {
      id: 'c007', name: '祕法智力', cost: 3, class: 'mage', type: 'spell',
      text: '抽 2 張牌。', artTheme: 'tome',
      effects: { spell: [{ op: 'draw', count: 2 }] }
    },
    {
      id: 'c008', name: '冰霜新星', cost: 3, class: 'mage', type: 'spell',
      text: '冰凍所有敵方手下。', artTheme: 'frost_nova',
      effects: { spell: [{ op: 'freeze', target: 'all_enemy_minions' }] }
    },
    {
      id: 'c009', name: '法術反制', cost: 3, class: 'mage', type: 'secret',
      text: '秘密：當你的對手施放法術時，反制該法術使其無效。', artTheme: 'secret_mage',
      effects: {
        secret: { trigger: 'enemy_casts_spell', effects: [{ op: 'counter_spell' }] }
      }
    },
    {
      id: 'c010', name: '寒冰護體', cost: 3, class: 'mage', type: 'secret',
      text: '秘密：當你的英雄受到攻擊時，獲得 8 點護甲值。', artTheme: 'secret_mage',
      effects: {
        secret: { trigger: 'enemy_attacks_hero', effects: [{ op: 'gain_armor', amount: 8 }] }
      }
    },
    {
      id: 'c011', name: '變形術', cost: 4, class: 'mage', type: 'spell',
      targetType: 'any_minion',
      text: '使一個手下變形為 1/1 的綿羊。', artTheme: 'sheep',
      effects: { spell: [{ op: 'transform', target: 'selected', cardId: 't_sheep' }] }
    },
    {
      id: 'c012', name: '火球術', cost: 4, class: 'mage', type: 'spell',
      targetType: 'any_character',
      text: '造成 $6 點傷害。', artTheme: 'fireball',
      effects: { spell: [{ op: 'damage', target: 'selected', amount: 6 }] }
    },
    {
      id: 'c013', name: '水元素', cost: 4, class: 'mage', type: 'minion',
      tribe: 'elemental', attack: 3, health: 6, keywords: [],
      text: '冰凍任何受到此手下傷害的角色。', artTheme: 'water_elemental',
      effects: { freezeOnDamage: true }
    },
    {
      id: 'c014', name: '烈焰風暴', cost: 7, class: 'mage', type: 'spell',
      text: '對所有敵方手下造成 $4 點傷害。', artTheme: 'flamestrike',
      effects: { spell: [{ op: 'damage', target: 'all_enemy_minions', amount: 4 }] }
    },

    // ==================== 戰士 WARRIOR (c015 - c028) ====================
    {
      id: 'c015', name: '旋風斬', cost: 1, class: 'warrior', type: 'spell',
      text: '對所有手下造成 $1 點傷害。', artTheme: 'whirlwind',
      effects: { spell: [{ op: 'damage', target: 'all_minions', amount: 1 }] }
    },
    {
      id: 'c016', name: '斬殺', cost: 1, class: 'warrior', type: 'spell',
      targetType: 'damaged_enemy_minion',
      text: '消滅一個受傷的敵方手下。', artTheme: 'execute',
      effects: { spell: [{ op: 'destroy', target: 'selected' }] }
    },
    {
      id: 'c017', name: '盾牌猛擊', cost: 1, class: 'warrior', type: 'spell',
      targetType: 'any_minion',
      text: '你每擁有 1 點護甲值，便對一個手下造成 1 點傷害。', artTheme: 'shield_slam',
      effects: { spell: [{ op: 'damage', target: 'selected', amount: 'hero_armor' }] }
    },
    {
      id: 'c018', name: '熾炎戰斧', cost: 2, class: 'warrior', type: 'weapon',
      attack: 3, health: 2, keywords: [], text: '', artTheme: 'fire_axe'
    },
    {
      id: 'c019', name: '英勇打擊', cost: 2, class: 'warrior', type: 'spell',
      text: '本回合賦予你的英雄 +4 攻擊力。', artTheme: 'sword_strike',
      effects: { spell: [{ op: 'buff', target: 'friendly_hero_temp', atk: 4, hp: 0, temp: true }] }
    },
    {
      id: 'c020', name: '順劈斬', cost: 2, class: 'warrior', type: 'spell',
      text: '隨機對兩個敵方手下造成 $2 點傷害。', artTheme: 'cleave',
      effects: { spell: [{ op: 'multi_target_damage', pool: 'enemy_minions', count: 2, amount: 2 }] }
    },
    {
      id: 'c021', name: '嚴酷的監工', cost: 2, class: 'warrior', type: 'minion',
      attack: 2, health: 2, keywords: [], targetType: 'any_minion',
      text: '戰吼：對一個手下造成 1 點傷害，並賦予它 +2 攻擊力。', artTheme: 'taskmaster',
      effects: {
        battlecry: [
          { op: 'damage', target: 'selected', amount: 1 },
          { op: 'buff', target: 'selected', atk: 2, hp: 0 }
        ]
      }
    },
    {
      id: 'c022', name: '鑄甲師', cost: 2, class: 'warrior', type: 'minion',
      attack: 1, health: 4, keywords: [],
      text: '每當一個友方手下受到傷害，獲得 1 點護甲值。', artTheme: 'armorsmith',
      effects: {
        trigger: { event: 'friendly_minion_damaged', effects: [{ op: 'gain_armor', amount: 1 }] }
      }
    },
    {
      id: 'c023', name: '盾牌格擋', cost: 3, class: 'warrior', type: 'spell',
      text: '獲得 5 點護甲值。抽一張牌。', artTheme: 'armor',
      effects: {
        spell: [
          { op: 'gain_armor', amount: 5 },
          { op: 'draw', count: 1 }
        ]
      }
    },
    {
      id: 'c024', name: '暴亂狂戰士', cost: 3, class: 'warrior', type: 'minion',
      attack: 2, health: 4, keywords: [],
      text: '每當一個手下受到傷害，獲得 +1 攻擊力。', artTheme: 'berserker',
      effects: {
        trigger: { event: 'any_minion_damaged', effects: [{ op: 'buff', target: 'self', atk: 1, hp: 0 }] }
      }
    },
    {
      id: 'c025', name: '庫卡隆精英衛士', cost: 4, class: 'warrior', type: 'minion',
      attack: 4, health: 3, keywords: ['charge'], text: '衝鋒', artTheme: 'orc_warrior'
    },
    {
      id: 'c026', name: '阿拉希武器匠', cost: 4, class: 'warrior', type: 'minion',
      attack: 3, health: 3, keywords: [],
      text: '戰吼：裝備一把 2/2 的重型戰斧。', artTheme: 'weaponsmith',
      effects: { battlecry: [{ op: 'equip_weapon', cardId: 't_battle_axe' }] }
    },
    {
      id: 'c027', name: '奧金斧', cost: 5, class: 'warrior', type: 'weapon',
      attack: 5, health: 2, keywords: [], text: '', artTheme: 'reaper_axe'
    },
    {
      id: 'c028', name: '戰歌督軍格羅姆', cost: 8, class: 'warrior', type: 'minion',
      attack: 4, health: 9, keywords: ['charge'],
      text: '衝鋒。受傷時具有 +6 攻擊力。', artTheme: 'grommash',
      effects: { enrage: { atk: 6 } }
    },

    // ==================== 獵人 HUNTER (c029 - c042) ====================
    {
      id: 'c029', name: '獵人印記', cost: 1, class: 'hunter', type: 'spell',
      targetType: 'any_minion',
      text: '使一個手下的生命值變為 1。', artTheme: 'hunters_mark',
      effects: { spell: [{ op: 'set_stats', target: 'selected', hp: 1 }] }
    },
    {
      id: 'c030', name: '祕法射擊', cost: 1, class: 'hunter', type: 'spell',
      targetType: 'any_character',
      text: '造成 $2 點傷害。', artTheme: 'arrow_arcane',
      effects: { spell: [{ op: 'damage', target: 'selected', amount: 2 }] }
    },
    {
      id: 'c031', name: '森林狼', cost: 1, class: 'hunter', type: 'minion',
      tribe: 'beast', attack: 1, health: 1, keywords: [],
      text: '你的其他野獸獲得 +1 攻擊力。', artTheme: 'wolf',
      effects: { aura: { scope: 'friendly_beasts', atk: 1, hp: 0 } }
    },
    {
      id: 'c032', name: '冰凍陷阱', cost: 2, class: 'hunter', type: 'secret',
      text: '秘密：當一個敵方手下攻擊時，將其移回擁有者的手牌，並且消耗增加 (2) 點。', artTheme: 'secret_hunter',
      effects: {
        secret: { trigger: 'enemy_minion_attacks', effects: [{ op: 'return_to_hand', target: 'attacker', costDelta: 2 }] }
      }
    },
    {
      id: 'c033', name: '爆炸陷阱', cost: 2, class: 'hunter', type: 'secret',
      text: '秘密：當你的英雄受到攻擊時，對所有敵人造成 $2 點傷害。', artTheme: 'secret_hunter',
      effects: {
        secret: { trigger: 'enemy_attacks_hero', effects: [{ op: 'damage', target: 'all_enemies', amount: 2 }] }
      }
    },
    {
      id: 'c034', name: '毒蛇陷阱', cost: 2, class: 'hunter', type: 'secret',
      text: '秘密：當你的一個手下受到攻擊時，召喚三條 1/1 的毒蛇。', artTheme: 'secret_hunter',
      effects: {
        secret: { trigger: 'friendly_minion_attacked', effects: [{ op: 'summon', cardId: 't_snake', count: 3 }] }
      }
    },
    {
      id: 'c035', name: '食腐土狼', cost: 2, class: 'hunter', type: 'minion',
      tribe: 'beast', attack: 2, health: 2, keywords: [],
      text: '每當一個友方野獸死亡，獲得 +2/+1。', artTheme: 'hyena',
      effects: {
        trigger: { event: 'friendly_beast_died', effects: [{ op: 'buff', target: 'self', atk: 2, hp: 1 }] }
      }
    },
    {
      id: 'c036', name: '動物夥伴', cost: 3, class: 'hunter', type: 'spell',
      text: '隨機召喚一個野獸夥伴（霍弗、雷歐克或米莎）。', artTheme: 'bear',
      effects: { spell: [{ op: 'summon_random', pool: ['t_huffer', 't_leokk', 't_misha'], count: 1 }] }
    },
    {
      id: 'c037', name: '殺戮命令', cost: 3, class: 'hunter', type: 'spell',
      targetType: 'any_character',
      text: '造成 $3 點傷害。若你場上有野獸，改為造成 $5 點傷害。', artTheme: 'fang_strike',
      effects: {
        spell: [{
          op: 'conditional', cond: 'has_beast',
          then: [{ op: 'damage', target: 'selected', amount: 5 }],
          else: [{ op: 'damage', target: 'selected', amount: 3 }]
        }]
      }
    },
    {
      id: 'c038', name: '關門放狗', cost: 3, class: 'hunter', type: 'spell',
      text: '場上每有一個敵方手下，便召喚一隻 1/1 並具有衝鋒的獵犬。', artTheme: 'wolf',
      effects: { spell: [{ op: 'summon_per_enemy_minion', cardId: 't_hound' }] }
    },
    {
      id: 'c039', name: '鷹角長弓', cost: 3, class: 'hunter', type: 'weapon',
      attack: 3, health: 2, keywords: [],
      text: '每當一個友方秘密觸發，獲得 +1 耐久度。', artTheme: 'bow',
      effects: {
        trigger: { event: 'friendly_secret_revealed', effects: [{ op: 'buff', target: 'friendly_weapon', atk: 0, hp: 1 }] }
      }
    },
    {
      id: 'c040', name: '馴獸師', cost: 4, class: 'hunter', type: 'minion',
      attack: 4, health: 3, keywords: [], targetType: 'friendly_beast',
      text: '戰吼：賦予一個友方野獸 +2/+2 與嘲諷。', artTheme: 'houndmaster',
      effects: { battlecry: [{ op: 'buff', target: 'selected', atk: 2, hp: 2, keywords: ['taunt'] }] }
    },
    {
      id: 'c041', name: '多重射擊', cost: 4, class: 'hunter', type: 'spell',
      text: '隨機對兩個敵方手下造成 $3 點傷害。', artTheme: 'multishot',
      effects: { spell: [{ op: 'multi_target_damage', pool: 'enemy_minions', count: 2, amount: 3 }] }
    },
    {
      id: 'c042', name: '長鬃草原獅', cost: 6, class: 'hunter', type: 'minion',
      tribe: 'beast', attack: 6, health: 5, keywords: [],
      text: '死亡之聲：召喚兩隻 2/2 的土狼（野獸）。', artTheme: 'lion',
      effects: { deathrattle: [{ op: 'summon_custom', name: '土狼', tribe: 'beast', atk: 2, hp: 2, count: 2, artTheme: 'hyena' }] }
    },

    // ==================== 聖騎士 PALADIN (c043 - c056) ====================
    {
      id: 'c043', name: '力量祝福', cost: 1, class: 'paladin', type: 'spell',
      targetType: 'any_minion',
      text: '賦予一個手下 +3 攻擊力。', artTheme: 'holy_might',
      effects: { spell: [{ op: 'buff', target: 'selected', atk: 3, hp: 0 }] }
    },
    {
      id: 'c044', name: '謙遜', cost: 1, class: 'paladin', type: 'spell',
      targetType: 'any_minion',
      text: '使一個手下的攻擊力變為 1。', artTheme: 'humility',
      effects: { spell: [{ op: 'set_stats', target: 'selected', atk: 1 }] }
    },
    {
      id: 'c045', name: '保護之手', cost: 1, class: 'paladin', type: 'spell',
      targetType: 'any_minion',
      text: '賦予一個手下聖盾術。', artTheme: 'divine_shield',
      effects: { spell: [{ op: 'buff', target: 'selected', atk: 0, hp: 0, keywords: ['divineShield'] }] }
    },
    {
      id: 'c046', name: '崇高犧牲', cost: 1, class: 'paladin', type: 'secret',
      text: '秘密：當一個敵人攻擊時，召喚一個 2/1 的崇高防禦者成為新的攻擊目標。', artTheme: 'secret_paladin',
      effects: {
        secret: { trigger: 'enemy_attacks_any', effects: [{ op: 'redirect_to_new_minion', cardId: 't_noble_defender' }] }
      }
    },
    {
      id: 'c047', name: '復仇', cost: 1, class: 'paladin', type: 'secret',
      text: '秘密：當你的一個手下死亡時，隨機賦予另一個友方手下 +3/+2。', artTheme: 'secret_paladin',
      effects: {
        secret: { trigger: 'friendly_minion_dies', effects: [{ op: 'buff', target: 'random_friendly_minion', atk: 3, hp: 2 }] }
      }
    },
    {
      id: 'c048', name: '聖光的正義', cost: 1, class: 'paladin', type: 'weapon',
      attack: 1, health: 4, keywords: [], text: '', artTheme: 'hammer'
    },
    {
      id: 'c049', name: '生而平等', cost: 2, class: 'paladin', type: 'spell',
      text: '使所有手下的生命值變為 1。', artTheme: 'scales_light',
      effects: { spell: [{ op: 'set_stats', target: 'all_minions', hp: 1 }] }
    },
    {
      id: 'c050', name: '聖光術', cost: 2, class: 'paladin', type: 'spell',
      targetType: 'any_character',
      text: '恢復 6 點生命值。', artTheme: 'holy_light',
      effects: { spell: [{ op: 'heal', target: 'selected', amount: 6 }] }
    },
    {
      id: 'c051', name: '奧多爾護衛者', cost: 3, class: 'paladin', type: 'minion',
      attack: 3, health: 3, keywords: [], targetType: 'enemy_minion',
      text: '戰吼：使一個敵方手下的攻擊力變為 1。', artTheme: 'paladin_knight',
      effects: { battlecry: [{ op: 'set_stats', target: 'selected', atk: 1 }] }
    },
    {
      id: 'c052', name: '真銀聖劍', cost: 4, class: 'paladin', type: 'weapon',
      attack: 4, health: 2, keywords: [],
      text: '每當你的英雄攻擊時，為你的英雄恢復 2 點生命值。', artTheme: 'silver_sword',
      effects: { onHeroAttack: [{ op: 'heal', target: 'friendly_hero', amount: 2 }] }
    },
    {
      id: 'c053', name: '奉獻', cost: 4, class: 'paladin', type: 'spell',
      text: '對所有敵人造成 $2 點傷害。', artTheme: 'consecration',
      effects: { spell: [{ op: 'damage', target: 'all_enemies', amount: 2 }] }
    },
    {
      id: 'c054', name: '王者祝福', cost: 4, class: 'paladin', type: 'spell',
      targetType: 'any_minion',
      text: '賦予一個手下 +4/+4。', artTheme: 'crown_light',
      effects: { spell: [{ op: 'buff', target: 'selected', atk: 4, hp: 4 }] }
    },
    {
      id: 'c055', name: '憤怒之錘', cost: 4, class: 'paladin', type: 'spell',
      targetType: 'any_character',
      text: '造成 $3 點傷害。抽一張牌。', artTheme: 'hammer_wrath',
      effects: {
        spell: [
          { op: 'damage', target: 'selected', amount: 3 },
          { op: 'draw', count: 1 }
        ]
      }
    },
    {
      id: 'c056', name: '列王守衛', cost: 7, class: 'paladin', type: 'minion',
      attack: 5, health: 6, keywords: [],
      text: '戰吼：為你的英雄恢復 6 點生命值。', artTheme: 'guardian_kings',
      effects: { battlecry: [{ op: 'heal', target: 'friendly_hero', amount: 6 }] }
    },

    // ==================== 牧師 PRIEST (c057 - c070) ====================
    {
      id: 'c057', name: '治療之環', cost: 0, class: 'priest', type: 'spell',
      text: '為所有手下恢復 4 點生命值。', artTheme: 'circle_healing',
      effects: { spell: [{ op: 'heal', target: 'all_minions', amount: 4 }] }
    },
    {
      id: 'c058', name: '沉默術', cost: 0, class: 'priest', type: 'spell',
      targetType: 'any_minion',
      text: '沉默一個手下。', artTheme: 'silence',
      effects: { spell: [{ op: 'silence', target: 'selected' }] }
    },
    {
      id: 'c059', name: '北郡教士', cost: 1, class: 'priest', type: 'minion',
      attack: 1, health: 3, keywords: [],
      text: '每當一個手下受到治療時，抽一張牌。', artTheme: 'cleric',
      effects: {
        trigger: { event: 'minion_healed', effects: [{ op: 'draw', count: 1 }] }
      }
    },
    {
      id: 'c060', name: '真言術：盾', cost: 1, class: 'priest', type: 'spell',
      targetType: 'any_minion',
      text: '賦予一個手下 +2 生命值。抽一張牌。', artTheme: 'power_shield',
      effects: {
        spell: [
          { op: 'buff', target: 'selected', atk: 0, hp: 2 },
          { op: 'draw', count: 1 }
        ]
      }
    },
    {
      id: 'c061', name: '神聖懲擊', cost: 1, class: 'priest', type: 'spell',
      targetType: 'any_character',
      text: '造成 $3 點傷害。', artTheme: 'smite',
      effects: { spell: [{ op: 'damage', target: 'selected', amount: 3 }] }
    },
    {
      id: 'c062', name: '心靈視界', cost: 1, class: 'priest', type: 'spell',
      text: '隨機複製對手手牌中的一張牌，並放入你的手牌。', artTheme: 'mind_vision',
      effects: { spell: [{ op: 'copy_enemy_cards', source: 'hand', count: 1 }] }
    },
    {
      id: 'c063', name: '暗言術：痛', cost: 2, class: 'priest', type: 'spell',
      targetType: 'attack_le_3_enemy_minion',
      text: '消滅一個攻擊力小於或等於 3 的敵方手下。', artTheme: 'shadow_pain',
      effects: { spell: [{ op: 'destroy', target: 'selected' }] }
    },
    {
      id: 'c064', name: '神聖之靈', cost: 2, class: 'priest', type: 'spell',
      targetType: 'any_minion',
      text: '使一個手下的生命值加倍。', artTheme: 'divine_spirit',
      effects: { spell: [{ op: 'double_health', target: 'selected' }] }
    },
    {
      id: 'c065', name: '心靈之火', cost: 1, class: 'priest', type: 'spell',
      targetType: 'any_minion',
      text: '使一個手下的攻擊力變為等同於其生命值。', artTheme: 'inner_fire',
      effects: { spell: [{ op: 'inner_fire', target: 'selected' }] }
    },
    {
      id: 'c066', name: '暗言術：死', cost: 3, class: 'priest', type: 'spell',
      targetType: 'attack_ge_5_enemy_minion',
      text: '消滅一個攻擊力大於或等於 5 的敵方手下。', artTheme: 'shadow_death',
      effects: { spell: [{ op: 'destroy', target: 'selected' }] }
    },
    {
      id: 'c067', name: '思維竊取', cost: 3, class: 'priest', type: 'spell',
      text: '複製對手牌庫中的 2 張牌，並放入你的手牌。', artTheme: 'thoughtsteal',
      effects: { spell: [{ op: 'copy_enemy_cards', source: 'deck', count: 2 }] }
    },
    {
      id: 'c068', name: '神聖新星', cost: 5, class: 'priest', type: 'spell',
      text: '對所有敵人造成 $2 點傷害，並為所有友方角色恢復 2 點生命值。', artTheme: 'holy_nova',
      effects: {
        spell: [
          { op: 'damage', target: 'all_enemies', amount: 2 },
          { op: 'heal', target: 'all_friendly_characters', amount: 2 }
        ]
      }
    },
    {
      id: 'c069', name: '聖殿執行者', cost: 6, class: 'priest', type: 'minion',
      attack: 6, health: 6, keywords: [], targetType: 'friendly_minion',
      text: '戰吼：賦予一個友方手下 +3 生命值。', artTheme: 'templar',
      effects: { battlecry: [{ op: 'buff', target: 'selected', atk: 0, hp: 3 }] }
    },
    {
      id: 'c070', name: '精神控制', cost: 10, class: 'priest', type: 'spell',
      targetType: 'enemy_minion',
      text: '取得一個敵方手下的控制權。', artTheme: 'mind_control',
      effects: { spell: [{ op: 'mind_control', target: 'selected' }] }
    },

    // ==================== 盜賊 ROGUE (c071 - c084) ====================
    {
      id: 'c071', name: '背刺', cost: 0, class: 'rogue', type: 'spell',
      targetType: 'undamaged_minion',
      text: '對一個未受傷的手下造成 $2 點傷害。', artTheme: 'backstab',
      effects: { spell: [{ op: 'damage', target: 'selected', amount: 2 }] }
    },
    {
      id: 'c072', name: '暗影步', cost: 0, class: 'rogue', type: 'spell',
      targetType: 'friendly_minion',
      text: '將一個友方手下移回你的手牌，它的法力消耗減少 (2) 點。', artTheme: 'shadowstep',
      effects: { spell: [{ op: 'return_to_hand', target: 'selected', costDelta: -2 }] }
    },
    {
      id: 'c073', name: '致命毒藥', cost: 1, class: 'rogue', type: 'spell',
      text: '賦予你的武器 +2 攻擊力。', artTheme: 'poison',
      effects: { spell: [{ op: 'buff', target: 'friendly_weapon', atk: 2, hp: 0 }] }
    },
    {
      id: 'c074', name: '冷血', cost: 1, class: 'rogue', type: 'spell',
      targetType: 'any_minion',
      text: '賦予一個手下 +2 攻擊力。連擊：改為 +4 攻擊力。', artTheme: 'cold_blood',
      effects: {
        spell: [{ op: 'buff', target: 'selected', atk: 2, hp: 0 }],
        comboMode: 'replace',
        combo: [{ op: 'buff', target: 'selected', atk: 4, hp: 0 }]
      }
    },
    {
      id: 'c075', name: '迪菲亞頭目', cost: 2, class: 'rogue', type: 'minion',
      attack: 2, health: 2, keywords: [],
      text: '連擊：召喚一個 2/1 的迪菲亞強盜。', artTheme: 'rogue_mask',
      effects: {
        comboMode: 'bonus',
        combo: [{ op: 'summon', cardId: 't_defias_bandit', count: 1 }]
      }
    },
    {
      id: 'c076', name: '刺骨', cost: 2, class: 'rogue', type: 'spell',
      targetType: 'any_character',
      text: '造成 $2 點傷害。連擊：改為造成 $4 點傷害。', artTheme: 'eviscerate',
      effects: {
        spell: [{ op: 'damage', target: 'selected', amount: 2 }],
        comboMode: 'replace',
        combo: [{ op: 'damage', target: 'selected', amount: 4 }]
      }
    },
    {
      id: 'c077', name: '悶棍', cost: 2, class: 'rogue', type: 'spell',
      targetType: 'enemy_minion',
      text: '將一個敵方手下移回對手的手牌。', artTheme: 'sap',
      effects: { spell: [{ op: 'return_to_hand', target: 'selected', costDelta: 0 }] }
    },
    {
      id: 'c078', name: '毒刃', cost: 2, class: 'rogue', type: 'spell',
      targetType: 'any_character',
      text: '造成 $1 點傷害。抽一張牌。', artTheme: 'dagger',
      effects: {
        spell: [
          { op: 'damage', target: 'selected', amount: 1 },
          { op: 'draw', count: 1 }
        ]
      }
    },
    {
      id: 'c079', name: '刀扇', cost: 3, class: 'rogue', type: 'spell',
      text: '對所有敵方手下造成 $1 點傷害。抽一張牌。', artTheme: 'fan_knives',
      effects: {
        spell: [
          { op: 'damage', target: 'all_enemy_minions', amount: 1 },
          { op: 'draw', count: 1 }
        ]
      }
    },
    {
      id: 'c080', name: '軍情七處特工', cost: 3, class: 'rogue', type: 'minion',
      attack: 3, health: 3, keywords: [], targetType: 'any_character',
      text: '連擊：造成 2 點傷害。', artTheme: 'si7',
      effects: {
        comboTargetOnly: true,
        comboMode: 'bonus',
        combo: [{ op: 'damage', target: 'selected', amount: 2 }]
      }
    },
    {
      id: 'c081', name: '劍刃亂舞', cost: 4, class: 'rogue', type: 'spell',
      text: '摧毀你的武器，並對所有敵方手下造成等同其攻擊力的傷害。', artTheme: 'blade_flurry',
      effects: {
        spell: [
          { op: 'damage', target: 'all_enemy_minions', amount: 'weapon_attack' },
          { op: 'destroy', target: 'friendly_weapon' }
        ]
      }
    },
    {
      id: 'c082', name: '刺客之刃', cost: 5, class: 'rogue', type: 'weapon',
      attack: 3, health: 4, keywords: [], text: '', artTheme: 'assassin_blade'
    },
    {
      id: 'c083', name: '刺殺', cost: 5, class: 'rogue', type: 'spell',
      targetType: 'enemy_minion',
      text: '消滅一個敵方手下。', artTheme: 'assassinate',
      effects: { spell: [{ op: 'destroy', target: 'selected' }] }
    },
    {
      id: 'c084', name: '疾跑', cost: 7, class: 'rogue', type: 'spell',
      text: '抽 4 張牌。', artTheme: 'sprint',
      effects: { spell: [{ op: 'draw', count: 4 }] }
    },

    // ==================== 薩滿 SHAMAN (c085 - c098) ====================
    {
      id: 'c085', name: '先祖治療', cost: 0, class: 'shaman', type: 'spell',
      targetType: 'any_minion',
      text: '為一個手下恢復所有生命值，並賦予它嘲諷。', artTheme: 'totem_water',
      effects: {
        spell: [
          { op: 'heal', target: 'selected', amount: 99 },
          { op: 'buff', target: 'selected', atk: 0, hp: 0, keywords: ['taunt'] }
        ]
      }
    },
    {
      id: 'c086', name: '大地震擊', cost: 1, class: 'shaman', type: 'spell',
      targetType: 'any_minion',
      text: '沉默一個手下，然後對其造成 $1 點傷害。', artTheme: 'earth_shock',
      effects: {
        spell: [
          { op: 'silence', target: 'selected' },
          { op: 'damage', target: 'selected', amount: 1 }
        ]
      }
    },
    {
      id: 'c087', name: '閃電箭', cost: 1, class: 'shaman', type: 'spell',
      overload: 1, targetType: 'any_character',
      text: '造成 $3 點傷害。超載：(1)', artTheme: 'lightning',
      effects: { spell: [{ op: 'damage', target: 'selected', amount: 3 }] }
    },
    {
      id: 'c088', name: '石化武器', cost: 2, class: 'shaman', type: 'spell',
      targetType: 'friendly_character',
      text: '本回合賦予一個友方角色 +3 攻擊力。', artTheme: 'rockbiter',
      effects: { spell: [{ op: 'buff', target: 'selected', atk: 3, hp: 0, temp: true }] }
    },
    {
      id: 'c089', name: '火舌圖騰', cost: 2, class: 'shaman', type: 'minion',
      tribe: 'totem', attack: 0, health: 3, keywords: [],
      text: '相鄰的手下獲得 +2 攻擊力。', artTheme: 'totem_fire',
      effects: { aura: { scope: 'adjacent_minions', atk: 2, hp: 0 } }
    },
    {
      id: 'c090', name: '風怒術', cost: 2, class: 'shaman', type: 'spell',
      targetType: 'any_minion',
      text: '賦予一個手下風怒。', artTheme: 'windfury',
      effects: { spell: [{ op: 'buff', target: 'selected', atk: 0, hp: 0, keywords: ['windfury'] }] }
    },
    {
      id: 'c091', name: '妖術', cost: 3, class: 'shaman', type: 'spell',
      targetType: 'any_minion',
      text: '使一個手下變形為 0/1 並具有嘲諷的青蛙。', artTheme: 'frog',
      effects: { spell: [{ op: 'transform', target: 'selected', cardId: 't_frog' }] }
    },
    {
      id: 'c092', name: '野性狼魂', cost: 3, class: 'shaman', type: 'spell',
      overload: 2,
      text: '召喚兩隻 2/3 並具有嘲諷的幽靈狼。超載：(2)', artTheme: 'wolf_spirit',
      effects: { spell: [{ op: 'summon', cardId: 't_spirit_wolf', count: 2 }] }
    },
    {
      id: 'c093', name: '閃電風暴', cost: 3, class: 'shaman', type: 'spell',
      overload: 2,
      text: '對所有敵方手下造成 $3 點傷害。超載：(2)', artTheme: 'lightning_storm',
      effects: { spell: [{ op: 'damage', target: 'all_enemy_minions', amount: 3 }] }
    },
    {
      id: 'c094', name: '法力之潮圖騰', cost: 3, class: 'shaman', type: 'minion',
      tribe: 'totem', attack: 0, health: 3, keywords: [],
      text: '在你的回合結束時，抽一張牌。', artTheme: 'totem_water',
      effects: { turnEnd: [{ op: 'draw', count: 1 }] }
    },
    {
      id: 'c095', name: '無羈元素', cost: 3, class: 'shaman', type: 'minion',
      tribe: 'elemental', attack: 2, health: 4, keywords: [],
      text: '每當你打出一張具有超載的牌，獲得 +1/+1。', artTheme: 'air_elemental',
      effects: {
        trigger: { event: 'overload_card_played', effects: [{ op: 'buff', target: 'self', atk: 1, hp: 1 }] }
      }
    },
    {
      id: 'c096', name: '嗜血術', cost: 5, class: 'shaman', type: 'spell',
      text: '本回合賦予你的所有手下 +3 攻擊力。', artTheme: 'bloodlust',
      effects: { spell: [{ op: 'buff', target: 'all_friendly_minions', atk: 3, hp: 0, temp: true }] }
    },
    {
      id: 'c097', name: '毀滅之錘', cost: 5, class: 'shaman', type: 'weapon',
      overload: 2, attack: 2, health: 8, keywords: ['windfury'],
      text: '風怒。超載：(2)', artTheme: 'doomhammer'
    },
    {
      id: 'c098', name: '火元素', cost: 6, class: 'shaman', type: 'minion',
      tribe: 'elemental', attack: 6, health: 5, keywords: [], targetType: 'any_character',
      text: '戰吼：造成 3 點傷害。', artTheme: 'fire_elemental',
      effects: { battlecry: [{ op: 'damage', target: 'selected', amount: 3 }] }
    },

    // ==================== 術士 WARLOCK (c099 - c112) ====================
    {
      id: 'c099', name: '死亡纏繞', cost: 1, class: 'warlock', type: 'spell',
      targetType: 'any_minion',
      text: '對一個手下造成 $1 點傷害。若因此將其消滅，抽一張牌。', artTheme: 'mortal_coil',
      effects: { spell: [{ op: 'mortal_coil', target: 'selected', amount: 1 }] }
    },
    {
      id: 'c100', name: '靈魂之火', cost: 1, class: 'warlock', type: 'spell',
      targetType: 'any_character',
      text: '造成 $4 點傷害。隨機棄一張牌。', artTheme: 'soulfire',
      effects: {
        spell: [
          { op: 'damage', target: 'selected', amount: 4 },
          { op: 'discard_random', count: 1 }
        ]
      }
    },
    {
      id: 'c101', name: '虛空行者', cost: 1, class: 'warlock', type: 'minion',
      tribe: 'demon', attack: 1, health: 3, keywords: ['taunt'],
      text: '嘲諷', artTheme: 'voidwalker'
    },
    {
      id: 'c102', name: '烈焰小鬼', cost: 1, class: 'warlock', type: 'minion',
      tribe: 'demon', attack: 3, health: 2, keywords: [],
      text: '戰吼：對你的英雄造成 3 點傷害。', artTheme: 'flame_imp',
      effects: { battlecry: [{ op: 'damage', target: 'friendly_hero', amount: 3 }] }
    },
    {
      id: 'c103', name: '惡魔之火', cost: 2, class: 'warlock', type: 'spell',
      targetType: 'any_minion',
      text: '對一個手下造成 $2 點傷害；若目標為友方惡魔，改為賦予它 +2/+2。', artTheme: 'demonfire',
      effects: { spell: [{ op: 'demonfire', target: 'selected', dmg: 2, atk: 2, hp: 2 }] }
    },
    {
      id: 'c104', name: '吸取生命', cost: 3, class: 'warlock', type: 'spell',
      targetType: 'any_character',
      text: '造成 $2 點傷害。為你的英雄恢復 2 點生命值。', artTheme: 'drain_life',
      effects: {
        spell: [
          { op: 'damage', target: 'selected', amount: 2 },
          { op: 'heal', target: 'friendly_hero', amount: 2 }
        ]
      }
    },
    {
      id: 'c105', name: '暗影箭', cost: 3, class: 'warlock', type: 'spell',
      targetType: 'any_minion',
      text: '對一個手下造成 $4 點傷害。', artTheme: 'shadow_bolt',
      effects: { spell: [{ op: 'damage', target: 'selected', amount: 4 }] }
    },
    {
      id: 'c106', name: '小鬼首領', cost: 3, class: 'warlock', type: 'minion',
      tribe: 'demon', attack: 2, health: 4, keywords: [],
      text: '每當此手下受到傷害，召喚一個 1/1 的小鬼。', artTheme: 'imp',
      effects: {
        trigger: { event: 'self_damaged', effects: [{ op: 'summon', cardId: 't_imp', count: 1 }] }
      }
    },
    {
      id: 'c107', name: '地獄烈焰', cost: 4, class: 'warlock', type: 'spell',
      text: '對所有角色造成 $3 點傷害。', artTheme: 'hellfire',
      effects: { spell: [{ op: 'damage', target: 'all_characters', amount: 3 }] }
    },
    {
      id: 'c108', name: '深淵領主', cost: 4, class: 'warlock', type: 'minion',
      tribe: 'demon', attack: 5, health: 6, keywords: [],
      text: '戰吼：對你的英雄造成 5 點傷害。', artTheme: 'pit_lord',
      effects: { battlecry: [{ op: 'damage', target: 'friendly_hero', amount: 5 }] }
    },
    {
      id: 'c109', name: '末日守衛', cost: 5, class: 'warlock', type: 'minion',
      tribe: 'demon', attack: 5, health: 7, keywords: ['charge'],
      text: '衝鋒。戰吼：隨機棄兩張牌。', artTheme: 'doomguard',
      effects: { battlecry: [{ op: 'discard_random', count: 2 }] }
    },
    {
      id: 'c110', name: '靈魂虹吸', cost: 6, class: 'warlock', type: 'spell',
      targetType: 'any_minion',
      text: '消滅一個手下。為你的英雄恢復 3 點生命值。', artTheme: 'siphon_soul',
      effects: {
        spell: [
          { op: 'destroy', target: 'selected' },
          { op: 'heal', target: 'friendly_hero', amount: 3 }
        ]
      }
    },
    {
      id: 'c111', name: '恐懼地獄火', cost: 6, class: 'warlock', type: 'minion',
      tribe: 'demon', attack: 6, health: 6, keywords: [],
      text: '戰吼：對所有其他角色造成 1 點傷害。', artTheme: 'infernal',
      effects: { battlecry: [{ op: 'damage', target: 'all_other_characters', amount: 1 }] }
    },
    {
      id: 'c112', name: '扭曲虛空', cost: 8, class: 'warlock', type: 'spell',
      text: '消滅所有手下。', artTheme: 'twisting_nether',
      effects: { spell: [{ op: 'destroy', target: 'all_minions' }] }
    },

    // ==================== 德魯伊 DRUID (c113 - c126) ====================
    {
      id: 'c113', name: '啟動', cost: 0, class: 'druid', type: 'spell',
      text: '本回合獲得 2 顆法力水晶。', artTheme: 'innervate',
      effects: { spell: [{ op: 'gain_mana', amount: 2, mode: 'temp' }] }
    },
    {
      id: 'c114', name: '月火術', cost: 0, class: 'druid', type: 'spell',
      targetType: 'any_character',
      text: '造成 $1 點傷害。', artTheme: 'moonfire',
      effects: { spell: [{ op: 'damage', target: 'selected', amount: 1 }] }
    },
    {
      id: 'c115', name: '爪擊', cost: 1, class: 'druid', type: 'spell',
      text: '本回合賦予你的英雄 +2 攻擊力，並獲得 2 點護甲值。', artTheme: 'claw_leaf',
      effects: {
        spell: [
          { op: 'buff', target: 'friendly_hero_temp', atk: 2, hp: 0, temp: true },
          { op: 'gain_armor', amount: 2 }
        ]
      }
    },
    {
      id: 'c116', name: '野性印記', cost: 2, class: 'druid', type: 'spell',
      targetType: 'any_minion',
      text: '賦予一個手下嘲諷與 +2/+2。', artTheme: 'mark_wild',
      effects: { spell: [{ op: 'buff', target: 'selected', atk: 2, hp: 2, keywords: ['taunt'] }] }
    },
    {
      id: 'c117', name: '野性成長', cost: 2, class: 'druid', type: 'spell',
      text: '獲得一顆空的法力水晶。（十費時獲得超額法力抽牌）', artTheme: 'wild_growth',
      effects: { spell: [{ op: 'gain_mana', amount: 1, mode: 'empty_crystal' }] }
    },
    {
      id: 'c118', name: '野性之力', cost: 2, class: 'druid', type: 'spell',
      text: '抉擇：賦予你的手下 +1/+1；或召喚一隻 3/2 的獵豹。', artTheme: 'panther',
      effects: {
        chooseOne: [
          {
            label: '領袖咆哮', desc: '賦予你的所有手下 +1/+1', targetType: 'none',
            effects: [{ op: 'buff', target: 'all_friendly_minions', atk: 1, hp: 1 }]
          },
          {
            label: '召喚獵豹', desc: '召喚一隻 3/2 的獵豹', targetType: 'none',
            effects: [{ op: 'summon', cardId: 't_panther', count: 1 }]
          }
        ]
      }
    },
    {
      id: 'c119', name: '憤怒', cost: 2, class: 'druid', type: 'spell',
      targetType: 'any_minion',
      text: '抉擇：對一個手下造成 $3 點傷害；或造成 $1 點傷害並抽一張牌。', artTheme: 'nature_wrath',
      effects: {
        chooseOne: [
          {
            label: '自然重擊', desc: '對目標手下造成 $3 點傷害', targetType: 'any_minion',
            effects: [{ op: 'damage', target: 'selected', amount: 3 }]
          },
          {
            label: '荊棘穿刺', desc: '對目標手下造成 $1 點傷害並抽一張牌', targetType: 'any_minion',
            effects: [{ op: 'damage', target: 'selected', amount: 1 }, { op: 'draw', count: 1 }]
          }
        ]
      }
    },
    {
      id: 'c120', name: '野蠻咆哮', cost: 3, class: 'druid', type: 'spell',
      text: '本回合賦予你的所有角色 +2 攻擊力。', artTheme: 'savage_roar',
      effects: {
        spell: [
          { op: 'buff', target: 'all_friendly_minions', atk: 2, hp: 0, temp: true },
          { op: 'buff', target: 'friendly_hero_temp', atk: 2, hp: 0, temp: true }
        ]
      }
    },
    {
      id: 'c121', name: '治療之觸', cost: 3, class: 'druid', type: 'spell',
      targetType: 'any_character',
      text: '恢復 8 點生命值。', artTheme: 'healing_touch',
      effects: { spell: [{ op: 'heal', target: 'selected', amount: 8 }] }
    },
    {
      id: 'c122', name: '揮擊', cost: 4, class: 'druid', type: 'spell',
      targetType: 'enemy_character',
      text: '對一個敵人造成 $4 點傷害，並對所有其他敵人造成 $1 點傷害。', artTheme: 'swipe',
      effects: { spell: [{ op: 'swipe', target: 'selected', primary: 4, secondary: 1 }] }
    },
    {
      id: 'c123', name: '叢林守護者', cost: 4, class: 'druid', type: 'minion',
      attack: 2, health: 4, keywords: [], targetType: 'any_minion',
      text: '抉擇：造成 2 點傷害；或沉默一個手下。', artTheme: 'keeper_grove',
      effects: {
        chooseOne: [
          {
            label: '月光射線', desc: '造成 2 點傷害', targetType: 'any_character',
            effects: [{ op: 'damage', target: 'selected', amount: 2 }]
          },
          {
            label: '森林寧靜', desc: '沉默一個手下', targetType: 'any_minion',
            effects: [{ op: 'silence', target: 'selected' }]
          }
        ]
      }
    },
    {
      id: 'c124', name: '利爪德魯伊', cost: 5, class: 'druid', type: 'minion',
      attack: 4, health: 4, keywords: [],
      text: '抉擇：變形為 4/2 衝鋒獵豹；或變形為 4/6 嘲諷巨熊。', artTheme: 'bear',
      effects: {
        chooseOne: [
          {
            label: '獵豹形態', desc: '4/2 並具有衝鋒', targetType: 'none',
            effects: [{ op: 'transform_self', cardId: 't_druid_cat' }]
          },
          {
            label: '巨熊形態', desc: '4/6 並具有嘲諷', targetType: 'none',
            effects: [{ op: 'transform_self', cardId: 't_druid_bear' }]
          }
        ]
      }
    },
    {
      id: 'c125', name: '滋養', cost: 5, class: 'druid', type: 'spell',
      text: '抉擇：獲得 2 顆法力水晶；或抽 3 張牌。', artTheme: 'nourish',
      effects: {
        chooseOne: [
          {
            label: '繁茂生長', desc: '獲得 2 顆充滿的法力水晶', targetType: 'none',
            effects: [{ op: 'gain_mana', amount: 2, mode: 'full_crystal' }]
          },
          {
            label: '智慧湧現', desc: '抽 3 張牌', targetType: 'none',
            effects: [{ op: 'draw', count: 3 }]
          }
        ]
      }
    },
    {
      id: 'c126', name: '鐵樹保護者', cost: 8, class: 'druid', type: 'minion',
      attack: 8, health: 8, keywords: ['taunt'], text: '嘲諷', artTheme: 'ancient_tree'
    },

    // ==================== 中立 NEUTRAL (c127 - c200，共 74 張) ====================
    // --- 0 費 (2 張: c127 - c128) ---
    {
      id: 'c127', name: '森林小精靈', cost: 0, class: 'neutral', type: 'minion',
      attack: 1, health: 1, keywords: [], text: '', artTheme: 'wisp'
    },
    {
      id: 'c128', name: '目標假人', cost: 0, class: 'neutral', type: 'minion',
      tribe: 'mech', attack: 0, health: 2, keywords: ['taunt'], text: '嘲諷', artTheme: 'mech_dummy'
    },

    // --- 1 費 (12 張: c129 - c140) ---
    {
      id: 'c129', name: '精靈弓箭手', cost: 1, class: 'neutral', type: 'minion',
      attack: 1, health: 1, keywords: [], targetType: 'any_character',
      text: '戰吼：造成 1 點傷害。', artTheme: 'elf_archer',
      effects: { battlecry: [{ op: 'damage', target: 'selected', amount: 1 }] }
    },
    {
      id: 'c130', name: '石牙野豬', cost: 1, class: 'neutral', type: 'minion',
      tribe: 'beast', attack: 1, health: 1, keywords: ['charge'], text: '衝鋒', artTheme: 'boar'
    },
    {
      id: 'c131', name: '閃金鎮步兵', cost: 1, class: 'neutral', type: 'minion',
      attack: 1, health: 2, keywords: ['taunt'], text: '嘲諷', artTheme: 'footman'
    },
    {
      id: 'c132', name: '銀色侍從', cost: 1, class: 'neutral', type: 'minion',
      attack: 1, health: 1, keywords: ['divineShield'], text: '聖盾術', artTheme: 'squire_light'
    },
    {
      id: 'c133', name: '麻瘋地精', cost: 1, class: 'neutral', type: 'minion',
      tribe: 'undead', attack: 1, health: 1, keywords: [],
      text: '死亡之聲：對敵方英雄造成 2 點傷害。', artTheme: 'undead_gnome',
      effects: { deathrattle: [{ op: 'damage', target: 'enemy_hero', amount: 2 }] }
    },
    {
      id: 'c134', name: '叫囂的中士', cost: 1, class: 'neutral', type: 'minion',
      attack: 1, health: 1, keywords: [], targetType: 'any_minion',
      text: '戰吼：本回合賦予一個手下 +2 攻擊力。', artTheme: 'sergeant',
      effects: { battlecry: [{ op: 'buff', target: 'selected', atk: 2, hp: 0, temp: true }] }
    },
    {
      id: 'c135', name: '巫醫', cost: 1, class: 'neutral', type: 'minion',
      attack: 2, health: 1, keywords: [], targetType: 'any_character',
      text: '戰吼：恢復 2 點生命值。', artTheme: 'voodoo',
      effects: { battlecry: [{ op: 'heal', target: 'selected', amount: 2 }] }
    },
    {
      id: 'c136', name: '年輕的女祭司', cost: 1, class: 'neutral', type: 'minion',
      attack: 2, health: 1, keywords: [],
      text: '在你的回合結束時，隨機賦予另一個友方手下 +1 生命值。', artTheme: 'priestess',
      effects: { turnEnd: [{ op: 'buff', target: 'random_other_friendly_minion', atk: 0, hp: 1 }] }
    },
    {
      id: 'c137', name: '狼人滲透者', cost: 1, class: 'neutral', type: 'minion',
      attack: 2, health: 1, keywords: ['stealth'], text: '潛行', artTheme: 'worgen'
    },
    {
      id: 'c138', name: '暗鱗先知', cost: 1, class: 'neutral', type: 'minion',
      tribe: 'murloc', attack: 1, health: 1, keywords: [],
      text: '你的其他魚人獲得 +1 攻擊力。', artTheme: 'murloc',
      effects: { aura: { scope: 'friendly_murlocs', atk: 1, hp: 0 } }
    },
    {
      id: 'c139', name: '魚人招潮者', cost: 1, class: 'neutral', type: 'minion',
      tribe: 'murloc', attack: 1, health: 2, keywords: [],
      text: '每當有魚人被召喚，獲得 +1 攻擊力。', artTheme: 'murloc_king',
      effects: {
        trigger: { event: 'murloc_summoned', effects: [{ op: 'buff', target: 'self', atk: 1, hp: 0 }] }
      }
    },
    {
      id: 'c140', name: '南海船工', cost: 1, class: 'neutral', type: 'minion',
      tribe: 'pirate', attack: 2, health: 1, keywords: [],
      text: '戰吼：若你裝備著武器，獲得衝鋒。', artTheme: 'pirate',
      effects: {
        battlecry: [{
          op: 'conditional', cond: 'has_weapon',
          then: [{ op: 'buff', target: 'self', atk: 0, hp: 0, keywords: ['charge'] }]
        }]
      }
    },

    // --- 2 費 (15 張: c141 - c155) ---
    {
      id: 'c141', name: '酸性沼澤軟泥怪', cost: 2, class: 'neutral', type: 'minion',
      attack: 3, health: 2, keywords: [],
      text: '戰吼：摧毀對手的武器。', artTheme: 'ooze',
      effects: { battlecry: [{ op: 'destroy', target: 'enemy_weapon' }] }
    },
    {
      id: 'c142', name: '血沼迅猛龍', cost: 2, class: 'neutral', type: 'minion',
      tribe: 'beast', attack: 3, health: 2, keywords: [], text: '', artTheme: 'raptor'
    },
    {
      id: 'c143', name: '淡水鱷', cost: 2, class: 'neutral', type: 'minion',
      tribe: 'beast', attack: 2, health: 3, keywords: [], text: '', artTheme: 'croc'
    },
    {
      id: 'c144', name: '霜狼步兵', cost: 2, class: 'neutral', type: 'minion',
      attack: 2, health: 2, keywords: ['taunt'], text: '嘲諷', artTheme: 'orc_grunt'
    },
    {
      id: 'c145', name: '狗頭人地卜師', cost: 2, class: 'neutral', type: 'minion',
      attack: 2, health: 2, spellDamage: 1, keywords: [],
      text: '法術傷害 +1', artTheme: 'kobold'
    },
    {
      id: 'c146', name: '工程師學徒', cost: 2, class: 'neutral', type: 'minion',
      attack: 1, health: 1, keywords: [],
      text: '戰吼：抽一張牌。', artTheme: 'gnome_gear',
      effects: { battlecry: [{ op: 'draw', count: 1 }] }
    },
    {
      id: 'c147', name: '戰利品貯藏者', cost: 2, class: 'neutral', type: 'minion',
      attack: 2, health: 1, keywords: [],
      text: '死亡之聲：抽一張牌。', artTheme: 'treasure',
      effects: { deathrattle: [{ op: 'draw', count: 1 }] }
    },
    {
      id: 'c148', name: '藍腮戰士', cost: 2, class: 'neutral', type: 'minion',
      tribe: 'murloc', attack: 2, health: 1, keywords: ['charge'], text: '衝鋒', artTheme: 'murloc'
    },
    {
      id: 'c149', name: '魚人獵潮者', cost: 2, class: 'neutral', type: 'minion',
      tribe: 'murloc', attack: 2, health: 1, keywords: [],
      text: '戰吼：召喚一個 1/1 的魚人斥候。', artTheme: 'murloc',
      effects: { battlecry: [{ op: 'summon', cardId: 't_murloc_scout', count: 1 }] }
    },
    {
      id: 'c150', name: '恐狼前鋒', cost: 2, class: 'neutral', type: 'minion',
      tribe: 'beast', attack: 2, health: 2, keywords: [],
      text: '相鄰的手下獲得 +1 攻擊力。', artTheme: 'wolf',
      effects: { aura: { scope: 'adjacent_minions', atk: 1, hp: 0 } }
    },
    {
      id: 'c151', name: '飛刀手雜耍者', cost: 2, class: 'neutral', type: 'minion',
      attack: 2, health: 2, keywords: [],
      text: '每當你召喚一個手下，隨機對一個敵人造成 1 點傷害。', artTheme: 'dagger_throw',
      effects: {
        trigger: { event: 'minion_summoned_friendly', effects: [{ op: 'damage', target: 'random_enemy', amount: 1 }] }
      }
    },
    {
      id: 'c152', name: '精靈龍', cost: 2, class: 'neutral', type: 'minion',
      tribe: 'dragon', attack: 3, health: 2, keywords: ['elusive'],
      text: '魔免（無法成為法術或英雄技能的目標）。', artTheme: 'faerie_dragon'
    },
    {
      id: 'c153', name: '鐵喙貓頭鷹', cost: 2, class: 'neutral', type: 'minion',
      tribe: 'beast', attack: 2, health: 1, keywords: [], targetType: 'any_minion',
      text: '戰吼：沉默一個手下。', artTheme: 'owl',
      effects: { battlecry: [{ op: 'silence', target: 'selected' }] }
    },
    {
      id: 'c154', name: '年輕的釀酒大師', cost: 2, class: 'neutral', type: 'minion',
      attack: 3, health: 2, keywords: [], targetType: 'friendly_minion',
      text: '戰吼：將一個友方手下從戰場移回你的手牌。', artTheme: 'brewmaster',
      effects: { battlecry: [{ op: 'return_to_hand', target: 'selected', costDelta: 0 }] }
    },
    {
      id: 'c155', name: '日怒保衛者', cost: 2, class: 'neutral', type: 'minion',
      attack: 2, health: 3, keywords: [],
      text: '戰吼：賦予相鄰的手下嘲諷。', artTheme: 'sun_shield',
      effects: { battlecry: [{ op: 'buff', target: 'adjacent_minions', atk: 0, hp: 0, keywords: ['taunt'] }] }
    },

    // --- 3 費 (14 張: c156 - c169) ---
    {
      id: 'c156', name: '破碎殘陽祭司', cost: 3, class: 'neutral', type: 'minion',
      attack: 3, health: 2, keywords: [], targetType: 'friendly_minion',
      text: '戰吼：賦予一個友方手下 +1/+1。', artTheme: 'sun_cleric',
      effects: { battlecry: [{ op: 'buff', target: 'selected', atk: 1, hp: 1 }] }
    },
    {
      id: 'c157', name: '團隊隊長', cost: 3, class: 'neutral', type: 'minion',
      attack: 2, health: 2, keywords: [],
      text: '你的其他手下獲得 +1 攻擊力。', artTheme: 'banner',
      effects: { aura: { scope: 'other_friendly_minions', atk: 1, hp: 0 } }
    },
    {
      id: 'c158', name: '剃刀獵手', cost: 3, class: 'neutral', type: 'minion',
      attack: 2, health: 3, keywords: [],
      text: '戰吼：召喚一隻 1/1 的剃刀野豬。', artTheme: 'hunter_orc',
      effects: { battlecry: [{ op: 'summon', cardId: 't_boar_token', count: 1 }] }
    },
    {
      id: 'c159', name: '麥田魔像', cost: 3, class: 'neutral', type: 'minion',
      tribe: 'mech', attack: 2, health: 3, keywords: [],
      text: '死亡之聲：召喚一個 2/1 的受損的魔像。', artTheme: 'mech_harvest',
      effects: { deathrattle: [{ op: 'summon', cardId: 't_damaged_golem', count: 1 }] }
    },
    {
      id: 'c160', name: '苦痛侍僧', cost: 3, class: 'neutral', type: 'minion',
      attack: 1, health: 3, keywords: [],
      text: '每當此手下受到傷害，抽一張牌。', artTheme: 'acolyte',
      effects: {
        trigger: { event: 'self_damaged', effects: [{ op: 'draw', count: 1 }] }
      }
    },
    {
      id: 'c161', name: '狼騎兵', cost: 3, class: 'neutral', type: 'minion',
      attack: 3, health: 1, keywords: ['charge'], text: '衝鋒', artTheme: 'wolfrider'
    },
    {
      id: 'c162', name: '鐵鬃灰熊', cost: 3, class: 'neutral', type: 'minion',
      tribe: 'beast', attack: 3, health: 3, keywords: ['taunt'], text: '嘲諷', artTheme: 'bear'
    },
    {
      id: 'c163', name: '銀背族長', cost: 3, class: 'neutral', type: 'minion',
      tribe: 'beast', attack: 1, health: 4, keywords: ['taunt'], text: '嘲諷', artTheme: 'gorilla'
    },
    {
      id: 'c164', name: '帝王眼鏡蛇', cost: 3, class: 'neutral', type: 'minion',
      tribe: 'beast', attack: 2, health: 3, keywords: ['poisonous'], text: '劇毒', artTheme: 'snake'
    },
    {
      id: 'c165', name: '叢林獵豹', cost: 3, class: 'neutral', type: 'minion',
      tribe: 'beast', attack: 4, health: 2, keywords: ['stealth'], text: '潛行', artTheme: 'panther'
    },
    {
      id: 'c166', name: '暴怒的狼人', cost: 3, class: 'neutral', type: 'minion',
      attack: 3, health: 3, keywords: [],
      text: '受傷時具有 +1 攻擊力與風怒。', artTheme: 'worgen',
      effects: { enrage: { atk: 1, windfury: true } }
    },
    {
      id: 'c167', name: '精神控制技師', cost: 3, class: 'neutral', type: 'minion',
      attack: 3, health: 3, keywords: [],
      text: '戰吼：若對手場上有 4 個以上的手下，隨機取得其中一個的控制權。', artTheme: 'gnome_mind',
      effects: {
        battlecry: [{
          op: 'conditional', cond: 'enemy_minions_ge_4',
          then: [{ op: 'mind_control', target: 'random_enemy_minion' }]
        }]
      }
    },
    {
      id: 'c168', name: '魚人領軍', cost: 3, class: 'neutral', type: 'minion',
      tribe: 'murloc', attack: 3, health: 3, keywords: [],
      text: '你的其他魚人獲得 +2 攻擊力。', artTheme: 'murloc_king',
      effects: { aura: { scope: 'friendly_murlocs', atk: 2, hp: 0 } }
    },
    {
      id: 'c169', name: '南海船長', cost: 3, class: 'neutral', type: 'minion',
      tribe: 'pirate', attack: 3, health: 3, keywords: [],
      text: '你的其他海盜獲得 +1/+1。', artTheme: 'pirate_captain',
      effects: { aura: { scope: 'friendly_pirates', atk: 1, hp: 1 } }
    },

    // --- 4 費 (13 張: c170 - c182) ---
    {
      id: 'c170', name: '森金禦盾大師', cost: 4, class: 'neutral', type: 'minion',
      attack: 3, health: 5, keywords: ['taunt'], text: '嘲諷', artTheme: 'troll_shield'
    },
    {
      id: 'c171', name: '冰風雪人', cost: 4, class: 'neutral', type: 'minion',
      attack: 4, health: 5, keywords: [], text: '', artTheme: 'yeti'
    },
    {
      id: 'c172', name: '地精發明家', cost: 4, class: 'neutral', type: 'minion',
      attack: 2, health: 4, keywords: [],
      text: '戰吼：抽一張牌。', artTheme: 'gnome_gear',
      effects: { battlecry: [{ op: 'draw', count: 1 }] }
    },
    {
      id: 'c173', name: '破法者', cost: 4, class: 'neutral', type: 'minion',
      attack: 4, health: 3, keywords: [], targetType: 'any_minion',
      text: '戰吼：沉默一個手下。', artTheme: 'spellbreaker',
      effects: { battlecry: [{ op: 'silence', target: 'selected' }] }
    },
    {
      id: 'c174', name: '黑鐵矮人', cost: 4, class: 'neutral', type: 'minion',
      attack: 4, health: 4, keywords: [], targetType: 'any_minion',
      text: '戰吼：本回合賦予一個手下 +2 攻擊力。', artTheme: 'dwarf_hammer',
      effects: { battlecry: [{ op: 'buff', target: 'selected', atk: 2, hp: 0, temp: true }] }
    },
    {
      id: 'c175', name: '阿古斯防衛者', cost: 4, class: 'neutral', type: 'minion',
      attack: 2, health: 3, keywords: [],
      text: '戰吼：賦予相鄰的手下 +1/+1 與嘲諷。', artTheme: 'argus_shield',
      effects: { battlecry: [{ op: 'buff', target: 'adjacent_minions', atk: 1, hp: 1, keywords: ['taunt'] }] }
    },
    {
      id: 'c176', name: '暴風城騎士', cost: 4, class: 'neutral', type: 'minion',
      attack: 2, health: 5, keywords: ['charge'], text: '衝鋒', artTheme: 'knight'
    },
    {
      id: 'c177', name: '綠洲鉗嘴龜', cost: 4, class: 'neutral', type: 'minion',
      tribe: 'beast', attack: 2, health: 7, keywords: [], text: '', artTheme: 'turtle'
    },
    {
      id: 'c178', name: '食人魔法師', cost: 4, class: 'neutral', type: 'minion',
      attack: 4, health: 4, spellDamage: 1, keywords: [],
      text: '法術傷害 +1', artTheme: 'ogre_mage'
    },
    {
      id: 'c179', name: '暮光飛龍', cost: 4, class: 'neutral', type: 'minion',
      tribe: 'dragon', attack: 4, health: 1, keywords: [],
      text: '戰吼：你每有一張手牌，便獲得 +1 生命值。', artTheme: 'twilight_drake',
      effects: { battlecry: [{ op: 'scale_self', mode: 'hand_size', atkPer: 0, hpPer: 1 }] }
    },
    {
      id: 'c180', name: '紫羅蘭教師', cost: 4, class: 'neutral', type: 'minion',
      attack: 3, health: 5, keywords: [],
      text: '每當你施放法術，召喚一個 1/1 的紫羅蘭學徒。', artTheme: 'mage_scholar',
      effects: {
        trigger: { event: 'spell_cast_friendly', effects: [{ op: 'summon', cardId: 't_violet_apprentice', count: 1 }] }
      }
    },
    {
      id: 'c181', name: '機械幼龍技工', cost: 4, class: 'neutral', type: 'minion',
      attack: 2, health: 4, keywords: [],
      text: '戰吼：召喚一個 2/1 的機械幼龍。', artTheme: 'dragon_mech',
      effects: { battlecry: [{ op: 'summon', cardId: 't_dragonling', count: 1 }] }
    },
    {
      id: 'c182', name: '銀月城衛兵', cost: 4, class: 'neutral', type: 'minion',
      attack: 3, health: 3, keywords: ['divineShield'], text: '聖盾術', artTheme: 'silvermoon'
    },

    // --- 5 費 (9 張: c183 - c191) ---
    {
      id: 'c183', name: '暗鱗治癒者', cost: 5, class: 'neutral', type: 'minion',
      attack: 4, health: 5, keywords: [],
      text: '戰吼：為所有友方角色恢復 2 點生命值。', artTheme: 'naga_healer',
      effects: { battlecry: [{ op: 'heal', target: 'all_friendly_characters', amount: 2 }] }
    },
    {
      id: 'c184', name: '霜狼督軍', cost: 5, class: 'neutral', type: 'minion',
      attack: 4, health: 4, keywords: [],
      text: '戰吼：場上每有一個其他友方手下，便獲得 +1/+1。', artTheme: 'frostwolf',
      effects: { battlecry: [{ op: 'scale_self', mode: 'other_friendly_minions', atkPer: 1, hpPer: 1 }] }
    },
    {
      id: 'c185', name: '古拉巴什狂戰士', cost: 5, class: 'neutral', type: 'minion',
      attack: 2, health: 7, keywords: [],
      text: '每當此手下受到傷害，獲得 +3 攻擊力。', artTheme: 'berserker',
      effects: {
        trigger: { event: 'self_damaged', effects: [{ op: 'buff', target: 'self', atk: 3, hp: 0 }] }
      }
    },
    {
      id: 'c186', name: '藏寶海灣保鏢', cost: 5, class: 'neutral', type: 'minion',
      attack: 5, health: 4, keywords: ['taunt'], text: '嘲諷', artTheme: 'goblin_guard'
    },
    {
      id: 'c187', name: '荊棘谷猛虎', cost: 5, class: 'neutral', type: 'minion',
      tribe: 'beast', attack: 5, health: 5, keywords: ['stealth'], text: '潛行', artTheme: 'tiger'
    },
    {
      id: 'c188', name: '狂奔科多獸', cost: 5, class: 'neutral', type: 'minion',
      tribe: 'beast', attack: 3, health: 5, keywords: [],
      text: '戰吼：隨機消滅一個攻擊力小於或等於 2 的敵方手下。', artTheme: 'kodo',
      effects: { battlecry: [{ op: 'destroy', target: 'random_enemy_minion_atk_le_2' }] }
    },
    {
      id: 'c189', name: '碧藍幼龍', cost: 5, class: 'neutral', type: 'minion',
      tribe: 'dragon', attack: 4, health: 4, spellDamage: 1, keywords: [],
      text: '法術傷害 +1。戰吼：抽一張牌。', artTheme: 'azure_drake',
      effects: { battlecry: [{ op: 'draw', count: 1 }] }
    },
    {
      id: 'c190', name: '憎惡縫合怪', cost: 5, class: 'neutral', type: 'minion',
      tribe: 'undead', attack: 4, health: 4, keywords: ['taunt'],
      text: '嘲諷。死亡之聲：對所有角色造成 2 點傷害。', artTheme: 'abomination',
      effects: { deathrattle: [{ op: 'damage', target: 'all_characters', amount: 2 }] }
    },
    {
      id: 'c191', name: '白銀之手騎士', cost: 5, class: 'neutral', type: 'minion',
      attack: 4, health: 4, keywords: [],
      text: '戰吼：召喚一個 2/2 的王城侍從。', artTheme: 'knight',
      effects: { battlecry: [{ op: 'summon', cardId: 't_squire', count: 1 }] }
    },

    // --- 6 費 (5 張: c192 - c196) ---
    {
      id: 'c192', name: '石拳食人魔', cost: 6, class: 'neutral', type: 'minion',
      attack: 6, health: 7, keywords: [], text: '', artTheme: 'boulderfist'
    },
    {
      id: 'c193', name: '魯莽火箭兵', cost: 6, class: 'neutral', type: 'minion',
      attack: 5, health: 2, keywords: ['charge'], text: '衝鋒', artTheme: 'rocket'
    },
    {
      id: 'c194', name: '烈日行者', cost: 6, class: 'neutral', type: 'minion',
      attack: 4, health: 5, keywords: ['taunt', 'divineShield'],
      text: '嘲諷、聖盾術', artTheme: 'sunwalker'
    },
    {
      id: 'c195', name: '競技場主宰', cost: 6, class: 'neutral', type: 'minion',
      attack: 6, health: 5, keywords: ['taunt'], text: '嘲諷', artTheme: 'gladiator'
    },
    {
      id: 'c196', name: '冰霜元素', cost: 6, class: 'neutral', type: 'minion',
      tribe: 'elemental', attack: 5, health: 5, keywords: [], targetType: 'any_character',
      text: '戰吼：冰凍一個角色。', artTheme: 'frost_elemental',
      effects: { battlecry: [{ op: 'freeze', target: 'selected' }] }
    },

    // --- 7-10 費 (4 張: c197 - c200) ---
    {
      id: 'c197', name: '暴風城勇士', cost: 7, class: 'neutral', type: 'minion',
      attack: 6, health: 6, keywords: [],
      text: '你的其他手下獲得 +1/+1。', artTheme: 'stormwind',
      effects: { aura: { scope: 'other_friendly_minions', atk: 1, hp: 1 } }
    },
    {
      id: 'c198', name: '鮮血獵犬衛士', cost: 7, class: 'neutral', type: 'minion',
      tribe: 'beast', attack: 6, health: 6, keywords: ['rush', 'lifesteal'],
      text: '突襲、生命竊取', artTheme: 'core_hound'
    },
    {
      id: 'c199', name: '炎魔領主拉格納', cost: 8, class: 'neutral', type: 'minion',
      tribe: 'elemental', attack: 8, health: 8, keywords: [],
      text: '無法主動攻擊。在你的回合結束時，隨機對一個敵人造成 8 點傷害。', artTheme: 'ragnaros',
      effects: {
        cantAttack: true,
        turnEnd: [{ op: 'damage', target: 'random_enemy', amount: 8 }]
      }
    },
    {
      id: 'c200', name: '紅龍女王雅立史卓', cost: 9, class: 'neutral', type: 'minion', rarity: 'legendary',
      tribe: 'dragon', attack: 8, health: 8, keywords: [], targetType: 'any_hero',
      text: '戰吼：將一名英雄的剩餘生命值設為 15。', artTheme: 'alexstrasza',
      effects: { battlecry: [{ op: 'set_hero_hp', target: 'selected', hp: 15 }] }
    },

    // ========================================================================
    // 擴充卡池：第 201 - 400 張獨特卡牌 (九大職業各再增 14 張 + 中立 74 張 = 400 張)
    // ========================================================================

    // ==================== 法師擴充 MAGE II (c201 - c214) ====================
    {
      id: 'c201', name: '冰槍術', cost: 1, class: 'mage', type: 'spell', rarity: 'common',
      targetType: 'any_character',
      text: '冰凍一個角色。若該角色已被冰凍，改為造成 $4 點傷害。', artTheme: 'frost',
      effects: {
        spell: [
          { op: 'damage', target: 'selected', amount: 2 },
          { op: 'freeze', target: 'selected' }
        ]
      }
    },
    {
      id: 'c202', name: '遠古雕紋', cost: 2, class: 'mage', type: 'spell', rarity: 'epic',
      text: '隨機將一張法師法術牌置入你的手牌，其消耗減少 (2) 點。', artTheme: 'portal',
      effects: { spell: [{ op: 'add_random_card', pool: 'mage_spell', count: 1, costMod: -2 }] }
    },
    {
      id: 'c203', name: '碎雪機器人', cost: 2, class: 'mage', type: 'minion', rarity: 'common',
      tribe: 'mech', attack: 2, health: 3, keywords: [],
      text: '冰凍任何受到此手下傷害的角色。', artTheme: 'annoyotron',
      effects: { freezeOnDamage: true }
    },
    {
      id: 'c204', name: '不穩定的傳送門', cost: 2, class: 'mage', type: 'spell', rarity: 'rare',
      text: '隨機將一張手下牌置入你的手牌，其消耗減少 (3) 點。', artTheme: 'portal',
      effects: { spell: [{ op: 'add_random_card', pool: 'all', count: 1, costMod: -3 }] }
    },
    {
      id: 'c205', name: '烈焰轟擊', cost: 2, class: 'mage', type: 'spell', rarity: 'common',
      text: '隨機對一個敵方手下造成 $4 點傷害。', artTheme: 'lava_burst',
      effects: { spell: [{ op: 'damage', target: 'random_enemy_minion', amount: 4 }] }
    },
    {
      id: 'c206', name: '鏡像體', cost: 3, class: 'mage', type: 'secret', rarity: 'common',
      text: '秘密：當你的對手打出一個手下時，召喚一個該手下的複製體。', artTheme: 'secret_mage',
      effects: {
        secret: { trigger: 'enemy_plays_minion', effects: [{ op: 'copy_minion', target: 'played_minion' }] }
      }
    },
    {
      id: 'c207', name: '肯瑞托大魔導', cost: 3, class: 'mage', type: 'minion', rarity: 'rare',
      attack: 4, health: 3, keywords: [],
      text: '戰吼：使你手牌中所有法術本局消耗減少 (1) 點。', artTheme: 'mage_scholar',
      effects: { battlecry: [{ op: 'reduce_hand_cost', cardType: 'spell', delta: -1 }] }
    },
    {
      id: 'c208', name: '狂熱火妖', cost: 3, class: 'mage', type: 'minion', rarity: 'rare',
      attack: 2, health: 4, keywords: [],
      text: '每當你施放一個法術，造成 2 點傷害，隨機分配給所有敵人。', artTheme: 'phoenix',
      effects: {
        trigger: { event: 'spell_cast_friendly', effects: [{ op: 'missiles', target: 'all_enemies', count: 2 }] }
      }
    },
    {
      id: 'c209', name: '虛靈巫師', cost: 5, class: 'mage', type: 'minion', rarity: 'common',
      attack: 6, health: 3, keywords: [],
      text: '戰吼：隨機將一張法師法術牌置入你的手牌。', artTheme: 'wizard_staff',
      effects: { battlecry: [{ op: 'add_random_card', pool: 'mage_spell', count: 1 }] }
    },
    {
      id: 'c210', name: '祕法寶典', cost: 5, class: 'mage', type: 'spell', rarity: 'epic',
      text: '隨機將 3 張法師法術牌置入你的手牌。', artTheme: 'tome',
      effects: { spell: [{ op: 'add_random_card', pool: 'mage_spell', count: 3 }] }
    },
    {
      id: 'c211', name: '暴風雪', cost: 6, class: 'mage', type: 'spell', rarity: 'rare',
      text: '對所有敵方手下造成 $2 點傷害，並使其冰凍。', artTheme: 'frost_nova',
      effects: {
        spell: [
          { op: 'damage', target: 'all_enemy_minions', amount: 2 },
          { op: 'freeze', target: 'all_enemy_minions' }
        ]
      }
    },
    {
      id: 'c212', name: '肯瑞托領袖羅寧', cost: 8, class: 'mage', type: 'minion', rarity: 'legendary',
      attack: 7, health: 7, keywords: [],
      text: '死亡之聲：將 3 張「祕法飛彈」置入你的手牌。', artTheme: 'wizard_staff',
      effects: { deathrattle: [{ op: 'add_card', cardId: 'c001', count: 3 }] }
    },
    {
      id: 'c213', name: '大法師安東尼達斯', cost: 7, class: 'mage', type: 'minion', rarity: 'legendary',
      attack: 5, health: 7, keywords: [],
      text: '每當你施放一個法術，將一張「火球術」置入你的手牌。', artTheme: 'antonidas',
      effects: {
        trigger: { event: 'spell_cast_friendly', effects: [{ op: 'add_card', cardId: 'c012', count: 1 }] }
      }
    },
    {
      id: 'c214', name: '炎爆術', cost: 10, class: 'mage', type: 'spell', rarity: 'epic',
      targetType: 'any_character',
      text: '造成 $10 點傷害。', artTheme: 'phoenix',
      effects: { spell: [{ op: 'damage', target: 'selected', amount: 10 }] }
    },

    // ==================== 戰士擴充 WARRIOR II (c215 - c228) ====================
    {
      id: 'c215', name: '怒火中燒', cost: 0, class: 'warrior', type: 'spell', rarity: 'common',
      targetType: 'any_minion',
      text: '對一個手下造成 $1 點傷害，並賦予它 +2 攻擊力。', artTheme: 'brawl',
      effects: {
        spell: [
          { op: 'damage', target: 'selected', amount: 1 },
          { op: 'buff', target: 'selected', atk: 2, hp: 0 }
        ]
      }
    },
    {
      id: 'c216', name: '化血為膿', cost: 1, class: 'warrior', type: 'spell', rarity: 'common',
      targetType: 'any_minion',
      text: '對一個手下造成 $1 點傷害，並召喚一個 2/2 的軟泥怪。', artTheme: 'ooze',
      effects: {
        spell: [
          { op: 'damage', target: 'selected', amount: 1 },
          { op: 'summon_custom', name: '血化軟泥', atk: 2, hp: 2, count: 1, artTheme: 'ooze' }
        ]
      }
    },
    {
      id: 'c217', name: '武器鍛造升級', cost: 1, class: 'warrior', type: 'spell', rarity: 'rare',
      text: '若你有武器，賦予它 +1/+1；否則裝備一把 2/2 的重型戰斧。', artTheme: 'gorehowl',
      effects: {
        spell: [{
          op: 'conditional', cond: 'has_weapon',
          then: [{ op: 'buff', target: 'friendly_weapon', atk: 1, hp: 1 }],
          else: [{ op: 'equip_weapon', cardId: 't_battle_axe' }]
        }]
      }
    },
    {
      id: 'c218', name: '狂暴怒吼', cost: 2, class: 'warrior', type: 'spell', rarity: 'common',
      targetType: 'damaged_friendly_minion',
      text: '賦予一個受傷的友方手下 +3/+3。', artTheme: 'berserker',
      effects: { spell: [{ op: 'buff', target: 'selected', atk: 3, hp: 3 }] }
    },
    {
      id: 'c219', name: '猛擊', cost: 2, class: 'warrior', type: 'spell', rarity: 'common',
      targetType: 'any_minion',
      text: '對一個手下造成 $2 點傷害。抽一張牌。', artTheme: 'gorehowl',
      effects: {
        spell: [
          { op: 'damage', target: 'selected', amount: 2 },
          { op: 'draw', count: 1 }
        ]
      }
    },
    {
      id: 'c220', name: '暴虐食屍鬼', cost: 3, class: 'warrior', type: 'minion', rarity: 'common',
      tribe: 'undead', attack: 3, health: 3, keywords: [],
      text: '戰吼：對所有其他手下造成 1 點傷害。', artTheme: 'deathlord',
      effects: { battlecry: [{ op: 'damage', target: 'all_other_minions', amount: 1 }] }
    },
    {
      id: 'c221', name: '國王護衛劍', cost: 3, class: 'warrior', type: 'weapon', rarity: 'rare',
      attack: 3, health: 3, keywords: [], text: '', artTheme: 'silver_sword'
    },
    {
      id: 'c222', name: '血蹄勇戰者', cost: 4, class: 'warrior', type: 'minion', rarity: 'common',
      attack: 2, health: 6, keywords: ['taunt'],
      text: '嘲諷。受傷時具有 +3 攻擊力。', artTheme: 'orc_warrior',
      effects: { enrage: { atk: 3 } }
    },
    {
      id: 'c223', name: '致死打擊', cost: 4, class: 'warrior', type: 'spell', rarity: 'rare',
      targetType: 'any_character',
      text: '造成 $4 點傷害。若你的英雄生命值小於或等於 15，改為造成 $6 點傷害。', artTheme: 'gorehowl',
      effects: {
        spell: [{
          op: 'conditional', cond: 'hero_hp_le_15',
          then: [{ op: 'damage', target: 'selected', amount: 6 }],
          else: [{ op: 'damage', target: 'selected', amount: 4 }]
        }]
      }
    },
    {
      id: 'c224', name: '死亡之咬', cost: 4, class: 'warrior', type: 'weapon', rarity: 'common',
      attack: 4, health: 2, keywords: [], text: '', artTheme: 'gorehowl'
    },
    {
      id: 'c225', name: '絕命亂鬥', cost: 5, class: 'warrior', type: 'spell', rarity: 'epic',
      text: '隨機保留場上一個手下，消滅所有其他手下。', artTheme: 'brawl',
      effects: { spell: [{ op: 'brawl' }] }
    },
    {
      id: 'c226', name: '盾甲侍女', cost: 6, class: 'warrior', type: 'minion', rarity: 'rare',
      attack: 5, health: 5, keywords: [],
      text: '戰吼：獲得 5 點護甲值。', artTheme: 'valkyr',
      effects: { battlecry: [{ op: 'gain_armor', amount: 5 }] }
    },
    {
      id: 'c227', name: '血吼之斧', cost: 7, class: 'warrior', type: 'weapon', rarity: 'epic',
      attack: 7, health: 1, keywords: [], text: '', artTheme: 'gorehowl'
    },
    {
      id: 'c228', name: '暴風國王瓦里安', cost: 10, class: 'warrior', type: 'minion', rarity: 'legendary',
      attack: 7, health: 7, keywords: [],
      text: '戰吼：抽 3 張牌，並獲得 5 點護甲值。', artTheme: 'jouster',
      effects: {
        battlecry: [
          { op: 'draw', count: 3 },
          { op: 'gain_armor', amount: 5 }
        ]
      }
    },

    // ==================== 獵人擴充 HUNTER II (c229 - c242) ====================
    {
      id: 'c229', name: '熾炎蝙蝠', cost: 1, class: 'hunter', type: 'minion', rarity: 'common',
      tribe: 'beast', attack: 2, health: 1, keywords: [],
      text: '死亡之聲：隨機對一個敵人造成 1 點傷害。', artTheme: 'phoenix',
      effects: { deathrattle: [{ op: 'damage', target: 'random_enemy', amount: 1 }] }
    },
    {
      id: 'c230', name: '織網魔蛛', cost: 1, class: 'hunter', type: 'minion', rarity: 'common',
      tribe: 'beast', attack: 1, health: 1, keywords: [],
      text: '死亡之聲：隨機將一張野獸牌置入你的手牌。', artTheme: 'spider',
      effects: { deathrattle: [{ op: 'add_random_card', pool: 'beast', count: 1 }] }
    },
    {
      id: 'c231', name: '狙擊陷阱', cost: 2, class: 'hunter', type: 'secret', rarity: 'common',
      text: '秘密：當你的對手打出一個手下時，對該手下造成 $4 點傷害。', artTheme: 'secret_hunter',
      effects: {
        secret: { trigger: 'enemy_plays_minion', effects: [{ op: 'damage', target: 'played_minion', amount: 4 }] }
      }
    },
    {
      id: 'c232', name: '捕熊陷阱', cost: 2, class: 'hunter', type: 'secret', rarity: 'common',
      text: '秘密：當你的英雄受到攻擊後，召喚一隻 3/3 並具有嘲諷的護主灰熊。', artTheme: 'secret_hunter',
      effects: {
        secret: { trigger: 'enemy_attacks_hero', effects: [{ op: 'summon', cardId: 't_trap_bear', count: 1 }] }
      }
    },
    {
      id: 'c233', name: '快速射擊', cost: 2, class: 'hunter', type: 'spell', rarity: 'common',
      targetType: 'any_character',
      text: '造成 $3 點傷害。', artTheme: 'arrow_arcane',
      effects: { spell: [{ op: 'damage', target: 'selected', amount: 3 }] }
    },
    {
      id: 'c234', name: '皇家雷象', cost: 2, class: 'hunter', type: 'minion', rarity: 'common',
      tribe: 'beast', attack: 3, health: 2, keywords: [],
      text: '戰吼：隨機將一張野獸牌置入你的手牌。', artTheme: 'rhino',
      effects: { battlecry: [{ op: 'add_random_card', pool: 'beast', count: 1 }] }
    },
    {
      id: 'c235', name: '致命射擊', cost: 3, class: 'hunter', type: 'spell', rarity: 'common',
      text: '隨機消滅一個敵方手下。', artTheme: 'big_game_hunter',
      effects: { spell: [{ op: 'destroy', target: 'random_enemy_minion' }] }
    },
    {
      id: 'c236', name: '腐肉巨蟲', cost: 3, class: 'hunter', type: 'minion', rarity: 'common',
      tribe: 'beast', attack: 2, health: 5, keywords: [], text: '', artTheme: 'spider'
    },
    {
      id: 'c237', name: '寄生惡狼', cost: 4, class: 'hunter', type: 'minion', rarity: 'common',
      tribe: 'beast', attack: 3, health: 3, keywords: [],
      text: '死亡之聲：召喚兩隻 1/1 的鬼靈蜘蛛。', artTheme: 'wolf',
      effects: { deathrattle: [{ op: 'summon', cardId: 't_spectral_spider', count: 2 }] }
    },
    {
      id: 'c238', name: '苔原犀牛', cost: 5, class: 'hunter', type: 'minion', rarity: 'common',
      tribe: 'beast', attack: 2, health: 5, keywords: ['charge'],
      text: '衝鋒。你的其他野獸獲得 +1 攻擊力。', artTheme: 'rhino',
      effects: { aura: { scope: 'friendly_beasts', atk: 1, hp: 0 } }
    },
    {
      id: 'c239', name: '凍原巨犀領主', cost: 5, class: 'hunter', type: 'minion', rarity: 'rare',
      tribe: 'beast', attack: 4, health: 5, keywords: ['rush'],
      text: '突襲。戰吼：賦予另一個友方野獸 +2/+2。', artTheme: 'rhino',
      targetType: 'friendly_beast',
      effects: { battlecry: [{ op: 'buff', target: 'selected', atk: 2, hp: 2 }] }
    },
    {
      id: 'c240', name: '荒野獸群呼喚', cost: 8, class: 'hunter', type: 'spell', rarity: 'epic',
      text: '同時召喚全部三隻動物夥伴（霍弗、雷歐克與米莎）！', artTheme: 'bear',
      effects: {
        spell: [
          { op: 'summon', cardId: 't_huffer', count: 1 },
          { op: 'summon', cardId: 't_leokk', count: 1 },
          { op: 'summon', cardId: 't_misha', count: 1 }
        ]
      }
    },
    {
      id: 'c241', name: '巨型沙漠蟲王', cost: 8, class: 'hunter', type: 'minion', rarity: 'epic',
      tribe: 'beast', attack: 8, health: 8, keywords: ['rush', 'windfury'],
      text: '突襲、風怒', artTheme: 'scarab'
    },
    {
      id: 'c242', name: '暴龍王克洛許', cost: 9, class: 'hunter', type: 'minion', rarity: 'legendary',
      tribe: 'beast', attack: 8, health: 8, keywords: ['charge'],
      text: '衝鋒', artTheme: 'king_krush'
    },

    // ==================== 聖騎士擴充 PALADIN II (c243 - c256) ====================
    {
      id: 'c243', name: '懺悔', cost: 1, class: 'paladin', type: 'secret', rarity: 'common',
      text: '秘密：當你的對手打出一個手下時，使該手下的生命值變為 1。', artTheme: 'secret_paladin',
      effects: {
        secret: { trigger: 'enemy_plays_minion', effects: [{ op: 'set_stats', target: 'played_minion', hp: 1 }] }
      }
    },
    {
      id: 'c244', name: '智慧祝福', cost: 1, class: 'paladin', type: 'spell', rarity: 'common',
      targetType: 'any_minion',
      text: '賦予一個手下 +1/+2，並抽一張牌。', artTheme: 'tome',
      effects: {
        spell: [
          { op: 'buff', target: 'selected', atk: 1, hp: 2 },
          { op: 'draw', count: 1 }
        ]
      }
    },
    {
      id: 'c245', name: '銀色保衛者', cost: 2, class: 'paladin', type: 'minion', rarity: 'common',
      attack: 2, health: 2, keywords: [], targetType: 'friendly_minion',
      text: '戰吼：賦予一個友方手下聖盾術。', artTheme: 'squire_light',
      effects: { battlecry: [{ op: 'buff', target: 'selected', atk: 0, hp: 0, keywords: ['divineShield'] }] }
    },
    {
      id: 'c246', name: '護盾機器人', cost: 2, class: 'paladin', type: 'minion', rarity: 'common',
      tribe: 'mech', attack: 2, health: 2, keywords: ['divineShield'],
      text: '聖盾術', artTheme: 'annoyotron'
    },
    {
      id: 'c247', name: '作戰動員', cost: 3, class: 'paladin', type: 'spell', rarity: 'rare',
      text: '召喚三個 1/1 的白銀之手新兵，並裝備一把 1/4 的聖光的正義。', artTheme: 'jouster',
      effects: {
        spell: [
          { op: 'summon', cardId: 't_recruit', count: 3 },
          { op: 'equip_weapon', cardId: 'c048' }
        ]
      }
    },
    {
      id: 'c248', name: '齒輪光錘', cost: 3, class: 'paladin', type: 'weapon', rarity: 'epic',
      attack: 2, health: 3, keywords: [],
      text: '戰吼：隨機賦予一個友方手下聖盾術與嘲諷。', artTheme: 'hammer',
      effects: {
        battlecry: [{ op: 'buff', target: 'random_friendly_minion', atk: 0, hp: 0, keywords: ['divineShield', 'taunt'] }]
      }
    },
    {
      id: 'c249', name: '奧達曼守護者', cost: 4, class: 'paladin', type: 'minion', rarity: 'common',
      attack: 3, health: 4, keywords: [], targetType: 'any_minion',
      text: '戰吼：使一個手下的攻擊力與生命值變為 3/3。', artTheme: 'valkyr',
      effects: { battlecry: [{ op: 'set_stats', target: 'selected', atk: 3, hp: 3 }] }
    },
    {
      id: 'c250', name: '魚人聖殿騎士', cost: 4, class: 'paladin', type: 'minion', rarity: 'common',
      tribe: 'murloc', attack: 3, health: 4, keywords: [],
      text: '戰吼：隨機召喚一個 1/1 的魚人斥候並將一張魚人牌置入手牌。', artTheme: 'murloc_king',
      effects: {
        battlecry: [
          { op: 'summon', cardId: 't_murloc_scout', count: 1 },
          { op: 'add_random_card', pool: 'murloc', count: 1 }
        ]
      }
    },
    {
      id: 'c251', name: '嚴肅守夜', cost: 5, class: 'paladin', type: 'spell', rarity: 'common',
      dynamicCost: 'died_this_turn',
      text: '抽 2 張牌。本回合每有一個手下死亡，此牌消耗減少 (1) 點。', artTheme: 'holy_light',
      effects: { spell: [{ op: 'draw', count: 2 }] }
    },
    {
      id: 'c252', name: '軍需官', cost: 5, class: 'paladin', type: 'minion', rarity: 'epic',
      attack: 2, health: 5, keywords: [],
      text: '戰吼：賦予你的所有友方手下 +2/+2。', artTheme: 'jouster',
      effects: { battlecry: [{ op: 'buff', target: 'other_friendly_minions', atk: 2, hp: 2 }] }
    },
    {
      id: 'c253', name: '復仇之怒', cost: 6, class: 'paladin', type: 'spell', rarity: 'epic',
      text: '造成 $8 點傷害，隨機分配給所有敵人。', artTheme: 'lightbomb',
      effects: { spell: [{ op: 'missiles', target: 'all_enemies', count: 8 }] }
    },
    {
      id: 'c254', name: '純潔者耶德瑞克', cost: 7, class: 'paladin', type: 'minion', rarity: 'legendary',
      attack: 3, health: 7, keywords: [],
      text: '戰吼：使所有敵方手下的攻擊力變為 1。', artTheme: 'jouster',
      effects: { battlecry: [{ op: 'equalize_all_atk_1' }] }
    },
    {
      id: 'c255', name: '聖療術', cost: 8, class: 'paladin', type: 'spell', rarity: 'epic',
      targetType: 'any_character',
      text: '恢復 8 點生命值。抽 3 張牌。', artTheme: 'holy_light',
      effects: {
        spell: [
          { op: 'heal', target: 'selected', amount: 8 },
          { op: 'draw', count: 3 }
        ]
      }
    },
    {
      id: 'c256', name: '提里奧・弗丁', cost: 8, class: 'paladin', type: 'minion', rarity: 'legendary',
      attack: 6, health: 6, keywords: ['divineShield', 'taunt'],
      text: '聖盾術、嘲諷。死亡之聲：裝備一把 5/3 的灰燼使者。', artTheme: 'tirion',
      effects: { deathrattle: [{ op: 'equip_weapon', cardId: 't_ashbringer' }] }
    },

    // ==================== 牧師擴充 PRIEST II (c257 - c270) ====================
    {
      id: 'c257', name: '快速治療', cost: 1, class: 'priest', type: 'spell', rarity: 'common',
      targetType: 'any_character',
      text: '恢復 5 點生命值。', artTheme: 'valkyr',
      effects: { spell: [{ op: 'heal', target: 'selected', amount: 5 }] }
    },
    {
      id: 'c258', name: '復活術', cost: 2, class: 'priest', type: 'spell', rarity: 'rare',
      text: '隨機召喚一個在本局對戰中死亡的友方手下。', artTheme: 'valkyr',
      effects: { spell: [{ op: 'resurrect_friendly', count: 1 }] }
    },
    {
      id: 'c259', name: '龍眠教官', cost: 2, class: 'priest', type: 'minion', rarity: 'rare',
      attack: 1, health: 4, keywords: [],
      text: '戰吼：若你手牌中有龍類，獲得 +1 攻擊力與嘲諷。', artTheme: 'valkyr',
      effects: {
        battlecry: [{
          op: 'conditional', cond: 'holding_dragon',
          then: [{ op: 'buff', target: 'self', atk: 1, hp: 0, keywords: ['taunt'] }]
        }]
      }
    },
    {
      id: 'c260', name: '黑暗教徒', cost: 3, class: 'priest', type: 'minion', rarity: 'common',
      attack: 3, health: 4, keywords: [],
      text: '死亡之聲：隨機賦予一個友方手下 +3 生命值。', artTheme: 'cultist',
      effects: { deathrattle: [{ op: 'buff', target: 'random_friendly_minion', atk: 0, hp: 3 }] }
    },
    {
      id: 'c261', name: '費倫的恩澤', cost: 3, class: 'priest', type: 'spell', rarity: 'common',
      targetType: 'any_minion',
      text: '賦予一個手下 +2/+4，並使你的英雄獲得 2 點護甲。', artTheme: 'lightbomb',
      effects: {
        spell: [
          { op: 'buff', target: 'selected', atk: 2, hp: 4 },
          { op: 'gain_armor', amount: 2 }
        ]
      }
    },
    {
      id: 'c262', name: '宴會牧師', cost: 4, class: 'priest', type: 'minion', rarity: 'common',
      attack: 3, health: 6, keywords: [],
      text: '每當你施放一個法術，為你的英雄恢復 3 點生命值。', artTheme: 'cleric',
      effects: {
        trigger: { event: 'spell_cast_friendly', effects: [{ op: 'heal', target: 'friendly_hero', amount: 3 }] }
      }
    },
    {
      id: 'c263', name: '暗影狂亂使徒', cost: 4, class: 'priest', type: 'minion', rarity: 'rare',
      attack: 3, health: 5, keywords: [], targetType: 'any_minion',
      text: '戰吼：使一個手下的攻擊力與生命值互換。', artTheme: 'alchemist',
      effects: { battlecry: [{ op: 'swap_atk_hp', target: 'selected' }] }
    },
    {
      id: 'c264', name: '瑪瑙主教', cost: 5, class: 'priest', type: 'minion', rarity: 'rare',
      attack: 3, health: 4, keywords: [],
      text: '戰吼：隨機召喚一個在本局對戰中死亡的友方手下。', artTheme: 'valkyr',
      effects: { battlecry: [{ op: 'resurrect_friendly', count: 1 }] }
    },
    {
      id: 'c265', name: '極惡之咒', cost: 5, class: 'priest', type: 'spell', rarity: 'rare',
      text: '對所有手下造成 $3 點傷害。', artTheme: 'shadowflame',
      effects: { spell: [{ op: 'damage', target: 'all_minions', amount: 3 }] }
    },
    {
      id: 'c266', name: '龍息藥水', cost: 6, class: 'priest', type: 'spell', rarity: 'epic',
      text: '對所有敵方手下造成 $5 點傷害。', artTheme: 'alchemist',
      effects: { spell: [{ op: 'damage', target: 'all_enemy_minions', amount: 5 }] }
    },
    {
      id: 'c267', name: '神聖之火', cost: 6, class: 'priest', type: 'spell', rarity: 'rare',
      targetType: 'any_character',
      text: '造成 $5 點傷害。為你的英雄恢復 5 點生命值。', artTheme: 'lightbomb',
      effects: {
        spell: [
          { op: 'damage', target: 'selected', amount: 5 },
          { op: 'heal', target: 'friendly_hero', amount: 5 }
        ]
      }
    },
    {
      id: 'c268', name: '聖光炸彈', cost: 6, class: 'priest', type: 'spell', rarity: 'epic',
      text: '對每個手下造成等同於其自身攻擊力的傷害。', artTheme: 'lightbomb',
      effects: { spell: [{ op: 'lightbomb' }] }
    },
    {
      id: 'c269', name: '密教暗影祭司', cost: 6, class: 'priest', type: 'minion', rarity: 'epic',
      attack: 4, health: 5, keywords: [], targetType: 'enemy_minion_atk_le_2',
      text: '戰吼：取得一個攻擊力小於或等於 2 的敵方手下的控制權。', artTheme: 'cultist',
      effects: { battlecry: [{ op: 'mind_control', target: 'selected' }] }
    },
    {
      id: 'c270', name: '告解者帕爾璀絲', cost: 7, class: 'priest', type: 'minion', rarity: 'legendary',
      attack: 5, health: 4, keywords: [],
      text: '戰吼與回合結束時：隨機將一張傳說手下置入你的手牌。', artTheme: 'valkyr',
      effects: {
        battlecry: [{ op: 'add_random_card', pool: 'legendary', count: 1 }],
        turnEnd: [{ op: 'add_random_card', pool: 'legendary', count: 1 }]
      }
    },

    // ==================== 盜賊擴充 ROGUE II (c271 - c284) ====================
    {
      id: 'c271', name: '伺機待發', cost: 0, class: 'rogue', type: 'spell', rarity: 'epic',
      text: '使你手牌中所有法術消耗減少 (1) 點。', artTheme: 'shadowstep',
      effects: { spell: [{ op: 'reduce_hand_cost', cardType: 'spell', delta: -1 }] }
    },
    {
      id: 'c272', name: '吹噓海盜', cost: 1, class: 'rogue', type: 'minion', rarity: 'common',
      tribe: 'pirate', attack: 1, health: 1, keywords: [],
      text: '戰吼：隨機將一張對手職業的卡牌置入你的手牌。', artTheme: 'buccaneer',
      effects: { battlecry: [{ op: 'add_random_card', pool: 'enemy_class_card', count: 1 }] }
    },
    {
      id: 'c273', name: '幽暗城商販', cost: 2, class: 'rogue', type: 'minion', rarity: 'common',
      tribe: 'undead', attack: 2, health: 2, keywords: [],
      text: '死亡之聲：隨機將一張對手職業的卡牌置入你的手牌。', artTheme: 'cultist',
      effects: { deathrattle: [{ op: 'add_random_card', pool: 'enemy_class_card', count: 1 }] }
    },
    {
      id: 'c274', name: '自動理髮機甲', cost: 2, class: 'rogue', type: 'minion', rarity: 'common',
      tribe: 'mech', attack: 3, health: 2, keywords: [],
      text: '戰吼：賦予你的武器 +1 攻擊力。', artTheme: 'shredder',
      effects: { battlecry: [{ op: 'buff', target: 'friendly_weapon', atk: 1, hp: 0 }] }
    },
    {
      id: 'c275', name: '艾德溫・范克里夫', cost: 3, class: 'rogue', type: 'minion', rarity: 'legendary',
      attack: 2, health: 2, keywords: [],
      text: '連擊：本回合在此牌前每打出過一張其他牌，便獲得 +2/+2。', artTheme: 'vancleef',
      effects: {
        comboMode: 'bonus',
        combo: [{ op: 'edwin_scale' }]
      }
    },
    {
      id: 'c276', name: '毀滅之刃', cost: 3, class: 'rogue', type: 'weapon', rarity: 'rare',
      attack: 2, health: 2, keywords: [], targetType: 'any_character',
      text: '戰吼：造成 1 點傷害。連擊：改為造成 2 點傷害。', artTheme: 'kingsbane',
      effects: {
        battlecry: [{ op: 'damage', target: 'selected', amount: 1 }],
        comboMode: 'bonus',
        combo: [{ op: 'damage', target: 'selected', amount: 1 }]
      }
    },
    {
      id: 'c277', name: '暗影打擊', cost: 3, class: 'rogue', type: 'spell', rarity: 'common',
      targetType: 'undamaged_minion',
      text: '對一個未受傷的手下造成 $5 點傷害。', artTheme: 'kingsbane',
      effects: { spell: [{ op: 'damage', target: 'selected', amount: 5 }] }
    },
    {
      id: 'c278', name: '盜墓匪賊', cost: 4, class: 'rogue', type: 'minion', rarity: 'common',
      attack: 5, health: 4, keywords: [],
      text: '死亡之聲：將一張「幸運幣」置入你的手牌。', artTheme: 'explorer',
      effects: { deathrattle: [{ op: 'add_card', cardId: 't_coin', count: 1 }] }
    },
    {
      id: 'c279', name: '修補匠磨刀油', cost: 4, class: 'rogue', type: 'spell', rarity: 'common',
      text: '賦予你的武器 +3 攻擊力。連擊：隨機賦予一個友方手下 +3 攻擊力。', artTheme: 'alchemist',
      effects: {
        spell: [{ op: 'buff', target: 'friendly_weapon', atk: 3, hp: 0 }],
        comboMode: 'bonus',
        combo: [{ op: 'buff', target: 'random_friendly_minion', atk: 3, hp: 0 }]
      }
    },
    {
      id: 'c280', name: '黑鐵潛藏者', cost: 5, class: 'rogue', type: 'minion', rarity: 'rare',
      attack: 4, health: 3, keywords: [],
      text: '戰吼：對所有未受傷的敵方手下造成 2 點傷害。', artTheme: 'si7',
      effects: { battlecry: [{ op: 'damage', target: 'all_enemy_minions', amount: 2 }] }
    },
    {
      id: 'c281', name: '暗影施法者', cost: 5, class: 'rogue', type: 'minion', rarity: 'epic',
      attack: 4, health: 4, keywords: [], targetType: 'friendly_minion',
      text: '戰吼：複製一個友方手下置入戰場。', artTheme: 'faceless',
      effects: { battlecry: [{ op: 'copy_minion', target: 'selected' }] }
    },
    {
      id: 'c282', name: '劫持者', cost: 6, class: 'rogue', type: 'minion', rarity: 'epic',
      attack: 5, health: 3, keywords: [], targetType: 'any_minion',
      text: '連擊：將一個手下移回其擁有者的手牌。', artTheme: 'vancleef',
      effects: {
        comboTargetOnly: true,
        comboMode: 'bonus',
        combo: [{ op: 'return_to_hand', target: 'selected', costDelta: 0 }]
      }
    },
    {
      id: 'c283', name: '全體消失術', cost: 6, class: 'rogue', type: 'spell', rarity: 'common',
      text: '將場上所有手下移回其擁有者的手牌。', artTheme: 'shadowstep',
      effects: { spell: [{ op: 'return_to_hand', target: 'all_minions', costDelta: 0 }] }
    },
    {
      id: 'c284', name: '地穴領主阿努巴', cost: 9, class: 'rogue', type: 'minion', rarity: 'legendary',
      tribe: 'undead', attack: 8, health: 4, keywords: [],
      text: '死亡之聲：召喚一個 4/4 的蛛魔戰士，並將此牌移回你的手牌。', artTheme: 'scarab',
      effects: {
        deathrattle: [
          { op: 'summon', cardId: 't_nerubian', count: 1 },
          { op: 'add_card', cardId: 'c284', count: 1 }
        ]
      }
    },

    // ==================== 薩滿擴充 SHAMAN II (c285 - c298) ====================
    {
      id: 'c285', name: '圖騰之力', cost: 0, class: 'shaman', type: 'spell', rarity: 'common',
      text: '賦予你的所有友方手下 +2 生命值（若有圖騰額外 +1 攻擊力）。', artTheme: 'totem_earth',
      effects: {
        spell: [{
          op: 'conditional', cond: 'has_totem',
          then: [{ op: 'buff', target: 'all_friendly_minions', atk: 1, hp: 2 }],
          else: [{ op: 'buff', target: 'all_friendly_minions', atk: 0, hp: 2 }]
        }]
      }
    },
    {
      id: 'c286', name: '坑道穴居人', cost: 1, class: 'shaman', type: 'minion', rarity: 'common',
      attack: 1, health: 3, keywords: [],
      text: '每當你打出一張具有超載的牌，獲得 +2 攻擊力。', artTheme: 'earth_elemental',
      effects: {
        trigger: { event: 'overload_card_played', effects: [{ op: 'buff', target: 'self', atk: 2, hp: 0 }] }
      }
    },
    {
      id: 'c287', name: '先祖之魂', cost: 2, class: 'shaman', type: 'spell', rarity: 'rare',
      targetType: 'any_minion',
      text: '賦予一個手下「死亡之聲：再次召喚此手下」。', artTheme: 'ancestral',
      effects: { spell: [{ op: 'grant_resummon_dr', target: 'selected' }] }
    },
    {
      id: 'c288', name: '連環爆裂', cost: 2, class: 'shaman', type: 'spell', rarity: 'common',
      overload: 1, targetType: 'any_character',
      text: '造成 $3 至 $6 點傷害。超載：(1)', artTheme: 'lightning',
      effects: { spell: [{ op: 'random_range_damage', target: 'selected', min: 3, max: 6 }] }
    },
    {
      id: 'c289', name: '圖騰魔像', cost: 2, class: 'shaman', type: 'minion', rarity: 'common',
      overload: 1, tribe: 'totem', attack: 3, health: 4, keywords: [],
      text: '超載：(1)', artTheme: 'totem_earth'
    },
    {
      id: 'c290', name: '熔岩震擊', cost: 2, class: 'shaman', type: 'spell', rarity: 'rare',
      targetType: 'any_character',
      text: '造成 $2 點傷害。解鎖你所有超載的法力水晶。', artTheme: 'lava_burst',
      effects: {
        spell: [
          { op: 'damage', target: 'selected', amount: 2 },
          { op: 'unlock_overload' }
        ]
      }
    },
    {
      id: 'c291', name: '熔岩爆發', cost: 3, class: 'shaman', type: 'spell', rarity: 'rare',
      overload: 2, targetType: 'any_character',
      text: '造成 $5 點傷害。超載：(2)', artTheme: 'lava_burst',
      effects: { spell: [{ op: 'damage', target: 'selected', amount: 5 }] }
    },
    {
      id: 'c292', name: '治癒之泉', cost: 3, class: 'shaman', type: 'spell', rarity: 'rare',
      targetType: 'any_character',
      text: '恢復 10 點生命值。', artTheme: 'ancestral',
      effects: { spell: [{ op: 'heal', target: 'selected', amount: 10 }] }
    },
    {
      id: 'c293', name: '無面投火者', cost: 4, class: 'shaman', type: 'minion', rarity: 'common',
      overload: 2, attack: 7, health: 7, keywords: [],
      text: '超載：(2)', artTheme: 'faceless'
    },
    {
      id: 'c294', name: '雷霆崖勇士', cost: 5, class: 'shaman', type: 'minion', rarity: 'rare',
      attack: 3, health: 6, keywords: [],
      text: '你的圖騰獲得 +2 攻擊力。在你的回合結束時，隨機召喚一個基礎圖騰。', artTheme: 'totem_air',
      effects: {
        aura: { scope: 'friendly_totems', atk: 2, hp: 0 },
        turnEnd: [{ op: 'summon_basic_totem' }]
      }
    },
    {
      id: 'c295', name: '大地土元素', cost: 5, class: 'shaman', type: 'minion', rarity: 'epic',
      overload: 3, tribe: 'elemental', attack: 7, health: 8, keywords: ['taunt'],
      text: '嘲諷。超載：(3)', artTheme: 'earth_elemental'
    },
    {
      id: 'c296', name: '元素毀滅', cost: 3, class: 'shaman', type: 'spell', rarity: 'epic',
      overload: 4,
      text: '對所有手下造成 $4 至 $5 點傷害。超載：(4)', artTheme: 'lava_burst',
      effects: { spell: [{ op: 'random_range_damage', target: 'all_minions', min: 4, max: 5 }] }
    },
    {
      id: 'c297', name: '獵潮者耐普圖隆', cost: 7, class: 'shaman', type: 'minion', rarity: 'legendary',
      overload: 3, tribe: 'elemental', attack: 7, health: 7, keywords: [],
      text: '戰吼：隨機將 4 張魚人牌置入你的手牌。超載：(3)', artTheme: 'sea_giant',
      effects: { battlecry: [{ op: 'add_random_card', pool: 'murloc', count: 4 }] }
    },
    {
      id: 'c298', name: '風領主奧拉基爾', cost: 8, class: 'shaman', type: 'minion', rarity: 'legendary',
      tribe: 'elemental', attack: 3, health: 5, keywords: ['windfury', 'charge', 'divineShield', 'taunt'],
      text: '風怒、衝鋒、聖盾術、嘲諷', artTheme: 'alakir'
    },

    // ==================== 術士擴充 WARLOCK II (c299 - c312) ====================
    {
      id: 'c299', name: '力量的代價', cost: 1, class: 'warlock', type: 'spell', rarity: 'common',
      targetType: 'friendly_minion',
      text: '本回合賦予一個友方手下 +4 攻擊力與突襲。', artTheme: 'shadowflame',
      effects: { spell: [{ op: 'buff', target: 'selected', atk: 4, hp: 0, keywords: ['rush'], temp: true }] }
    },
    {
      id: 'c300', name: '著魔村民', cost: 1, class: 'warlock', type: 'minion', rarity: 'common',
      attack: 1, health: 1, keywords: [],
      text: '死亡之聲：召喚一個 1/1 的暗影小鬼。', artTheme: 'cultist',
      effects: { deathrattle: [{ op: 'summon', cardId: 't_imp', count: 1 }] }
    },
    {
      id: 'c301', name: '暗色炸彈', cost: 2, class: 'warlock', type: 'spell', rarity: 'common',
      targetType: 'any_character',
      text: '造成 $3 點傷害。', artTheme: 'shadowflame',
      effects: { spell: [{ op: 'damage', target: 'selected', amount: 3 }] }
    },
    {
      id: 'c302', name: '惡魔感知', cost: 3, class: 'warlock', type: 'spell', rarity: 'common',
      text: '隨機將 2 張惡魔牌置入你的手牌。', artTheme: 'imp_portal',
      effects: { spell: [{ op: 'add_random_card', pool: 'demon', count: 2 }] }
    },
    {
      id: 'c303', name: '惡魔怒火', cost: 3, class: 'warlock', type: 'spell', rarity: 'common',
      text: '對所有非惡魔手下（敵我全體手下）造成 $2 點傷害。', artTheme: 'shadowflame',
      effects: { spell: [{ op: 'damage', target: 'all_minions', amount: 2 }] }
    },
    {
      id: 'c304', name: '暗影烈焰', cost: 4, class: 'warlock', type: 'spell', rarity: 'rare',
      targetType: 'friendly_minion',
      text: '消滅一個友方手下，對所有敵方手下造成等同其攻擊力的傷害。', artTheme: 'shadowflame',
      effects: { spell: [{ op: 'shadowflame', target: 'selected' }] }
    },
    {
      id: 'c305', name: '小鬼爆破', cost: 4, class: 'warlock', type: 'spell', rarity: 'rare',
      targetType: 'any_minion',
      text: '對一個手下造成 $3 點傷害，並召喚三個 1/1 的小鬼。', artTheme: 'imp_portal',
      effects: {
        spell: [
          { op: 'damage', target: 'selected', amount: 3 },
          { op: 'summon', cardId: 't_imp', count: 3 }
        ]
      }
    },
    {
      id: 'c306', name: '召喚傳送門', cost: 4, class: 'warlock', type: 'minion', rarity: 'common',
      attack: 0, health: 4, keywords: [],
      text: '你的手下牌消耗減少 (2) 點。', artTheme: 'imp_portal',
      effects: { aura: { scope: 'minions_cost', costDelta: -2 } }
    },
    {
      id: 'c307', name: '虛空召喚者', cost: 4, class: 'warlock', type: 'minion', rarity: 'common',
      tribe: 'demon', attack: 3, health: 4, keywords: [],
      text: '死亡之聲：隨機將一張惡魔牌置入手牌，其消耗減少 (2) 點。', artTheme: 'voidwalker',
      effects: { deathrattle: [{ op: 'add_random_card', pool: 'demon', count: 1, costMod: -2 }] }
    },
    {
      id: 'c308', name: '末日災禍', cost: 5, class: 'warlock', type: 'spell', rarity: 'epic',
      targetType: 'any_character',
      text: '造成 $2 點傷害，並召喚一個 3/2 的烈焰小鬼與 1/3 的虛空行者。', artTheme: 'imp_portal',
      effects: {
        spell: [
          { op: 'damage', target: 'selected', amount: 2 },
          { op: 'summon', cardId: 'c102', count: 1 },
          { op: 'summon', cardId: 'c101', count: 1 }
        ]
      }
    },
    {
      id: 'c309', name: '漂浮觀察者', cost: 5, class: 'warlock', type: 'minion', rarity: 'common',
      tribe: 'demon', attack: 4, health: 4, keywords: [],
      text: '戰吼：若你的英雄生命值小於或等於 15，獲得 +2/+2。', artTheme: 'faceless',
      effects: {
        battlecry: [{
          op: 'conditional', cond: 'hero_hp_le_15',
          then: [{ op: 'buff', target: 'self', atk: 2, hp: 2 }]
        }]
      }
    },
    {
      id: 'c310', name: '淵獄懲擊者', cost: 7, class: 'warlock', type: 'minion', rarity: 'rare',
      tribe: 'demon', attack: 6, health: 6, keywords: [],
      text: '戰吼：對所有其他角色造成 3 點傷害。', artTheme: 'malganis',
      effects: { battlecry: [{ op: 'damage', target: 'all_other_characters', amount: 3 }] }
    },
    {
      id: 'c311', name: '扭曲暗影魔皇', cost: 8, class: 'warlock', type: 'minion', rarity: 'epic',
      tribe: 'demon', attack: 6, health: 8, keywords: ['taunt', 'lifesteal'],
      text: '嘲諷、生命竊取', artTheme: 'malganis'
    },
    {
      id: 'c312', name: '二王瑪爾加尼斯', cost: 9, class: 'warlock', type: 'minion', rarity: 'legendary',
      tribe: 'demon', attack: 9, health: 7, keywords: [],
      text: '你的其他惡魔獲得 +2/+2。戰吼：獲得 5 點護甲值。', artTheme: 'malganis',
      effects: {
        aura: { scope: 'friendly_demons', atk: 2, hp: 2 },
        battlecry: [{ op: 'gain_armor', amount: 5 }]
      }
    },

    // ==================== 德魯伊擴充 DRUID II (c313 - c326) ====================
    {
      id: 'c313', name: '活體根鬚', cost: 1, class: 'druid', type: 'spell', rarity: 'common',
      text: '抉擇：造成 $2 點傷害；或召喚兩個 1/1 的活體樹苗。', artTheme: 'treant',
      effects: {
        chooseOne: [
          {
            label: '荊棘纏擊', desc: '造成 $2 點傷害', targetType: 'any_character',
            effects: [{ op: 'damage', target: 'selected', amount: 2 }]
          },
          {
            label: '根鬚萌芽', desc: '召喚兩個 1/1 的活體樹苗', targetType: 'none',
            effects: [{ op: 'summon', cardId: 't_sapling', count: 2 }]
          }
        ]
      }
    },
    {
      id: 'c314', name: '自然平衡', cost: 1, class: 'druid', type: 'spell', rarity: 'common',
      targetType: 'any_minion',
      text: '消滅一個手下。對手抽 2 張牌（本卡改為雙方各抽 1 張平衡魔力）。', artTheme: 'treant',
      effects: {
        spell: [
          { op: 'destroy', target: 'selected' }
        ]
      }
    },
    {
      id: 'c315', name: '達納蘇斯豹騎士', cost: 2, class: 'druid', type: 'minion', rarity: 'rare',
      attack: 2, health: 3, keywords: [],
      text: '戰吼：獲得一顆空的法力水晶。', artTheme: 'panther',
      effects: { battlecry: [{ op: 'gain_mana', amount: 1, mode: 'empty_crystal' }] }
    },
    {
      id: 'c316', name: '亞煞拉懼印記', cost: 2, class: 'druid', type: 'spell', rarity: 'common',
      targetType: 'any_minion',
      text: '賦予一個手下 +2/+2。若你場上有野獸，抽一張牌。', artTheme: 'mark_wild',
      effects: {
        spell: [
          { op: 'buff', target: 'selected', atk: 2, hp: 2 },
          { op: 'conditional', cond: 'has_beast', then: [{ op: 'draw', count: 1 }] }
        ]
      }
    },
    {
      id: 'c317', name: '騎乘迅猛龍', cost: 3, class: 'druid', type: 'minion', rarity: 'common',
      tribe: 'beast', attack: 3, health: 2, keywords: [],
      text: '死亡之聲：召喚一個 2/1 的迪菲亞強盜。', artTheme: 'raptor',
      effects: { deathrattle: [{ op: 'summon', cardId: 't_defias_bandit', count: 1 }] }
    },
    {
      id: 'c318', name: '林地月光樹妖', cost: 3, class: 'druid', type: 'minion', rarity: 'rare',
      attack: 2, health: 4, spellDamage: 1, keywords: [],
      text: '法術傷害 +1。戰吼：抽一張牌。', artTheme: 'dryad',
      effects: { battlecry: [{ op: 'draw', count: 1 }] }
    },
    {
      id: 'c319', name: '泥潭守護者', cost: 4, class: 'druid', type: 'minion', rarity: 'rare',
      attack: 3, health: 3, keywords: [],
      text: '抉擇：召喚一個 2/2 的泥潭軟泥；或獲得一顆空的法力水晶。', artTheme: 'ooze',
      effects: {
        chooseOne: [
          {
            label: '召喚軟泥', desc: '召喚一個 2/2 的樹人夥伴', targetType: 'none',
            effects: [{ op: 'summon', cardId: 't_treant', count: 1 }]
          },
          {
            label: '自然滋長', desc: '獲得一顆空的法力水晶', targetType: 'none',
            effects: [{ op: 'gain_mana', amount: 1, mode: 'empty_crystal' }]
          }
        ]
      }
    },
    {
      id: 'c320', name: '荒野行者', cost: 4, class: 'druid', type: 'minion', rarity: 'common',
      attack: 4, health: 4, keywords: [], targetType: 'friendly_beast',
      text: '戰吼：賦予一個友方野獸 +3 生命值。', artTheme: 'dryad',
      effects: { battlecry: [{ op: 'buff', target: 'selected', atk: 0, hp: 3 }] }
    },
    {
      id: 'c321', name: '星辰墜落', cost: 5, class: 'druid', type: 'spell', rarity: 'rare',
      text: '抉擇：對一個手下造成 $5 點傷害；或對所有敵方手下造成 $2 點傷害。', artTheme: 'starfall',
      effects: {
        chooseOne: [
          {
            label: '流星貫穿', desc: '對一個手下造成 $5 點傷害', targetType: 'any_minion',
            effects: [{ op: 'damage', target: 'selected', amount: 5 }]
          },
          {
            label: '星雨席捲', desc: '對所有敵方手下造成 $2 點傷害', targetType: 'none',
            effects: [{ op: 'damage', target: 'all_enemy_minions', amount: 2 }]
          }
        ]
      }
    },
    {
      id: 'c322', name: '星火術', cost: 6, class: 'druid', type: 'spell', rarity: 'common',
      targetType: 'any_character',
      text: '造成 $5 點傷害。抽一張牌。', artTheme: 'starfall',
      effects: {
        spell: [
          { op: 'damage', target: 'selected', amount: 5 },
          { op: 'draw', count: 1 }
        ]
      }
    },
    {
      id: 'c323', name: '知識古樹', cost: 7, class: 'druid', type: 'minion', rarity: 'epic',
      attack: 5, health: 5, keywords: [],
      text: '抉擇：抽 2 張牌；或恢復 5 點生命值。', artTheme: 'ancient_tree',
      effects: {
        chooseOne: [
          {
            label: '遠古學識', desc: '抽 2 張牌', targetType: 'none',
            effects: [{ op: 'draw', count: 2 }]
          },
          {
            label: '古樹甘露', desc: '恢復 5 點生命值', targetType: 'any_character',
            effects: [{ op: 'heal', target: 'selected', amount: 5 }]
          }
        ]
      }
    },
    {
      id: 'c324', name: '戰爭古樹', cost: 7, class: 'druid', type: 'minion', rarity: 'epic',
      attack: 5, health: 5, keywords: [],
      text: '抉擇：獲得 +5 攻擊力；或獲得 +5 生命值與嘲諷。', artTheme: 'ancient_tree',
      effects: {
        chooseOne: [
          {
            label: '拔根狂怒', desc: '+5 攻擊力（成為 10/5）', targetType: 'none',
            effects: [{ op: 'buff', target: 'self', atk: 5, hp: 0 }]
          },
          {
            label: '扎根守護', desc: '+5 生命值與嘲諷（成為 5/10）', targetType: 'none',
            effects: [{ op: 'buff', target: 'self', atk: 0, hp: 5, keywords: ['taunt'] }]
          }
        ]
      }
    },
    {
      id: 'c325', name: '自然之力', cost: 5, class: 'druid', type: 'spell', rarity: 'epic',
      text: '召喚三個 2/2 的樹人。', artTheme: 'treant',
      effects: { spell: [{ op: 'summon', cardId: 't_treant', count: 3 }] }
    },
    {
      id: 'c326', name: '森林半神塞納留斯', cost: 9, class: 'druid', type: 'minion', rarity: 'legendary',
      attack: 5, health: 8, keywords: [],
      text: '抉擇：賦予你的其他手下 +2/+2；或召喚兩個 2/2 並具有嘲諷的護林樹人。', artTheme: 'cenarius',
      effects: {
        chooseOne: [
          {
            label: '半神恩賜', desc: '賦予你的其他手下 +2/+2', targetType: 'none',
            effects: [{ op: 'buff', target: 'other_friendly_minions', atk: 2, hp: 2 }]
          },
          {
            label: '森林壁壘', desc: '召喚兩個 2/2 嘲諷護林樹人', targetType: 'none',
            effects: [{ op: 'summon', cardId: 't_treant_taunt', count: 2 }]
          }
        ]
      }
    },

    // ==================== 中立擴充 NEUTRAL II (c327 - c400，共 74 張) ====================
    // --- 1 費 (8 張: c327 - c334) ---
    {
      id: 'c327', name: '發條侏儒', cost: 1, class: 'neutral', type: 'minion', rarity: 'common',
      tribe: 'mech', attack: 2, health: 1, keywords: [],
      text: '死亡之聲：隨機將一張機械牌置入你的手牌。', artTheme: 'gnome_gear',
      effects: { deathrattle: [{ op: 'add_random_card', pool: 'mech', count: 1 }] }
    },
    {
      id: 'c328', name: '肉用殭屍', cost: 1, class: 'neutral', type: 'minion', rarity: 'common',
      tribe: 'undead', attack: 2, health: 3, keywords: [],
      text: '死亡之聲：為敵方英雄恢復 5 點生命值。', artTheme: 'undead_gnome',
      effects: { deathrattle: [{ op: 'heal', target: 'enemy_hero', amount: 5 }] }
    },
    {
      id: 'c329', name: '血帆海寇', cost: 1, class: 'neutral', type: 'minion', rarity: 'rare',
      tribe: 'pirate', attack: 1, health: 2, keywords: [],
      text: '戰吼：使對手武器的耐久度減少 1 點（若為 1 則摧毀）。', artTheme: 'buccaneer',
      effects: { battlecry: [{ op: 'destroy', target: 'enemy_weapon' }] }
    },
    {
      id: 'c330', name: '銀色衝鋒騎兵', cost: 1, class: 'neutral', type: 'minion', rarity: 'common',
      attack: 2, health: 1, keywords: ['rush'],
      text: '突襲', artTheme: 'jouster'
    },
    {
      id: 'c331', name: '深淵魚人斥候', cost: 1, class: 'neutral', type: 'minion', rarity: 'common',
      tribe: 'murloc', attack: 1, health: 3, keywords: [],
      text: '戰吼：為你的英雄恢復 2 點生命值。', artTheme: 'murloc',
      effects: { battlecry: [{ op: 'heal', target: 'friendly_hero', amount: 2 }] }
    },
    {
      id: 'c332', name: '齒輪大師', cost: 1, class: 'neutral', type: 'minion', rarity: 'common',
      attack: 1, health: 2, keywords: [],
      text: '戰吼：若你場上有機械，獲得 +2 攻擊力。', artTheme: 'gnome_gear',
      effects: {
        battlecry: [{
          op: 'conditional', cond: 'has_mech',
          then: [{ op: 'buff', target: 'self', atk: 2, hp: 0 }]
        }]
      }
    },
    {
      id: 'c333', name: '翡翠幼蟲', cost: 1, class: 'neutral', type: 'minion', rarity: 'common',
      tribe: 'beast', attack: 1, health: 2, keywords: ['poisonous'],
      text: '劇毒', artTheme: 'scarab'
    },
    {
      id: 'c334', name: '探險協會芬利', cost: 1, class: 'neutral', type: 'minion', rarity: 'legendary',
      tribe: 'murloc', attack: 1, health: 3, keywords: [],
      text: '戰吼：抽一張牌，並獲得 2 點護甲值。', artTheme: 'explorer',
      effects: {
        battlecry: [
          { op: 'draw', count: 1 },
          { op: 'gain_armor', amount: 2 }
        ]
      }
    },

    // --- 2 費 (13 張: c335 - c347) ---
    {
      id: 'c335', name: '鬼靈爬行者', cost: 2, class: 'neutral', type: 'minion', rarity: 'common',
      tribe: 'beast', attack: 1, health: 2, keywords: [],
      text: '死亡之聲：召喚兩隻 1/1 的鬼靈蜘蛛。', artTheme: 'spider',
      effects: { deathrattle: [{ op: 'summon', cardId: 't_spectral_spider', count: 2 }] }
    },
    {
      id: 'c336', name: '吵吵機器人', cost: 2, class: 'neutral', type: 'minion', rarity: 'common',
      tribe: 'mech', attack: 1, health: 2, keywords: ['taunt', 'divineShield'],
      text: '嘲諷、聖盾術', artTheme: 'annoyotron'
    },
    {
      id: 'c337', name: '機械躍遷者', cost: 2, class: 'neutral', type: 'minion', rarity: 'common',
      tribe: 'mech', attack: 2, health: 3, keywords: [],
      text: '你的機械牌消耗減少 (1) 點。', artTheme: 'shredder',
      effects: { aura: { scope: 'mechs_cost', costDelta: -1 } }
    },
    {
      id: 'c338', name: '瘋狂投彈者', cost: 2, class: 'neutral', type: 'minion', rarity: 'common',
      attack: 3, health: 2, keywords: [],
      text: '戰吼：造成 3 點傷害，隨機分配給所有其他角色。', artTheme: 'boombots',
      effects: { battlecry: [{ op: 'missiles', target: 'all_other_characters', count: 3 }] }
    },
    {
      id: 'c339', name: '瘋狂鍊金師', cost: 2, class: 'neutral', type: 'minion', rarity: 'rare',
      attack: 2, health: 2, keywords: [], targetType: 'any_minion',
      text: '戰吼：使一個手下的攻擊力與生命值互換。', artTheme: 'alchemist',
      effects: { battlecry: [{ op: 'swap_atk_hp', target: 'selected' }] }
    },
    {
      id: 'c340', name: '蛛魔之卵', cost: 2, class: 'neutral', type: 'minion', rarity: 'rare',
      attack: 0, health: 2, keywords: [],
      text: '死亡之聲：召喚一個 4/4 的蛛魔戰士。', artTheme: 'scarab',
      effects: { deathrattle: [{ op: 'summon', cardId: 't_nerubian', count: 1 }] }
    },
    {
      id: 'c341', name: '火焰雜耍者', cost: 2, class: 'neutral', type: 'minion', rarity: 'common',
      attack: 2, health: 3, keywords: [],
      text: '戰吼：隨機對一個敵人造成 1 點傷害。', artTheme: 'phoenix',
      effects: { battlecry: [{ op: 'damage', target: 'random_enemy', amount: 1 }] }
    },
    {
      id: 'c342', name: '寶石甲蟲', cost: 2, class: 'neutral', type: 'minion', rarity: 'common',
      tribe: 'beast', attack: 1, health: 1, keywords: [],
      text: '戰吼：隨機將一張手下牌置入你的手牌，其消耗減少 (1) 點。', artTheme: 'scarab',
      effects: { battlecry: [{ op: 'add_random_card', pool: 'all', count: 1, costMod: -1 }] }
    },
    {
      id: 'c343', name: '虛空幽龍史學家', cost: 2, class: 'neutral', type: 'minion', rarity: 'common',
      attack: 1, health: 3, keywords: [],
      text: '戰吼：若你手牌中有龍類，隨機將一張龍類牌置入你的手牌。', artTheme: 'explorer',
      effects: {
        battlecry: [{
          op: 'conditional', cond: 'holding_dragon',
          then: [{ op: 'add_random_card', pool: 'dragon', count: 1 }]
        }]
      }
    },
    {
      id: 'c344', name: '血帆襲擊者', cost: 2, class: 'neutral', type: 'minion', rarity: 'common',
      tribe: 'pirate', attack: 2, health: 3, keywords: [],
      text: '戰吼：若你裝備著武器，獲得 +2 攻擊力。', artTheme: 'buccaneer',
      effects: {
        battlecry: [{
          op: 'conditional', cond: 'has_weapon',
          then: [{ op: 'buff', target: 'self', atk: 2, hp: 0 }]
        }]
      }
    },
    {
      id: 'c345', name: '狂野炎術師', cost: 2, class: 'neutral', type: 'minion', rarity: 'rare',
      attack: 3, health: 2, keywords: [],
      text: '每當你施放一個法術，對所有手下造成 1 點傷害。', artTheme: 'lava_burst',
      effects: {
        trigger: { event: 'spell_cast_friendly', effects: [{ op: 'damage', target: 'all_minions', amount: 1 }] }
      }
    },
    {
      id: 'c346', name: '血法師薩爾諾斯', cost: 2, class: 'neutral', type: 'minion', rarity: 'legendary',
      tribe: 'undead', attack: 1, health: 1, spellDamage: 1, keywords: [],
      text: '法術傷害 +1。死亡之聲：抽一張牌。', artTheme: 'lich',
      effects: { deathrattle: [{ op: 'draw', count: 1 }] }
    },
    {
      id: 'c347', name: '米歐浩斯・法力風暴', cost: 2, class: 'neutral', type: 'minion', rarity: 'legendary',
      attack: 4, health: 4, keywords: [],
      text: '高體質魯莽地精魔導師。', artTheme: 'mage_scholar'
    },

    // --- 3 費 (13 張: c348 - c360) ---
    {
      id: 'c348', name: '鮮血聖殿騎士', cost: 3, class: 'neutral', type: 'minion', rarity: 'epic',
      attack: 3, health: 3, keywords: [],
      text: '戰吼：所有手下失去聖盾術。每有一個手下失去聖盾術，便獲得 +3/+3。', artTheme: 'blood_knight',
      effects: { battlecry: [{ op: 'blood_knight' }] }
    },
    {
      id: 'c349', name: '大地之環先知', cost: 3, class: 'neutral', type: 'minion', rarity: 'common',
      attack: 3, health: 3, keywords: [], targetType: 'any_character',
      text: '戰吼：恢復 3 點生命值。', artTheme: 'ancestral',
      effects: { battlecry: [{ op: 'heal', target: 'selected', amount: 3 }] }
    },
    {
      id: 'c350', name: '黑翼技師', cost: 3, class: 'neutral', type: 'minion', rarity: 'common',
      attack: 2, health: 4, keywords: [],
      text: '戰吼：若你手牌中有龍類，獲得 +1/+1。', artTheme: 'alchemist',
      effects: {
        battlecry: [{
          op: 'conditional', cond: 'holding_dragon',
          then: [{ op: 'buff', target: 'self', atk: 1, hp: 1 }]
        }]
      }
    },
    {
      id: 'c351', name: '工匠鎮技師', cost: 3, class: 'neutral', type: 'minion', rarity: 'common',
      attack: 3, health: 3, keywords: [],
      text: '戰吼：若你場上有機械，獲得 +1/+1 並抽一張牌。', artTheme: 'shredder',
      effects: {
        battlecry: [{
          op: 'conditional', cond: 'has_mech',
          then: [
            { op: 'buff', target: 'self', atk: 1, hp: 1 },
            { op: 'draw', count: 1 }
          ]
        }]
      }
    },
    {
      id: 'c352', name: '蜘蛛坦克', cost: 3, class: 'neutral', type: 'minion', rarity: 'common',
      tribe: 'mech', attack: 3, health: 4, keywords: [], text: '', artTheme: 'siege_tank'
    },
    {
      id: 'c353', name: '銀色騎手', cost: 3, class: 'neutral', type: 'minion', rarity: 'common',
      attack: 2, health: 1, keywords: ['charge', 'divineShield'],
      text: '衝鋒、聖盾術', artTheme: 'jouster'
    },
    {
      id: 'c354', name: '血色十字軍戰士', cost: 3, class: 'neutral', type: 'minion', rarity: 'common',
      attack: 3, health: 1, keywords: ['divineShield'],
      text: '聖盾術', artTheme: 'blood_knight'
    },
    {
      id: 'c355', name: '寒光先知', cost: 3, class: 'neutral', type: 'minion', rarity: 'rare',
      tribe: 'murloc', attack: 2, health: 3, keywords: [],
      text: '戰吼：賦予你的其他魚人 +2 生命值。', artTheme: 'murloc_king',
      effects: { battlecry: [{ op: 'buff', target: 'other_friendly_minions', atk: 0, hp: 2 }] }
    },
    {
      id: 'c356', name: '死亡領主', cost: 3, class: 'neutral', type: 'minion', rarity: 'rare',
      tribe: 'undead', attack: 2, health: 8, keywords: ['taunt'],
      text: '嘲諷。死亡之聲：為敵方召喚一個 2/2 的王城侍從。', artTheme: 'deathlord',
      effects: { deathrattle: [{ op: 'summon', side: 'enemy', cardId: 't_squire', count: 1 }] }
    },
    {
      id: 'c357', name: '王牌獵人', cost: 3, class: 'neutral', type: 'minion', rarity: 'epic',
      attack: 4, health: 2, keywords: [], targetType: 'attack_ge_5_enemy_minion',
      text: '戰吼：消滅一個攻擊力大於或等於 5 的敵方手下。', artTheme: 'big_game_hunter',
      effects: { battlecry: [{ op: 'destroy', target: 'selected' }] }
    },
    {
      id: 'c358', name: '血帆教徒', cost: 3, class: 'neutral', type: 'minion', rarity: 'rare',
      tribe: 'pirate', attack: 3, health: 4, keywords: [],
      text: '戰吼：若你場上有其他海盜，賦予你的武器 +1/+1。', artTheme: 'buccaneer',
      effects: {
        battlecry: [{
          op: 'conditional', cond: 'has_pirate',
          then: [{ op: 'buff', target: 'friendly_weapon', atk: 1, hp: 1 }]
        }]
      }
    },
    {
      id: 'c359', name: '奧術傀儡', cost: 3, class: 'neutral', type: 'minion', rarity: 'rare',
      tribe: 'mech', attack: 4, health: 4, keywords: ['rush'],
      text: '突襲', artTheme: 'arcane_armor'
    },
    {
      id: 'c360', name: '叢林巨猿穆克拉', cost: 3, class: 'neutral', type: 'minion', rarity: 'legendary',
      tribe: 'beast', attack: 5, health: 5, keywords: [],
      text: '擁有壓倒性體質的叢林霸主。', artTheme: 'gorilla'
    },

    // --- 4 費 (12 張: c361 - c372) ---
    {
      id: 'c361', name: '恐怖海盜', cost: 4, class: 'neutral', type: 'minion', rarity: 'common',
      dynamicCost: 'dread_corsair',
      tribe: 'pirate', attack: 3, health: 3, keywords: ['taunt'],
      text: '嘲諷。你的武器每有 1 點攻擊力，此牌消耗減少 (1) 點。', artTheme: 'pirate_captain'
    },
    {
      id: 'c362', name: '載人收割機', cost: 4, class: 'neutral', type: 'minion', rarity: 'common',
      tribe: 'mech', attack: 4, health: 3, keywords: [],
      text: '死亡之聲：隨機召喚一個 2 費基礎手下（迅猛龍、鱷魚或學徒）。', artTheme: 'shredder',
      effects: { deathrattle: [{ op: 'summon_random', pool: ['c142', 'c143', 'c146', 'c148'], count: 1 }] }
    },
    {
      id: 'c363', name: '暮光守護者', cost: 4, class: 'neutral', type: 'minion', rarity: 'epic',
      tribe: 'dragon', attack: 2, health: 6, keywords: [],
      text: '戰吼：若你手牌中有龍類，獲得 +1 攻擊力與嘲諷。', artTheme: 'twilight_drake',
      effects: {
        battlecry: [{
          op: 'conditional', cond: 'holding_dragon',
          then: [{ op: 'buff', target: 'self', atk: 1, hp: 0, keywords: ['taunt'] }]
        }]
      }
    },
    {
      id: 'c364', name: '零食商販', cost: 4, class: 'neutral', type: 'minion', rarity: 'common',
      attack: 3, health: 5, keywords: [],
      text: '戰吼：為雙方英雄各恢復 4 點生命值。', artTheme: 'brewmaster',
      effects: {
        battlecry: [
          { op: 'heal', target: 'friendly_hero', amount: 4 },
          { op: 'heal', target: 'enemy_hero', amount: 4 }
        ]
      }
    },
    {
      id: 'c365', name: '施法者克星機甲', cost: 4, class: 'neutral', type: 'minion', rarity: 'rare',
      tribe: 'mech', attack: 2, health: 5, keywords: ['taunt', 'elusive'],
      text: '嘲諷、魔免（無法成為法術或英雄技能的目標）。', artTheme: 'arcane_armor'
    },
    {
      id: 'c366', name: '機械強化機器人', cost: 4, class: 'neutral', type: 'minion', rarity: 'epic',
      tribe: 'mech', attack: 3, health: 2, keywords: [],
      text: '戰吼：賦予你的其他手下嘲諷與聖盾術。', artTheme: 'annoyotron',
      effects: { battlecry: [{ op: 'buff', target: 'other_friendly_minions', atk: 0, hp: 0, keywords: ['taunt', 'divineShield'] }] }
    },
    {
      id: 'c367', name: '阿努比斯哨兵', cost: 4, class: 'neutral', type: 'minion', rarity: 'common',
      tribe: 'undead', attack: 4, health: 4, keywords: [],
      text: '死亡之聲：隨機賦予一個友方手下 +3/+3。', artTheme: 'scarab',
      effects: { deathrattle: [{ op: 'buff', target: 'random_friendly_minion', atk: 3, hp: 3 }] }
    },
    {
      id: 'c368', name: '秘法吞噬者', cost: 4, class: 'neutral', type: 'minion', rarity: 'rare',
      tribe: 'elemental', attack: 2, health: 4, keywords: [],
      text: '每當你施放一個法術，獲得 +1/+1。', artTheme: 'portal',
      effects: {
        trigger: { event: 'spell_cast_friendly', effects: [{ op: 'buff', target: 'self', atk: 1, hp: 1 }] }
      }
    },
    {
      id: 'c369', name: '矮人攻城戰車', cost: 4, class: 'neutral', type: 'minion', rarity: 'rare',
      tribe: 'mech', attack: 3, health: 4, keywords: [],
      text: '在你的回合結束時，隨機對一個敵方手下造成 2 點傷害。', artTheme: 'siege_tank',
      effects: { turnEnd: [{ op: 'damage', target: 'random_enemy_minion', amount: 2 }] }
    },
    {
      id: 'c370', name: '銀白神官戰馬', cost: 4, class: 'neutral', type: 'minion', rarity: 'common',
      tribe: 'beast', attack: 2, health: 2, keywords: ['charge', 'lifesteal'],
      text: '衝鋒、生命竊取', artTheme: 'griffin'
    },
    {
      id: 'c371', name: '探險家伊莉絲', cost: 4, class: 'neutral', type: 'minion', rarity: 'legendary',
      attack: 3, health: 5, keywords: [],
      text: '戰吼：隨機將一張傳說手下置入你的手牌。', artTheme: 'explorer',
      effects: { battlecry: [{ op: 'add_random_card', pool: 'legendary', count: 1 }] }
    },
    {
      id: 'c372', name: '魚人霸主老瞎眼', cost: 4, class: 'neutral', type: 'minion', rarity: 'legendary',
      tribe: 'murloc', attack: 2, health: 4, keywords: ['charge'],
      text: '衝鋒。你的其他魚人獲得 +1/+1。', artTheme: 'murloc_king',
      effects: { aura: { scope: 'friendly_murlocs', atk: 1, hp: 1 } }
    },

    // --- 5 費 (11 張: c373 - c383) ---
    {
      id: 'c373', name: '淤泥噴射者', cost: 5, class: 'neutral', type: 'minion', rarity: 'rare',
      tribe: 'undead', attack: 3, health: 5, keywords: ['taunt'],
      text: '嘲諷。死亡之聲：召喚一個 1/2 並具有嘲諷的腐臭軟泥。', artTheme: 'abomination',
      effects: { deathrattle: [{ op: 'summon', cardId: 't_slime', count: 1 }] }
    },
    {
      id: 'c374', name: '骨董治療機器人', cost: 5, class: 'neutral', type: 'minion', rarity: 'common',
      tribe: 'mech', attack: 3, health: 3, keywords: [],
      text: '戰吼：為你的英雄恢復 8 點生命值。', artTheme: 'annoyotron',
      effects: { battlecry: [{ op: 'heal', target: 'friendly_hero', amount: 8 }] }
    },
    {
      id: 'c375', name: '黑翼腐蝕者', cost: 5, class: 'neutral', type: 'minion', rarity: 'common',
      attack: 5, health: 4, keywords: [], targetType: 'any_character',
      text: '戰吼：若你手牌中有龍類，造成 3 點傷害。', artTheme: 'dragon',
      effects: {
        battlecry: [{
          op: 'conditional', cond: 'holding_dragon',
          then: [{ op: 'damage', target: 'selected', amount: 3 }]
        }]
      }
    },
    {
      id: 'c376', name: '無面操縱者', cost: 5, class: 'neutral', type: 'minion', rarity: 'epic',
      attack: 3, health: 3, keywords: [], targetType: 'any_minion',
      text: '戰吼：選擇一個手下，變形為該手下的完整複製體。', artTheme: 'faceless',
      effects: { battlecry: [{ op: 'faceless_copy', target: 'selected' }] }
    },
    {
      id: 'c377', name: '暴風獅鷲騎士', cost: 5, class: 'neutral', type: 'minion', rarity: 'common',
      tribe: 'beast', attack: 4, health: 4, keywords: ['rush', 'windfury'],
      text: '突襲、風怒', artTheme: 'griffin'
    },
    {
      id: 'c378', name: '爆破攻城手', cost: 5, class: 'neutral', type: 'minion', rarity: 'rare',
      attack: 4, health: 4, keywords: [],
      text: '戰吼：隨機對敵人發射 4 枚 1 點傷害的炸彈。', artTheme: 'boombots',
      effects: { battlecry: [{ op: 'missiles', target: 'all_enemies', count: 4 }] }
    },
    {
      id: 'c379', name: '恐怖奴隸戰士', cost: 5, class: 'neutral', type: 'minion', rarity: 'rare',
      attack: 3, health: 3, keywords: [],
      text: '每當此手下受到傷害且未死亡，召喚一個 2/2 的王城侍從。', artTheme: 'brawl',
      effects: {
        trigger: { event: 'self_damaged', effects: [{ op: 'summon', cardId: 't_squire', count: 1 }] }
      }
    },
    {
      id: 'c380', name: '鳳凰神鳥', cost: 5, class: 'neutral', type: 'minion', rarity: 'rare',
      tribe: 'elemental', attack: 4, health: 4, keywords: [], targetType: 'any_character',
      text: '戰吼：造成 2 點傷害。', artTheme: 'phoenix',
      effects: { battlecry: [{ op: 'damage', target: 'selected', amount: 2 }] }
    },
    {
      id: 'c381', name: '綠皮船長', cost: 5, class: 'neutral', type: 'minion', rarity: 'legendary',
      tribe: 'pirate', attack: 5, health: 4, keywords: [],
      text: '戰吼：賦予你的武器 +1/+1。', artTheme: 'pirate_captain',
      effects: { battlecry: [{ op: 'buff', target: 'friendly_weapon', atk: 1, hp: 1 }] }
    },
    {
      id: 'c382', name: '哈里遜・瓊斯', cost: 5, class: 'neutral', type: 'minion', rarity: 'legendary',
      attack: 5, health: 4, keywords: [],
      text: '戰吼：摧毀對手的武器，並抽等同於其耐久度數量的牌。', artTheme: 'explorer',
      effects: { battlecry: [{ op: 'harrison' }] }
    },
    {
      id: 'c383', name: '蘑菇霸主洛歐塞布', cost: 5, class: 'neutral', type: 'minion', rarity: 'legendary',
      attack: 5, health: 5, keywords: ['taunt'],
      text: '嘲諷。戰吼：獲得 4 點護甲值。', artTheme: 'ooze',
      effects: { battlecry: [{ op: 'gain_armor', amount: 4 }] }
    },

    // --- 6 費 (7 張: c384 - c390) ---
    {
      id: 'c384', name: '索瑞森大帝', cost: 6, class: 'neutral', type: 'minion', rarity: 'legendary',
      attack: 5, health: 5, keywords: [],
      text: '在你的回合結束時，使你所有手牌的法力消耗減少 (1) 點。', artTheme: 'thaurissan',
      effects: { turnEnd: [{ op: 'reduce_hand_cost', cardType: 'all', delta: -1 }] }
    },
    {
      id: 'c385', name: '希瓦娜斯・風行者', cost: 6, class: 'neutral', type: 'minion', rarity: 'legendary',
      tribe: 'undead', attack: 5, health: 5, keywords: [],
      text: '死亡之聲：隨機取得一個敵方手下的控制權。', artTheme: 'sylvanas',
      effects: { deathrattle: [{ op: 'mind_control', target: 'random_enemy_minion' }] }
    },
    {
      id: 'c386', name: '凱恩・血蹄', cost: 6, class: 'neutral', type: 'minion', rarity: 'legendary',
      attack: 4, health: 5, keywords: [],
      text: '死亡之聲：召喚一個 4/5 的貝恩・血蹄。', artTheme: 'orc_warrior',
      effects: { deathrattle: [{ op: 'summon', cardId: 't_baine', count: 1 }] }
    },
    {
      id: 'c387', name: '載人飛天魔像', cost: 6, class: 'neutral', type: 'minion', rarity: 'epic',
      tribe: 'mech', attack: 6, health: 4, keywords: [],
      text: '死亡之聲：隨機召喚一個 4 費手下（雪人、森金或收割機）。', artTheme: 'shredder',
      effects: { deathrattle: [{ op: 'summon_random', pool: ['c170', 'c171', 'c362'], count: 1 }] }
    },
    {
      id: 'c388', name: '火山幼龍', cost: 6, class: 'neutral', type: 'minion', rarity: 'common',
      dynamicCost: 'died_this_turn',
      tribe: 'dragon', attack: 6, health: 4, keywords: [],
      text: '本回合每有一個手下死亡，此牌消耗減少 (1) 點。', artTheme: 'dragon'
    },
    {
      id: 'c389', name: '龍人巫師', cost: 6, class: 'neutral', type: 'minion', rarity: 'common',
      tribe: 'dragon', attack: 6, health: 6, spellDamage: 1, keywords: [],
      text: '法術傷害 +1', artTheme: 'malygos'
    },
    {
      id: 'c390', name: '雙頭食人魔導師', cost: 6, class: 'neutral', type: 'minion', rarity: 'rare',
      attack: 5, health: 6, spellDamage: 2, keywords: [],
      text: '法術傷害 +2', artTheme: 'ogre_magi'
    },

    // --- 7-12 費史詩與傳說巨獸 (10 張: c391 - c400) ---
    {
      id: 'c391', name: '砰砰博士', cost: 7, class: 'neutral', type: 'minion', rarity: 'legendary',
      attack: 7, health: 7, keywords: [],
      text: '戰吼：召喚兩個 1/1 的砰砰機器人。（警告：機器人隨時可能爆炸！）', artTheme: 'boombots',
      effects: { battlecry: [{ op: 'summon', cardId: 't_boom_bot', count: 2 }] }
    },
    {
      id: 'c392', name: '巫妖領主克爾蘇加德', cost: 8, class: 'neutral', type: 'minion', rarity: 'legendary',
      tribe: 'undead', attack: 6, health: 8, keywords: [],
      text: '在你的回合結束時，隨機復活一個本局死亡的友方手下。', artTheme: 'lich',
      effects: { turnEnd: [{ op: 'resurrect_friendly', count: 1 }] }
    },
    {
      id: 'c393', name: '北海深淵海怪', cost: 9, class: 'neutral', type: 'minion', rarity: 'common',
      tribe: 'beast', attack: 9, health: 7, keywords: [], targetType: 'any_character',
      text: '戰吼：造成 4 點傷害。', artTheme: 'kraken',
      effects: { battlecry: [{ op: 'damage', target: 'selected', amount: 4 }] }
    },
    {
      id: 'c394', name: '綠龍女王伊瑟拉', cost: 9, class: 'neutral', type: 'minion', rarity: 'legendary',
      tribe: 'dragon', attack: 4, health: 12, keywords: [],
      text: '在你的回合結束時，隨機將一張強大的翡翠夢境卡置入你的手牌。', artTheme: 'ysera',
      effects: { turnEnd: [{ op: 'add_random_card', pool: 'dream_card', count: 1 }] }
    },
    {
      id: 'c395', name: '藍龍之王瑪里苟斯', cost: 9, class: 'neutral', type: 'minion', rarity: 'legendary',
      tribe: 'dragon', attack: 4, health: 12, spellDamage: 5, keywords: [],
      text: '法術傷害 +5', artTheme: 'malygos'
    },
    {
      id: 'c396', name: '時光之王諾茲多姆', cost: 9, class: 'neutral', type: 'minion', rarity: 'legendary',
      tribe: 'dragon', attack: 8, health: 8, keywords: ['rush'],
      text: '突襲。戰吼：雙方各自抽一張牌。', artTheme: 'nozdormu',
      effects: { battlecry: [{ op: 'draw', count: 1 }] }
    },
    {
      id: 'c397', name: '黑龍王子奈法利安', cost: 9, class: 'neutral', type: 'minion', rarity: 'legendary',
      tribe: 'dragon', attack: 8, health: 8, keywords: [],
      text: '戰吼：隨機將 2 張對手職業的法術牌置入你的手牌。', artTheme: 'deathwing',
      effects: { battlecry: [{ op: 'add_random_card', pool: 'enemy_class_spell', count: 2 }] }
    },
    {
      id: 'c398', name: '遠古海巨人', cost: 10, class: 'neutral', type: 'minion', rarity: 'epic',
      dynamicCost: 'sea_giant',
      attack: 8, health: 8, keywords: [],
      text: '戰場上每有一個手下，此牌的法力消耗便減少 (1) 點。', artTheme: 'sea_giant'
    },
    {
      id: 'c399', name: '地核熔岩巨人', cost: 12, class: 'neutral', type: 'minion', rarity: 'epic',
      dynamicCost: 'molten_giant',
      tribe: 'elemental', attack: 8, health: 8, keywords: [],
      text: '你的英雄每受到 1 點傷害，此牌的法力消耗便減少 (1) 點。', artTheme: 'molten_giant'
    },
    {
      id: 'c400', name: '滅世者死亡之翼', cost: 10, class: 'neutral', type: 'minion', rarity: 'legendary',
      tribe: 'dragon', attack: 12, health: 12, keywords: [],
      text: '戰吼：消滅所有其他手下，並棄掉你的所有手牌。', artTheme: 'deathwing',
      effects: {
        battlecry: [
          { op: 'destroy', target: 'all_other_minions' },
          { op: 'discard_all' }
        ]
      }
    }
  ];

  // ============================================================================
  // 九大職業推薦預設 30 張套牌 (Starter Decks)
  // ============================================================================
  const STARTER_DECK_RECIPES = {
    mage: {
      name: '肯瑞托火妖法師',
      cards: [
        'c001', 'c001', 'c003', 'c003', 'c004', 'c004', 'c006', 'c006',
        'c202', 'c204', 'c007', 'c007', 'c206', 'c208', 'c208', 'c011',
        'c012', 'c012', 'c013', 'c013', 'c209', 'c211', 'c014', 'c213',
        'c214', 'c346', 'c362', 'c189', 'c384', 'c391'
      ]
    },
    warrior: {
      name: '血吼控制戰士',
      cards: [
        'c015', 'c016', 'c016', 'c018', 'c018', 'c219', 'c219', 'c021',
        'c022', 'c022', 'c023', 'c023', 'c024', 'c220', 'c222', 'c222',
        'c025', 'c224', 'c225', 'c226', 'c227', 'c028', 'c228', 'c160',
        'c160', 'c362', 'c373', 'c385', 'c391', 'c199'
      ]
    },
    hunter: {
      name: '荒野獸王獵人',
      cards: [
        'c029', 'c229', 'c230', 'c230', 'c032', 'c033', 'c233', 'c234',
        'c035', 'c036', 'c036', 'c037', 'c037', 'c038', 'c039', 'c040',
        'c040', 'c237', 'c238', 'c042', 'c042', 'c240', 'c242', 'c335',
        'c335', 'c142', 'c150', 'c153', 'c362', 'c391'
      ]
    },
    paladin: {
      name: '灰燼聖盾騎士',
      cards: [
        'c043', 'c046', 'c245', 'c246', 'c246', 'c049', 'c051', 'c051',
        'c247', 'c247', 'c052', 'c052', 'c053', 'c053', 'c054', 'c249',
        'c252', 'c253', 'c254', 'c255', 'c256', 'c132', 'c336', 'c151',
        'c348', 'c362', 'c373', 'c374', 'c385', 'c391'
      ]
    },
    priest: {
      name: '龍眠復活牧師',
      cards: [
        'c059', 'c059', 'c060', 'c060', 'c258', 'c259', 'c259', 'c063',
        'c063', 'c066', 'c066', 'c260', 'c261', 'c262', 'c264', 'c068',
        'c266', 'c268', 'c269', 'c270', 'c070', 'c343', 'c350', 'c363',
        'c363', 'c189', 'c189', 'c375', 'c375', 'c394'
      ]
    },
    rogue: {
      name: '奇蹟連擊盜賊',
      cards: [
        'c071', 'c071', 'c072', 'c271', 'c073', 'c073', 'c074', 'c272',
        'c272', 'c075', 'c076', 'c076', 'c077', 'c077', 'c273', 'c275',
        'c079', 'c080', 'c080', 'c277', 'c278', 'c278', 'c280', 'c084',
        'c284', 'c346', 'c147', 'c189', 'c189', 'c384'
      ]
    },
    shaman: {
      name: '風領主超載薩滿',
      cards: [
        'c086', 'c087', 'c087', 'c286', 'c286', 'c088', 'c089', 'c288',
        'c289', 'c289', 'c290', 'c091', 'c091', 'c092', 'c092', 'c093',
        'c094', 'c291', 'c293', 'c294', 'c295', 'c096', 'c097', 'c098',
        'c098', 'c298', 'c341', 'c362', 'c189', 'c391'
      ]
    },
    warlock: {
      name: '惡魔術士王朝',
      cards: [
        'c099', 'c299', 'c100', 'c101', 'c101', 'c102', 'c102', 'c300',
        'c300', 'c301', 'c106', 'c106', 'c107', 'c304', 'c305', 'c305',
        'c307', 'c109', 'c110', 'c310', 'c311', 'c312', 'c150', 'c151',
        'c335', 'c340', 'c174', 'c175', 'c373', 'c399'
      ]
    },
    druid: {
      name: '塞納留斯古樹德',
      cards: [
        'c113', 'c113', 'c313', 'c117', 'c117', 'c315', 'c118', 'c119',
        'c119', 'c317', 'c120', 'c122', 'c122', 'c123', 'c319', 'c124',
        'c124', 'c125', 'c321', 'c323', 'c324', 'c325', 'c126', 'c326',
        'c362', 'c189', 'c373', 'c384', 'c391', 'c394'
      ]
    }
  };

  // 建立快速查詢索引
  const CARD_MAP = {};
  COLLECTIBLE_CARDS.forEach(card => {
    card.collectible = true;
    card.rarity = card.rarity || 'basic';
    CARD_MAP[card.id] = card;
  });
  TOKEN_CARDS.forEach(card => {
    card.collectible = false;
    card.rarity = 'token';
    CARD_MAP[card.id] = card;
  });

  function getCard(id) {
    return CARD_MAP[id] || null;
  }

  function getStarterDeck(classId) {
    const recipe = STARTER_DECK_RECIPES[classId] || STARTER_DECK_RECIPES.mage;
    return {
      classId,
      name: recipe.name,
      cards: recipe.cards.slice()
    };
  }

  // 智能自動補齊牌組至 30 張
  function autoCompleteDeck(classId, currentCardIds) {
    const list = currentCardIds.slice();
    const counts = {};
    list.forEach(id => { counts[id] = (counts[id] || 0) + 1; });

    // 先參考職業推薦牌組
    const recipe = STARTER_DECK_RECIPES[classId];
    if (recipe) {
      for (const id of recipe.cards) {
        if (list.length >= 30) break;
        if ((counts[id] || 0) < 2) {
          list.push(id);
          counts[id] = (counts[id] || 0) + 1;
        }
      }
    }

    // 若仍不足 30 張，依曲線挑選該職業與中立優質卡
    const pool = COLLECTIBLE_CARDS.filter(c => c.class === classId || c.class === 'neutral')
      .sort((a, b) => a.cost - b.cost);
    for (const c of pool) {
      if (list.length >= 30) break;
      if ((counts[c.id] || 0) < 2) {
        list.push(c.id);
        counts[c.id] = (counts[c.id] || 0) + 1;
      }
    }
    return list.slice(0, 30);
  }

  global.CardDB = {
    HERO_CLASSES,
    TRIBE_NAMES,
    KEYWORD_INFO,
    COLLECTIBLE_CARDS,
    TOKEN_CARDS,
    CARD_MAP,
    STARTER_DECK_RECIPES,
    getCard,
    getStarterDeck,
    autoCompleteDeck
  };
})(typeof window !== 'undefined' ? window : globalThis);
