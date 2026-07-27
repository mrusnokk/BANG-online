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
    origin: "*", // Povolit přístup odkudkoliv (pro testování a nasazení ve škole)
    methods: ["GET", "POST"]
  }
});

// Uchování aktivních her (zatím jen jedna hlavní místnost pro prototyp)
let playersInLobby = []; // { id: socket.id, name: 'Nick' }
let activeGame = null;

// Filtruje stav hry, aby klient (hráč) neviděl cizí karty v ruce
function filterGameStateFor(socketId, game) {
  if (!game) return null;
  
  // Hluboká kopie by byla lepší, ale pro náš účel stačí strukturovat nový objekt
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
      // Vlastní karty vidím celé, cizí jen počet
      hand: p.id === socketId ? p.hand : { count: p.hand.length }
    };
  });

  return {
    status: game.status,
    phase: game.phase,
    turnIndex: game.turnIndex,
    winners: game.winners,
    players: filteredPlayers,
    currentPlayerTurn: game.players[game.turnIndex]?.id,
    topDiscardCard: game.deck.discardPile.length > 0 
      ? game.deck.discardPile[game.deck.discardPile.length - 1] 
      : null,
    pendingAction: game.pendingAction,
    characterOptions: game.status === 'CHARACTER_SELECTION' ? game.characterOptions[socketId] : null
  };
}

// Rozeslání stavu všem hráčům
function broadcastGameState() {
  if (!activeGame) return;
  // Každému pošleme jeho filtrovaný stav
  for (const player of activeGame.players) {
    const state = filterGameStateFor(player.id, activeGame);
    io.to(player.id).emit('gameState', state);
  }
}

io.on('connection', (socket) => {
  console.log(`Uživatel připojen: ${socket.id}`);

  // Hráč se připojí do Lobby
  socket.on('joinLobby', (playerName) => {
    // Odstranění předchozího připojení stejného socketu, kdyby se připojil znovu
    playersInLobby = playersInLobby.filter(p => p.id !== socket.id);
    playersInLobby.push({ id: socket.id, name: playerName });
    
    console.log(`${playerName} se připojil do lobby.`);
    io.emit('lobbyUpdate', playersInLobby);

    // Pokud už běží hra, pošleme nově připojenému stav hry (bude spectovat, nebo je to reconnect, ale to tu teď plně neřešíme)
    if (activeGame) {
      socket.emit('gameState', filterGameStateFor(socket.id, activeGame));
    }
  });

  socket.on('playCard', (data) => {
    // data: { cardId: '...', targetId: '...', intent: 'play' | 'discard' }
    if (activeGame) {
      const result = activeGame.playCard(socket.id, data.cardId, data.targetId, data.intent || 'play');
      if (result.error) {
        socket.emit('errorMsg', result.error);
      } else {
        broadcastGameState();
      }
    }
  });

  socket.on('endTurn', () => {
    if (activeGame) {
      const result = activeGame.endTurn(socket.id);
      if (result && result.error) {
        socket.emit('errorMsg', result.error);
      } else {
        broadcastGameState();
      }
    }
  });

  socket.on('selectCharacter', (characterName) => {
    if (activeGame) {
      const result = activeGame.selectCharacter(socket.id, characterName);
      if (result.error) {
        socket.emit('errorMsg', result.error);
      } else {
        broadcastGameState();
      }
    }
  });

  socket.on('react', (data) => {
    // data: { action: 'pass' | 'play', cardId?: '...' }
    if (activeGame) {
      const result = activeGame.react(socket.id, data.action, data.cardId);
      if (result.error) {
        socket.emit('errorMsg', result.error);
      } else {
        broadcastGameState();
      }
    }
  });

  // Odstartování hry z Lobby
  socket.on('startGame', () => {
    if (playersInLobby.length >= 4 && playersInLobby.length <= 7) {
      console.log('Startuji hru!');
      activeGame = new Game(playersInLobby);
      broadcastGameState();
    } else {
      socket.emit('errorMsg', 'Pro spuštění hry je potřeba 4 až 7 hráčů.');
    }
  });

  // Testovací ukončení hry / reset
  socket.on('resetGame', () => {
    activeGame = null;
    io.emit('gameState', null);
    io.emit('lobbyUpdate', playersInLobby);
  });

  // Odpojení hráče
  socket.on('disconnect', () => {
    console.log(`Uživatel odpojen: ${socket.id}`);
    playersInLobby = playersInLobby.filter(p => p.id !== socket.id);
    io.emit('lobbyUpdate', playersInLobby);
    // V plné hře bychom zde řešili nahrazení botem nebo pozastavení hry
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Bang! Server naslouchá na portu ${PORT}`);
});
