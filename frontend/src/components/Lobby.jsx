import React, { useState } from 'react';

export default function Lobby({ players, onJoin, onStart, hasJoined }) {
  const [name, setName] = useState('');

  return (
    <div className="game-table">
      <div className="glass-panel">
        <h1>Vítejte v Salónu!</h1>
        <p>Hra Bang! Online</p>
        
        {!hasJoined ? (
          <div>
            <input 
              type="text" 
              className="western-input"
              placeholder="Tvé jméno, cizinče..." 
              value={name} 
              onChange={e => setName(e.target.value)} 
              onKeyDown={e => e.key === 'Enter' && name && onJoin(name)}
            />
            <button 
              className="western-btn" 
              onClick={() => onJoin(name)}
              disabled={!name.trim()}
            >
              Vstoupit do Salónu
            </button>
          </div>
        ) : (
          <div>
            <h3>U stolu sedí:</h3>
            <ul className="player-list">
              {players.map(p => (
                <li key={p.id}>{p.name}</li>
              ))}
            </ul>
            
            <button 
              className="western-btn" 
              style={{ marginTop: '20px' }}
              onClick={onStart}
              disabled={players.length < 4}
            >
              {players.length < 4 ? 'Čekáme na další (min 4)' : 'Rozdat karty!'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
