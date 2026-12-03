import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import Lobby from './components/Lobby';
import Table from './components/Table';
import PlayerHand from './components/PlayerHand';
import Card from './components/Card';
import './index.css';

// V produkci by to bylo url vašeho serveru
const SERVER_URL = 'http://localhost:3001';

const GLOBAL_BROWN_CARDS = ['Pivo', 'Dostavník', 'Indiáni!', 'Kulomet', 'Salón', 'Saloon', 'Hokynářství', 'Wells Fargo'];
const TARGETED_CARDS = ['Bang!', 'Panika!', 'Cat Balou', 'Vězení', 'Duel'];
const SPECIAL_PENDING_TYPES = ['CHOOSE_CARD', 'GENERAL_STORE', 'KIT_CARLSON', 'PEDRO_RAMIREZ', 'JESSE_JONES', 'LUCKY_DUKE'];

function App() {
  const [socket, setSocket] = useState(null);
  const [lobbyInfo, setLobbyInfo] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [myId, setMyId] = useState(null);
  const [draggedCard, setDraggedCard] = useState(null);
  const [discardConfirmCard, setDiscardConfirmCard] = useState(null);
  const [viewingCharacter, setViewingCharacter] = useState(null);

  // Sid Ketchum modal
  const [sidModalOpen, setSidModalOpen] = useState(false);
  const [sidSelectedIds, setSidSelectedIds] = useState([]);

  // Herní log a Draw Check banner
  const [showLog, setShowLog] = useState(false);
  const [visibleDrawCheck, setVisibleDrawCheck] = useState(null);
  const lastDrawCheckIdRef = useRef(0);
  const logEndRef = useRef(null);

  useEffect(() => {
    const newSocket = io(SERVER_URL);
    setSocket(newSocket);

    newSocket.on('connect', () => {
      setMyId(newSocket.id);
    });

    newSocket.on('lobbyUpdate', (info) => {
      setLobbyInfo(info);
    });

    newSocket.on('gameState', (state) => {
      setGameState(state);
    });

    newSocket.on('errorMsg', (msg) => {
      alert(msg);
    });

    return () => newSocket.close();
  }, []);

  // Zobrazení banneru při novém sejmutí karty (Barel, Vězení, Dynamit, Black Jack)
  useEffect(() => {
    const dc = gameState?.lastDrawCheck;
    if (dc && dc.id !== lastDrawCheckIdRef.current) {
      lastDrawCheckIdRef.current = dc.id;
      setVisibleDrawCheck(dc);
      const timer = setTimeout(() => {
        setVisibleDrawCheck((curr) => (curr && curr.id === dc.id ? null : curr));
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [gameState?.lastDrawCheck]);

  // Auto-scroll herního logu na nejnovější zprávu
  useEffect(() => {
    if (showLog && logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [gameState?.logs, showLog]);

  const me = gameState?.players?.find(p => p.id === myId);
  const isMyTurn = gameState?.currentPlayerTurn === myId;
  const activeReactionId = (gameState?.pendingAction?.type === 'CHOOSE_CARD')
    ? gameState.pendingAction.sourceId
    : gameState?.pendingAction?.targetId;
  const isMyReaction = activeReactionId === myId;

  const canUseSidKetchum =
    me?.character?.name === 'Sid Ketchum' &&
    isMyTurn &&
    gameState?.phase === 'HRANÍ' &&
    !gameState?.pendingAction &&
    me.health < me.maxHealth &&
    Array.isArray(me.hand) &&
    me.hand.length >= 2;

  const handleCreateLobby = (playerName) => {
    if (socket) {
      socket.emit('createLobby', { playerName });
    }
  };

  const handleJoinLobby = (playerName, roomCode) => {
    if (socket) {
      socket.emit('joinLobby', { playerName, roomCode });
    }
  };

  const handleLeaveLobby = () => {
    if (socket) {
      socket.emit('leaveLobby');
      setLobbyInfo(null);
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

    const isCalamity = me?.character?.name === 'Calamity Janet';

    if (card.type === 'Modrá' && card.name !== 'Vězení') {
      return { self: true, opponent: false, discard: true };
    } else if (TARGETED_CARDS.includes(card.name) || (isCalamity && card.name === 'Vedle!')) {
      return { self: false, opponent: true, discard: true };
    } else if (GLOBAL_BROWN_CARDS.includes(card.name)) {
      return { self: false, opponent: false, discard: true };
    }

    return { self: false, opponent: false, discard: true };
  };

  const validZones = getValidDropZones(draggedCard);

  const handleDropOnDiscard = (e) => {
    e.preventDefault();
    if (!isMyTurn || !draggedCard) return;

    if (GLOBAL_BROWN_CARDS.includes(draggedCard.name)) {
      setDiscardConfirmCard(draggedCard);
    } else {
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
    e.preventDefault();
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

  const toggleSidCard = (cardId) => {
    setSidSelectedIds((prev) => {
      if (prev.includes(cardId)) return prev.filter(id => id !== cardId);
      if (prev.length >= 2) return [prev[1], cardId];
      return [...prev, cardId];
    });
  };

  const confirmSidKetchum = () => {
    if (socket && sidSelectedIds.length === 2) {
      socket.emit('useAbility', { ability: 'SID_KETCHUM', cardIds: sidSelectedIds });
      setSidModalOpen(false);
      setSidSelectedIds([]);
    }
  };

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

      {/* Draw Check Banner (Barel, Vězení, Dynamit, Black Jack) */}
      {visibleDrawCheck && gameState?.status === 'PLAYING' && (
        <div className="draw-check-banner" onClick={() => setVisibleDrawCheck(null)}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ color: '#ffca28', fontFamily: 'var(--font-western)', fontSize: '1.1rem' }}>
              Sejmutí: {visibleDrawCheck.reason} ({visibleDrawCheck.playerName})
            </span>
            <span style={{ color: '#aaa', fontSize: '0.85rem', cursor: 'pointer' }}>✕</span>
          </div>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '6px' }}>
              {(visibleDrawCheck.cards || []).map((c) => {
                const isChosen = visibleDrawCheck.chosenCard?.id === c.id;
                return (
                  <div
                    key={c.id}
                    style={{
                      transform: 'scale(0.55)',
                      margin: '-40px -28px',
                      outline: isChosen ? '4px solid #ffca28' : 'none',
                      borderRadius: '10px',
                      opacity: isChosen ? 1 : 0.55
                    }}
                  >
                    <Card card={c} />
                  </div>
                );
              })}
            </div>
            <div style={{
              marginLeft: '10px',
              color: visibleDrawCheck.success ? '#81c784' : '#ef9a9a',
              fontSize: '0.95rem',
              fontWeight: 'bold',
              maxWidth: '220px'
            }}>
              {visibleDrawCheck.message}
            </div>
          </div>
        </div>
      )}

      {/* Oznámení pro ostatní hráče, že se na někoho čeká */}
      {gameState?.pendingAction && !isMyReaction && gameState.pendingAction.type !== 'GENERAL_STORE' && (
        <div style={{
          position: 'absolute', top: '65px', left: '50%', transform: 'translateX(-50%)',
          background: 'rgba(142, 0, 0, 0.9)', padding: '10px 20px', borderRadius: '8px',
          color: 'white', zIndex: 90, border: '2px solid #ffca28', boxShadow: '0 0 15px rgba(0,0,0,0.8)',
          fontFamily: 'var(--font-western)'
        }}>
          Čeká se na reakci hráče: {gameState.players.find(p => p.id === activeReactionId)?.name || '...'}
        </div>
      )}

      {/* KIT CARLSON: Výběr 1 karty k vrácení na vršek balíčku */}
      {gameState?.pendingAction?.type === 'KIT_CARLSON' && isMyReaction && (
        <div className="action-modal-overlay">
          <div className="glass-panel" style={{ border: '4px solid #ffca28', padding: '30px', width: '640px', maxWidth: '92vw' }}>
            <h2 style={{ color: '#ffca28', fontSize: '1.6rem', marginBottom: '15px' }}>🔍 Kit Carlson</h2>
            <p style={{ marginBottom: '20px' }}>{gameState.pendingAction.message}</p>
            <div style={{ display: 'flex', gap: '20px', justifyContent: 'center', flexWrap: 'wrap' }}>
              {gameState.pendingAction.cards.map(c => (
                <div
                  key={c.id}
                  style={{ cursor: 'pointer', transition: 'transform 0.2s' }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.08) translateY(-10px)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  onClick={() => handleReact('return', c.id)}
                >
                  <Card card={c} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PEDRO RAMIREZ: Výběr odhazovací vs dobírací balíček */}
      {gameState?.pendingAction?.type === 'PEDRO_RAMIREZ' && isMyReaction && (
        <div className="action-modal-overlay">
          <div className="glass-panel" style={{ border: '4px solid #ffca28', padding: '30px', width: '520px', maxWidth: '92vw' }}>
            <h2 style={{ color: '#ffca28', fontSize: '1.6rem', marginBottom: '15px' }}>♻️ Pedro Ramirez</h2>
            <p style={{ marginBottom: '15px' }}>{gameState.pendingAction.message}</p>
            {gameState.pendingAction.topDiscard && (
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
                <Card card={gameState.pendingAction.topDiscard} />
              </div>
            )}
            <div style={{ display: 'flex', gap: '15px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="western-btn" style={{ background: '#2e7d32' }} onClick={() => handleReact('discard')}>
                Vzít z odhazovacího (+1 z balíčku)
              </button>
              <button className="western-btn" style={{ background: '#1e3a8a' }} onClick={() => handleReact('deck')}>
                Líznout 2 z balíčku
              </button>
            </div>
          </div>
        </div>
      )}

      {/* JESSE JONES: Výběr hráče nebo dobíracího balíčku */}
      {gameState?.pendingAction?.type === 'JESSE_JONES' && isMyReaction && (
        <div className="action-modal-overlay">
          <div className="glass-panel" style={{ border: '4px solid #ffca28', padding: '30px', width: '560px', maxWidth: '92vw' }}>
            <h2 style={{ color: '#ffca28', fontSize: '1.6rem', marginBottom: '15px' }}>🕵️ Jesse Jones</h2>
            <p style={{ marginBottom: '20px' }}>{gameState.pendingAction.message}</p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '20px' }}>
              {(gameState.pendingAction.eligibleTargets || []).map(t => (
                <button
                  key={t.id}
                  className="western-btn"
                  style={{ background: '#8e24aa', fontSize: '1rem' }}
                  onClick={() => handleReact('steal', t.id)}
                >
                  Vzít od {t.name} ({t.handCount} karet)
                </button>
              ))}
            </div>
            <button className="western-btn" style={{ background: '#1e3a8a' }} onClick={() => handleReact('deck')}>
              Líznout 2 z dobíracího balíčku
            </button>
          </div>
        </div>
      )}

      {/* LUCKY DUKE: Výběr 1 ze 2 otočených karet při sejmutí */}
      {gameState?.pendingAction?.type === 'LUCKY_DUKE' && isMyReaction && (
        <div className="action-modal-overlay">
          <div className="glass-panel" style={{ border: '4px solid #ffca28', padding: '30px', width: '560px', maxWidth: '92vw' }}>
            <h2 style={{ color: '#ffca28', fontSize: '1.6rem', marginBottom: '15px' }}>🍀 Lucky Duke</h2>
            <p style={{ marginBottom: '20px' }}>{gameState.pendingAction.message}</p>
            <div style={{ display: 'flex', gap: '30px', justifyContent: 'center' }}>
              {gameState.pendingAction.cards.map(c => (
                <div
                  key={c.id}
                  style={{ cursor: 'pointer', transition: 'transform 0.2s' }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1) translateY(-10px)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  onClick={() => handleReact('choose', c.id)}
                >
                  <Card card={c} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SID KETCHUM: Odhodit 2 karty za +1 život */}
      {sidModalOpen && me && (
        <div className="action-modal-overlay">
          <div className="glass-panel" style={{ border: '4px solid #4caf50', padding: '30px', width: '700px', maxWidth: '92vw' }}>
            <h2 style={{ color: '#81c784', fontSize: '1.6rem', marginBottom: '10px' }}>💚 Sid Ketchum – Vyléčení</h2>
            <p style={{ marginBottom: '20px' }}>Vyber 2 karty z ruky, které zahodíš výměnou za +1 život ({sidSelectedIds.length}/2).</p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '20px' }}>
              {Array.isArray(me.hand) && me.hand.map(c => {
                const selected = sidSelectedIds.includes(c.id);
                return (
                  <div
                    key={c.id}
                    style={{
                      transform: selected ? 'scale(0.85) translateY(-12px)' : 'scale(0.75)',
                      margin: '-20px -10px',
                      cursor: 'pointer',
                      outline: selected ? '4px solid #4caf50' : 'none',
                      borderRadius: '10px',
                      transition: 'all 0.15s'
                    }}
                    onClick={() => toggleSidCard(c.id)}
                  >
                    <Card card={c} />
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', gap: '15px', justifyContent: 'center' }}>
              <button
                className="western-btn"
                style={{ background: '#2e7d32', opacity: sidSelectedIds.length === 2 ? 1 : 0.5 }}
                disabled={sidSelectedIds.length !== 2}
                onClick={confirmSidKetchum}
              >
                Odhodit a vyléčit +1 život
              </button>
              <button
                className="western-btn"
                style={{ background: '#555' }}
                onClick={() => { setSidModalOpen(false); setSidSelectedIds([]); }}
              >
                Zrušit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Vyskakovací okno pro výběr karty útočníkem (Cat Balou / Panika) */}
      {gameState?.pendingAction?.type === 'CHOOSE_CARD' && isMyReaction && (
        <div className="action-modal-overlay">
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
        <div className="action-modal-overlay">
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
        <div className="action-modal-overlay">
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
      {gameState?.pendingAction && isMyReaction && !SPECIAL_PENDING_TYPES.includes(gameState.pendingAction.type) && (
        <div className="action-modal-overlay">
          <div className="glass-panel" style={{ border: '4px solid var(--color-red)', padding: '30px', boxShadow: '0 20px 50px rgba(0,0,0,0.9)' }}>
            <h2 style={{ color: 'var(--color-red)', fontSize: '2rem' }}>💥 JSI POD PALBOU! 💥</h2>
            <p style={{ fontSize: '1.2rem', margin: '20px 0' }}>{gameState.pendingAction.message}</p>
            <div style={{ display: 'flex', gap: '20px', justifyContent: 'center' }}>
              <button className="western-btn" style={{ background: '#1e3a8a' }} onClick={() => {
                const isIndiansOrDuel = gameState.pendingAction.type === 'INDIANS_ATTACK' || gameState.pendingAction.type === 'DUEL';
                const reqCard = isIndiansOrDuel ? 'Bang!' : 'Vedle!';
                const isCalamity = me.character?.name === 'Calamity Janet';
                
                const defCard = me.hand.find(c => c.name === reqCard || (isCalamity && (c.name === 'Bang!' || c.name === 'Vedle!')));
                if (defCard) handleReact('play', defCard.id);
              }}>
                Zahrát {gameState.pendingAction.type === 'INDIANS_ATTACK' || gameState.pendingAction.type === 'DUEL' ? '"Bang!"' : '"Vedle!"'}
                {gameState.pendingAction.missedNeeded > 1 && ` (${(gameState.pendingAction.missedPlayed || 0)}/${gameState.pendingAction.missedNeeded})`}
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
          lobbyInfo={lobbyInfo}
          myId={myId}
          onCreateLobby={handleCreateLobby}
          onJoinLobby={handleJoinLobby}
          onLeaveLobby={handleLeaveLobby}
          onStart={handleStartGame}
        />
      ) : (
        <>
          {/* Status lišta */}
          <div className="status-bar">
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              {gameState.roomCode && (
                <span className="status-room-badge">Salón: {gameState.roomCode}</span>
              )}
              <span className="status-phase">Fáze: {gameState.phase}</span>
              <button
                className="western-btn"
                style={{ padding: '4px 12px', fontSize: '0.9rem', background: showLog ? '#ffca28' : '#4e342e', color: showLog ? '#1b0f0a' : '#fff' }}
                onClick={() => setShowLog(!showLog)}
              >
                📜 Historie ({gameState.logs?.length || 0})
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              {canUseSidKetchum && (
                <button
                  className="western-btn"
                  style={{ padding: '5px 14px', fontSize: '0.95rem', background: '#2e7d32' }}
                  onClick={() => { setSidSelectedIds([]); setSidModalOpen(true); }}
                >
                  💚 Vyléčit se (-2 karty)
                </button>
              )}
              {isMyTurn ? (
                <>
                  <span style={{ color: '#ffca28', marginRight: '8px' }}>Hraješ!</span>
                  <button className="western-btn" style={{ padding: '5px 15px', fontSize: '1rem' }} onClick={handleEndTurn}>
                    Ukončit tah
                  </button>
                </>
              ) : (
                `Na tahu: ${gameState.players.find(p => p.id === gameState.currentPlayerTurn)?.name || '...'}`
              )}
            </div>
          </div>

          {/* Herní log (výsuvný panel vlevo) */}
          {showLog && (
            <div className="game-log-panel">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,202,40,0.3)', paddingBottom: '8px', marginBottom: '8px' }}>
                <span style={{ color: '#ffca28', fontFamily: 'var(--font-western)', fontSize: '1.1rem' }}>📜 Historie tahů</span>
                <button
                  onClick={() => setShowLog(false)}
                  style={{ background: 'transparent', border: 'none', color: '#aaa', cursor: 'pointer', fontSize: '1rem' }}
                >
                  ✕
                </button>
              </div>
              <div className="game-log-entries">
                {(gameState.logs || []).map((entry) => (
                  <div key={entry.id} className="game-log-entry">
                    {entry.text}
                  </div>
                ))}
                <div ref={logEndRef} />
              </div>
            </div>
          )}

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
