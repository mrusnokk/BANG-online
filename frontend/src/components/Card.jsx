import React from 'react';
import CardArtwork from './CardArtwork';

function getSuitSymbol(suit) {
  switch (suit) {
    case 'Piky': return '♠';
    case 'Srdce': return '♥';
    case 'Kříže': return '♣';
    case 'Kára': return '♦';
    default: return '';
  }
}

function formatCardValue(val) {
  if (val === 11) return 'J';
  if (val === 12) return 'Q';
  if (val === 13) return 'K';
  if (val === 14) return 'A';
  return val;
}

function getCardSubtitle(card) {
  if (card.description) return null;
  switch (card.name) {
    case 'Bang!': return 'Zásah -1 život';
    case 'Vedle!': return 'Zruší Bang!';
    case 'Pivo': return '+1 život';
    case 'Panika!': return 'Vezmi kartu (dosah 1)';
    case 'Cat Balou': return 'Zahoď soupeři kartu';
    case 'Dostavník': return 'Lízni 2 karty';
    case 'Wells Fargo': return 'Lízni 3 karty';
    case 'Indiáni!': return 'Ostatní: Bang! / -1';
    case 'Kulomet': return 'Ostatní: Vedle! / -1';
    case 'Salón':
    case 'Saloon': return 'Všichni +1 život';
    case 'Duel': return 'Souboj na Bang!';
    case 'Hokynářství': return 'Každý vybere kartu';
    case 'Volcanic': return 'Neomezeně Bang!';
    case 'Mustang': return 'Vzdálenost +1';
    case 'Appaloosa': return 'Dostřel +1';
    case 'Barel': return '♥ = Vedle!';
    case 'Vězení': return '♥ = Útěk';
    case 'Dynamit': return '2-9♠ = -3 životy';
    default: return card.isWeapon ? `Dostřel ${card.range}` : '';
  }
}

export default function Card({ card, onClick }) {
  if (!card) return null;

  const isCharacter = Boolean(card.description);
  const suitColor = (card.suit === 'Srdce' || card.suit === 'Kára') ? '#a11616' : '#23140b';
  const subtitle = getCardSubtitle(card);
  const cardTypeClass = isCharacter ? 'type-Postava' : `type-${card.type}`;

  return (
    <div className={`playing-card ${cardTypeClass}`} onClick={onClick}>
      <div className="card-inner-frame">
        <div className="card-header">{card.name}</div>

        <div className="card-body">
          {isCharacter ? (
            <div className="character-card-content">
              <CardArtwork name={card.name} isCharacter={true} />
              <p className="character-card-desc">{card.description}</p>
            </div>
          ) : (
            <div className="action-card-content">
              <div className="card-art-frame">
                <CardArtwork name={card.name} isCharacter={false} />
              </div>
              {subtitle && <div className="card-subtitle">{subtitle}</div>}
            </div>
          )}
        </div>

        {card.value !== undefined && (
          <div className="card-suit-value" style={{ color: suitColor }}>
            {formatCardValue(card.value)}{getSuitSymbol(card.suit)}
          </div>
        )}

        {card.isWeapon && (
          <div className="card-range" title={`Dostřel ${card.range}`}>
            🎯 {card.range}
          </div>
        )}
      </div>
    </div>
  );
}
