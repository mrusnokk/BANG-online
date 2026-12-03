const { generateDeck } = require('./cards');

class Deck {
  constructor() {
    this.cards = generateDeck();
    this.discardPile = [];
    this.shuffle(this.cards);
  }

  // Fisher-Yates shuffle
  shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
  }

  draw(amount = 1) {
    const drawnCards = [];
    for (let i = 0; i < amount; i++) {
      if (this.cards.length === 0) {
        if (this.discardPile.length === 0) {
          // Není co lízat, balíček i odhazovací balíček jsou prázdné
          break;
        }
        // Zamíchat odhazovací balíček a vytvořit nový hrací balíček
        this.cards = [...this.discardPile];
        this.discardPile = [];
        this.shuffle(this.cards);
      }
      drawnCards.push(this.cards.pop());
    }
    return drawnCards;
  }

  discard(card) {
    if (card) {
      this.discardPile.push(card);
    }
  }

  // Vrátí kartu na vršek dobíracího balíčku (pro Kit Carlsona)
  putOnTop(card) {
    if (card) {
      this.cards.push(card);
    }
  }

  // Vezme vrchní kartu z odhazovacího balíčku (pro Pedra Ramireze)
  popDiscard() {
    if (this.discardPile.length === 0) return null;
    return this.discardPile.pop();
  }
}

module.exports = Deck;
