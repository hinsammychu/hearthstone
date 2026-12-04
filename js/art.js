// ============================================================================
// 精繪卡牌原畫映射與立體奇幻徽章系統 (Painted Fantasy Artwork & Sculpted Emblem Engine)
// 將全部 200 張基礎卡、32 張衍生卡、9 大英雄與全介面圖示升級為精繪原畫與立體金屬寶石徽章
// ============================================================================
(function (global) {
  'use strict';

  const artHtmlCache = new Map();

  function hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  const DIRECT_ART_THEMES = new Set([
    'alakir', 'alchemist', 'ancestral', 'annoyotron', 'antonidas', 'arcane_armor', 'ashbringer',
    'bear_lion', 'big_game_hunter', 'blood_knight', 'boar_kodo', 'boombots', 'brawl', 'buccaneer',
    'cenarius', 'coin_treasure', 'cultist', 'deathlord', 'deathwing', 'demon', 'dragon', 'dryad',
    'earth_elemental', 'explorer', 'faceless', 'fire_elemental', 'gorehowl', 'griffin',
    'healer_priestess', 'imp_portal', 'jouster', 'king_krush', 'kingsbane', 'knight', 'kraken',
    'lava_burst', 'lich', 'lightbomb', 'mage_scholar', 'malganis', 'malygos', 'mech',
    'molten_giant', 'murloc', 'nozdormu', 'ogre_magi', 'orc_berserker', 'panther_raptor',
    'phoenix', 'pirate', 'portal', 'rhino', 'rogue_assassin', 'scarab', 'sea_giant',
    'secret_rune', 'shadowflame', 'sheep_wisp', 'shield_armor', 'shredder', 'siege_tank',
    'snake_frog', 'spell_arcane', 'spell_fire', 'spell_frost', 'spell_holy', 'spell_lightning',
    'spell_nature', 'spell_shadow', 'spider', 'starfall', 'sylvanas', 'thaurissan', 'tirion',
    'totem', 'treant', 'turtle_croc', 'undead', 'valkyr', 'vancleef', 'weapon_axe',
    'weapon_bow', 'weapon_dagger', 'weapon_hammer', 'weapon_sword', 'wizard_staff', 'wolf',
    'yeti_ogre', 'ysera'
  ]);

  // 依據卡牌主題、英雄技能、種族、類型與職業對應至 100 幅精繪奇幻油畫圖檔
  function resolveArtworkFile(card) {
    const id = card.id || '';
    const t = (card.artTheme || '').toLowerCase();
    const tribe = card.tribe || '';
    const type = card.type || '';
    const cls = card.class || 'neutral';

    // 9 大英雄技能專屬原畫
    if (id === 'hp_mage') return 'art_spell_fire.jpg';
    if (id === 'hp_warrior') return 'art_shield_armor.jpg';
    if (id === 'hp_hunter') return 'art_weapon_bow.jpg';
    if (id === 'hp_paladin') return 'art_knight.jpg';
    if (id === 'hp_priest') return 'art_spell_holy.jpg';
    if (id === 'hp_rogue') return 'art_weapon_dagger.jpg';
    if (id === 'hp_shaman') return 'art_totem.jpg';
    if (id === 'hp_warlock') return 'art_spell_shadow.jpg';
    if (id === 'hp_druid') return 'art_bear_lion.jpg';

    // 若主題直接命中專屬原畫檔名則優先採用
    if (DIRECT_ART_THEMES.has(t)) return `art_${t}.jpg`;

    // 特殊主題優先精準配對
    if (/coin|treasure/.test(t)) return 'art_coin_treasure.jpg';
    if (/secret/.test(t) || type === 'secret') return 'art_secret_rune.jpg';
    if (/sheep|wisp|mirror/.test(t)) return 'art_sheep_wisp.jpg';
    if (/snake|frog|ooze|poison/.test(t)) return 'art_snake_frog.jpg';
    if (/turtle|croc/.test(t)) return 'art_turtle_croc.jpg';
    if (/boar|kodo/.test(t)) return 'art_boar_kodo.jpg';
    if (/dragon|drake|alexstrasza|wyvern|wyrm|faerie_dragon/.test(t) || tribe === 'dragon') return 'art_dragon.jpg';
    if (/murloc|naga/.test(t) || tribe === 'murloc') return 'art_murloc.jpg';
    if (/totem/.test(t) || tribe === 'totem') return 'art_totem.jpg';
    if (/mech|gear|rocket/.test(t) || tribe === 'mech') return 'art_mech.jpg';
    if (/undead|abom|acolyte/.test(t) || tribe === 'undead') return 'art_undead.jpg';
    if (/pirate/.test(t) || tribe === 'pirate') return 'art_pirate.jpg';
    if (/demon|void|imp|pit_lord|doomguard/.test(t) || tribe === 'demon') return 'art_demon.jpg';
    if (/ragnaros|fire_elemental|infernal/.test(t)) return 'art_fire_elemental.jpg';
    if (/treant|ancient_tree|keeper_grove/.test(t)) return 'art_treant.jpg';
    if (/yeti|boulderfist|ogre|gorilla|troll|goblin|kobold/.test(t)) return 'art_yeti_ogre.jpg';
    if (/wolf|hyena|hound|worgen|wolfrider|frostwolf/.test(t)) return 'art_wolf.jpg';
    if (/panther|raptor|tiger|swipe|savage|fang/.test(t)) return 'art_panther_raptor.jpg';
    if (/bear|lion|houndmaster|mark_wild/.test(t)) return 'art_bear_lion.jpg';

    // 武器與裝備
    if (/hammer|doomhammer|dwarf/.test(t)) return 'art_weapon_hammer.jpg';
    if (/axe|reaper|cleave|whirlwind|execute|taskmaster/.test(t)) return 'art_weapon_axe.jpg';
    if (/bow|arrow|multishot|elf_archer|hunters_mark/.test(t)) return 'art_weapon_bow.jpg';
    if (/dagger|backstab|eviscerate|fan_knives|blade_flurry|assassin_blade|cold_blood|sap/.test(t)) return 'art_weapon_dagger.jpg';
    if (/silver_sword|sword_strike|weaponsmith/.test(t)) return 'art_weapon_sword.jpg';
    if (/shield|armor|argus|divine_shield/.test(t)) return 'art_shield_armor.jpg';

    // 法術學派
    if (/fireball|flamestrike|hellfire|soulfire|inner_fire|flame/.test(t)) return 'art_spell_fire.jpg';
    if (/frost|blizzard|water_elemental|ice/.test(t)) return 'art_spell_frost.jpg';
    if (/lightning|storm|air_elemental|windfury|earth_shock|rockbiter/.test(t)) return 'art_spell_lightning.jpg';
    if (/arcane|tome|mind|thought|silence/.test(t)) return 'art_spell_arcane.jpg';
    if (/shadow|mortal_coil|drain_life|siphon_soul|twisting_nether|demonfire/.test(t)) return 'art_spell_shadow.jpg';
    if (/innervate|moonfire|wild_growth|nature|nourish|healing_touch|claw/.test(t)) return 'art_spell_nature.jpg';
    if (/holy|light|consecration|crown|smite|divine_spirit|power_shield|circle_healing|humility|scales/.test(t)) return 'art_spell_holy.jpg';

    // 角色職業原型
    if (/cleric|priestess|sun_cleric|sunwalker|healer|voodoo|brewmaster/.test(t)) return 'art_healer_priestess.jpg';
    if (/mage|scholar|spellbreaker/.test(t)) return 'art_mage_scholar.jpg';
    if (/rogue|si7|assassinate|sprint/.test(t)) return 'art_rogue_assassin.jpg';
    if (/berserker|orc|grommash|bloodlust|sergeant|gladiator/.test(t)) return 'art_orc_berserker.jpg';
    if (/knight|footman|squire|stormwind|paladin|guardian|templar|silvermoon|banner/.test(t)) return 'art_knight.jpg';

    // 職業保底對應
    const fallbackByClass = {
      mage: 'art_spell_arcane.jpg',
      warrior: 'art_orc_berserker.jpg',
      hunter: 'art_wolf.jpg',
      paladin: 'art_knight.jpg',
      priest: 'art_healer_priestess.jpg',
      rogue: 'art_rogue_assassin.jpg',
      shaman: 'art_totem.jpg',
      warlock: 'art_demon.jpg',
      druid: 'art_treant.jpg',
      neutral: 'art_knight.jpg'
    };
    return fallbackByClass[cls] || 'art_knight.jpg';
  }

  // 每張牌具備獨特取景焦點、光暈色溫與微幅色相層次，讓同族原畫也呈現豐富差異
  function renderCardArt(card) {
    if (!card) return '';
    const cacheKey = card.id || card.name || 'default';
    if (artHtmlCache.has(cacheKey)) return artHtmlCache.get(cacheKey);

    const file = resolveArtworkFile(card);
    const seed = hashStr(cacheKey + '_' + (card.artTheme || ''));
    const posX = 32 + (seed % 37); // 32% ~ 68%
    const posY = 26 + ((seed >> 4) % 38); // 26% ~ 64%
    const zoom = 1.06 + ((seed >> 8) % 14) * 0.01; // 1.06 ~ 1.19
    const hueShift = ((seed >> 12) % 19) - 9; // -9deg ~ +9deg
    const sat = 1.06 + ((seed >> 16) % 12) * 0.01;

    const glowColors = {
      mage: 'rgba(56, 189, 248, 0.28)',
      warrior: 'rgba(239, 68, 68, 0.26)',
      hunter: 'rgba(74, 222, 128, 0.24)',
      paladin: 'rgba(250, 204, 21, 0.28)',
      priest: 'rgba(248, 250, 252, 0.24)',
      rogue: 'rgba(168, 85, 247, 0.26)',
      shaman: 'rgba(59, 130, 246, 0.28)',
      warlock: 'rgba(192, 132, 252, 0.28)',
      druid: 'rgba(163, 230, 53, 0.24)',
      neutral: 'rgba(245, 158, 11, 0.18)'
    };
    const rim = glowColors[card.class] || glowColors.neutral;

    const html = `
      <div class="painted-art-box">
        <img src="assets/art/${file}" alt="" draggable="false" class="painted-art-img"
             style="object-position:${posX}% ${posY}%; transform:scale(${zoom.toFixed(2)}); filter:hue-rotate(${hueShift}deg) saturate(${sat.toFixed(2)}) contrast(1.05);" />
        <div class="painted-art-vignette" style="box-shadow: inset 0 0 18px ${rim}, inset 0 -10px 16px rgba(0,0,0,0.65);"></div>
      </div>
    `;
    artHtmlCache.set(cacheKey, html);
    return html;
  }

  function renderHeroPortrait(classId) {
    const safeCls = classId || 'mage';
    return `
      <div class="painted-art-box hero-painted-box">
        <img src="assets/art/hero_${safeCls}.jpg" alt="" draggable="false" class="painted-art-img hero-painted-img" />
        <div class="painted-art-vignette hero-vignette"></div>
      </div>
    `;
  }

  function renderCardBack() {
    return `
      <div class="cardback-art-wrap">
        <img src="assets/art/ui_cardback.jpg" alt="" draggable="false" class="cardback-art-img" />
      </div>
    `;
  }

  // 立體金屬與寶石向量徽章庫（完全取代純文字 Emoji 圖示）
  const SVG_ICONS = {
    brandCrest: `<svg viewBox="0 0 36 36" class="ui-svg-icon"><defs><radialGradient id="g_crest" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#bae6fd"/><stop offset="45%" stop-color="#0284c7"/><stop offset="100%" stop-color="#1e3a8a"/></radialGradient></defs><circle cx="18" cy="18" r="16" fill="#92400e" stroke="#fde047" stroke-width="2.2"/><circle cx="18" cy="18" r="11.5" fill="url(#g_crest)" stroke="#fef08a" stroke-width="1.4"/><path d="M18,9 C23,9 26,13 24,18 C22,22 17,22 16,18 C15,15 18,14 20,16" fill="none" stroke="#e0f2fe" stroke-width="2.4" stroke-linecap="round"/></svg>`,

    manaCrystal: `<svg viewBox="0 0 40 40" class="gem-bg-svg"><defs><linearGradient id="g_mana" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#93c5fd"/><stop offset="45%" stop-color="#2563eb"/><stop offset="100%" stop-color="#172554"/></linearGradient></defs><polygon points="20,2 36,11 36,29 20,38 4,29 4,11" fill="url(#g_mana)" stroke="#e0f2fe" stroke-width="2.2"/><polygon points="20,5 32,12 20,19 8,12" fill="rgba(255,255,255,0.38)"/><polygon points="8,12 20,19 20,35 8,28" fill="rgba(56,189,248,0.22)"/></svg>`,

    attackSword: `<svg viewBox="0 0 44 44" class="gem-bg-svg"><defs><radialGradient id="g_atk" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fef08a"/><stop offset="55%" stop-color="#d97706"/><stop offset="100%" stop-color="#78350f"/></radialGradient></defs><path d="M35,5 L39,9 L28,24 L20,16 Z" fill="#e2e8f0" stroke="#475569" stroke-width="1.2"/><circle cx="21" cy="24" r="15.5" fill="url(#g_atk)" stroke="#fef9c3" stroke-width="2.2"/><circle cx="21" cy="24" r="12" fill="none" stroke="rgba(120,53,15,0.5)" stroke-width="1.4"/></svg>`,

    healthDrop: `<svg viewBox="0 0 44 44" class="gem-bg-svg"><defs><radialGradient id="g_hp" cx="35%" cy="35%" r="68%"><stop offset="0%" stop-color="#fca5a5"/><stop offset="45%" stop-color="#dc2626"/><stop offset="100%" stop-color="#690808"/></radialGradient></defs><path d="M22,3 C29,13 38,20 38,28 C38,36.8 30.8,42 22,42 C13.2,42 6,36.8 6,28 C6,20 15,13 22,3 Z" fill="url(#g_hp)" stroke="#fecaca" stroke-width="2.2"/><ellipse cx="16" cy="24" rx="3.5" ry="6" transform="rotate(-20 16 24)" fill="rgba(255,255,255,0.35)"/></svg>`,

    weaponDurability: `<svg viewBox="0 0 44 44" class="gem-bg-svg"><defs><linearGradient id="g_dur" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f1f5f9"/><stop offset="50%" stop-color="#64748b"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs><path d="M8,8 L22,3 L36,8 L35,24 C34,34 22,41 22,41 C22,41 10,34 9,24 Z" fill="url(#g_dur)" stroke="#f8fafc" stroke-width="2.2"/><path d="M12,11 L22,7 L32,11 L31,23 C30,30 22,36 22,36" fill="rgba(255,255,255,0.18)"/></svg>`,

    armorShield: `<svg viewBox="0 0 40 42" class="gem-bg-svg"><defs><linearGradient id="g_arm" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f8fafc"/><stop offset="50%" stop-color="#94a3b8"/><stop offset="100%" stop-color="#334155"/></linearGradient></defs><path d="M5,7 L20,2 L35,7 L34,23 C33,33 20,40 20,40 C20,40 7,33 6,23 Z" fill="url(#g_arm)" stroke="#e2e8f0" stroke-width="2.2"/><path d="M10,10 L20,6 L30,10 L29,22 C28,29 20,35 20,35 Z" fill="none" stroke="rgba(15,23,42,0.35)" stroke-width="1.5"/></svg>`,

    deathrattle: `<svg viewBox="0 0 24 24" class="kw-badge-svg"><circle cx="12" cy="12" r="11" fill="#1e1b2e" stroke="#cbd5e1" stroke-width="1.6"/><path d="M7,11 C7,7 17,7 17,11 C17,13.5 15.5,15 15,16 L15,18 L9,18 L9,16 C8.5,15 7,13.5 7,11 Z" fill="#e2e8f0"/><circle cx="10" cy="11.5" r="1.6" fill="#0f172a"/><circle cx="14" cy="11.5" r="1.6" fill="#0f172a"/><line x1="11" y1="16" x2="11" y2="18" stroke="#0f172a" stroke-width="1.2"/><line x1="13" y1="16" x2="13" y2="18" stroke="#0f172a" stroke-width="1.2"/></svg>`,

    poisonous: `<svg viewBox="0 0 24 24" class="kw-badge-svg"><circle cx="12" cy="12" r="11" fill="#052e16" stroke="#4ade80" stroke-width="1.6"/><path d="M10,5 L14,5 L14,8 L18,15 C19,17 17.5,19 15,19 L9,19 C6.5,19 5,17 6,15 L10,8 Z" fill="#22c55e" stroke="#bbf7d0" stroke-width="1.2"/><circle cx="11" cy="15" r="1.4" fill="#ecfccb"/><circle cx="14" cy="13" r="1" fill="#ecfccb"/></svg>`,

    lifesteal: `<svg viewBox="0 0 24 24" class="kw-badge-svg"><circle cx="12" cy="12" r="11" fill="#3b0764" stroke="#e879f9" stroke-width="1.6"/><path d="M12,18.5 C12,18.5 6,14.2 6,9.8 C6,7.5 7.8,6 9.8,6 C11,6 12,6.8 12,7.8 C12,6.8 13,6 14.2,6 C16.2,6 18,7.5 18,9.8 C18,14.2 12,18.5 12,18.5 Z" fill="#d946ef" stroke="#fae8ff" stroke-width="1.1"/></svg>`,

    windfury: `<svg viewBox="0 0 24 24" class="kw-badge-svg"><circle cx="12" cy="12" r="11" fill="#0c4a6e" stroke="#7dd3fc" stroke-width="1.6"/><path d="M5,10 Q12,5 18,9 C19.5,10 18.5,12.5 16.5,12 M6,15 Q13,11 19,14.5 C20,15.5 19,18 17,17.5" fill="none" stroke="#e0f2fe" stroke-width="2" stroke-linecap="round"/></svg>`,

    spellDamage: `<svg viewBox="0 0 24 24" class="kw-badge-svg"><circle cx="12" cy="12" r="11" fill="#1e1b4b" stroke="#818cf8" stroke-width="1.6"/><polygon points="12,3.5 14.2,9.8 20.5,12 14.2,14.2 12,20.5 9.8,14.2 3.5,12 9.8,9.8" fill="#c7d2fe"/></svg>`,

    trigger: `<svg viewBox="0 0 24 24" class="kw-badge-svg"><circle cx="12" cy="12" r="11" fill="#422006" stroke="#fde047" stroke-width="1.6"/><polygon points="13.5,4 7,13 12,13 10.5,20 17,11 12,11" fill="#facc15"/></svg>`,

    silenced: `<svg viewBox="0 0 24 24" class="kw-badge-svg"><circle cx="12" cy="12" r="10.5" fill="rgba(127,29,29,0.9)" stroke="#fca5a5" stroke-width="2"/><line x1="7" y1="7" x2="17" y2="17" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><line x1="17" y1="7" x2="7" y2="17" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>`,

    freeze: `<svg viewBox="0 0 24 24" class="kw-badge-svg"><circle cx="12" cy="12" r="11" fill="#083344" stroke="#67e8f9" stroke-width="1.8"/><g stroke="#ecfeff" stroke-width="2" stroke-linecap="round"><line x1="12" y1="4.5" x2="12" y2="19.5"/><line x1="5.5" y1="8.2" x2="18.5" y2="15.8"/><line x1="18.5" y1="8.2" x2="5.5" y2="15.8"/></g></svg>`,

    lock: `<svg viewBox="0 0 20 20" class="ui-svg-icon"><rect x="4" y="9" width="12" height="9" rx="2" fill="#f87171" stroke="#fef2f2" stroke-width="1.3"/><path d="M6.5,9 V6.5 A3.5,3.5 0 0,1 13.5,6.5 V9" fill="none" stroke="#fef2f2" stroke-width="1.8"/></svg>`,

    soundOn: `<svg viewBox="0 0 20 20" class="ui-svg-icon"><polygon points="3,7 7,7 12,3 12,17 7,13 3,13" fill="#fde68a"/><path d="M14.5,6.5 Q17.5,10 14.5,13.5 M16.2,4.5 Q20.2,10 16.2,15.5" fill="none" stroke="#fde68a" stroke-width="1.6" stroke-linecap="round"/></svg>`,

    soundOff: `<svg viewBox="0 0 20 20" class="ui-svg-icon"><polygon points="3,7 7,7 12,3 12,17 7,13 3,13" fill="#94a3b8"/><line x1="14" y1="7" x2="19" y2="13" stroke="#f87171" stroke-width="2" stroke-linecap="round"/><line x1="19" y1="7" x2="14" y2="13" stroke="#f87171" stroke-width="2" stroke-linecap="round"/></svg>`,

    swords: `<svg viewBox="0 0 24 24" class="ui-svg-icon"><path d="M4,20 L9,15 M6,14 L10,18 M8,16 L19,5 L20,4 L19,8 L8,16 Z" stroke="#fef9c3" stroke-width="1.8" fill="#fde047" stroke-linecap="round"/><path d="M20,20 L15,15 M18,14 L14,18 M16,16 L5,5 L4,4 L5,8 L16,16 Z" stroke="#fef9c3" stroke-width="1.8" fill="#fde047" stroke-linecap="round"/></svg>`,

    emote: `<svg viewBox="0 0 20 20" class="ui-svg-icon"><path d="M3,4 H17 A2,2 0 0,1 19,6 V13 A2,2 0 0,1 17,15 H9 L5,18 V15 H3 A2,2 0 0,1 1,13 V6 A2,2 0 0,1 3,4 Z" fill="#fde68a" stroke="#78350f" stroke-width="1.2"/></svg>`,

    flag: `<svg viewBox="0 0 20 20" class="ui-svg-icon"><line x1="4" y1="3" x2="4" y2="18" stroke="#fca5a5" stroke-width="2" stroke-linecap="round"/><path d="M4,4 L16,6 L13,10 L16,13 L4,12 Z" fill="#ef4444"/></svg>`,

    victoryCrest: `<svg viewBox="0 0 80 80" class="result-crest-svg"><defs><radialGradient id="g_vic" cx="50%" cy="40%" r="60%"><stop offset="0%" stop-color="#fef9c3"/><stop offset="50%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#78350f"/></radialGradient></defs><circle cx="40" cy="40" r="36" fill="url(#g_vic)" stroke="#fef08a" stroke-width="3.5"/><polygon points="20,50 24,26 33,36 40,20 47,36 56,26 60,50" fill="#fffbeb" stroke="#78350f" stroke-width="2"/><rect x="22" y="53" width="36" height="6" rx="3" fill="#fffbeb"/></svg>`,

    defeatCrest: `<svg viewBox="0 0 80 80" class="result-crest-svg"><defs><radialGradient id="g_def" cx="50%" cy="40%" r="60%"><stop offset="0%" stop-color="#94a3b8"/><stop offset="60%" stop-color="#334155"/><stop offset="100%" stop-color="#0f172a"/></radialGradient></defs><circle cx="40" cy="40" r="36" fill="url(#g_def)" stroke="#cbd5e1" stroke-width="3"/><path d="M22,22 L40,14 L58,22 L56,45 C54,58 40,66 40,66 C40,66 26,58 24,45 Z" fill="#1e293b" stroke="#f87171" stroke-width="2.5"/><polyline points="43,16 36,36 45,42 35,63" fill="none" stroke="#ef4444" stroke-width="3"/></svg>`
  };

  function icon(name) {
    return SVG_ICONS[name] || '';
  }

  global.ArtGen = {
    resolveArtworkFile,
    renderCardArt,
    renderHeroPortrait,
    renderCardBack,
    icon
  };
})(typeof window !== 'undefined' ? window : globalThis);
