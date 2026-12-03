const { CARD_SUITS, CARD_TYPES } = require('./constants');

// Vytvoří standardní balíček karet Bang!
function generateDeck() {
  const deck = [];

  // Pomocná funkce pro přidání karet (hodnoty 2..14, kde 11=J, 12=Q, 13=K, 14=A)
  const addCards = (name, type, amount, baseSuit, startValue, isWeapon = false, range = 1) => {
    const suits = Object.values(CARD_SUITS);
    const baseSuitIdx = Math.max(0, suits.indexOf(baseSuit));
    for (let i = 0; i < amount; i++) {
      const value = ((startValue - 2 + i) % 13) + 2;
      deck.push({
        id: `${name}_${i}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
        name,
        type,
        suit: suits[(baseSuitIdx + i) % suits.length],
        value,
        isWeapon,
        range
      });
    }
  };

  // HNĚDÉ KARTY (Zahraj a zahoď)
  addCards('Bang!', CARD_TYPES.BROWN, 25, CARD_SUITS.SPADES, 2);
  addCards('Vedle!', CARD_TYPES.BROWN, 12, CARD_SUITS.SPADES, 2);
  addCards('Pivo', CARD_TYPES.BROWN, 6, CARD_SUITS.HEARTS, 6);
  addCards('Panika!', CARD_TYPES.BROWN, 4, CARD_SUITS.HEARTS, 8); // Bere kartu na vzdálenost 1
  addCards('Cat Balou', CARD_TYPES.BROWN, 4, CARD_SUITS.DIAMONDS, 9); // Zahodí libovolnou kartu
  addCards('Dostavník', CARD_TYPES.BROWN, 2, CARD_SUITS.SPADES, 9); // Lízne 2 karty
  addCards('Wells Fargo', CARD_TYPES.BROWN, 1, CARD_SUITS.HEARTS, 3); // Lízne 3 karty
  addCards('Indiáni!', CARD_TYPES.BROWN, 2, CARD_SUITS.DIAMONDS, 10);
  addCards('Kulomet', CARD_TYPES.BROWN, 1, CARD_SUITS.HEARTS, 10); // Gatling
  addCards('Salón', CARD_TYPES.BROWN, 1, CARD_SUITS.HEARTS, 5); // Všichni si doplní život
  addCards('Duel', CARD_TYPES.BROWN, 3, CARD_SUITS.CLUBS, 8); // Souboj na Bang!
  addCards('Hokynářství', CARD_TYPES.BROWN, 2, CARD_SUITS.CLUBS, 9); // General Store

  // MODRÉ KARTY (Vybavení)
  // Zbraně
  addCards('Volcanic', CARD_TYPES.BLUE, 2, CARD_SUITS.SPADES, 10, true, 1);
  addCards('Schofield', CARD_TYPES.BLUE, 3, CARD_SUITS.CLUBS, 11, true, 2);
  addCards('Remington', CARD_TYPES.BLUE, 1, CARD_SUITS.CLUBS, 13, true, 3);
  addCards('Rev. Carabine', CARD_TYPES.BLUE, 1, CARD_SUITS.CLUBS, 14, true, 4);
  addCards('Winchester', CARD_TYPES.BLUE, 1, CARD_SUITS.SPADES, 8, true, 5);

  // Další vybavení
  addCards('Mustang', CARD_TYPES.BLUE, 2, CARD_SUITS.HEARTS, 8);
  addCards('Appaloosa', CARD_TYPES.BLUE, 1, CARD_SUITS.SPADES, 11);
  addCards('Barel', CARD_TYPES.BLUE, 2, CARD_SUITS.SPADES, 12);
  addCards('Vězení', CARD_TYPES.BLUE, 3, CARD_SUITS.SPADES, 10); // Nelze hrát na Šerifa
  addCards('Dynamit', CARD_TYPES.BLUE, 1, CARD_SUITS.HEARTS, 2);

  return deck;
}

module.exports = { generateDeck };
