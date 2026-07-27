import React from 'react';
import Card from './Card';

export default function CharacterBoard({ character, health, maxHealth, scale = 1 }) {
  // Každý náboj zabere 30px horizontálního prostoru
  const bulletWidth = 30;
  
  // Posun přední karty doprava (nebo spíše doleva, tedy do záporu)
  // Když health = 0, překrývá vše (translateX 0).
  // Když health = 4, je posunutá o -120px doleva.
  const slideX = - (health * bulletWidth);

  // Vytvoříme pole pro náboje
  const bullets = Array.from({ length: maxHealth });

  return (
    <div 
      className="character-board-container" 
      style={{ 
        position: 'relative', 
        width: `${120 + maxHealth * bulletWidth}px`, 
        height: '170px',
        transform: `scale(${scale})`,
        transformOrigin: 'center center'
      }}
    >
      {/* KARTA NÁBOJŮ (Pozadí) */}
      <div 
        className="bullet-card-bg"
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: `${120 + maxHealth * bulletWidth}px`,
          height: '100%',
          backgroundColor: '#3e2723',
          border: '2px solid #5d4037',
          borderRadius: '10px',
          boxShadow: 'inset 0 0 20px rgba(0,0,0,0.8), 0 5px 15px rgba(0,0,0,0.5)',
          display: 'flex',
          justifyContent: 'flex-end', // Náboje se řadí zprava
          alignItems: 'center',
          paddingRight: '15px',
          boxSizing: 'border-box'
        }}
      >
        {/* Vykreslení nábojů zprava doleva (první ztracený náboj je nejvíc vlevo, takže se překryje první) */}
        {/* Potřebujeme je seřadit tak, aby při posunu doprava se zakrývaly */}
        <div style={{ display: 'flex', gap: '5px', flexDirection: 'row-reverse' }}>
          {bullets.map((_, i) => (
            <div 
              key={i} 
              style={{
                width: '25px',
                height: '40px',
                backgroundColor: i < health ? '#ffca28' : '#553311',
                borderRadius: '50% 50% 5px 5px',
                border: '1px solid #000',
                boxShadow: i < health ? 'inset -3px 0 5px rgba(0,0,0,0.3)' : 'none',
                position: 'relative',
                transition: 'background-color 0.4s'
              }}
            >
              {/* Špička náboje */}
              {i < health && (
                <div style={{
                  position: 'absolute',
                  top: '-5px',
                  left: '20%',
                  width: '60%',
                  height: '10px',
                  backgroundColor: '#fff8e1',
                  borderRadius: '50%',
                  opacity: 0.7
                }} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* KARTA POSTAVY (Popředí s animovaným posunem) */}
      <div
        className="character-card-fg"
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          transform: `translateX(${slideX}px)`,
          transition: 'transform 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)', // Pružná animace
          zIndex: 10
        }}
      >
        <Card card={character} onClick={() => {}} />
        {/* Přidáme křížek přes kartu, pokud je postava mrtvá */}
        {health === 0 && (
          <div style={{
            position: 'absolute',
            top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.6)',
            borderRadius: '10px',
            display: 'flex', justifyContent: 'center', alignItems: 'center',
            color: 'red', fontSize: '5rem', pointerEvents: 'none'
          }}>
            ❌
          </div>
        )}
      </div>
    </div>
  );
}
