const Player = require('./Player');
const Deck = require('./Deck');
const { ROLES, GAME_PHASES } = require('./constants');
const { CHARACTERS } = require('./characters');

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

    if (playersData.length >= 4 && playersData.length <= 7) {
      this.initializeGame(playersData);
    } else {
      throw new Error('Hra je určena pro 4 až 7 hráčů.');
    }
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
    const characters = this.shuffle([...CHARACTERS]); // Shuffle all characters
    this.characterOptions = {};

    for (let i = 0; i < playersData.length; i++) {
      const player = new Player(
        playersData[i].id,
        playersData[i].name,
        roles[i],
        null // Postavu zatím nepřiřadíme
      );
      this.players.push(player);
      
      // Každému přiřadíme 2 postavy na výběr
      this.characterOptions[player.id] = [characters.pop(), characters.pop()];

      if (player.role === ROLES.SHERIFF) {
        this.turnIndex = i;
      }
    }

    this.status = 'CHARACTER_SELECTION';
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
    
    // Zkontrolujeme, jestli už všichni mají vybráno
    const allSelected = this.players.every(p => p.character !== null);
    if (allSelected) {
      this.status = 'PLAYING';
      // Rozdáme karty podle životů
      for (const p of this.players) {
        p.hand = this.deck.draw(p.health);
      }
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

    if (attacker.equipment.appaloosa || attacker.character.name === 'Rose Doolan') {
      distance = Math.max(1, distance - 1);
    }

    if (target.equipment.mustang || target.character.name === 'Paul Regret') {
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

  checkWinCondition() {
    const living = this.getLivingPlayers();
    const sheriffAlive = living.some(p => p.role === ROLES.SHERIFF);
    const outlawsAlive = living.some(p => p.role === ROLES.OUTLAW);
    const renegadesAlive = living.some(p => p.role === ROLES.RENEGADE);

    if (!sheriffAlive) {
      if (!outlawsAlive && renegadesAlive && living.length === 1) {
        this.status = 'FINISHED';
        this.winners = [ROLES.RENEGADE];
      } else {
        this.status = 'FINISHED';
        this.winners = [ROLES.OUTLAW];
      }
    } else if (!outlawsAlive && !renegadesAlive) {
      this.status = 'FINISHED';
      this.winners = [ROLES.SHERIFF, ROLES.DEPUTY];
    }
  }

  drawCheck() {
    const drawn = this.deck.draw(1)[0];
    this.deck.discard(drawn);
    // V budoucnu můžeme přidat emitování události o sejmutí (kdo sejmul a jakou kartu)
    return drawn;
  }

  getNextLivingPlayerIndex(currentIndex) {
    let nextIndex = (currentIndex + 1) % this.players.length;
    while (this.players[nextIndex].isDead) {
      nextIndex = (nextIndex + 1) % this.players.length;
    }
    return nextIndex;
  }

  startTurn() {
    const currentPlayer = this.players[this.turnIndex];
    this.bangsPlayedThisTurn = 0;
    this.phase = GAME_PHASES.DRAW;
    
    // 1. Dynamit
    if (currentPlayer.equipment.dynamite) {
      const drawn = this.drawCheck();
      const dyn = currentPlayer.equipment.dynamite;
      currentPlayer.equipment.dynamite = null;

      if (drawn.suit === 'Piky' && drawn.value >= 2 && drawn.value <= 9) {
        this.deck.discard(dyn);
        this.damagePlayer(currentPlayer.id, 3, null);
        if (currentPlayer.isDead) {
          this.endTurn(currentPlayer.id, true);
          return;
        }
      } else {
        const nextPlayer = this.players[this.getNextLivingPlayerIndex(this.turnIndex)];
        nextPlayer.equipment.dynamite = dyn;
      }
    }

    // 2. Vězení
    if (currentPlayer.equipment.jail) {
      const drawn = this.drawCheck();
      const jailCard = currentPlayer.equipment.jail;
      currentPlayer.equipment.jail = null;
      this.deck.discard(jailCard);

      if (drawn.suit !== 'Srdce') {
        this.endTurn(currentPlayer.id, true);
        return;
      }
    }

    // 3. Lízání 2 karet
    const drawn = this.deck.draw(2);
    currentPlayer.hand.push(...drawn);
    this.phase = GAME_PHASES.PLAY;
  }

  damagePlayer(playerId, amount, sourceId = null) {
    const p = this.players.find(x => x.id === playerId);
    if (!p) return;
    
    p.health -= amount;
    
    if (p.health <= 0) {
      const beerIndex = p.hand.findIndex(c => c.name === 'Pivo');
      if (beerIndex > -1 && this.getLivingPlayers().length > 2) {
        const beer = p.hand.splice(beerIndex, 1)[0];
        this.deck.discard(beer);
        p.health = 1;
      } else {
        p.die();
        this.handleDeath(p, sourceId);
      }
    }
  }

  handleDeath(deadPlayer, killerId) {
    deadPlayer.hand.forEach(c => this.deck.discard(c));
    deadPlayer.hand = [];
    Object.values(deadPlayer.equipment).forEach(c => {
      if (c && typeof c === 'object') this.deck.discard(c);
    });
    deadPlayer.equipment = { weapon: null, mustang: false, appaloosa: false, barrel: false, jail: null, dynamite: null };

    const killer = this.players.find(x => x.id === killerId);
    if (killer) {
      if (deadPlayer.role === ROLES.OUTLAW) {
        const drawn = this.deck.draw(3);
        killer.hand.push(...drawn);
      } else if (deadPlayer.role === ROLES.DEPUTY && killer.role === ROLES.SHERIFF) {
        killer.hand.forEach(c => this.deck.discard(c));
        killer.hand = [];
        Object.values(killer.equipment).forEach(c => {
          if (c && typeof c === 'object') this.deck.discard(c);
        });
        killer.equipment = { weapon: null, mustang: false, appaloosa: false, barrel: false, jail: null, dynamite: null };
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
    } else if (outlaws.length === 0 && renegades.length === 0) {
      this.status = 'FINISHED';
      this.winners = 'ŠERIF A POMOCNÍCI';
    }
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
      
      // Auto end turn during discard phase if limit met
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
        if (target.role === ROLES.SHERIFF) return { error: 'Vězení nelze dát Šerifovi.' };
        if (target.equipment.jail) return { error: 'Cíl už ve vězení je.' };
        currentPlayer.hand.splice(cardIndex, 1);
        target.equipment.jail = card;
        return { success: true };
      } else {
        // Zamezení duplicitních karet před sebou (např. dva barely)
        const key = card.name.toLowerCase();
        if (currentPlayer.equipment[key] !== undefined && currentPlayer.equipment[key] !== false && currentPlayer.equipment[key] !== null) {
          return { error: 'Tuto kartu už máš vyloženou.' };
        }
      }
      currentPlayer.hand.splice(cardIndex, 1);
      currentPlayer.equip(card);
      return { success: true };
    }

    // Hnědá karta
    if (card.name === 'Bang!') {
      if (!currentPlayer.equipment.weapon || currentPlayer.equipment.weapon.name !== 'Volcanic') {
        if (this.bangsPlayedThisTurn >= 1) return { error: 'Za tah můžeš zahrát jen jeden Bang! (pokud nemáš Volcanic).' };
      }
      if (!targetId) return { error: 'Musíš vybrat cíl.' };
      if (!this.canTarget(playerId, targetId)) return { error: 'Na tohoto hráče nedostřelíš.' };

      currentPlayer.hand.splice(cardIndex, 1);
      this.deck.discard(card);
      this.bangsPlayedThisTurn++;

      const target = this.players.find(p => p.id === targetId);
      
      // Barell check
      let barellMiss = false;
      if (target.equipment.barrel || target.character.name === 'Jourdonnais') {
        const drawn = this.drawCheck();
        if (drawn.suit === 'Srdce') barellMiss = true;
      }

      if (barellMiss) {
        // Bang byl zrušen barelem
      } else {
        // Kontrola, zda má cíl vůbec nějakou možnost se bránit
        const isCalamity = target.character.name === 'Calamity Janet';
        const hasMissed = target.hand.some(c => c.name === 'Vedle!' || (isCalamity && c.name === 'Bang!'));
        
        if (!hasMissed) {
          // Nemá se jak bránit -> automatické zranění
          this.damagePlayer(target.id, 1, playerId);
        } else {
          // Má Vedle! -> Pending akce - čekáme na Vedle!
          this.pendingAction = {
            type: 'WAITING_FOR_MISSED',
            sourceId: playerId,
            targetId: targetId,
            cardName: 'Bang!',
            message: 'Byl jsi zasažen kartou Bang! Zahoď Vedle! nebo přijmi zranění.'
          };
        }
      }
    } else if (card.name === 'Pivo') {
      if (currentPlayer.health >= currentPlayer.maxHealth) return { error: 'Máš plný počet životů.' };
      if (this.getLivingPlayers().length === 2) return { error: 'Pivo neúčinkuje ve 2 hráčích.' };
      currentPlayer.hand.splice(cardIndex, 1);
      this.deck.discard(card);
      currentPlayer.heal(1);
    } else if (card.name === 'Dostavník') {
      currentPlayer.hand.splice(cardIndex, 1);
      this.deck.discard(card);
      currentPlayer.hand.push(...this.deck.draw(2));
    } else if (card.name === 'Wells Fargo') {
      currentPlayer.hand.splice(cardIndex, 1);
      this.deck.discard(card);
      currentPlayer.hand.push(...this.deck.draw(3));
    } else if (card.name === 'Saloon') {
      currentPlayer.hand.splice(cardIndex, 1);
      this.deck.discard(card);
      this.getLivingPlayers().forEach(p => {
        if (p.health < p.maxHealth) p.health++;
      });
    } else if (card.name === 'Indiáni!' || card.name === 'Kulomet') {
      currentPlayer.hand.splice(cardIndex, 1);
      this.deck.discard(card);
      
      const targets = this.getLivingPlayers().filter(p => p.id !== playerId).map(p => p.id);
      if (targets.length > 0) {
        this.pendingAction = {
          type: card.name === 'Indiáni!' ? 'INDIANS_ATTACK' : 'GATLING_ATTACK',
          sourceId: playerId,
          targets: targets,
          currentTargetIndex: 0,
          targetId: targets[0], // the first target
          cardName: card.name,
          message: card.name === 'Indiáni!' 
            ? 'Indiáni útočí! Zahoď kartu Bang!, nebo přijmi zranění.' 
            : 'Střílí na tebe Kulomet! Zahoď kartu Vedle!, nebo přijmi zranění.'
        };
        // Zkontrolovat, zda první cíl má kartu na obranu (Auto-resolve if not)
        this.checkAutoResolveCurrentTarget();
      }
    } else if (card.name === 'Duel') {
      if (!targetId) return { error: 'Musíš vybrat cíl pro Duel.' };
      currentPlayer.hand.splice(cardIndex, 1);
      this.deck.discard(card);
      
      this.pendingAction = {
        type: 'DUEL',
        sourceId: playerId,
        targetId: targetId, // Původní cíl duelu
        currentTurnId: targetId, // Začíná se bránit cíl
        cardName: 'Duel',
        message: 'Byl jsi vyzván na Duel! Zahoď Bang!, nebo přijmi zranění a Duel skončí.'
      };
      this.checkAutoResolveDuel();
    } else if (card.name === 'Cat Balou' || card.name === 'Panika!') {
      if (!targetId) return { error: `Vyber cíl pro ${card.name}.` };
      
      const target = this.players.find(p => p.id === targetId);
      if (!target) return { error: 'Cíl nenalezen.' };
      
      // Panika! check distance
      if (card.name === 'Panika!' && this.getDistance(playerId, targetId) > 1) {
        return { error: 'Na tohoto hráče nedosáhneš (vzdálenost pro Paniku! je 1).' };
      }

      if (target.hand.length === 0 && !Object.values(target.equipment).some(c => c && typeof c === 'object')) {
        return { error: 'Hráč nemá žádné karty, které bys mohl vzít nebo zahodit.' };
      }

      currentPlayer.hand.splice(cardIndex, 1);
      this.deck.discard(card);

      this.pendingAction = {
        type: 'CHOOSE_CARD',
        sourceId: playerId, // Attacker chooses
        targetId: targetId, // From this target
        cardName: card.name,
        message: `Zahrál jsi ${card.name}. Vyber, kterou kartu chceš hráči ${target.name} ${card.name === 'Panika!' ? 'vzít' : 'zahodit'}.`
      };
    } else if (card.name === 'Hokynářství') {
      currentPlayer.hand.splice(cardIndex, 1);
      this.deck.discard(card);
      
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
    }

    return { success: true };
  }

  react(playerId, action, cardId = null) {
    if (!this.pendingAction) return { error: 'Nic nečeká na reakci.' };
    const activeReactionId = this.pendingAction.type === 'CHOOSE_CARD' ? this.pendingAction.sourceId : this.pendingAction.targetId;
    if (activeReactionId !== playerId) return { error: 'Nejsi na řadě s reakcí.' };

    const target = this.players.find(p => p.id === playerId);

    if (this.pendingAction.type === 'WAITING_FOR_MISSED') {
      if (action === 'pass') {
        this.damagePlayer(playerId, 1, this.pendingAction.sourceId);
        this.pendingAction = null;
        return { success: true };
      } else if (action === 'play') {
        const cardIndex = target.hand.findIndex(c => c.id === cardId);
        if (cardIndex === -1) return { error: 'Tuto kartu nemáš.' };
        const card = target.hand[cardIndex];
        
        const isCalamity = target.character.name === 'Calamity Janet';
        if (card.name === 'Vedle!' || (isCalamity && card.name === 'Bang!')) {
          target.hand.splice(cardIndex, 1);
          this.deck.discard(card);
          this.pendingAction = null;
          return { success: true };
        } else {
          return { error: 'To není karta Vedle!.' };
        }
      }
    } else if (this.pendingAction.type === 'INDIANS_ATTACK' || this.pendingAction.type === 'GATLING_ATTACK') {
      if (action === 'pass') {
        this.damagePlayer(playerId, 1, this.pendingAction.sourceId);
      } else if (action === 'play') {
        const cardIndex = target.hand.findIndex(c => c.id === cardId);
        if (cardIndex === -1) return { error: 'Tuto kartu nemáš.' };
        const card = target.hand[cardIndex];
        
        const isCalamity = target.character.name === 'Calamity Janet';
        const isIndians = this.pendingAction.type === 'INDIANS_ATTACK';
        const reqCard = isIndians ? 'Bang!' : 'Vedle!';
        
        if (card.name === reqCard || (isCalamity && (card.name === 'Bang!' || card.name === 'Vedle!'))) {
          target.hand.splice(cardIndex, 1);
          this.deck.discard(card);
        } else {
          return { error: `Musíš zahodit kartu ${reqCard}!` };
        }
      }
      this.advanceQueueTarget();
      return { success: true };
    } else if (this.pendingAction.type === 'DUEL') {
      if (action === 'pass') {
        // Hráč, který vzdal Duel, dostane zranění od toho druhého
        const winnerId = playerId === this.pendingAction.sourceId ? this.pendingAction.targetId : this.pendingAction.sourceId;
        this.damagePlayer(playerId, 1, winnerId);
        this.pendingAction = null;
        return { success: true };
      } else if (action === 'play') {
        const cardIndex = target.hand.findIndex(c => c.id === cardId);
        if (cardIndex === -1) return { error: 'Tuto kartu nemáš.' };
        const card = target.hand[cardIndex];
        
        const isCalamity = target.character.name === 'Calamity Janet';
        if (card.name === 'Bang!' || (isCalamity && card.name === 'Vedle!')) {
          target.hand.splice(cardIndex, 1);
          this.deck.discard(card);
          // Přepnutí tahu na druhého hráče v Duelu
          this.pendingAction.currentTurnId = playerId === this.pendingAction.sourceId ? this.pendingAction.targetId : this.pendingAction.sourceId;
          this.pendingAction.targetIdForReact = this.pendingAction.currentTurnId; // Helper for routing react correctly
          this.checkAutoResolveDuel();
          return { success: true };
        } else {
          return { error: 'V Duelu musíš odhodit Bang!' };
        }
      }
    } else if (this.pendingAction.type === 'CHOOSE_CARD') {
      if (playerId !== this.pendingAction.sourceId) return { error: 'Nejsi na řadě s výběrem.' };
      
      const target = this.players.find(p => p.id === this.pendingAction.targetId);
      const isPanika = this.pendingAction.cardName === 'Panika!';
      const attacker = this.players.find(p => p.id === playerId);

      if (action === 'chooseHand') {
        if (target.hand.length === 0) return { error: 'Hráč nemá karty v ruce.' };
        const randomIdx = Math.floor(Math.random() * target.hand.length);
        const stolenCard = target.hand.splice(randomIdx, 1)[0];
        
        if (isPanika) {
          attacker.hand.push(stolenCard);
        } else {
          this.deck.discard(stolenCard);
        }
      } else if (action === 'chooseEquipment') {
        let foundKey = null;
        for (const [key, c] of Object.entries(target.equipment)) {
          if (c && c.id === cardId) {
            foundKey = key;
            break;
          }
        }
        if (!foundKey) return { error: 'Tuto kartu hráč nemá vyloženou.' };
        
        const stolenCard = target.equipment[foundKey];
        target.equipment[foundKey] = (foundKey === 'mustang' || foundKey === 'appaloosa' || foundKey === 'barrel') ? false : null;
        
        if (isPanika) {
          attacker.hand.push(stolenCard);
        } else {
          this.deck.discard(stolenCard);
        }
      }
      this.pendingAction = null;
      return { success: true };
    } else if (this.pendingAction.type === 'GENERAL_STORE') {
      if (playerId !== this.pendingAction.targetId) return { error: 'Nejsi na řadě s výběrem v Hokynářství.' };
      
      if (action === 'play') {
        const pickedCardIndex = this.pendingAction.cards.findIndex(c => c.id === cardId);
        if (pickedCardIndex === -1) return { error: 'Tato karta není v nabídce.' };
        
        const pickedCard = this.pendingAction.cards.splice(pickedCardIndex, 1)[0];
        const target = this.players.find(p => p.id === playerId);
        target.hand.push(pickedCard);
        
        this.pendingAction.currentTargetIndex++;
        if (this.pendingAction.currentTargetIndex >= this.pendingAction.targets.length || this.pendingAction.cards.length === 0) {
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
    
    this.pendingAction.currentTargetIndex++;
    if (this.pendingAction.currentTargetIndex >= this.pendingAction.targets.length) {
      this.pendingAction = null; // Konec obcházení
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

    const isCalamity = target.character.name === 'Calamity Janet';
    const isIndians = this.pendingAction.type === 'INDIANS_ATTACK';
    const reqCard = isIndians ? 'Bang!' : 'Vedle!';
    
    const hasDef = target.hand.some(c => c.name === reqCard || (isCalamity && (c.name === 'Bang!' || c.name === 'Vedle!')));
    
    if (!hasDef) {
      this.damagePlayer(target.id, 1, this.pendingAction.sourceId);
      this.advanceQueueTarget();
    }
  }

  checkAutoResolveDuel() {
    if (!this.pendingAction || this.pendingAction.type !== 'DUEL') return;
    // targetIdForReact tells react() who should respond (set in play() logic above, initially targetId)
    const activeId = this.pendingAction.targetIdForReact || this.pendingAction.currentTurnId;
    this.pendingAction.targetId = activeId; // Pro frontend, aby věděl, kdo se brání
    
    const target = this.players.find(p => p.id === activeId);
    if (!target || target.isDead) {
      this.pendingAction = null;
      return;
    }
    
    const isCalamity = target.character.name === 'Calamity Janet';
    const hasBang = target.hand.some(c => c.name === 'Bang!' || (isCalamity && c.name === 'Vedle!'));
    
    if (!hasBang) {
      const winnerId = activeId === this.pendingAction.sourceId ? this.pendingAction.targetId : this.pendingAction.sourceId;
      this.damagePlayer(activeId, 1, winnerId);
      this.pendingAction = null;
    }
  }

  endTurn(playerId, forced = false) {
    if (this.status !== 'PLAYING') return;
    const currentPlayer = this.players[this.turnIndex];
    if (currentPlayer.id !== playerId) return;
    if (this.pendingAction) return { error: 'Nejprve vyřeš čekající akci.' };

    if (!forced && currentPlayer.hand.length > currentPlayer.health) {
      this.phase = GAME_PHASES.DISCARD;
      return { success: true, message: 'Fáze odhazování' };
    }

    this.passTurnToNext();
    return { success: true };
  }

  passTurnToNext() {
    this.turnIndex = this.getNextLivingPlayerIndex(this.turnIndex);
    this.startTurn();
  }
}

module.exports = Game;
