const ROLES = {
  SHERIFF: 'ŠERIF',
  DEPUTY: 'POMOCNÍK',
  OUTLAW: 'BANDITA',
  RENEGADE: 'ODPADLÍK'
};

const CARD_SUITS = {
  SPADES: 'Piky',
  HEARTS: 'Srdce',
  CLUBS: 'Kříže',
  DIAMONDS: 'Kára'
};

const CARD_TYPES = {
  BROWN: 'Hnědá', // Zahraj a zahoď
  BLUE: 'Modrá'   // Vybavení (zůstává na stole)
};

const GAME_PHASES = {
  DRAW: 'TAŽENÍ',
  PLAY: 'HRANÍ',
  DISCARD: 'ZAHAZOVÁNÍ'
};

module.exports = {
  ROLES,
  CARD_SUITS,
  CARD_TYPES,
  GAME_PHASES
};
