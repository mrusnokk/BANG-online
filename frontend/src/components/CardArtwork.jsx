import React from 'react';

// Vlastní ilustrované western SVG grafiky ve stylu originální karetní hry BANG!
export default function CardArtwork({ name, isCharacter }) {
  if (isCharacter) {
    return (
      <svg viewBox="0 0 100 68" className="card-art-svg character-art-svg">
        {/* Vintage Wanted medailon */}
        <defs>
          <radialGradient id="sepiaGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f3dfb6" />
            <stop offset="100%" stopColor="#c9a56b" />
          </radialGradient>
        </defs>
        <ellipse cx="50" cy="34" rx="42" ry="29" fill="url(#sepiaGlow)" stroke="#4a2b13" strokeWidth="2.5" />
        <ellipse cx="50" cy="34" rx="38" ry="25" fill="none" stroke="#6d4323" strokeWidth="1" strokeDasharray="3 2" />
        {/* Silueta kovboje */}
        <path d="M22 57 C24 44, 36 41, 50 41 C64 41, 76 44, 78 57 Z" fill="#3a2010" />
        {/* Šátek */}
        <polygon points="39,43 61,43 50,55" fill="#8e1b14" stroke="#2c1608" strokeWidth="1.2" />
        {/* Hlava */}
        <circle cx="50" cy="31" r="10" fill="#d9b382" stroke="#3a2010" strokeWidth="1.8" />
        {/* Klobouk */}
        <path d="M26 24 Q50 30 74 24 Q68 20 62 21 L58 10 Q50 13 42 10 L38 21 Q32 20 26 24 Z" fill="#4e2c15" stroke="#261308" strokeWidth="1.8" />
        <path d="M38 20 Q50 23 62 20" fill="none" stroke="#c89b3c" strokeWidth="2" />
        {/* Oči */}
        <circle cx="46.5" cy="30.5" r="1.2" fill="#2c1608" />
        <circle cx="53.5" cy="30.5" r="1.2" fill="#2c1608" />
      </svg>
    );
  }

  switch (name) {
    case 'Bang!':
      return (
        <svg viewBox="0 0 100 90" className="card-art-svg">
          {/* Výbuch výstřelu */}
          <polygon points="72,30 80,14 82,27 96,22 86,34 97,44 83,42 84,56 74,43 66,50" fill="#e65100" stroke="#4a1c00" strokeWidth="1.8" />
          <polygon points="74,32 80,22 82,30 90,28 84,35 90,41 81,39 76,45" fill="#ffca28" />
          {/* Revolver */}
          <path d="M12 68 L22 44 L34 44 L30 70 Q24 76 14 73 Z" fill="#6d3b1a" stroke="#2b1608" strokeWidth="2.2" />
          <rect x="24" y="31" width="24" height="16" rx="3" fill="#5d6368" stroke="#232629" strokeWidth="2" />
          {/* Buben revolveru */}
          <rect x="30" y="33" width="13" height="12" rx="2" fill="#7c848a" stroke="#232629" strokeWidth="1.5" />
          <line x1="30" y1="39" x2="43" y2="39" stroke="#232629" strokeWidth="1.2" />
          {/* Hlaveň */}
          <rect x="46" y="31" width="28" height="8" rx="1.5" fill="#4b5156" stroke="#232629" strokeWidth="2" />
          <polygon points="71,31 74,26 74,31" fill="#232629" />
          {/* Lučík a spoušť */}
          <path d="M31 47 Q36 58 43 47" fill="none" stroke="#232629" strokeWidth="2" />
          <path d="M36 47 L35 53" stroke="#232629" strokeWidth="2" />
        </svg>
      );

    case 'Vedle!':
      return (
        <svg viewBox="0 0 100 90" className="card-art-svg">
          {/* Dráha kulky / ricochet */}
          <path d="M10 22 L48 34 L88 14" fill="none" stroke="#b71c1c" strokeWidth="2.5" strokeDasharray="5 3" />
          <polygon points="88,14 78,13 82,21" fill="#b71c1c" />
          {/* Jiskra odrazu */}
          <polygon points="48,34 44,24 51,29 58,22 54,32 62,36 52,38 50,46 46,38 38,38" fill="#ffca28" stroke="#8e0000" strokeWidth="1.2" />
          {/* Uskakující kovbojský klobouk */}
          <g transform="rotate(-18 50 60)">
            <ellipse cx="50" cy="64" rx="34" ry="9" fill="#6d4020" stroke="#2b1608" strokeWidth="2.2" />
            <path d="M31 62 L36 42 Q50 48 64 42 L69 62 Z" fill="#824d27" stroke="#2b1608" strokeWidth="2.2" />
            <path d="M33 57 Q50 62 67 57" fill="none" stroke="#d4a017" strokeWidth="3" />
          </g>
        </svg>
      );

    case 'Pivo':
      return (
        <svg viewBox="0 0 100 90" className="card-art-svg">
          {/* Ucho půllitru */}
          <path d="M68 38 C84 38, 84 68, 68 68" fill="none" stroke="#5c3317" strokeWidth="6" strokeLinecap="round" />
          <path d="M68 38 C84 38, 84 68, 68 68" fill="none" stroke="#2c1608" strokeWidth="2" />
          {/* Tělo korbele */}
          <path d="M28 30 L70 30 L66 78 L32 78 Z" fill="#d98a18" stroke="#3b1f0b" strokeWidth="2.5" />
          {/* Dřevěné obruče */}
          <line x1="29" y1="44" x2="69" y2="44" stroke="#4a2b13" strokeWidth="3" />
          <line x1="31" y1="66" x2="67" y2="66" stroke="#4a2b13" strokeWidth="3" />
          {/* Pěna */}
          <path d="M25 31 C22 18, 36 14, 42 20 C47 10, 62 12, 64 21 C74 18, 78 30, 70 33 L28 33 Z" fill="#fff8e1" stroke="#5d4037" strokeWidth="2" />
          <path d="M38 33 L38 42 C38 45, 43 45, 43 41 L43 33 Z" fill="#fff8e1" />
          {/* Srdíčko +1 */}
          <path d="M49 52 C46 48, 40 50, 42 55 C44 59, 49 62, 49 62 C49 62, 54 59, 56 55 C58 50, 52 48, 49 52 Z" fill="#b71c1c" />
        </svg>
      );

    case 'Panika!':
      return (
        <svg viewBox="0 0 100 90" className="card-art-svg">
          {/* Zářící pozadí */}
          <circle cx="50" cy="45" r="34" fill="#f3d6a0" stroke="#794418" strokeWidth="2" strokeDasharray="4 3" />
          {/* Kradená karta */}
          <rect x="48" y="16" width="28" height="40" rx="4" fill="#fff8e7" stroke="#3e2723" strokeWidth="2.2" transform="rotate(12 62 36)" />
          <text x="58" y="42" fontSize="18" fill="#8e0000" fontWeight="bold" transform="rotate(12 62 36)">?</text>
          {/* Ruka beroucí kartu */}
          <path d="M16 68 L36 52 L48 44 L54 49 L44 59 L55 57 L57 63 L42 70 L24 76 Z" fill="#c68642" stroke="#3e2723" strokeWidth="2.2" />
          {/* Vykřičník */}
          <text x="20" y="40" fontSize="28" fontFamily="serif" fontWeight="bold" fill="#8e0000">!</text>
        </svg>
      );

    case 'Cat Balou':
      return (
        <svg viewBox="0 0 100 90" className="card-art-svg">
          {/* Laso */}
          <ellipse cx="52" cy="36" rx="30" ry="18" fill="none" stroke="#8d5524" strokeWidth="4" />
          <ellipse cx="52" cy="36" rx="30" ry="18" fill="none" stroke="#d4a359" strokeWidth="1.5" strokeDasharray="4 3" />
          <path d="M36 51 Q25 65 18 78" fill="none" stroke="#8d5524" strokeWidth="4" strokeLinecap="round" />
          {/* Přeškrtnutá karta uprostřed lasa */}
          <rect x="40" y="22" width="24" height="32" rx="3" fill="#fff8e7" stroke="#3e2723" strokeWidth="2" transform="rotate(-10 52 38)" />
          <line x1="36" y1="24" x2="68" y2="50" stroke="#b71c1c" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="68" y1="24" x2="36" y2="50" stroke="#b71c1c" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );

    case 'Dostavník':
      return (
        <svg viewBox="0 0 100 90" className="card-art-svg">
          {/* Kabina dostavníku */}
          <path d="M22 30 L74 30 L70 58 L26 58 Z" fill="#8e2c1a" stroke="#2c1608" strokeWidth="2.2" />
          <rect x="20" y="25" width="56" height="6" rx="2" fill="#5d3318" stroke="#2c1608" strokeWidth="1.8" />
          {/* Okno */}
          <rect x="38" y="36" width="20" height="14" rx="2" fill="#f7e3b5" stroke="#2c1608" strokeWidth="1.8" />
          {/* Kola */}
          <circle cx="32" cy="64" r="13" fill="none" stroke="#4e2c15" strokeWidth="3.5" />
          <circle cx="32" cy="64" r="3" fill="#4e2c15" />
          <line x1="32" y1="51" x2="32" y2="77" stroke="#4e2c15" strokeWidth="1.5" />
          <line x1="19" y1="64" x2="45" y2="64" stroke="#4e2c15" strokeWidth="1.5" />
          <circle cx="66" cy="64" r="13" fill="none" stroke="#4e2c15" strokeWidth="3.5" />
          <circle cx="66" cy="64" r="3" fill="#4e2c15" />
          <line x1="66" y1="51" x2="66" y2="77" stroke="#4e2c15" strokeWidth="1.5" />
          <line x1="53" y1="64" x2="79" y2="64" stroke="#4e2c15" strokeWidth="1.5" />
          {/* +2 karty odznak */}
          <text x="48" y="21" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#3e2723">+2 KARTY</text>
        </svg>
      );

    case 'Wells Fargo':
      return (
        <svg viewBox="0 0 100 90" className="card-art-svg">
          {/* Truhla se zlatem */}
          <rect x="20" y="38" width="60" height="36" rx="4" fill="#6d3b1a" stroke="#2b1608" strokeWidth="2.5" />
          <path d="M20 42 Q50 24 80 42 Z" fill="#8d4e24" stroke="#2b1608" strokeWidth="2.5" />
          {/* Zlaté kování */}
          <rect x="20" y="48" width="60" height="5" fill="#d4a017" stroke="#3e2723" strokeWidth="1.2" />
          <rect x="44" y="44" width="12" height="14" rx="2" fill="#ffca28" stroke="#3e2723" strokeWidth="1.8" />
          <circle cx="50" cy="51" r="2.2" fill="#3e2723" />
          {/* +3 karty */}
          <text x="50" y="22" textAnchor="middle" fontSize="14" fontWeight="bold" fill="#8e0000">+3 KARTY</text>
        </svg>
      );

    case 'Indiáni!':
      return (
        <svg viewBox="0 0 100 90" className="card-art-svg">
          {/* Dva zkřížené šípy / tomahawk */}
          <line x1="20" y1="74" x2="80" y2="18" stroke="#5d3318" strokeWidth="4" strokeLinecap="round" />
          <polygon points="82,16 70,18 78,28" fill="#546e7a" stroke="#263238" strokeWidth="1.5" />
          <line x1="80" y1="74" x2="20" y2="18" stroke="#5d3318" strokeWidth="4" strokeLinecap="round" />
          <polygon points="18,16 30,18 22,28" fill="#546e7a" stroke="#263238" strokeWidth="1.5" />
          {/* Indiánská pera */}
          <path d="M44 48 C34 26, 48 12, 54 14 C58 24, 54 38, 48 48 Z" fill="#c62828" stroke="#2c1608" strokeWidth="1.8" />
          <path d="M52 48 C56 26, 68 18, 72 22 C70 34, 62 42, 54 48 Z" fill="#ffca28" stroke="#2c1608" strokeWidth="1.8" />
          <circle cx="50" cy="50" r="7" fill="#d7ccc8" stroke="#3e2723" strokeWidth="2" />
        </svg>
      );

    case 'Kulomet':
      return (
        <svg viewBox="0 0 100 90" className="card-art-svg">
          {/* Trojnožka */}
          <line x1="46" y1="50" x2="26" y2="80" stroke="#3e2723" strokeWidth="4" strokeLinecap="round" />
          <line x1="46" y1="50" x2="66" y2="80" stroke="#3e2723" strokeWidth="4" strokeLinecap="round" />
          <line x1="46" y1="50" x2="46" y2="82" stroke="#5d4037" strokeWidth="3.5" strokeLinecap="round" />
          {/* Mosazné hlavně Gatlingu */}
          <rect x="34" y="28" width="44" height="18" rx="3" fill="#c89b3c" stroke="#3e2723" strokeWidth="2.2" />
          <line x1="34" y1="34" x2="78" y2="34" stroke="#3e2723" strokeWidth="1.6" />
          <line x1="34" y1="40" x2="78" y2="40" stroke="#3e2723" strokeWidth="1.6" />
          {/* Zásobník nahoře */}
          <rect x="42" y="16" width="12" height="12" rx="2" fill="#546e7a" stroke="#263238" strokeWidth="1.8" />
          {/* Klika vzadu */}
          <path d="M22 37 L34 37 M22 31 L22 43" stroke="#3e2723" strokeWidth="3" strokeLinecap="round" />
          {/* Výstřel */}
          <polygon points="80,31 94,24 88,37 96,46 80,43" fill="#ff6f00" stroke="#8e0000" strokeWidth="1.2" />
        </svg>
      );

    case 'Salón':
    case 'Saloon':
      return (
        <svg viewBox="0 0 100 90" className="card-art-svg">
          {/* Horní cedule */}
          <rect x="16" y="12" width="68" height="16" rx="3" fill="#5d3318" stroke="#2c1608" strokeWidth="2" />
          <text x="50" y="24" textAnchor="middle" fontSize="11" fill="#ffca28" fontWeight="bold" fontFamily="serif">SALOON</text>
          {/* Lítací dveře */}
          <path d="M18 34 L47 38 L47 76 L18 76 Z" fill="#a1622e" stroke="#2c1608" strokeWidth="2.2" />
          <path d="M82 34 L53 38 L53 76 L82 76 Z" fill="#a1622e" stroke="#2c1608" strokeWidth="2.2" />
          {/* Lamely */}
          <line x1="23" y1="48" x2="42" y2="50" stroke="#4e2c15" strokeWidth="2" />
          <line x1="23" y1="58" x2="42" y2="60" stroke="#4e2c15" strokeWidth="2" />
          <line x1="58" y1="50" x2="77" y2="48" stroke="#4e2c15" strokeWidth="2" />
          <line x1="58" y1="60" x2="77" y2="58" stroke="#4e2c15" strokeWidth="2" />
        </svg>
      );

    case 'Duel':
      return (
        <svg viewBox="0 0 100 90" className="card-art-svg">
          {/* Zapadající slunce */}
          <circle cx="50" cy="46" r="30" fill="#ffb74d" stroke="#8e2c1a" strokeWidth="2" />
          {/* Zkřížené revolvery */}
          <g transform="rotate(-32 50 48)">
            <rect x="24" y="40" width="46" height="8" rx="2" fill="#455a64" stroke="#1c262b" strokeWidth="2" />
            <path d="M24 46 L18 62 L27 64 L32 48 Z" fill="#6d3b1a" stroke="#1c262b" strokeWidth="2" />
          </g>
          <g transform="scale(-1, 1) translate(-100, 0) rotate(-32 50 48)">
            <rect x="24" y="40" width="46" height="8" rx="2" fill="#455a64" stroke="#1c262b" strokeWidth="2" />
            <path d="M24 46 L18 62 L27 64 L32 48 Z" fill="#6d3b1a" stroke="#1c262b" strokeWidth="2" />
          </g>
        </svg>
      );

    case 'Hokynářství':
      return (
        <svg viewBox="0 0 100 90" className="card-art-svg">
          {/* Markýza krámku */}
          <path d="M14 34 L22 18 L78 18 L86 34 Z" fill="#b71c1c" stroke="#3e2723" strokeWidth="2" />
          <path d="M28 18 L26 34 M42 18 L42 34 M58 18 L58 34 M72 18 L74 34" stroke="#fff8e1" strokeWidth="4" />
          {/* Výloha */}
          <rect x="18" y="34" width="64" height="42" fill="#d7a86e" stroke="#3e2723" strokeWidth="2.2" />
          {/* Karty na pultě */}
          <rect x="26" y="44" width="14" height="20" rx="2" fill="#fff8e1" stroke="#3e2723" strokeWidth="1.6" />
          <rect x="43" y="44" width="14" height="20" rx="2" fill="#fff8e1" stroke="#3e2723" strokeWidth="1.6" />
          <rect x="60" y="44" width="14" height="20" rx="2" fill="#fff8e1" stroke="#3e2723" strokeWidth="1.6" />
        </svg>
      );

    // --- ZBRANĚ (MODRÉ) ---
    case 'Volcanic':
      return (
        <svg viewBox="0 0 100 90" className="card-art-svg">
          <path d="M14 66 L26 42 L38 42 L32 68 Q24 74 14 66 Z" fill="#6d3b1a" stroke="#1a237e" strokeWidth="2" />
          <rect x="28" y="32" width="54" height="10" rx="2" fill="#455a64" stroke="#1a237e" strokeWidth="2" />
          <rect x="34" y="42" width="38" height="5" fill="#78909c" stroke="#1a237e" strokeWidth="1.5" />
          <text x="54" y="72" textAnchor="middle" fontSize="22" fontWeight="bold" fill="#1e3a8a">∞ BANG!</text>
        </svg>
      );

    case 'Schofield':
    case 'Remington':
    case 'Rev. Carabine':
    case 'Winchester':
      return (
        <svg viewBox="0 0 100 90" className="card-art-svg">
          {/* Pažba */}
          <path d="M10 64 L32 46 L38 52 L18 72 Z" fill="#7b3f1d" stroke="#2c1608" strokeWidth="2.2" />
          {/* Závěr */}
          <rect x="32" y="40" width="20" height="10" rx="2" fill="#c89b3c" stroke="#2c1608" strokeWidth="2" />
          {/* Dlouhá hlaveň */}
          <rect x="50" y="41" width="40" height="6" rx="1.5" fill="#455a64" stroke="#1c262b" strokeWidth="2" />
          {/* Podhlavňová trubka (Winchester/Carabine) */}
          <rect x="50" y="47" width="32" height="3.5" fill="#607d8b" stroke="#1c262b" strokeWidth="1.2" />
          {/* Muška */}
          <polygon points="86,41 89,36 89,41" fill="#1c262b" />
          {/* Zaměřovač na pozadí */}
          <circle cx="54" cy="24" r="10" fill="none" stroke="#1e3a8a" strokeWidth="1.8" strokeDasharray="3 2" />
          <line x1="54" y1="11" x2="54" y2="37" stroke="#1e3a8a" strokeWidth="1.2" />
          <line x1="41" y1="24" x2="67" y2="24" stroke="#1e3a8a" strokeWidth="1.2" />
        </svg>
      );

    case 'Mustang':
      return (
        <svg viewBox="0 0 100 90" className="card-art-svg">
          {/* Silueta koně */}
          <path d="M22 72 L28 46 Q32 34 46 34 L58 24 L66 16 L72 22 L78 28 L72 34 L62 36 L66 52 L74 72 L66 72 L58 56 L42 56 L32 72 Z" fill="#5d3318" stroke="#2c1608" strokeWidth="2.2" />
          {/* +1 vzdálenost */}
          <circle cx="24" cy="24" r="13" fill="#1e3a8a" stroke="#fff8e1" strokeWidth="2" />
          <text x="24" y="29" textAnchor="middle" fontSize="14" fontWeight="bold" fill="#fff">+1</text>
        </svg>
      );

    case 'Appaloosa':
      return (
        <svg viewBox="0 0 100 90" className="card-art-svg">
          {/* Dalekohled / zaměřovač */}
          <path d="M18 58 L76 26 L82 38 L24 68 Z" fill="#c89b3c" stroke="#3e2723" strokeWidth="2.2" />
          <ellipse cx="79" cy="32" rx="5" ry="9" fill="#90caf9" stroke="#1e3a8a" strokeWidth="2" transform="rotate(-28 79 32)" />
          {/* -1 vzdálenost */}
          <circle cx="26" cy="26" r="13" fill="#2e7d32" stroke="#fff8e1" strokeWidth="2" />
          <text x="26" y="31" textAnchor="middle" fontSize="14" fontWeight="bold" fill="#fff">-1</text>
        </svg>
      );

    case 'Barel':
      return (
        <svg viewBox="0 0 100 90" className="card-art-svg">
          {/* Dubový sud */}
          <path d="M30 16 Q18 46 30 76 L70 76 Q82 46 70 16 Z" fill="#8d5524" stroke="#2c1608" strokeWidth="2.5" />
          <line x1="42" y1="16" x2="39" y2="76" stroke="#4e2c15" strokeWidth="1.5" />
          <line x1="58" y1="16" x2="61" y2="76" stroke="#4e2c15" strokeWidth="1.5" />
          {/* Železné obruče */}
          <path d="M25 32 Q50 37 75 32" fill="none" stroke="#37474f" strokeWidth="5" />
          <path d="M25 60 Q50 65 75 60" fill="none" stroke="#37474f" strokeWidth="5" />
          {/* Srdce na sudu */}
          <path d="M50 43 C47 38, 40 41, 43 47 C45 51, 50 55, 50 55 C50 55, 55 51, 57 47 C60 41, 53 38, 50 43 Z" fill="#c62828" stroke="#fff8e1" strokeWidth="1" />
        </svg>
      );

    case 'Vězení':
      return (
        <svg viewBox="0 0 100 90" className="card-art-svg">
          {/* Rám mříže */}
          <rect x="18" y="14" width="64" height="62" rx="3" fill="#cfd8dc" stroke="#263238" strokeWidth="3.5" />
          {/* Mříže */}
          <line x1="34" y1="14" x2="34" y2="76" stroke="#37474f" strokeWidth="4" />
          <line x1="50" y1="14" x2="50" y2="76" stroke="#37474f" strokeWidth="4" />
          <line x1="66" y1="14" x2="66" y2="76" stroke="#37474f" strokeWidth="4" />
          <line x1="18" y1="45" x2="82" y2="45" stroke="#263238" strokeWidth="3" />
          {/* Visací zámek */}
          <path d="M43 48 V40 A7 7 0 0 1 57 40 V48" fill="none" stroke="#c89b3c" strokeWidth="3" />
          <rect x="40" y="47" width="20" height="16" rx="2" fill="#d4a017" stroke="#3e2723" strokeWidth="1.8" />
          <circle cx="50" cy="54" r="2.2" fill="#2c1608" />
        </svg>
      );

    case 'Dynamit':
      return (
        <svg viewBox="0 0 100 90" className="card-art-svg">
          {/* 3 patrony dynamitu */}
          <rect x="28" y="34" width="12" height="42" rx="2" fill="#c62828" stroke="#3e0b0b" strokeWidth="2" />
          <rect x="42" y="32" width="12" height="44" rx="2" fill="#d32f2f" stroke="#3e0b0b" strokeWidth="2" />
          <rect x="56" y="34" width="12" height="42" rx="2" fill="#b71c1c" stroke="#3e0b0b" strokeWidth="2" />
          {/* Pásky */}
          <rect x="26" y="45" width="44" height="5" fill="#263238" />
          <rect x="26" y="62" width="44" height="5" fill="#263238" />
          {/* Hořící knot */}
          <path d="M48 32 Q50 18 68 18" fill="none" stroke="#5d4037" strokeWidth="2.5" />
          <polygon points="72,18 76,8 79,16 88,14 81,21 86,28 77,24 72,30 71,22 64,20" fill="#ffca28" stroke="#e65100" strokeWidth="1.2" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 100 90" className="card-art-svg">
          <polygon points="50,12 60,36 86,36 65,52 73,78 50,62 27,78 35,52 14,36 40,36" fill="#d4a017" stroke="#3e2723" strokeWidth="2.5" />
        </svg>
      );
  }
}
