import React from 'react';

function getSuitSymbol(suit) {
  switch(suit) {
    case 'Piky': return '♠';
    case 'Srdce': return '♥';
    case 'Kříže': return '♣';
    case 'Kára': return '♦';
    default: return '';
  }
}

export default function Card({ card, onClick }) {
  if (!card) return null;
  
  const suitColor = (card.suit === 'Srdce' || card.suit === 'Kára') ? 'var(--color-red)' : 'var(--color-wood-dark)';
  
  return (
    <div className={`playing-card type-${card.type}`} onClick={onClick}>
      <div className="card-header">{card.name}</div>
      <div className="card-body">
        {/* Placeholder pro ilustraci karty nebo text schopnosti u postavy */}
        {card.description ? (
          <p style={{ fontSize: '0.75rem', padding: '5px', textAlign: 'center', margin: 0, color: 'var(--color-wood-dark)', fontWeight: 'bold' }}>{card.description}</p>
        ) : (
          <div style={{ fontSize: '2rem', opacity: 0.2 }}>
            {card.type === 'Modrá' ? '🤠' : '💥'}
          </div>
        )}
      </div>
      <div className="card-suit-value" style={{ color: suitColor }}>
        {card.value} {getSuitSymbol(card.suit)}
      </div>
      {card.isWeapon && (
        <div className="card-range">
          🎯 {card.range}
        </div>
      )}
    </div>
  );
}
