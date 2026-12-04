// ============================================================================
// Firebase Realtime Database 線上房間即時對戰系統 (Online Room PvP Manager)
// 支援：開設房間、6 位數房號加入、公開房間大廳即時列表、斷線偵測、零延遲同步與房內再戰
// ============================================================================
(function (global) {
  'use strict';

  const FIREBASE_CONFIG = {
    apiKey: 'AIzaSyCHhCL8P5ICByjhZ60sBjlblbotgfYYL6s',
    authDomain: 'p6-equations.firebaseapp.com',
    databaseURL: 'https://p6-equations-default-rtdb.asia-southeast1.firebasedatabase.app',
    projectId: 'p6-equations',
    storageBucket: 'p6-equations.firebasestorage.app',
    messagingSenderId: '590830924261',
    appId: '1:590830924261:web:27ee69de87daa50173bf0c'
  };

  const ROOMS_PATH = 'hearthstone_pvp_rooms_v1';
  const ROOM_TTL_MS = 2 * 60 * 60 * 1000; // 自動過濾超過 2 小時的舊房間

  let app = null;
  let db = null;
  let isConnected = false;
  let initError = null;

  // 使用 sessionStorage 產生每個瀏覽器分頁獨立的 clientId，方便單機雙開分頁自我測試與跨裝置對戰
  function getOrCreateClientId() {
    try {
      let cid = sessionStorage.getItem('hs_pvp_client_id');
      if (!cid) {
        cid = 'p_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36);
        sessionStorage.setItem('hs_pvp_client_id', cid);
      }
      return cid;
    } catch (_) {
      return 'p_' + Math.random().toString(36).slice(2, 11);
    }
  }

  const clientId = getOrCreateClientId();

  const activeSession = {
    roomCode: null,
    mySeat: null, // 0 = 房主 (Host), 1 = 挑戰者 (Guest)
    round: 1,
    roomRef: null,
    actionsRef: null,
    roomListener: null,
    actionListener: null,
    disconnectTimer: null,
    processedActionIds: new Set(),
    callbacks: {}
  };

  let openRoomsRef = null;
  let openRoomsListener = null;
  let connCallbacks = [];

  function initFirebase() {
    if (db) return true;
    if (typeof global.firebase === 'undefined') {
      initError = '無法載入 Firebase SDK，請確認網路連線正常。';
      return false;
    }
    try {
      if (!global.firebase.apps || global.firebase.apps.length === 0) {
        app = global.firebase.initializeApp(FIREBASE_CONFIG);
      } else {
        app = global.firebase.apps[0];
      }
      db = global.firebase.database();

      const connectedRef = db.ref('.info/connected');
      connectedRef.on('value', (snap) => {
        isConnected = !!snap.val();
        connCallbacks.forEach(fn => {
          try { fn(isConnected); } catch (_) {}
        });
      });
      initError = null;
      return true;
    } catch (err) {
      initError = err && err.message ? err.message : String(err);
      return false;
    }
  }

  function onConnectionChange(cb) {
    connCallbacks.push(cb);
    initFirebase();
    cb(isConnected);
  }

  function generateRoomCode() {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  function generateSeed() {
    return (Math.floor(Math.random() * 0x7FFFFFFE) + 1) >>> 0;
  }

  // 訂閱公開等待中的房間列表
  function subscribeOpenRooms(onListUpdate) {
    if (!initFirebase()) {
      onListUpdate([], initError);
      return;
    }
    unsubscribeOpenRooms();
    openRoomsRef = db.ref(ROOMS_PATH);
    openRoomsListener = openRoomsRef.on('value', (snap) => {
      const val = snap.val() || {};
      const now = Date.now();
      const rooms = [];
      Object.keys(val).forEach(code => {
        const r = val[code];
        if (!r || !r.host) return;
        if (r.createdAt && now - r.createdAt > ROOM_TTL_MS) {
          db.ref(`${ROOMS_PATH}/${code}`).remove().catch(() => {});
          return;
        }
        if (r.status === 'waiting' && r.host.connected !== false && !r.guest) {
          rooms.push({
            code,
            roomName: r.roomName || `${r.host.name} 的對戰房`,
            hostName: r.host.name || '旅店玩家',
            hostClass: r.host.classId || 'mage',
            createdAt: r.createdAt || now
          });
        }
      });
      rooms.sort((a, b) => b.createdAt - a.createdAt);
      onListUpdate(rooms.slice(0, 25), null);
    }, (err) => {
      onListUpdate([], err ? err.message : '讀取房間列表失敗');
    });
  }

  function unsubscribeOpenRooms() {
    if (openRoomsRef && openRoomsListener) {
      openRoomsRef.off('value', openRoomsListener);
    }
    openRoomsRef = null;
    openRoomsListener = null;
  }

  // 建立新對戰房間（成為 Seat 0 房主）
  async function createRoom(opts, callbacks) {
    if (!initFirebase()) {
      throw new Error(initError || 'Firebase 尚未就緒');
    }
    await leaveRoom();

    let code = generateRoomCode();
    for (let retry = 0; retry < 5; retry++) {
      const checkSnap = await db.ref(`${ROOMS_PATH}/${code}`).once('value');
      if (!checkSnap.exists()) break;
      code = generateRoomCode();
    }

    const seed = generateSeed();
    const firstPlayer = Math.floor(Math.random() * 2);
    const playerName = (opts.playerName || '旅店房主').trim().slice(0, 16) || '旅店房主';
    const roomName = (opts.roomName || `${playerName} 的牌桌`).trim().slice(0, 22);

    const roomData = {
      code,
      roomName,
      status: 'waiting',
      round: 1,
      seed,
      firstPlayer,
      createdAt: global.firebase.database.ServerValue.TIMESTAMP,
      host: {
        clientId,
        name: playerName,
        classId: opts.classId || 'mage',
        deck: (opts.deck || []).slice(0, 30),
        connected: true
      },
      guest: null
    };

    const roomRef = db.ref(`${ROOMS_PATH}/${code}`);
    await roomRef.set(roomData);

    // 房主若在等待中直接關閉視窗，自動標記離線
    roomRef.child('host/connected').onDisconnect().set(false);

    bindActiveRoom(code, 0, 1, roomRef, callbacks);
    return { code, mySeat: 0 };
  }

  // 加入指定房號對戰房間（成為 Seat 1 挑戰者）
  async function joinRoom(opts, callbacks) {
    if (!initFirebase()) {
      throw new Error(initError || 'Firebase 尚未就緒');
    }
    const cleanCode = String(opts.code || '').trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      throw new Error('請輸入有效的 6 位數房間代碼！');
    }

    await leaveRoom();
    const roomRef = db.ref(`${ROOMS_PATH}/${cleanCode}`);
    const snap = await roomRef.once('value');
    if (!snap.exists()) {
      throw new Error(`找不到房號【${cleanCode}】，請確認代碼是否正確。`);
    }

    const room = snap.val();
    if (!room.host || room.host.connected === false) {
      throw new Error('該房間的房主已離線或關閉房間。');
    }
    if (room.host.clientId === clientId) {
      throw new Error('無法在同一個分頁加入自己開設的房間（請開啟新分頁或另一台裝置加入）！');
    }

    const playerName = (opts.playerName || '挑戰者').trim().slice(0, 16) || '挑戰者';
    const guestPayload = {
      clientId,
      name: playerName,
      classId: opts.classId || 'warrior',
      deck: (opts.deck || []).slice(0, 30),
      connected: true
    };

    const txRes = await roomRef.child('guest').transaction((currentGuest) => {
      if (currentGuest && currentGuest.clientId && currentGuest.clientId !== clientId && currentGuest.connected !== false) {
        return; // 已被其他玩家搶先加入
      }
      return guestPayload;
    });

    if (!txRes.committed) {
      throw new Error('此房間人數已滿（已有挑戰者加入）！');
    }

    roomRef.child('guest/connected').onDisconnect().set(false);
    await roomRef.child('status').set('playing');

    const round = room.round || 1;
    bindActiveRoom(cleanCode, 1, round, roomRef, callbacks);
    return { code: cleanCode, mySeat: 1 };
  }

  function bindActiveRoom(code, mySeat, initialRound, roomRef, callbacks) {
    activeSession.roomCode = code;
    activeSession.mySeat = mySeat;
    activeSession.round = initialRound;
    activeSession.roomRef = roomRef;
    activeSession.processedActionIds.clear();
    activeSession.callbacks = callbacks || {};

    let matchStartedRound = 0;

    bindActionsStream(code, initialRound);

    activeSession.roomListener = roomRef.on('value', (snap) => {
      const room = snap.val();
      if (!room) {
        if (activeSession.callbacks.onRoomClosed) {
          activeSession.callbacks.onRoomClosed('房間已關閉。');
        }
        return;
      }

      if (activeSession.callbacks.onRoomUpdate) {
        activeSession.callbacks.onRoomUpdate(room, mySeat);
      }

      // 偵測雙方皆就位，啟動或進入下一局（房內再戰！）
      if (room.status === 'playing' && room.host && room.guest) {
        const curRound = room.round || 1;
        if (curRound !== matchStartedRound) {
          matchStartedRound = curRound;
          if (curRound !== activeSession.round) {
            activeSession.round = curRound;
            activeSession.processedActionIds.clear();
            bindActionsStream(code, curRound);
          }
          if (activeSession.callbacks.onMatchStart) {
            activeSession.callbacks.onMatchStart({
              roomCode: code,
              mySeat,
              round: curRound,
              seed: room.seed,
              firstPlayer: room.firstPlayer,
              host: room.host,
              guest: room.guest
            });
          }
        }

        // 監測對手斷線狀態（給予 5 秒網路瞬斷緩衝）
        const oppObj = mySeat === 0 ? room.guest : room.host;
        if (oppObj && oppObj.connected === false) {
          if (!activeSession.disconnectTimer) {
            activeSession.disconnectTimer = setTimeout(() => {
              if (activeSession.callbacks.onOpponentDisconnected) {
                activeSession.callbacks.onOpponentDisconnected();
              }
            }, 5000);
          }
        } else if (activeSession.disconnectTimer) {
          clearTimeout(activeSession.disconnectTimer);
          activeSession.disconnectTimer = null;
        }
      }
    });
  }

  function bindActionsStream(code, round) {
    if (activeSession.actionsRef && activeSession.actionListener) {
      activeSession.actionsRef.off('child_added', activeSession.actionListener);
    }
    const actionsRef = db.ref(`${ROOMS_PATH}/${code}/actions_r${round}`);
    activeSession.actionsRef = actionsRef;

    activeSession.actionListener = actionsRef.on('child_added', (snap) => {
      const act = snap.val();
      if (!act || !act.id) return;
      if (activeSession.processedActionIds.has(act.id)) return;
      activeSession.processedActionIds.add(act.id);

      if (activeSession.callbacks.onRemoteAction) {
        activeSession.callbacks.onRemoteAction(act);
      }
    });
  }

  function sanitizeForFirebase(obj) {
    if (obj === undefined || obj === null) return {};
    try {
      return JSON.parse(JSON.stringify(obj));
    } catch (_) {
      return {};
    }
  }

  function sendAction(type, payload) {
    if (!activeSession.actionsRef || activeSession.mySeat === null) return null;
    const actionId = `${activeSession.mySeat}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    activeSession.processedActionIds.add(actionId);

    const record = {
      id: actionId,
      seat: activeSession.mySeat,
      type,
      payload: sanitizeForFirebase(payload),
      ts: global.firebase.database.ServerValue.TIMESTAMP
    };
    try {
      activeSession.actionsRef.push(record).catch((err) => {
        console.error('Failed to push action to Firebase:', err);
      });
    } catch (err) {
      console.error('Synchronous Firebase push error:', err);
    }
    return actionId;
  }

  // 房內發起再戰一局（重置新亂數種子與先後手）
  async function startRematchInRoom() {
    if (!activeSession.roomRef) return;
    const snap = await activeSession.roomRef.once('value');
    const room = snap.val();
    if (!room) return;
    const nextRound = (room.round || 1) + 1;
    await activeSession.roomRef.update({
      round: nextRound,
      seed: generateSeed(),
      firstPlayer: Math.floor(Math.random() * 2),
      status: 'playing'
    });
  }

  async function leaveRoom() {
    if (activeSession.disconnectTimer) {
      clearTimeout(activeSession.disconnectTimer);
      activeSession.disconnectTimer = null;
    }
    if (activeSession.actionsRef && activeSession.actionListener) {
      activeSession.actionsRef.off('child_added', activeSession.actionListener);
    }
    if (activeSession.roomRef && activeSession.roomListener) {
      activeSession.roomRef.off('value', activeSession.roomListener);
    }
    if (activeSession.roomRef && activeSession.mySeat !== null) {
      try {
        const snap = await activeSession.roomRef.once('value');
        const room = snap.val();
        if (room) {
          if (activeSession.mySeat === 0 && room.status === 'waiting') {
            await activeSession.roomRef.remove();
          } else {
            const roleKey = activeSession.mySeat === 0 ? 'host' : 'guest';
            await activeSession.roomRef.child(`${roleKey}/connected`).set(false);
          }
        }
      } catch (_) {}
    }

    activeSession.roomCode = null;
    activeSession.mySeat = null;
    activeSession.roomRef = null;
    activeSession.actionsRef = null;
    activeSession.roomListener = null;
    activeSession.actionListener = null;
    activeSession.processedActionIds.clear();
    activeSession.callbacks = {};
  }

  function isActive() {
    return !!activeSession.roomCode;
  }

  function getSessionInfo() {
    return {
      roomCode: activeSession.roomCode,
      mySeat: activeSession.mySeat,
      round: activeSession.round,
      clientId,
      isConnected
    };
  }

  global.Multiplayer = {
    initFirebase,
    onConnectionChange,
    subscribeOpenRooms,
    unsubscribeOpenRooms,
    createRoom,
    joinRoom,
    sendAction,
    startRematchInRoom,
    leaveRoom,
    isActive,
    getSessionInfo
  };
})(typeof window !== 'undefined' ? window : globalThis);
