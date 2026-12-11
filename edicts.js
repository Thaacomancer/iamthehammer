function increase(stats, key, amount, cap = 3) {
  stats[key] = Math.min(cap, Number((stats[key] + amount).toFixed(2)));
}

export const edicts = {
  1: {
    cost: 15,
    description: 'ARMADURA TITÂNICA (+35% Vida | Rival +2 Prov/turno)',
    preferred: () => true,
    apply({ own, foe, addSupply }) {
      increase(own, 'hpMul', 0.35);
      addSupply(foe, 2);
    },
  },
  2: {
    cost: 15,
    description: 'FÚRIA FANÁTICA (+25% Vel/Dano | Rival +30% Vida)',
    preferred: ({ ranged, enemy, own }) => ranged >= 2 || enemy.hpMul > own.dmgMul,
    apply({ own, enemy }) {
      increase(own, 'spdMul', 0.25, 2.2);
      increase(own, 'dmgMul', 0.25);
      increase(enemy, 'hpMul', 0.30);
    },
  },
  3: {
    cost: 20,
    description: 'RECRUTAMENTO (+3 Prov | Rival +30% Dano)',
    preferred: ({ npcSup, maxSup }) => npcSup <= maxSup,
    apply({ who, enemy, addSupply }) {
      addSupply(who, 3);
      increase(enemy, 'dmgMul', 0.30);
    },
  },
  4: {
    cost: 25,
    description: 'IRA DIVINA (Relíquia +Dano | Queima 2x mais rápido)',
    preferred: ({ own, turn }) => !own.wrath && turn >= 2,
    apply({ own }) {
      own.wrath = true;
      own.burn = Math.min(0.02, Number((own.burn * 2).toFixed(5)));
    },
  },
};

export function chooseEdict(context) {
  return [4, 2, 3, 1].map(id => edicts[id]).find(edict =>
    edict.cost <= context.npcSouls && edict.preferred(context)
  );
}
