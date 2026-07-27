import React from 'react';
import Card from './Card';
import CharacterBoard from './CharacterBoard';

export default function PlayerHand({ me, isMyTurn, isDragging, validZones, onDragStart, onDragEnd, onDropOnSelf, onDragOver, onViewCharacter, onReact }) {
  if (!me) return null;

  return (
    <div className="player-hand-container">
      {/* Moje Info (Zároveň funguje jako Drop Zóna pro modré karty a léčení) */}
      <div 
        style={{ 
          display: 'flex', justifyContent: 'center', gap: '20px', marginBottom: '10px', alignItems: 'center',
          padding: '10px', borderRadius: '10px',
          border: (isDragging && validZones?.self) ? '2px dashed #ffca28' : '2px solid transparent',
          backgroundColor: (isDragging && validZones?.self) ? 'rgba(255, 202, 40, 0.1)' : 'transparent',
          transition: 'all 0.3s'
        }}
        onDragOver={onDragOver}
        onDrop={onDropOnSelf}
      >
        <div>
          <h2 style={{ fontSize: '1.5rem', color: isMyTurn ? '#ffca28' : 'white' }}>
            {me.name} {isMyTurn && '(Tvůj tah!)'}
          </h2>
          <div style={{ fontFamily: 'var(--font-ui)', color: '#aaa' }}>
            {me.character ? me.character.name : 'Vybírá se postava...'} - Role: <span style={{ color: 'var(--color-red)' }}>{me.role}</span>
          </div>
        </div>
        {/* Zde byl health-bar, nahrazujeme CharacterBoardem + Vybavení (modré karty) doprava */}
        <div style={{ display: 'flex', alignItems: 'center', marginLeft: '40px' }}>
          {/* Character Board */}
          {me.character ? (
            <div onClick={() => onViewCharacter && onViewCharacter(me.character)} style={{ cursor: 'pointer', zIndex: 5 }}>
              <CharacterBoard character={me.character} health={me.health} maxHealth={me.maxHealth} scale={1} />
            </div>
          ) : (
            <div style={{ width: '120px', height: '170px', backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: '10px' }} />
          )}

          {/* Moje Vybavení na stole */}
          {me.equipment && Object.values(me.equipment).some(c => c && typeof c === 'object') && (
            <div style={{ display: 'flex', gap: '-30px', marginLeft: '20px', alignItems: 'center' }}>
              {Object.values(me.equipment).map((card, idx) => {
                if (!card || typeof card !== 'object') return null;
                return (
                  <div key={card.id} style={{ transform: 'scale(0.8)', margin: '0 -20px', zIndex: idx }}>
                    <Card card={card} onClick={() => {}} />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Karty v ruce */}
      <div className="hand-cards">
        {Array.isArray(me.hand) && me.hand.map(card => {
          return (
            <div 
              key={card.id} 
              style={{ 
                position: 'relative',
                borderRadius: '10px',
                cursor: isMyTurn ? 'grab' : 'default'
              }}
              draggable={isMyTurn}
              onDragStart={() => onDragStart(card)}
              onDragEnd={onDragEnd}
            >
              <Card card={card} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
