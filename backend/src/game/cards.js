const { CARD_SUITS, CARD_TYPES } = require('./constants');

// Vytvoří standardní balíček karet Bang!
function generateDeck() {
  const deck = [];

  // Pomocná funkce pro přidání karet
  const addCards = (name, type, amount, baseSuit, startValue, isWeapon = false, range = 1) => {
    const suits = Object.values(CARD_SUITS);
    for (let i = 0; i < amount; i++) {
      deck.push({
        id: `${name}_${i}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
        name,
        type,
        suit: suits[i % suits.length], // Zjednodušené rozdělení barev (pro prototyp stačí)
        value: startValue + i,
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
  addCards('Kulomet', CARD_TYPES.BROWN, 1, CARD_SUITS.SPADES, 10); // Gatling
  addCards('Salón', CARD_TYPES.BROWN, 1, CARD_SUITS.HEARTS, 5); // Všichni si doplní život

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
