import React, { useState } from 'react';

export default function Lobby({ lobbyInfo, myId, onCreateLobby, onJoinLobby, onLeaveLobby, onStart }) {
  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [mode, setMode] = useState('create'); // 'create' | 'join'
  const [copied, setCopied] = useState(false);

  const isHost = lobbyInfo && lobbyInfo.hostId === myId;
  const hostPlayer = lobbyInfo?.players?.find(p => p.id === lobbyInfo.hostId);

  const handleCopyCode = () => {
    if (!lobbyInfo?.code) return;
    navigator.clipboard?.writeText(lobbyInfo.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="game-table lobby-backdrop">
      <div className="wanted-panel">
        <div className="wanted-rivets">
          <span className="rivet" />
          <span className="rivet" />
        </div>

        <div className="wanted-banner">★ DIVOKÝ ZÁPAD ★</div>
        <h1 className="bang-title">BANG!</h1>
        <p className="bang-subtitle">Online Karetní Přestřelka</p>

        {!lobbyInfo ? (
          <div className="lobby-form">
            <div className="lobby-tabs">
              <button
                type="button"
                className={`lobby-tab ${mode === 'create' ? 'active' : ''}`}
                onClick={() => setMode('create')}
              >
                🤠 Založit místnost
              </button>
              <button
                type="button"
                className={`lobby-tab ${mode === 'join' ? 'active' : ''}`}
                onClick={() => setMode('join')}
              >
                🔑 Připojit se kódem
              </button>
            </div>

            <input
              type="text"
              className="western-input"
              placeholder="Tvé jméno, pistolníku..."
              maxLength={18}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && name.trim()) {
                  if (mode === 'create') onCreateLobby(name.trim());
                  else if (roomCode.trim()) onJoinLobby(name.trim(), roomCode.trim());
                }
              }}
            />

            {mode === 'join' && (
              <input
                type="text"
                className="western-input code-input"
                placeholder="KÓD MÍSTNOSTI (např. A7K9X)"
                maxLength={6}
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && name.trim() && roomCode.trim()) {
                    onJoinLobby(name.trim(), roomCode.trim());
                  }
                }}
              />
            )}

            {mode === 'create' ? (
              <button
                className="western-btn western-btn-gold"
                style={{ width: '100%', marginTop: '8px' }}
                onClick={() => onCreateLobby(name.trim())}
                disabled={!name.trim()}
              >
                Založit Salón
              </button>
            ) : (
              <button
                className="western-btn western-btn-gold"
                style={{ width: '100%', marginTop: '8px' }}
                onClick={() => onJoinLobby(name.trim(), roomCode.trim())}
                disabled={!name.trim() || !roomCode.trim()}
              >
                Vstoupit do Salónu
              </button>
            )}
          </div>
        ) : (
          <div className="lobby-room">
            <div className="room-code-box">
              <div className="room-code-label">KÓD MÍSTNOSTI</div>
              <div className="room-code-row">
                <span className="room-code-value">{lobbyInfo.code}</span>
                <button type="button" className="copy-code-btn" onClick={handleCopyCode}>
                  {copied ? '✓ Zkopírováno!' : '📋 Kopírovat'}
                </button>
              </div>
              <div className="room-code-hint">Pošli tento kód přátelům, aby se připojili ke stolu.</div>
            </div>

            <div className="lobby-players-header">
              <span>U stolu sedí ({lobbyInfo.players.length}/7)</span>
              <span className="min-players-tag">Min. 4 hráči</span>
            </div>

            <ul className="player-list">
              {lobbyInfo.players.map((p) => (
                <li key={p.id}>
                  <span>
                    {p.name} {p.id === myId && <em style={{ opacity: 0.7 }}>(Ty)</em>}
                  </span>
                  {p.id === lobbyInfo.hostId && (
                    <span className="host-badge">★ Majitel</span>
                  )}
                </li>
              ))}
            </ul>

            <div className="lobby-actions">
              {isHost ? (
                <button
                  className="western-btn western-btn-gold"
                  style={{ width: '100%' }}
                  onClick={onStart}
                  disabled={lobbyInfo.players.length < 4}
                >
                  {lobbyInfo.players.length < 4
                    ? `Čekáme na hráče (${lobbyInfo.players.length}/4)`
                    : '🔫 Rozdat karty!'}
                </button>
              ) : (
                <div className="waiting-host-box">
                  ⏳ Čeká se, až majitel <strong>{hostPlayer?.name || '...'}</strong> odstartuje hru...
                </div>
              )}

              <button
                className="western-btn"
                style={{ width: '100%', marginTop: '10px', fontSize: '0.95rem', padding: '8px 16px', background: '#4a2518' }}
                onClick={onLeaveLobby}
              >
                Opustit místnost
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
