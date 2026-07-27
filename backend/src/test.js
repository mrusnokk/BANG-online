const Game = require('./game/Game');

console.log('--- Spouštím test hry Bang! ---');

// Simulace 4 hráčů
const playersData = [
  { id: 'p1', name: 'Alice' },
  { id: 'p2', name: 'Bob' },
  { id: 'p3', name: 'Charlie' },
  { id: 'p4', name: 'David' }
];

try {
  const game = new Game(playersData);
  
  console.log(`\nHra inicializována. Začíná hráč na indexu: ${game.turnIndex} (Šerif)`);
  
  game.players.forEach(p => {
    console.log(`\nHráč: ${p.name} (${p.character.name})`);
    console.log(`Role: ${p.role}`);
    console.log(`Životy: ${p.health}/${p.maxHealth}`);
    console.log(`Karty v ruce: ${p.hand.length}`);
    console.log(`Výchozí dostřel: ${p.equipment.weapon ? p.equipment.weapon.range : 1}`);
  });

  const p1 = game.players[0];
  const p2 = game.players[1];
  const p3 = game.players[2];

  console.log(`\n--- Test vzdálenosti ---`);
  console.log(`Vzdálenost ${p1.name} -> ${p2.name}: ${game.getDistance(p1.id, p2.id)}`);
  console.log(`Vzdálenost ${p1.name} -> ${p3.name}: ${game.getDistance(p1.id, p3.id)}`);

  console.log(`\nSimulace: ${p2.name} dostává Mustanga (+1 vzdálenost)`);
  p2.equipment.mustang = true;
  console.log(`Nová vzdálenost ${p1.name} -> ${p2.name}: ${game.getDistance(p1.id, p2.id)}`);

  console.log(`\nSimulace: ${p1.name} dostává Appaloosu (-1 vzdálenost)`);
  p1.equipment.appaloosa = true;
  console.log(`Nová vzdálenost ${p1.name} -> ${p2.name}: ${game.getDistance(p1.id, p2.id)}`);
  console.log(`Nová vzdálenost ${p1.name} -> ${p3.name}: ${game.getDistance(p1.id, p3.id)}`);

  console.log('\n--- Vše se zdá být v pořádku ---');

} catch (error) {
  console.error('Chyba při běhu testu:', error);
}
