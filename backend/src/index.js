const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const Game = require('./game/Game');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Správa místností podle kódu: roomCode -> { code, hostId, players: [{ id, name }], game: Game | null }
const rooms = new Map();
const socketToRoom = new Map();

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  do {
    code = '';
    for (let i = 0; i < 5; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
  } while (rooms.has(code));
  return code;
}

// Filtruje stav hry, aby klient (hráč) neviděl cizí karty v ruce
function filterGameStateFor(socketId, game, roomCode, hostId) {
  if (!game) return null;

  const filteredPlayers = game.players.map(p => {
    return {
      id: p.id,
      name: p.name,
      role: (p.id === socketId || p.role === 'ŠERIF' || game.status === 'FINISHED') ? p.role : 'SKRYTÁ',
      character: p.character,
      health: p.health,
      maxHealth: p.maxHealth,
      isDead: p.isDead,
      equipment: p.equipment,
      hand: p.id === socketId ? p.hand : { count: p.hand.length }
    };
  });

  // Skrytí karet Kit Carlsona před ostatními hráči
  let filteredPendingAction = game.pendingAction;
  if (filteredPendingAction && filteredPendingAction.type === 'KIT_CARLSON' && filteredPendingAction.targetId !== socketId) {
    filteredPendingAction = {
      ...filteredPendingAction,
      cards: []
    };
  }

  return {
    roomCode,
    hostId,
    status: game.status,
    phase: game.phase,
    turnIndex: game.turnIndex,
    winners: game.winners,
    players: filteredPlayers,
    currentPlayerTurn: game.players[game.turnIndex]?.id,
    topDiscardCard: game.deck.discardPile.length > 0
      ? game.deck.discardPile[game.deck.discardPile.length - 1]
      : null,
    pendingAction: filteredPendingAction,
    characterOptions: game.status === 'CHARACTER_SELECTION' ? game.characterOptions[socketId] : null,
    logs: game.logs || [],
    lastDrawCheck: game.lastDrawCheck || null
  };
}

function broadcastLobby(room) {
  io.to(room.code).emit('lobbyUpdate', {
    code: room.code,
    hostId: room.hostId,
    players: room.players
  });
}

function broadcastGameState(room) {
  if (!room || !room.game) return;
  for (const player of room.game.players) {
    const state = filterGameStateFor(player.id, room.game, room.code, room.hostId);
    io.to(player.id).emit('gameState', state);
  }
}

function removeSocketFromCurrentRoom(socket) {
  const code = socketToRoom.get(socket.id);
  if (!code) return;

  socketToRoom.delete(socket.id);
  socket.leave(code);

  const room = rooms.get(code);
  if (!room) return;

  // Pokud hra neběží, odebereme hráče z lobby
  if (!room.game) {
    room.players = room.players.filter(p => p.id !== socket.id);
    if (room.players.length === 0) {
      rooms.delete(code);
      console.log(`Místnost ${code} byla zrušena (prázdná).`);
    } else {
      if (room.hostId === socket.id) {
        room.hostId = room.players[0].id;
        console.log(`Nový majitel místnosti ${code}: ${room.players[0].name}`);
      }
      broadcastLobby(room);
    }
  }
}

function getRoomForSocket(socketId) {
  const code = socketToRoom.get(socketId);
  if (!code) return null;
  return rooms.get(code) || null;
}

io.on('connection', (socket) => {
  console.log(`Uživatel připojen: ${socket.id}`);

  // Založení nové místnosti (hráč se stává majitelem)
  socket.on('createLobby', (data) => {
    const playerName = (typeof data === 'string' ? data : data?.playerName || '').trim();
    if (!playerName) {
      return socket.emit('errorMsg', 'Zadej své jméno.');
    }

    removeSocketFromCurrentRoom(socket);

    const code = generateRoomCode();
    const room = {
      code,
      hostId: socket.id,
      players: [{ id: socket.id, name: playerName }],
      game: null
    };
    rooms.set(code, room);
    socketToRoom.set(socket.id, code);
    socket.join(code);

    console.log(`${playerName} založil místnost ${code}.`);
    broadcastLobby(room);
  });

  // Připojení do existující místnosti podle kódu
  socket.on('joinLobby', (data) => {
    const playerName = (data?.playerName || '').trim();
    const roomCode = (data?.roomCode || '').trim().toUpperCase();

    if (!playerName) {
      return socket.emit('errorMsg', 'Zadej své jméno.');
    }
    if (!roomCode) {
      return socket.emit('errorMsg', 'Zadej kód místnosti.');
    }

    const room = rooms.get(roomCode);
    if (!room) {
      return socket.emit('errorMsg', `Místnost s kódem "${roomCode}" neexistuje.`);
    }
    if (room.game) {
      return socket.emit('errorMsg', 'Hra v této místnosti už běží.');
    }
    if (room.players.length >= 7) {
      return socket.emit('errorMsg', 'Místnost je už plná (max 7 hráčů).');
    }

    removeSocketFromCurrentRoom(socket);

    room.players.push({ id: socket.id, name: playerName });
    socketToRoom.set(socket.id, roomCode);
    socket.join(roomCode);

    console.log(`${playerName} se připojil do místnosti ${roomCode}.`);
    broadcastLobby(room);
  });

  // Opuštění místnosti
  socket.on('leaveLobby', () => {
    removeSocketFromCurrentRoom(socket);
    socket.emit('lobbyUpdate', null);
    socket.emit('gameState', null);
  });

  // Odstartování hry – může POUZE majitel lobby
  socket.on('startGame', () => {
    const room = getRoomForSocket(socket.id);
    if (!room) {
      return socket.emit('errorMsg', 'Nejsi v žádné místnosti.');
    }
    if (room.hostId !== socket.id) {
      return socket.emit('errorMsg', 'Hru může spustit pouze majitel místnosti!');
    }
    if (room.players.length < 4 || room.players.length > 7) {
      return socket.emit('errorMsg', 'Pro spuštění hry je potřeba 4 až 7 hráčů.');
    }

    console.log(`Startuji hru v místnosti ${room.code}!`);
    room.game = new Game(room.players);
    broadcastGameState(room);
  });

  socket.on('playCard', (data) => {
    const room = getRoomForSocket(socket.id);
    if (room && room.game) {
      const result = room.game.playCard(socket.id, data.cardId, data.targetId, data.intent || 'play');
      if (result.error) {
        socket.emit('errorMsg', result.error);
      } else {
        broadcastGameState(room);
      }
    }
  });

  socket.on('endTurn', () => {
    const room = getRoomForSocket(socket.id);
    if (room && room.game) {
      const result = room.game.endTurn(socket.id);
      if (result && result.error) {
        socket.emit('errorMsg', result.error);
      } else {
        broadcastGameState(room);
      }
    }
  });

  socket.on('selectCharacter', (characterName) => {
    const room = getRoomForSocket(socket.id);
    if (room && room.game) {
      const result = room.game.selectCharacter(socket.id, characterName);
      if (result.error) {
        socket.emit('errorMsg', result.error);
      } else {
        broadcastGameState(room);
      }
    }
  });

  socket.on('react', (data) => {
    const room = getRoomForSocket(socket.id);
    if (room && room.game) {
      const result = room.game.react(socket.id, data.action, data.cardId);
      if (result.error) {
        socket.emit('errorMsg', result.error);
      } else {
        broadcastGameState(room);
      }
    }
  });

  socket.on('useAbility', (data) => {
    const room = getRoomForSocket(socket.id);
    if (room && room.game) {
      let result = { error: 'Neznámá schopnost.' };
      if (data.ability === 'SID_KETCHUM') {
        result = room.game.useSidKetchum(socket.id, data.cardIds);
      }
      if (result.error) {
        socket.emit('errorMsg', result.error);
      } else {
        broadcastGameState(room);
      }
    }
  });

  socket.on('resetGame', () => {
    const room = getRoomForSocket(socket.id);
    if (room && room.hostId === socket.id) {
      room.game = null;
      io.to(room.code).emit('gameState', null);
      broadcastLobby(room);
    }
  });

  socket.on('disconnect', () => {
    console.log(`Uživatel odpojen: ${socket.id}`);
    removeSocketFromCurrentRoom(socket);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Bang! Server naslouchá na portu ${PORT}`);
});
