import React from 'react';
import Card from './Card';
import CharacterBoard from './CharacterBoard';

export default function Table({ gameState, myId, isDragging, validZones, onDropOnOpponent, onDropOnDiscard, onDragOver, onViewCharacter }) {
  if (!gameState || !gameState.players) return null;

  const me = gameState.players.find(p => p.id === myId);
  if (!me) return null;

  // Seřadit ostatní hráče po směru hodinových ručiček začínající ode mě
  const myIndex = gameState.players.findIndex(p => p.id === myId);
  const otherPlayers = [];
  for (let i = 1; i < gameState.players.length; i++) {
    otherPlayers.push(gameState.players[(myIndex + i) % gameState.players.length]);
  }

  return (
    <div className="game-table">
      {/* Vykreslení ostatních hráčů do kruhu (jednoduše absolutně pozicované) */}
      <div className="opponents-ring">
        {otherPlayers.map((opp, index) => {
          // Rozmístění do půlkruhu: od leva (index 0) přes střed nahoru až doprava (poslední)
          // Úhel v radiánech pro CSS (kde 0 je vpravo, PI/2 je dole, PI je vlevo, 3PI/2 je nahoře)
          // Začínáme vlevo (PI) a postupujeme do prava (2PI = 0)
          const angle = Math.PI + (index * Math.PI / Math.max(1, otherPlayers.length - 1));
          const radiusX = 40; // % z šířky
          const radiusY = 35; // % z výšky
          const left = 50 + radiusX * Math.cos(angle);
          const top = 50 + radiusY * Math.sin(angle);

          return (
            <div 
              key={opp.id} 
              className="opponent"
              style={{ 
                left: `${left}%`, top: `${top}%`, 
                cursor: 'default',
                boxShadow: (isDragging && validZones?.opponent) ? '0 0 15px rgba(255, 0, 0, 0.8)' : 'none',
                border: (isDragging && validZones?.opponent) ? '2px dashed #ff0000' : '2px solid transparent',
                transition: 'all 0.3s'
              }}
              onDragOver={onDragOver}
              onDrop={(e) => onDropOnOpponent(e, opp.id)}
            >
              <div className="opponent-name">{opp.name}</div>
              {opp.role !== 'SKRYTÁ' && (
                <div className="opponent-role">{opp.role}</div>
              )}
              
              {/* Deska a Vybavení */}
              <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center' }}>
                {/* Životy a Postava (Animovaná deska) */}
                <div style={{ height: '120px', display: 'flex', alignItems: 'center' }}>
                  {opp.character ? (
                    <div onClick={() => onViewCharacter && onViewCharacter(opp.character)} style={{ cursor: 'pointer', zIndex: 5 }}>
                      <CharacterBoard character={opp.character} health={opp.health} maxHealth={opp.maxHealth} scale={0.55} />
                    </div>
                  ) : (
                    <div style={{ width: '60px', height: '85px', backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: '5px' }} />
                  )}
                </div>

                {/* Vybavení */}
                {opp.equipment && Object.values(opp.equipment).some(c => c && typeof c === 'object') && (
                  <div style={{ display: 'flex', gap: '-20px', marginLeft: '10px', alignItems: 'center' }}>
                    {Object.values(opp.equipment).map((card, idx) => {
                      if (!card || typeof card !== 'object') return null;
                      return (
                        <div key={idx} style={{ transform: 'scale(0.5)', margin: '0 -15px', zIndex: idx }}>
                          <Card card={card} onClick={() => {}} />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              
              <div style={{ fontSize: '0.8rem', marginTop: '10px' }}>
                Karty v ruce: {opp.hand?.count || 0}
              </div>
            </div>
          );
        })}
      </div>
      
      {/* Karty v prostředku - balíček a odhazovací */}
      <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', display: 'flex', gap: '20px' }}>
        {/* Dobírací balíček (rub) */}
        <div style={{ width: '100px', height: '140px', background: '#3e2723', border: '2px solid #5d4037', borderRadius: '10px', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#d7ccc8', fontFamily: 'var(--font-western)', boxShadow: '0 5px 15px rgba(0,0,0,0.5)'}}>
          BANG!
        </div>

        {/* Odhazovací balíček (líc poslední zahozené karty) - Drop zóna pro zahození */}
        <div 
          style={{ 
            width: '100px', height: '140px', 
            border: (isDragging && validZones?.discard) ? '2px dashed #ffca28' : '2px dashed rgba(255,255,255,0.3)', 
            backgroundColor: (isDragging && validZones?.discard) ? 'rgba(255, 202, 40, 0.2)' : 'transparent',
            borderRadius: '10px', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'white',
            transition: 'all 0.3s'
          }}
          onDragOver={onDragOver}
          onDrop={onDropOnDiscard}
        >
          {gameState.topDiscardCard ? (
            <div style={{ transform: 'scale(0.7)', margin: '-30px' }}>
              <Card card={gameState.topDiscardCard} onClick={() => {}} />
            </div>
          ) : (
            <span style={{ opacity: 0.5 }}>Odhazovací balíček</span>
          )}
        </div>
      </div>
    </div>
  );
}
