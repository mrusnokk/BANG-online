import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import Lobby from './components/Lobby';
import Table from './components/Table';
import PlayerHand from './components/PlayerHand';
import Card from './components/Card';
import './index.css';

// V produkci by to bylo url vašeho serveru
const SERVER_URL = 'http://localhost:3001';

function App() {
  const [socket, setSocket] = useState(null);
  const [playersInLobby, setPlayersInLobby] = useState([]);
  const [hasJoined, setHasJoined] = useState(false);
  const [gameState, setGameState] = useState(null);
  const [myId, setMyId] = useState(null);
  const [draggedCard, setDraggedCard] = useState(null);
  const [discardConfirmCard, setDiscardConfirmCard] = useState(null);
  const [viewingCharacter, setViewingCharacter] = useState(null);

  useEffect(() => {
    // Připojení k backendu
    const newSocket = io(SERVER_URL);
    setSocket(newSocket);

    newSocket.on('connect', () => {
      setMyId(newSocket.id);
    });

    newSocket.on('lobbyUpdate', (players) => {
      setPlayersInLobby(players);
    });

    newSocket.on('gameState', (state) => {
      setGameState(state);
    });

    newSocket.on('errorMsg', (msg) => {
      alert(msg);
    });

    return () => newSocket.close();
  }, []);

  const handleJoinLobby = (name) => {
    if (socket) {
      socket.emit('joinLobby', name);
      setHasJoined(true);
    }
  };

  const handleStartGame = () => {
    if (socket) {
      socket.emit('startGame');
    }
  };

  const handleDragStart = (card) => {
    if (!isMyTurn) return;
    setDraggedCard(card);
  };

  const handleDragEnd = () => {
    setDraggedCard(null);
  };

  const getValidDropZones = (card) => {
    if (!card) return { self: false, opponent: false, discard: false };
    
    // Globální hnědé karty
    const globalBrown = ['Pivo', 'Dostavník', 'Indiáni!', 'Kulomet', 'Saloon', 'Hokynářství', 'Wells Fargo'];
    // Cílené karty
    const targeted = ['Bang!', 'Panika!', 'Cat Balou', 'Vězení', 'Duel'];
    
    if (card.type === 'Modrá' && card.name !== 'Vězení') {
      return { self: true, opponent: false, discard: true };
    } else if (targeted.includes(card.name)) {
      return { self: false, opponent: true, discard: true };
    } else if (globalBrown.includes(card.name)) {
      return { self: false, opponent: false, discard: true };
    }
    
    // Fallback
    return { self: true, opponent: true, discard: true };
  };

  const validZones = getValidDropZones(draggedCard);

  const handleDropOnDiscard = (e) => {
    e.preventDefault();
    if (!isMyTurn || !draggedCard) return;

    const globalBrown = ['Pivo', 'Dostavník', 'Indiáni!', 'Kulomet', 'Saloon', 'Hokynářství', 'Wells Fargo'];
    
    if (globalBrown.includes(draggedCard.name)) {
      // Zeptáme se, zda zahrát nebo spálit
      setDiscardConfirmCard(draggedCard);
    } else {
      // Rovnou zahodíme (spálíme) modré a cílené karty
      socket.emit('playCard', { cardId: draggedCard.id, targetId: null, intent: 'discard' });
    }
    setDraggedCard(null);
  };

  const handleConfirmDiscard = (intent) => {
    if (discardConfirmCard && socket) {
      socket.emit('playCard', { cardId: discardConfirmCard.id, targetId: null, intent });
      setDiscardConfirmCard(null);
    }
  };

  const handleDropOnSelf = (e) => {
    e.preventDefault();
    if (isMyTurn && draggedCard && validZones.self) {
      socket.emit('playCard', { cardId: draggedCard.id, targetId: null, intent: 'play' });
      setDraggedCard(null);
    }
  };

  const handleDropOnOpponent = (e, opponentId) => {
    e.preventDefault();
    if (isMyTurn && draggedCard && validZones.opponent) {
      socket.emit('playCard', { cardId: draggedCard.id, targetId: opponentId, intent: 'play' });
      setDraggedCard(null);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault(); // Nutné pro povolení dropu
  };

  const handleEndTurn = () => {
    if (socket && isMyTurn) {
      socket.emit('endTurn');
    }
  };

  const handleReact = (action, cardId = null) => {
    if (socket) {
      socket.emit('react', { action, cardId });
    }
  };

  // Zjištění vlastních dat a zda jsem na tahu
  const me = gameState?.players?.find(p => p.id === myId);
  const isMyTurn = gameState?.currentPlayerTurn === myId;
  const activeReactionId = (gameState?.pendingAction?.type === 'CHOOSE_CARD') 
    ? gameState.pendingAction.sourceId 
    : gameState?.pendingAction?.targetId;
  const isMyReaction = activeReactionId === myId;

  return (
    <div className="app-container">
      {/* Obrazovka konce hry */}
      {gameState?.status === 'FINISHED' && (
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.85)', zIndex: 1000,
          display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center'
        }}>
          <h1 style={{ color: '#ffca28', fontSize: '5rem', textShadow: '0 0 20px #ffca28', fontFamily: 'var(--font-western)', margin: 0 }}>
            HRA SKONČILA!
          </h1>
          <h2 style={{ color: 'white', fontSize: '3rem', marginTop: '20px', fontFamily: 'var(--font-western)' }}>
            Vítězí: <span style={{ color: '#ffca28' }}>{gameState.winners}</span>
          </h2>
          <button className="western-btn" style={{ marginTop: '40px', fontSize: '1.5rem', padding: '15px 40px' }} onClick={() => window.location.reload()}>
            Zpět do Lobby
          </button>
        </div>
      )}

      {/* Obrazovka výběru postavy */}
      {gameState?.status === 'CHARACTER_SELECTION' && me && (
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.95)', zIndex: 1000,
          display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center'
        }}>
          <h1 style={{ color: '#ffca28', fontSize: '3.5rem', fontFamily: 'var(--font-western)', margin: '0 0 15px 0' }}>
            Tvoje role: {me.role}
          </h1>
          <p style={{ color: 'white', fontSize: '1.4rem', maxWidth: '700px', textAlign: 'center', margin: '0 0 40px 0', lineHeight: 1.5, background: 'rgba(0,0,0,0.5)', padding: '20px', borderRadius: '10px', border: '1px solid #444' }}>
            {me.role === 'ŠERIF' && 'Tvým cílem je zabít všechny Bandity a Odpadlíka. Jsi zákon!'}
            {me.role === 'POMOCNÍK' && 'Tvým cílem je chránit Šerifa za každou cenu. Vyhráváš, pokud vyhraje on!'}
            {me.role === 'BANDITA' && 'Tvým cílem je zabít Šerifa. Zákony tě nezajímají!'}
            {me.role === 'ODPADLÍK' && 'Jsi na to sám. Tvým cílem je zůstat jako poslední naživu – musíš zabít všechny ostatní, ale Šerifa až úplně nakonec!'}
          </p>

          {me.character ? (
            <div style={{ textAlign: 'center' }}>
              <h2 style={{ color: '#aaa', fontFamily: 'var(--font-western)' }}>Postava vybrána. Čeká se na ostatní hráče...</h2>
              <div style={{ display: 'flex', justifyContent: 'center', transform: 'scale(1.2)', marginTop: '30px' }}>
                <Card card={me.character} />
              </div>
            </div>
          ) : (
            <>
              <h2 style={{ color: '#ffca28', fontFamily: 'var(--font-western)', marginBottom: '30px', fontSize: '2rem' }}>Vyber si svou postavu</h2>
              <div style={{ display: 'flex', gap: '60px' }}>
                {gameState.characterOptions && gameState.characterOptions.map((char) => (
                  <div key={char.name} style={{ cursor: 'pointer', transition: 'transform 0.2s' }}
                       onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1) translateY(-10px)'}
                       onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                       onClick={() => socket.emit('selectCharacter', char.name)}>
                    <Card card={char} />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Oznámení pro ostatní hráče, že se na někoho čeká */}
      {gameState?.pendingAction && !isMyReaction && (
        <div style={{
          position: 'absolute', top: '100px', left: '50%', transform: 'translateX(-50%)',
          background: 'rgba(142, 0, 0, 0.9)', padding: '10px 20px', borderRadius: '8px',
          color: 'white', zIndex: 90, border: '2px solid #ffca28', boxShadow: '0 0 15px rgba(0,0,0,0.8)',
          fontFamily: 'var(--font-western)'
        }}>
          Čeká se na reakci hráče: {gameState.players.find(p => p.id === activeReactionId)?.name || '...'}
        </div>
      )}

      {/* Vyskakovací okno pro výběr karty útočníkem (Cat Balou / Panika) */}
      {gameState?.pendingAction?.type === 'CHOOSE_CARD' && isMyReaction && (
        <div style={{
          position: 'absolute', top: '10%', left: '50%', transform: 'translateX(-50%)',
          zIndex: 100, display: 'flex', justifyContent: 'center', alignItems: 'center'
        }}>
          <div className="glass-panel" style={{ border: '4px solid #ffca28', padding: '30px', boxShadow: '0 20px 50px rgba(0,0,0,0.9)', width: '600px', maxWidth: '90vw' }}>
            <h2 style={{ color: '#ffca28', fontSize: '1.5rem', marginBottom: '20px' }}>{gameState.pendingAction.message}</h2>
            
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '20px' }}>
               {(() => {
                 const target = gameState.players.find(p => p.id === gameState.pendingAction.targetId);
                 if (!target) return null;
                 const eqCards = Object.values(target.equipment).filter(c => c && typeof c === 'object');
                 if (eqCards.length === 0) return <span style={{ color: '#aaa' }}>Hráč nemá žádné vyložené karty.</span>;
                 return eqCards.map(c => (
                   <div key={c.id} style={{ transform: 'scale(0.7)', margin: '-30px -20px', cursor: 'pointer', transition: 'transform 0.2s' }} 
                        onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(0.8) translateY(-10px)'}
                        onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(0.7)'}
                        onClick={() => handleReact('chooseEquipment', c.id)}>
                     <Card card={c} />
                   </div>
                 ));
               })()}
            </div>

            <div style={{ display: 'flex', gap: '20px', justifyContent: 'center' }}>
              <button className="western-btn" style={{ background: '#1e3a8a' }} onClick={() => handleReact('chooseHand')}>
                Vzít z ruky (náhodně)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Vyskakovací okno pro volbu Zahrát/Spálit po vhození do koše */}
      {discardConfirmCard && (
        <div style={{
          position: 'absolute', top: '15%', left: '50%', transform: 'translateX(-50%)',
          zIndex: 100, display: 'flex', justifyContent: 'center', alignItems: 'center'
        }}>
          <div className="glass-panel" style={{ border: '4px solid #ffca28', padding: '30px', boxShadow: '0 20px 50px rgba(0,0,0,0.9)' }}>
            <h2 style={{ color: '#ffca28', fontSize: '1.8rem', marginBottom: '20px' }}>Co chcete s kartou udělat?</h2>
            <div style={{ display: 'flex', gap: '20px', justifyContent: 'center' }}>
              <button className="western-btn" style={{ background: '#2e7d32' }} onClick={() => handleConfirmDiscard('play')}>
                Zahrát kartu (Aplikovat efekt)
              </button>
              <button className="western-btn" style={{ background: 'var(--color-red)' }} onClick={() => handleConfirmDiscard('discard')}>
                Spálit kartu (Bez efektu)
              </button>
            </div>
            <button className="western-btn" style={{ marginTop: '20px', fontSize: '1rem', background: '#555' }} onClick={() => setDiscardConfirmCard(null)}>
              Zrušit
            </button>
          </div>
        </div>
      )}

      {/* Vyskakovací okno pro Hokynářství (General Store) */}
      {gameState?.pendingAction?.type === 'GENERAL_STORE' && (
        <div style={{
          position: 'absolute', top: '15%', left: '50%', transform: 'translateX(-50%)',
          zIndex: 100, display: 'flex', justifyContent: 'center', alignItems: 'center'
        }}>
          <div className="glass-panel" style={{ border: '4px solid #ffca28', padding: '30px', boxShadow: '0 20px 50px rgba(0,0,0,0.9)', width: '700px', maxWidth: '90vw' }}>
            <h2 style={{ color: '#ffca28', fontSize: '1.5rem', marginBottom: '20px' }}>
              {isMyReaction ? 'Hokynářství! Vyber si kartu:' : `Hokynářství: Nyní vybírá hráč ${gameState.players.find(p => p.id === activeReactionId)?.name || '...'}`}
            </h2>
            
            <div style={{ display: 'flex', gap: '15px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '10px' }}>
               {gameState.pendingAction.cards.map(c => (
                 <div key={c.id} style={{ 
                   transform: isMyReaction ? 'scale(0.8)' : 'scale(0.7)', 
                   margin: isMyReaction ? '-20px -10px' : '-30px -20px',
                   cursor: isMyReaction ? 'pointer' : 'default', 
                   transition: 'transform 0.2s, filter 0.2s',
                   filter: !isMyReaction ? 'grayscale(50%) opacity(70%)' : 'none'
                 }} 
                 onMouseEnter={(e) => { if(isMyReaction) e.currentTarget.style.transform = 'scale(0.9) translateY(-10px)' }}
                 onMouseLeave={(e) => { if(isMyReaction) e.currentTarget.style.transform = 'scale(0.8)' }}
                 onClick={() => { if(isMyReaction) handleReact('play', c.id) }}>
                   <Card card={c} />
                 </div>
               ))}
            </div>
          </div>
        </div>
      )}

      {/* Vyskakovací okno pro cíl útoku (Bang!, Indiáni, Kulomet, Duel) */}
      {gameState?.pendingAction && isMyReaction && gameState.pendingAction.type !== 'CHOOSE_CARD' && gameState.pendingAction.type !== 'GENERAL_STORE' && (
        <div style={{
          position: 'absolute', top: '15%', left: '50%', transform: 'translateX(-50%)',
          zIndex: 100, display: 'flex', justifyContent: 'center', alignItems: 'center'
        }}>
          <div className="glass-panel" style={{ border: '4px solid var(--color-red)', padding: '30px', boxShadow: '0 20px 50px rgba(0,0,0,0.9)' }}>
            <h2 style={{ color: 'var(--color-red)', fontSize: '2rem' }}>💥 JSI POD PALBOU! 💥</h2>
            <p style={{ fontSize: '1.2rem', margin: '20px 0' }}>{gameState.pendingAction.message}</p>
            <div style={{ display: 'flex', gap: '20px', justifyContent: 'center' }}>
              <button className="western-btn" style={{ background: '#1e3a8a' }} onClick={() => {
                const isIndiansOrDuel = gameState.pendingAction.type === 'INDIANS_ATTACK' || gameState.pendingAction.type === 'DUEL';
                const reqCard = isIndiansOrDuel ? 'Bang!' : 'Vedle!';
                const isCalamity = me.character.name === 'Calamity Janet';
                
                const defCard = me.hand.find(c => c.name === reqCard || (isCalamity && (c.name === 'Bang!' || c.name === 'Vedle!')));
                if (defCard) handleReact('play', defCard.id);
              }}>
                Zahrát {gameState.pendingAction.type === 'INDIANS_ATTACK' || gameState.pendingAction.type === 'DUEL' ? '"Bang!"' : '"Vedle!"'}
              </button>
              <button className="western-btn" style={{ background: 'var(--color-wood-dark)', opacity: 0.8 }} onClick={() => handleReact('pass')}>
                Přijmout zranění
              </button>
            </div>
          </div>
        </div>
      )}

      {!gameState ? (
        <Lobby 
          players={playersInLobby} 
          onJoin={handleJoinLobby} 
          onStart={handleStartGame} 
          hasJoined={hasJoined} 
        />
      ) : (
        <>
          {/* Status lišta */}
          <div className="status-bar">
            <div>
              <span className="status-phase">Fáze: {gameState.phase}</span>
            </div>
            <div>
              {isMyTurn ? (
                <>
                  <span style={{ color: '#ffca28', marginRight: '20px' }}>Hraješ!</span>
                  <button className="western-btn" style={{ padding: '5px 15px', fontSize: '1rem' }} onClick={handleEndTurn}>
                    Ukončit tah
                  </button>
                </>
              ) : (
                `Na tahu: ${gameState.players.find(p => p.id === gameState.currentPlayerTurn)?.name || '...'}`
              )}
            </div>
          </div>
          {/* Zobrazení vybrané postavy přes celou obrazovku */}
      {viewingCharacter && (
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.9)', zIndex: 2000,
          display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center'
        }}>
          <h1 style={{ color: '#ffca28', fontSize: '3rem', fontFamily: 'var(--font-western)', marginBottom: '30px' }}>
            Detail postavy
          </h1>
          <div style={{ transform: 'scale(1.5)', marginBottom: '50px' }}>
            <Card card={viewingCharacter} />
          </div>
          <button className="western-btn" style={{ fontSize: '1.2rem', padding: '10px 30px' }} onClick={() => setViewingCharacter(null)}>
            Zpět na stůl
          </button>
        </div>
      )}

      {/* Herní stůl */}
      <Table 
        gameState={gameState} 
        myId={myId} 
        isDragging={!!draggedCard}
        validZones={validZones}
        onDropOnOpponent={handleDropOnOpponent}
        onDropOnDiscard={handleDropOnDiscard}
        onDragOver={handleDragOver}
        onViewCharacter={setViewingCharacter}
      />
      
      {me && (
        <PlayerHand 
          me={me} 
          isMyTurn={isMyTurn}
          isDragging={!!draggedCard}
          validZones={validZones}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDropOnSelf={handleDropOnSelf}
          onDragOver={handleDragOver}
          onViewCharacter={setViewingCharacter}
          onReact={handleReact}
        />
      )}
        </>
      )}
    </div>
  );
}

export default App;
