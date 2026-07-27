const { ROLES } = require('./constants');

class Player {
  constructor(id, name, role, character = null) {
    this.id = id;
    this.name = name;
    this.role = role;
    this.character = character;
    
    if (character) {
      this.maxHealth = character.health + (role === ROLES.SHERIFF ? 1 : 0);
      this.health = this.maxHealth;
    } else {
      this.maxHealth = 0;
      this.health = 0;
    }
    
    this.isDead = false;
    
    this.hand = [];
    
    // Vybavení ležící před hráčem na stole
    this.equipment = {
      weapon: null,    // Výchozí zbraň je Colt .45 (dostřel 1) v logice hry
      mustang: false,  // Ostatní mě vidí +1 daleko
      appaloosa: false,// Já vidím ostatní -1 blíž
      barrel: false,
      jail: null,      // Karta vězení
      dynamite: null   // Karta dynamitu
    };
  }

  setCharacter(character) {
    this.character = character;
    this.maxHealth = character.health + (this.role === ROLES.SHERIFF ? 1 : 0);
    this.health = this.maxHealth;
  }

  takeDamage(amount = 1) {
    this.health -= amount;
    if (this.health <= 0) {
      // Hráč neumírá hned - může zahrát Pivo
      this.health = 0; 
    }
  }

  heal(amount = 1) {
    this.health += amount;
    if (this.health > this.maxHealth) {
      this.health = this.maxHealth;
    }
  }

  die() {
    this.isDead = true;
    this.health = 0;
  }

  equip(card) {
    switch (card.name) {
      case 'Mustang':
        this.equipment.mustang = card;
        break;
      case 'Appaloosa':
        this.equipment.appaloosa = card;
        break;
      case 'Barel':
        this.equipment.barrel = card;
        break;
      case 'Vězení':
        this.equipment.jail = card;
        break;
      case 'Dynamit':
        this.equipment.dynamite = card;
        break;
      default:
        if (card.isWeapon) {
          // Předpokládáme, že starou zbraň vracíme do balíčku v logice Game.js
          this.equipment.weapon = card;
        }
    }
  }

  removeCardFromHand(cardId) {
    const cardIndex = this.hand.findIndex(c => c.id === cardId);
    if (cardIndex > -1) {
      const [card] = this.hand.splice(cardIndex, 1);
      return card;
    }
    return null;
  }
}

module.exports = Player;
