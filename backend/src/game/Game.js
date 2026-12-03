const Player = require('./Player');
const Deck = require('./Deck');
const { ROLES, GAME_PHASES } = require('./constants');
const { CHARACTERS } = require('./characters');

function formatCardValue(val) {
  if (val === 11) return 'J';
  if (val === 12) return 'Q';
  if (val === 13) return 'K';
  if (val === 14) return 'A';
  return String(val);
}

function getSuitSymbol(suit) {
  switch (suit) {
    case 'Piky': return '♠';
    case 'Srdce': return '♥';
    case 'Kříže': return '♣';
    case 'Kára': return '♦';
    default: return '';
  }
}

function formatCardShort(card) {
  if (!card) return '';
  return `${card.name} (${formatCardValue(card.value)}${getSuitSymbol(card.suit)})`;
}

class Game {
  constructor(playersData) {
    this.players = [];
    this.deck = new Deck();
    this.turnIndex = 0;
    this.status = 'INIT';
    this.phase = GAME_PHASES.DRAW;
    this.winners = null;

    this.pendingAction = null;
    this.bangsPlayedThisTurn = 0;

    this.logs = [];
    this.logCounter = 0;
    this.lastDrawCheck = null;
    this.drawCheckCounter = 0;

    if (playersData.length >= 4 && playersData.length <= 7) {
      this.initializeGame(playersData);
    } else {
      throw new Error('Hra je určena pro 4 až 7 hráčů.');
    }
  }

  addLog(text) {
    this.logCounter++;
    this.logs.push({ id: this.logCounter, text });
    if (this.logs.length > 50) {
      this.logs.shift();
    }
  }

  recordDrawCheck(playerName, reason, cards, chosenCard, success, message) {
    this.drawCheckCounter++;
    this.lastDrawCheck = {
      id: this.drawCheckCounter,
      playerName,
      reason,
      cards,
      chosenCard,
      success,
      message
    };
  }

  shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  getRoles(playerCount) {
    let roles = [ROLES.SHERIFF, ROLES.RENEGADE, ROLES.OUTLAW, ROLES.OUTLAW];
    if (playerCount >= 5) roles.push(ROLES.DEPUTY);
    if (playerCount >= 6) roles.push(ROLES.OUTLAW);
    if (playerCount === 7) roles.push(ROLES.DEPUTY);
    return this.shuffle(roles);
  }

  initializeGame(playersData) {
    const roles = this.getRoles(playersData.length);
    const characters = this.shuffle([...CHARACTERS]);
    this.characterOptions = {};

    for (let i = 0; i < playersData.length; i++) {
      const player = new Player(
        playersData[i].id,
        playersData[i].name,
        roles[i],
        null
      );
      this.players.push(player);

      this.characterOptions[player.id] = [characters.pop(), characters.pop()];

      if (player.role === ROLES.SHERIFF) {
        this.turnIndex = i;
      }
    }

    this.status = 'CHARACTER_SELECTION';
    this.addLog('Hra byla vytvořena. Hráči si vybírají postavy.');
  }

  selectCharacter(playerId, characterName) {
    if (this.status !== 'CHARACTER_SELECTION') return { error: 'Nyní nelze vybírat postavu.' };

    const player = this.players.find(p => p.id === playerId);
    if (!player) return { error: 'Hráč nenalezen.' };
    if (player.character) return { error: 'Postavu už máš vybranou.' };

    const options = this.characterOptions[playerId];
    const chosenChar = options.find(c => c.name === characterName);
    if (!chosenChar) return { error: 'Tato postava není v nabídce.' };

    player.setCharacter(chosenChar);

    const allSelected = this.players.every(p => p.character !== null);
    if (allSelected) {
      this.status = 'PLAYING';
      for (const p of this.players) {
        p.hand = this.deck.draw(p.health);
      }
      this.addLog('Všichni vybrali postavy. Hra začíná!');
      this.startTurn();
    }

    return { success: true };
  }

  getLivingPlayers() {
    return this.players.filter(p => !p.isDead);
  }

  getDistance(attackerId, targetId) {
    const livingPlayers = this.getLivingPlayers();
    const attackerIndex = livingPlayers.findIndex(p => p.id === attackerId);
    const targetIndex = livingPlayers.findIndex(p => p.id === targetId);

    if (attackerIndex === -1 || targetIndex === -1) return 999;

    const N = livingPlayers.length;
    let distance = Math.abs(attackerIndex - targetIndex);
    distance = Math.min(distance, N - distance);

    const attacker = livingPlayers[attackerIndex];
    const target = livingPlayers[targetIndex];

    if (attacker.equipment.appaloosa || attacker.character?.name === 'Rose Doolan') {
      distance = Math.max(1, distance - 1);
    }

    if (target.equipment.mustang || target.character?.name === 'Paul Regret') {
      distance += 1;
    }

    return distance;
  }

  canTarget(attackerId, targetId) {
    const attacker = this.players.find(p => p.id === attackerId);
    if (!attacker) return false;
    const weaponRange = attacker.equipment.weapon ? attacker.equipment.weapon.range : 1;
    return weaponRange >= this.getDistance(attackerId, targetId);
  }

  checkSuzyLafayette(player) {
    if (
      this.status === 'PLAYING' &&
      player &&
      !player.isDead &&
      player.character?.name === 'Suzy Lafayette' &&
      player.hand.length === 0
    ) {
      const drawn = this.deck.draw(1);
      if (drawn.length > 0) {
        player.hand.push(drawn[0]);
        this.addLog(`⚡ ${player.name} (Suzy Lafayette) má prázdnou ruku – líže si 1 kartu.`);
      }
    }
  }

  drawCheck() {
    const drawn = this.deck.draw(1)[0];
    this.deck.discard(drawn);
    return drawn;
  }

  // Jednotná metoda pro "sejmutí" karty (podporuje Lucky Dukea)
  requestDrawCheck(player, reason, context) {
    if (player.character?.name === 'Lucky Duke') {
      const cards = this.deck.draw(2);
      if (cards.length === 2) {
        this.pendingAction = {
          type: 'LUCKY_DUKE',
          targetId: player.id,
          cards,
          reason,
          context,
          message: `Lucky Duke (${reason}): Vyber si jednu ze 2 otočených karet.`
        };
        return;
      }
      if (cards.length === 1) {
        this.deck.discard(cards[0]);
        this.continueAfterDrawCheck(player, cards[0], reason, context, [cards[0]]);
        return;
      }
    }

    const drawn = this.drawCheck();
    if (!drawn) return;
    this.continueAfterDrawCheck(player, drawn, reason, context, [drawn]);
  }

  continueAfterDrawCheck(player, drawn, reason, context, allDrawnCards) {
    if (context.kind === 'DYNAMITE') {
      const exploded = drawn.suit === 'Piky' && drawn.value >= 2 && drawn.value <= 9;
      this.recordDrawCheck(
        player.name,
        'Dynamit',
        allDrawnCards,
        drawn,
        !exploded,
        exploded
          ? `💥 Dynamit vybuchl! (${formatCardShort(drawn)})`
          : `Dynamit nevybuchl (${formatCardShort(drawn)}) – putuje dál.`
      );
      this.onDynamiteResolved(player, exploded);
    } else if (context.kind === 'JAIL') {
      const escaped = drawn.suit === 'Srdce';
      this.recordDrawCheck(
        player.name,
        'Vězení',
        allDrawnCards,
        drawn,
        escaped,
        escaped
          ? `🔓 ${player.name} unikl z vězení! (${formatCardShort(drawn)})`
          : `⛓️ ${player.name} zůstává ve vězení (${formatCardShort(drawn)}) a přeskakuje tah.`
      );
      this.onJailResolved(player, escaped);
    } else if (context.kind === 'BARREL_BANG') {
      const success = drawn.suit === 'Srdce';
      this.recordDrawCheck(
        player.name,
        'Barel',
        allDrawnCards,
        drawn,
        success,
        success
          ? `🛢️ Barel zachránil ${player.name}! (${formatCardShort(drawn)})`
          : `🛢️ Barel nevyšel (${formatCardShort(drawn)}).`
      );
      const nextRequired = success ? context.requiredMissed - 1 : context.requiredMissed;
      if (success) {
        this.addLog(`🛢️ ${player.name} se vyhnul zásahu díky Barelu (${formatCardShort(drawn)}).`);
      } else {
        this.addLog(`🛢️ ${player.name} netrefil Barel (${formatCardShort(drawn)}).`);
      }
      this.resolveBarrelChecksForBang(
        context.attackerId,
        context.targetId,
        nextRequired,
        context.remainingChecks
      );
    } else if (context.kind === 'BARREL_GATLING') {
      const success = drawn.suit === 'Srdce';
      this.recordDrawCheck(
        player.name,
        'Barel (Kulomet)',
        allDrawnCards,
        drawn,
        success,
        success
          ? `🛢️ Barel zachránil ${player.name} před Kulometem! (${formatCardShort(drawn)})`
          : `🛢️ Barel proti Kulometu nevyšel (${formatCardShort(drawn)}).`
      );
      this.pendingAction = context.savedPendingAction;
      if (success) {
        this.addLog(`🛢️ ${player.name} se vyhnul Kulometu díky Barelu (${formatCardShort(drawn)}).`);
        this.advanceQueueTarget();
      } else {
        this.addLog(`🛢️ ${player.name} netrefil Barel proti Kulometu (${formatCardShort(drawn)}).`);
        this.resolveBarrelChecksForGatling(player, context.remainingChecks);
      }
    }
  }

  getNextLivingPlayerIndex(currentIndex) {
    let nextIndex = (currentIndex + 1) % this.players.length;
    while (this.players[nextIndex].isDead) {
      nextIndex = (nextIndex + 1) % this.players.length;
    }
    return nextIndex;
  }

  startTurn() {
    if (this.status !== 'PLAYING') return;
    const currentPlayer = this.players[this.turnIndex];
    this.bangsPlayedThisTurn = 0;
    this.phase = GAME_PHASES.DRAW;
    this.addLog(`--- Na tahu je ${currentPlayer.name} (${currentPlayer.character?.name}) ---`);
    this.resolveDynamiteStep();
  }

  resolveDynamiteStep() {
    const currentPlayer = this.players[this.turnIndex];
    if (currentPlayer.equipment.dynamite) {
      this.requestDrawCheck(currentPlayer, 'Dynamit', { kind: 'DYNAMITE' });
    } else {
      this.resolveJailStep();
    }
  }

  onDynamiteResolved(currentPlayer, exploded) {
    const dyn = currentPlayer.equipment.dynamite;
    currentPlayer.equipment.dynamite = null;

    if (exploded) {
      this.deck.discard(dyn);
      this.addLog(`💥 Dynamit vybuchl u ${currentPlayer.name} (-3 životy)!`);
      this.damagePlayer(currentPlayer.id, 3, null);
      if (this.status === 'FINISHED') return;
      if (currentPlayer.isDead) {
        this.endTurn(currentPlayer.id, true);
        return;
      }
    } else {
      const nextPlayer = this.players[this.getNextLivingPlayerIndex(this.turnIndex)];
      nextPlayer.equipment.dynamite = dyn;
      this.addLog(`🧨 Dynamit nevybuchl a přesouvá se k ${nextPlayer.name}.`);
    }

    this.resolveJailStep();
  }

  resolveJailStep() {
    const currentPlayer = this.players[this.turnIndex];
    if (currentPlayer.equipment.jail) {
      this.requestDrawCheck(currentPlayer, 'Vězení', { kind: 'JAIL' });
    } else {
      this.resolveDrawPhase();
    }
  }

  onJailResolved(currentPlayer, escaped) {
    const jailCard = currentPlayer.equipment.jail;
    currentPlayer.equipment.jail = null;
    this.deck.discard(jailCard);

    if (!escaped) {
      this.addLog(`⛓️ ${currentPlayer.name} zůstává ve vězení a přeskakuje tah.`);
      this.endTurn(currentPlayer.id, true);
      return;
    }

    this.addLog(`🔓 ${currentPlayer.name} unikl z vězení!`);
    this.resolveDrawPhase();
  }

  resolveDrawPhase() {
    const currentPlayer = this.players[this.turnIndex];
    const charName = currentPlayer.character?.name;

    if (charName === 'Black Jack') {
      const drawn = this.deck.draw(2);
      currentPlayer.hand.push(...drawn);
      const secondCard = drawn[1];
      if (secondCard) {
        const isRed = secondCard.suit === 'Srdce' || secondCard.suit === 'Kára';
        if (isRed) {
          const extra = this.deck.draw(1);
          currentPlayer.hand.push(...extra);
          this.addLog(`🃏 ${currentPlayer.name} (Black Jack) otočil ${formatCardShort(secondCard)} (červená) – líže si 3. kartu!`);
        } else {
          this.addLog(`🃏 ${currentPlayer.name} (Black Jack) otočil ${formatCardShort(secondCard)} (černá) – bez bonusové karty.`);
        }
        this.recordDrawCheck(
          currentPlayer.name,
          'Black Jack',
          [secondCard],
          secondCard,
          isRed,
          isRed
            ? `Black Jack otočil červenou (${formatCardShort(secondCard)}) – líže 3. kartu!`
            : `Black Jack otočil černou (${formatCardShort(secondCard)}) – zůstává u 2 karet.`
        );
      }
      this.phase = GAME_PHASES.PLAY;
      return;
    }

    if (charName === 'Kit Carlson') {
      const drawn = this.deck.draw(3);
      if (drawn.length > 1) {
        this.pendingAction = {
          type: 'KIT_CARLSON',
          targetId: currentPlayer.id,
          cards: drawn,
          message: 'Kit Carlson: Vyber 1 kartu, kterou vrátíš na vršek balíčku (zbylé 2 si necháš).'
        };
        return;
      }
      currentPlayer.hand.push(...drawn);
      this.phase = GAME_PHASES.PLAY;
      return;
    }

    if (charName === 'Pedro Ramirez' && this.deck.discardPile.length > 0) {
      const topDiscard = this.deck.discardPile[this.deck.discardPile.length - 1];
      this.pendingAction = {
        type: 'PEDRO_RAMIREZ',
        targetId: currentPlayer.id,
        topDiscard,
        message: 'Pedro Ramirez: Chceš si první kartu vzít z odhazovacího balíčku, nebo líznout 2 z dobíracího?'
      };
      return;
    }

    if (charName === 'Jesse Jones') {
      const eligibleTargets = this.getLivingPlayers().filter(
        p => p.id !== currentPlayer.id && p.hand.length > 0
      );
      if (eligibleTargets.length > 0) {
        this.pendingAction = {
          type: 'JESSE_JONES',
          targetId: currentPlayer.id,
          eligibleTargets: eligibleTargets.map(p => ({
            id: p.id,
            name: p.name,
            handCount: p.hand.length
          })),
          message: 'Jesse Jones: První kartu si můžeš vzít z ruky libovolného hráče, nebo líznej 2 z balíčku.'
        };
        return;
      }
    }

    // Standardní lízání 2 karet
    const drawn = this.deck.draw(2);
    currentPlayer.hand.push(...drawn);
    this.phase = GAME_PHASES.PLAY;
  }

  damagePlayer(playerId, amount, sourceId = null) {
    const p = this.players.find(x => x.id === playerId);
    if (!p || p.isDead) return;

    p.health -= amount;

    // Automatická záchrana Pivem (i při více poškozeních např. z Dynamitu)
    while (p.health <= 0 && this.getLivingPlayers().length > 2) {
      const beerIndex = p.hand.findIndex(c => c.name === 'Pivo');
      if (beerIndex === -1) break;
      const beer = p.hand.splice(beerIndex, 1)[0];
      this.deck.discard(beer);
      p.health += 1;
      this.addLog(`🍺 ${p.name} se zachránil před smrtí kartou Pivo!`);
      this.checkSuzyLafayette(p);
    }

    if (p.health <= 0) {
      p.die();
      this.handleDeath(p, sourceId);
      return;
    }

    // Schopnosti při ztrátě života (pokud přežil)
    if (p.character?.name === 'Bart Cassidy') {
      const drawn = this.deck.draw(amount);
      p.hand.push(...drawn);
      this.addLog(`⚡ ${p.name} (Bart Cassidy) utrpěl zranění a líže si ${drawn.length} kart${drawn.length === 1 ? 'u' : 'y'}.`);
    }

    if (p.character?.name === 'El Gringo' && sourceId && sourceId !== playerId) {
      const attacker = this.players.find(x => x.id === sourceId);
      if (attacker && !attacker.isDead) {
        let stolen = 0;
        for (let i = 0; i < amount; i++) {
          if (attacker.hand.length === 0) break;
          const randIdx = Math.floor(Math.random() * attacker.hand.length);
          const card = attacker.hand.splice(randIdx, 1)[0];
          p.hand.push(card);
          stolen++;
        }
        if (stolen > 0) {
          this.addLog(`⚡ ${p.name} (El Gringo) vzal ${stolen} kart${stolen === 1 ? 'u' : 'y'} z ruky hráče ${attacker.name}.`);
          this.checkSuzyLafayette(attacker);
        }
      }
    }
  }

  handleDeath(deadPlayer, killerId) {
    this.addLog(`💀 ${deadPlayer.name} (${deadPlayer.role}) byl vyřazen ze hry!`);

    // Vulture Sam si bere všechny karty mrtvého hráče
    const vultureSam = this.getLivingPlayers().find(
      p => p.character?.name === 'Vulture Sam' && p.id !== deadPlayer.id
    );

    const allDeadCards = [...deadPlayer.hand];
    Object.values(deadPlayer.equipment).forEach(c => {
      if (c && typeof c === 'object') allDeadCards.push(c);
    });

    deadPlayer.hand = [];
    deadPlayer.equipment = { weapon: null, mustang: false, appaloosa: false, barrel: false, jail: null, dynamite: null };

    if (vultureSam && allDeadCards.length > 0) {
      vultureSam.hand.push(...allDeadCards);
      this.addLog(`🦅 ${vultureSam.name} (Vulture Sam) si vzal všech ${allDeadCards.length} karet po ${deadPlayer.name}.`);
    } else {
      allDeadCards.forEach(c => this.deck.discard(c));
    }

    const killer = this.players.find(x => x.id === killerId);
    if (killer && !killer.isDead && killer.id !== deadPlayer.id) {
      if (deadPlayer.role === ROLES.OUTLAW) {
        const drawn = this.deck.draw(3);
        killer.hand.push(...drawn);
        this.addLog(`💰 ${killer.name} zabil Banditu a získává odměnu 3 karty!`);
      } else if (deadPlayer.role === ROLES.DEPUTY && killer.role === ROLES.SHERIFF) {
        killer.hand.forEach(c => this.deck.discard(c));
        killer.hand = [];
        Object.values(killer.equipment).forEach(c => {
          if (c && typeof c === 'object') this.deck.discard(c);
        });
        killer.equipment = { weapon: null, mustang: false, appaloosa: false, barrel: false, jail: null, dynamite: null };
        this.addLog(`⚖️ Šerif ${killer.name} zabil svého Pomocníka a přichází o všechny karty!`);
      }
    }

    this.checkGameEnd();
  }

  checkGameEnd() {
    if (this.status === 'FINISHED') return;

    const living = this.getLivingPlayers();
    const outlaws = living.filter(p => p.role === ROLES.OUTLAW);
    const renegades = living.filter(p => p.role === ROLES.RENEGADE);
    const sheriffAlive = living.some(p => p.role === ROLES.SHERIFF);

    if (!sheriffAlive) {
      this.status = 'FINISHED';
      if (living.length === 1 && renegades.length === 1) {
        this.winners = 'ODPADLÍK';
      } else {
        this.winners = 'BANDITÉ';
      }
      this.addLog(`🏆 Konec hry! Vítězí: ${this.winners}.`);
    } else if (outlaws.length === 0 && renegades.length === 0) {
      this.status = 'FINISHED';
      this.winners = 'ŠERIF A POMOCNÍCI';
      this.addLog(`🏆 Konec hry! Vítězí: ${this.winners}.`);
    }
  }

  resolveBarrelChecksForBang(attackerId, targetId, requiredMissed, remainingChecks) {
    const target = this.players.find(p => p.id === targetId);
    if (!target || target.isDead) return;

    if (requiredMissed <= 0) {
      return; // Zásah kompletně vykryt barelem
    }

    if (remainingChecks > 0) {
      this.requestDrawCheck(target, 'Barel', {
        kind: 'BARREL_BANG',
        attackerId,
        targetId,
        requiredMissed,
        remainingChecks: remainingChecks - 1
      });
      return;
    }

    // Po barelech zkontrolujeme, zda má cíl dostatek karet Vedle! (nebo Bang! pro Calamity Janet)
    const isCalamity = target.character?.name === 'Calamity Janet';
    const defCount = target.hand.filter(
      c => c.name === 'Vedle!' || (isCalamity && c.name === 'Bang!')
    ).length;

    if (defCount < requiredMissed) {
      this.addLog(`💥 ${target.name} nemá dost karet na obranu (${defCount}/${requiredMissed}) a ztrácí 1 život.`);
      this.damagePlayer(target.id, 1, attackerId);
    } else {
      this.pendingAction = {
        type: 'WAITING_FOR_MISSED',
        sourceId: attackerId,
        targetId: targetId,
        cardName: 'Bang!',
        missedNeeded: requiredMissed,
        missedPlayed: 0,
        message:
          requiredMissed === 2
            ? 'Slab the Killer na tebe vystřelil! Zahoď 2× Vedle! nebo přijmi zranění.'
            : 'Byl jsi zasažen kartou Bang! Zahoď Vedle! nebo přijmi zranění.'
      };
    }
  }

  resolveBarrelChecksForGatling(target, remainingChecks) {
    if (!this.pendingAction || this.pendingAction.type !== 'GATLING_ATTACK') return;

    if (remainingChecks > 0) {
      const savedPendingAction = this.pendingAction;
      this.requestDrawCheck(target, 'Barel (Kulomet)', {
        kind: 'BARREL_GATLING',
        remainingChecks: remainingChecks - 1,
        savedPendingAction
      });
      return;
    }

    const isCalamity = target.character?.name === 'Calamity Janet';
    const hasDef = target.hand.some(
      c => c.name === 'Vedle!' || (isCalamity && c.name === 'Bang!')
    );

    if (!hasDef) {
      this.addLog(`💥 ${target.name} se nemůže ubránit Kulometu a ztrácí 1 život.`);
      this.damagePlayer(target.id, 1, this.pendingAction.sourceId);
      this.advanceQueueTarget();
    }
  }

  useSidKetchum(playerId, cardIds) {
    if (this.status !== 'PLAYING') return { error: 'Hra neběží.' };
    if (this.pendingAction) return { error: 'Hra čeká na reakci.' };

    const currentPlayer = this.players[this.turnIndex];
    if (currentPlayer.id !== playerId) return { error: 'Nejsi na tahu.' };
    if (this.phase !== GAME_PHASES.PLAY) return { error: 'Schopnost lze použít pouze ve fázi hraní.' };
    if (currentPlayer.character?.name !== 'Sid Ketchum') return { error: 'Nejsi Sid Ketchum.' };
    if (currentPlayer.health >= currentPlayer.maxHealth) return { error: 'Už máš plný počet životů.' };
    if (!Array.isArray(cardIds) || cardIds.length !== 2 || cardIds[0] === cardIds[1]) {
      return { error: 'Musíš vybrat přesně 2 různé karty k odhození.' };
    }

    const idx1 = currentPlayer.hand.findIndex(c => c.id === cardIds[0]);
    const idx2 = currentPlayer.hand.findIndex(c => c.id === cardIds[1]);
    if (idx1 === -1 || idx2 === -1) return { error: 'Vybrané karty nemáš v ruce.' };

    const removed1 = currentPlayer.removeCardFromHand(cardIds[0]);
    const removed2 = currentPlayer.removeCardFromHand(cardIds[1]);
    this.deck.discard(removed1);
    this.deck.discard(removed2);
    currentPlayer.heal(1);
    this.addLog(`💚 ${currentPlayer.name} (Sid Ketchum) odhodil 2 karty a vyléčil si 1 život.`);
    return { success: true };
  }

  playCard(playerId, cardId, targetId = null, intent = 'play') {
    if (this.status !== 'PLAYING') return { error: 'Hra neběží.' };
    if (this.pendingAction) return { error: 'Hra čeká na reakci jiného hráče.' };

    const currentPlayer = this.players[this.turnIndex];
    if (currentPlayer.id !== playerId) return { error: 'Nejsi na tahu.' };
    if (this.phase === GAME_PHASES.DISCARD && intent !== 'discard') return { error: 'Nyní smíš pouze zahazovat.' };

    const cardIndex = currentPlayer.hand.findIndex(c => c.id === cardId);
    if (cardIndex === -1) return { error: 'Tuto kartu nemáš v ruce.' };
    const card = currentPlayer.hand[cardIndex];

    if (intent === 'discard') {
      currentPlayer.hand.splice(cardIndex, 1);
      this.deck.discard(card);
      this.addLog(`🗑️ ${currentPlayer.name} zahodil kartu ${card.name}.`);
      this.checkSuzyLafayette(currentPlayer);

      if (this.phase === GAME_PHASES.DISCARD && currentPlayer.hand.length <= currentPlayer.health) {
        this.passTurnToNext();
      }
      return { success: true };
    }

    if (card.type === 'Modrá') {
      if (card.isWeapon) {
        if (currentPlayer.equipment.weapon) this.deck.discard(currentPlayer.equipment.weapon);
      } else if (card.name === 'Vězení') {
        if (!targetId) return { error: 'Vyber cíl pro Vězení.' };
        const target = this.players.find(p => p.id === targetId);
        if (!target || target.isDead) return { error: 'Neplatný cíl.' };
        if (target.role === ROLES.SHERIFF) return { error: 'Vězení nelze dát Šerifovi.' };
        if (target.equipment.jail) return { error: 'Cíl už ve vězení je.' };
        currentPlayer.hand.splice(cardIndex, 1);
        target.equipment.jail = card;
        this.addLog(`⛓️ ${currentPlayer.name} poslal hráče ${target.name} do Vězení!`);
        this.checkSuzyLafayette(currentPlayer);
        return { success: true };
      } else {
        const keyMap = {
          'Mustang': 'mustang',
          'Appaloosa': 'appaloosa',
          'Barel': 'barrel',
          'Dynamit': 'dynamite'
        };
        const key = keyMap[card.name] || card.name.toLowerCase();
        if (currentPlayer.equipment[key] !== undefined && currentPlayer.equipment[key] !== false && currentPlayer.equipment[key] !== null) {
          return { error: 'Tuto kartu už máš vyloženou.' };
        }
      }
      currentPlayer.hand.splice(cardIndex, 1);
      currentPlayer.equip(card);
      this.addLog(`🛡️ ${currentPlayer.name} vyložil ${card.name}.`);
      this.checkSuzyLafayette(currentPlayer);
      return { success: true };
    }

    // Hnědá karta
    const isCalamityBang = currentPlayer.character?.name === 'Calamity Janet' && card.name === 'Vedle!';
    if (card.name === 'Bang!' || isCalamityBang) {
      const hasVolcanic = currentPlayer.equipment.weapon?.name === 'Volcanic';
      const isWilly = currentPlayer.character?.name === 'Willy the Kid';
      if (!hasVolcanic && !isWilly && this.bangsPlayedThisTurn >= 1) {
        return { error: 'Za tah můžeš zahrát jen jeden Bang! (pokud nemáš Volcanic nebo Willy the Kida).' };
      }
      if (!targetId) return { error: 'Musíš vybrat cíl.' };
      if (!this.canTarget(playerId, targetId)) return { error: 'Na tohoto hráče nedostřelíš.' };

      const target = this.players.find(p => p.id === targetId);
      if (!target || target.isDead) return { error: 'Neplatný cíl.' };

      currentPlayer.hand.splice(cardIndex, 1);
      this.deck.discard(card);
      this.bangsPlayedThisTurn++;
      this.addLog(
        `🔫 ${currentPlayer.name} vystřelil ${isCalamityBang ? 'Vedle! (jako Bang!)' : 'Bang!'} na ${target.name}!`
      );
      this.checkSuzyLafayette(currentPlayer);

      const requiredMissed = currentPlayer.character?.name === 'Slab the Killer' ? 2 : 1;
      const barrelChecks =
        (target.equipment.barrel ? 1 : 0) +
        (target.character?.name === 'Jourdonnais' ? 1 : 0);

      this.resolveBarrelChecksForBang(playerId, targetId, requiredMissed, barrelChecks);
    } else if (card.name === 'Pivo') {
      if (currentPlayer.health >= currentPlayer.maxHealth) return { error: 'Máš plný počet životů.' };
      if (this.getLivingPlayers().length === 2) return { error: 'Pivo neúčinkuje ve 2 hráčích.' };
      currentPlayer.hand.splice(cardIndex, 1);
      this.deck.discard(card);
      currentPlayer.heal(1);
      this.addLog(`🍺 ${currentPlayer.name} vypil Pivo (+1 život).`);
      this.checkSuzyLafayette(currentPlayer);
    } else if (card.name === 'Dostavník') {
      currentPlayer.hand.splice(cardIndex, 1);
      this.deck.discard(card);
      currentPlayer.hand.push(...this.deck.draw(2));
      this.addLog(`🐎 ${currentPlayer.name} zahrál Dostavník (+2 karty).`);
    } else if (card.name === 'Wells Fargo') {
      currentPlayer.hand.splice(cardIndex, 1);
      this.deck.discard(card);
      currentPlayer.hand.push(...this.deck.draw(3));
      this.addLog(`💰 ${currentPlayer.name} zahrál Wells Fargo (+3 karty).`);
    } else if (card.name === 'Salón' || card.name === 'Saloon') {
      currentPlayer.hand.splice(cardIndex, 1);
      this.deck.discard(card);
      this.getLivingPlayers().forEach(p => {
        if (p.health < p.maxHealth) p.health++;
      });
      this.addLog(`🍻 ${currentPlayer.name} zahrál Salón! Všichni živí hráči si doplnili 1 život.`);
      this.checkSuzyLafayette(currentPlayer);
    } else if (card.name === 'Indiáni!' || card.name === 'Kulomet') {
      currentPlayer.hand.splice(cardIndex, 1);
      this.deck.discard(card);
      this.addLog(
        card.name === 'Indiáni!'
          ? `🏹 ${currentPlayer.name} poslal na všechny Indiány!`
          : `🔥 ${currentPlayer.name} pálí ze svého Kulometu na všechny!`
      );
      this.checkSuzyLafayette(currentPlayer);

      // Seřadíme cíle po směru tahu za útočníkem
      const livingCount = this.getLivingPlayers().length;
      const targets = [];
      let idx = this.getNextLivingPlayerIndex(this.turnIndex);
      for (let i = 0; i < livingCount - 1; i++) {
        targets.push(this.players[idx].id);
        idx = this.getNextLivingPlayerIndex(idx);
      }

      if (targets.length > 0) {
        this.pendingAction = {
          type: card.name === 'Indiáni!' ? 'INDIANS_ATTACK' : 'GATLING_ATTACK',
          sourceId: playerId,
          targets: targets,
          currentTargetIndex: 0,
          targetId: targets[0],
          cardName: card.name,
          message:
            card.name === 'Indiáni!'
              ? 'Indiáni útočí! Zahoď kartu Bang!, nebo přijmi zranění.'
              : 'Střílí na tebe Kulomet! Zahoď kartu Vedle!, nebo přijmi zranění.'
        };
        this.checkAutoResolveCurrentTarget();
      }
    } else if (card.name === 'Duel') {
      if (!targetId) return { error: 'Musíš vybrat cíl pro Duel.' };
      const target = this.players.find(p => p.id === targetId);
      if (!target || target.isDead) return { error: 'Neplatný cíl.' };

      currentPlayer.hand.splice(cardIndex, 1);
      this.deck.discard(card);
      this.addLog(`🤠 ${currentPlayer.name} vyzval ${target.name} na Duel!`);
      this.checkSuzyLafayette(currentPlayer);

      this.pendingAction = {
        type: 'DUEL',
        sourceId: playerId,
        duelOpponentId: targetId,
        targetId: targetId,
        currentTurnId: targetId,
        cardName: 'Duel',
        message: 'Byl jsi vyzván na Duel! Zahoď Bang!, nebo přijmi zranění a Duel skončí.'
      };
      this.checkAutoResolveDuel();
    } else if (card.name === 'Cat Balou' || card.name === 'Panika!') {
      if (!targetId) return { error: `Vyber cíl pro ${card.name}.` };

      const target = this.players.find(p => p.id === targetId);
      if (!target || target.isDead) return { error: 'Cíl nenalezen.' };

      if (card.name === 'Panika!' && this.getDistance(playerId, targetId) > 1) {
        return { error: 'Na tohoto hráče nedosáhneš (vzdálenost pro Paniku! je 1).' };
      }

      if (target.hand.length === 0 && !Object.values(target.equipment).some(c => c && typeof c === 'object')) {
        return { error: 'Hráč nemá žádné karty, které bys mohl vzít nebo zahodit.' };
      }

      currentPlayer.hand.splice(cardIndex, 1);
      this.deck.discard(card);
      this.addLog(`🃏 ${currentPlayer.name} zahrál ${card.name} na ${target.name}.`);
      this.checkSuzyLafayette(currentPlayer);

      this.pendingAction = {
        type: 'CHOOSE_CARD',
        sourceId: playerId,
        targetId: targetId,
        cardName: card.name,
        message: `Zahrál jsi ${card.name}. Vyber, kterou kartu chceš hráči ${target.name} ${card.name === 'Panika!' ? 'vzít' : 'zahodit'}.`
      };
    } else if (card.name === 'Hokynářství') {
      currentPlayer.hand.splice(cardIndex, 1);
      this.deck.discard(card);
      this.addLog(`🏪 ${currentPlayer.name} otevřel Hokynářství!`);
      this.checkSuzyLafayette(currentPlayer);

      const livingPlayers = this.getLivingPlayers();
      const targets = [];
      let currentIdx = this.turnIndex;
      for (let i = 0; i < livingPlayers.length; i++) {
        targets.push(this.players[currentIdx].id);
        currentIdx = this.getNextLivingPlayerIndex(currentIdx);
      }

      const cards = this.deck.draw(livingPlayers.length);

      this.pendingAction = {
        type: 'GENERAL_STORE',
        sourceId: playerId,
        targets: targets,
        currentTargetIndex: 0,
        targetId: targets[0],
        cards: cards,
        message: 'Hokynářství! Vyber si jednu z nabízených karet.'
      };
    } else {
      return { error: `Kartu ${card.name} nelze takto zahrát.` };
    }

    return { success: true };
  }

  react(playerId, action, cardId = null) {
    if (!this.pendingAction) return { error: 'Nic nečeká na reakci.' };
    const activeReactionId =
      this.pendingAction.type === 'CHOOSE_CARD'
        ? this.pendingAction.sourceId
        : this.pendingAction.targetId;
    if (activeReactionId !== playerId) return { error: 'Nejsi na řadě s reakcí.' };

    const target = this.players.find(p => p.id === playerId);

    // --- LUCKY DUKE ---
    if (this.pendingAction.type === 'LUCKY_DUKE') {
      const chosen = this.pendingAction.cards.find(c => c.id === cardId);
      if (!chosen) return { error: 'Vyber jednu ze dvou karet.' };

      const allCards = [...this.pendingAction.cards];
      const { reason, context } = this.pendingAction;
      allCards.forEach(c => this.deck.discard(c));
      this.pendingAction = null;

      this.continueAfterDrawCheck(target, chosen, reason, context, allCards);
      return { success: true };
    }

    // --- KIT CARLSON ---
    if (this.pendingAction.type === 'KIT_CARLSON') {
      const returnIdx = this.pendingAction.cards.findIndex(c => c.id === cardId);
      if (returnIdx === -1) return { error: 'Vyber jednu ze 3 karet k vrácení.' };

      const [returnedCard] = this.pendingAction.cards.splice(returnIdx, 1);
      this.deck.putOnTop(returnedCard);
      target.hand.push(...this.pendingAction.cards);
      this.pendingAction = null;
      this.phase = GAME_PHASES.PLAY;
      this.addLog(`🔍 ${target.name} (Kit Carlson) si vybral 2 ze 3 karet a 1 vrátil na balíček.`);
      return { success: true };
    }

    // --- PEDRO RAMIREZ ---
    if (this.pendingAction.type === 'PEDRO_RAMIREZ') {
      if (action === 'discard') {
        const topCard = this.deck.popDiscard();
        if (topCard) target.hand.push(topCard);
        target.hand.push(...this.deck.draw(1));
        this.addLog(`♻️ ${target.name} (Pedro Ramirez) si vzal vrchní kartu z odhazovacího balíčku.`);
      } else {
        target.hand.push(...this.deck.draw(2));
        this.addLog(`🃏 ${target.name} (Pedro Ramirez) si lízl 2 karty z dobíracího balíčku.`);
      }
      this.pendingAction = null;
      this.phase = GAME_PHASES.PLAY;
      return { success: true };
    }

    // --- JESSE JONES ---
    if (this.pendingAction.type === 'JESSE_JONES') {
      if (action === 'steal') {
        const victim = this.players.find(p => p.id === cardId);
        if (!victim || victim.isDead || victim.hand.length === 0) {
          return { error: 'Vybraný hráč nemá žádné karty.' };
        }
        const randIdx = Math.floor(Math.random() * victim.hand.length);
        const stolenCard = victim.hand.splice(randIdx, 1)[0];
        target.hand.push(stolenCard);
        target.hand.push(...this.deck.draw(1));
        this.addLog(`🕵️ ${target.name} (Jesse Jones) si vzal 1 kartu z ruky hráče ${victim.name} a 1 z balíčku.`);
        this.checkSuzyLafayette(victim);
      } else {
        target.hand.push(...this.deck.draw(2));
        this.addLog(`🃏 ${target.name} (Jesse Jones) si lízl 2 karty z balíčku.`);
      }
      this.pendingAction = null;
      this.phase = GAME_PHASES.PLAY;
      return { success: true };
    }

    // --- WAITING FOR MISSED (Bang! / Slab the Killer) ---
    if (this.pendingAction.type === 'WAITING_FOR_MISSED') {
      if (action === 'pass') {
        const sourceId = this.pendingAction.sourceId;
        this.pendingAction = null;
        this.addLog(`💥 ${target.name} přijal zásah (-1 život).`);
        this.damagePlayer(playerId, 1, sourceId);
        return { success: true };
      } else if (action === 'play') {
        const cardIndex = target.hand.findIndex(c => c.id === cardId);
        if (cardIndex === -1) return { error: 'Tuto kartu nemáš.' };
        const card = target.hand[cardIndex];

        const isCalamity = target.character?.name === 'Calamity Janet';
        if (card.name === 'Vedle!' || (isCalamity && card.name === 'Bang!')) {
          target.hand.splice(cardIndex, 1);
          this.deck.discard(card);
          this.pendingAction.missedPlayed = (this.pendingAction.missedPlayed || 0) + 1;
          const needed = this.pendingAction.missedNeeded || 1;
          this.addLog(`💨 ${target.name} zahrál ${card.name} (${this.pendingAction.missedPlayed}/${needed}).`);
          this.checkSuzyLafayette(target);

          if (this.pendingAction.missedPlayed >= needed) {
            this.pendingAction = null;
          } else {
            const remaining = needed - this.pendingAction.missedPlayed;
            this.pendingAction.message = `Slab the Killer! Potřebuješ ještě ${remaining}× Vedle! nebo přijmi zranění.`;
          }
          return { success: true };
        } else {
          return { error: 'To není karta Vedle!.' };
        }
      }
    }

    // --- INDIANS / GATLING ---
    if (this.pendingAction.type === 'INDIANS_ATTACK' || this.pendingAction.type === 'GATLING_ATTACK') {
      if (action === 'pass') {
        this.addLog(`💥 ${target.name} přijal zranění z ${this.pendingAction.cardName} (-1 život).`);
        this.damagePlayer(playerId, 1, this.pendingAction.sourceId);
      } else if (action === 'play') {
        const cardIndex = target.hand.findIndex(c => c.id === cardId);
        if (cardIndex === -1) return { error: 'Tuto kartu nemáš.' };
        const card = target.hand[cardIndex];

        const isCalamity = target.character?.name === 'Calamity Janet';
        const isIndians = this.pendingAction.type === 'INDIANS_ATTACK';
        const reqCard = isIndians ? 'Bang!' : 'Vedle!';

        if (card.name === reqCard || (isCalamity && (card.name === 'Bang!' || card.name === 'Vedle!'))) {
          target.hand.splice(cardIndex, 1);
          this.deck.discard(card);
          this.addLog(`🛡️ ${target.name} se ubránil proti ${this.pendingAction.cardName} kartou ${card.name}.`);
          this.checkSuzyLafayette(target);
        } else {
          return { error: `Musíš zahodit kartu ${reqCard}!` };
        }
      }
      this.advanceQueueTarget();
      return { success: true };
    }

    // --- DUEL ---
    if (this.pendingAction.type === 'DUEL') {
      if (action === 'pass') {
        const winnerId =
          playerId === this.pendingAction.sourceId
            ? this.pendingAction.duelOpponentId
            : this.pendingAction.sourceId;
        this.pendingAction = null;
        this.addLog(`💥 ${target.name} prohrál Duel (-1 život).`);
        this.damagePlayer(playerId, 1, winnerId);
        return { success: true };
      } else if (action === 'play') {
        const cardIndex = target.hand.findIndex(c => c.id === cardId);
        if (cardIndex === -1) return { error: 'Tuto kartu nemáš.' };
        const card = target.hand[cardIndex];

        const isCalamity = target.character?.name === 'Calamity Janet';
        if (card.name === 'Bang!' || (isCalamity && card.name === 'Vedle!')) {
          target.hand.splice(cardIndex, 1);
          this.deck.discard(card);
          this.addLog(`🔫 ${target.name} vrátil úder v Duelu kartou ${card.name}!`);
          this.checkSuzyLafayette(target);

          const nextTurnId =
            playerId === this.pendingAction.sourceId
              ? this.pendingAction.duelOpponentId
              : this.pendingAction.sourceId;
          this.pendingAction.currentTurnId = nextTurnId;
          this.pendingAction.targetId = nextTurnId;
          this.checkAutoResolveDuel();
          return { success: true };
        } else {
          return { error: 'V Duelu musíš odhodit Bang!' };
        }
      }
    }

    // --- CHOOSE CARD (Panika! / Cat Balou) ---
    if (this.pendingAction.type === 'CHOOSE_CARD') {
      if (playerId !== this.pendingAction.sourceId) return { error: 'Nejsi na řadě s výběrem.' };

      const victim = this.players.find(p => p.id === this.pendingAction.targetId);
      const isPanika = this.pendingAction.cardName === 'Panika!';
      const attacker = this.players.find(p => p.id === playerId);

      if (action === 'chooseHand') {
        if (victim.hand.length === 0) return { error: 'Hráč nemá karty v ruce.' };
        const randomIdx = Math.floor(Math.random() * victim.hand.length);
        const stolenCard = victim.hand.splice(randomIdx, 1)[0];

        if (isPanika) {
          attacker.hand.push(stolenCard);
          this.addLog(`🖐️ ${attacker.name} vzal náhodnou kartu z ruky hráče ${victim.name}.`);
        } else {
          this.deck.discard(stolenCard);
          this.addLog(`🗑️ ${attacker.name} zahodil kartu (${stolenCard.name}) z ruky hráče ${victim.name}.`);
        }
        this.checkSuzyLafayette(victim);
      } else if (action === 'chooseEquipment') {
        let foundKey = null;
        for (const [key, c] of Object.entries(victim.equipment)) {
          if (c && c.id === cardId) {
            foundKey = key;
            break;
          }
        }
        if (!foundKey) return { error: 'Tuto kartu hráč nemá vyloženou.' };

        const stolenCard = victim.equipment[foundKey];
        victim.equipment[foundKey] =
          foundKey === 'mustang' || foundKey === 'appaloosa' || foundKey === 'barrel'
            ? false
            : null;

        if (isPanika) {
          attacker.hand.push(stolenCard);
          this.addLog(`🖐️ ${attacker.name} vzal hráči ${victim.name} vyloženou kartu ${stolenCard.name}.`);
        } else {
          this.deck.discard(stolenCard);
          this.addLog(`🗑️ ${attacker.name} zahodil hráči ${victim.name} vyloženou kartu ${stolenCard.name}.`);
        }
      }
      this.pendingAction = null;
      return { success: true };
    }

    // --- GENERAL STORE (Hokynářství) ---
    if (this.pendingAction.type === 'GENERAL_STORE') {
      if (playerId !== this.pendingAction.targetId) return { error: 'Nejsi na řadě s výběrem v Hokynářství.' };

      if (action === 'play') {
        const pickedCardIndex = this.pendingAction.cards.findIndex(c => c.id === cardId);
        if (pickedCardIndex === -1) return { error: 'Tato karta není v nabídce.' };

        const pickedCard = this.pendingAction.cards.splice(pickedCardIndex, 1)[0];
        target.hand.push(pickedCard);
        this.addLog(`🏪 ${target.name} si z Hokynářství vzal ${pickedCard.name}.`);

        this.pendingAction.currentTargetIndex++;
        if (
          this.pendingAction.currentTargetIndex >= this.pendingAction.targets.length ||
          this.pendingAction.cards.length === 0
        ) {
          this.pendingAction = null;
        } else {
          this.pendingAction.targetId = this.pendingAction.targets[this.pendingAction.currentTargetIndex];
        }
        return { success: true };
      }
    }

    return { error: 'Neplatná akce.' };
  }

  advanceQueueTarget() {
    if (!this.pendingAction || !this.pendingAction.targets) return;
    if (this.status === 'FINISHED') {
      this.pendingAction = null;
      return;
    }

    this.pendingAction.currentTargetIndex++;
    if (this.pendingAction.currentTargetIndex >= this.pendingAction.targets.length) {
      this.pendingAction = null;
    } else {
      this.pendingAction.targetId = this.pendingAction.targets[this.pendingAction.currentTargetIndex];
      this.checkAutoResolveCurrentTarget();
    }
  }

  checkAutoResolveCurrentTarget() {
    if (!this.pendingAction) return;
    const target = this.players.find(p => p.id === this.pendingAction.targetId);
    if (!target || target.isDead) {
      this.advanceQueueTarget();
      return;
    }

    // Pro Kulomet zkontrolujeme Barel / Jourdonnaise
    if (this.pendingAction.type === 'GATLING_ATTACK') {
      const barrelChecks =
        (target.equipment.barrel ? 1 : 0) +
        (target.character?.name === 'Jourdonnais' ? 1 : 0);
      this.resolveBarrelChecksForGatling(target, barrelChecks);
      return;
    }

    // Indiáni!
    const isCalamity = target.character?.name === 'Calamity Janet';
    const hasDef = target.hand.some(
      c => c.name === 'Bang!' || (isCalamity && c.name === 'Vedle!')
    );

    if (!hasDef) {
      this.addLog(`💥 ${target.name} nemá Bang! proti Indiánům a ztrácí 1 život.`);
      this.damagePlayer(target.id, 1, this.pendingAction.sourceId);
      this.advanceQueueTarget();
    }
  }

  checkAutoResolveDuel() {
    if (!this.pendingAction || this.pendingAction.type !== 'DUEL') return;
    const activeId = this.pendingAction.currentTurnId;
    this.pendingAction.targetId = activeId;

    const target = this.players.find(p => p.id === activeId);
    if (!target || target.isDead) {
      this.pendingAction = null;
      return;
    }

    const isCalamity = target.character?.name === 'Calamity Janet';
    const hasBang = target.hand.some(
      c => c.name === 'Bang!' || (isCalamity && c.name === 'Vedle!')
    );

    if (!hasBang) {
      const winnerId =
        activeId === this.pendingAction.sourceId
          ? this.pendingAction.duelOpponentId
          : this.pendingAction.sourceId;
      this.pendingAction = null;
      this.addLog(`💥 ${target.name} nemá Bang! v Duelu a ztrácí 1 život.`);
      this.damagePlayer(activeId, 1, winnerId);
    }
  }

  endTurn(playerId, forced = false) {
    if (this.status !== 'PLAYING') return;
    const currentPlayer = this.players[this.turnIndex];
    if (currentPlayer.id !== playerId) return;
    if (this.pendingAction) return { error: 'Nejprve vyřeš čekající akci.' };

    if (!forced && currentPlayer.hand.length > currentPlayer.health) {
      this.phase = GAME_PHASES.DISCARD;
      this.addLog(`🗑️ ${currentPlayer.name} musí odhodit karty do limitu svých životů (${currentPlayer.health}).`);
      return { success: true, message: 'Fáze odhazování' };
    }

    this.passTurnToNext();
    return { success: true };
  }

  passTurnToNext() {
    if (this.status !== 'PLAYING') return;
    this.turnIndex = this.getNextLivingPlayerIndex(this.turnIndex);
    this.startTurn();
  }
}

module.exports = Game;
