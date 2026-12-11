import { AS_DISHES, component, DISHES, type DishDef, type Station } from '../contest/menu';

/** The duo tournament's three rounds and the two roles that split the kitchen. */
export type DuoRound = 1 | 2 | 3;
export type Role = 'A' | 'B';
/** P1 created the room (the host); P2 joined it. */
export type Seat = 'p1' | 'p2';

/** Dishes per round, from the owner's design: two normal-contest rounds, then an All Star final. */
export const DUO_MENU: Record<DuoRound, readonly string[]> = {
  1: ['tuna_tartare', 'miso_salmon', 'miang_kham', 'matcha_pannacotta'],
  2: ['wine_steak', 'pumpkin_soup', 'lamb_massaman', 'creme_brulee', 'mango_sticky_rice'],
  3: ['beef_wellington', 'lobster_bisque', 'wagyu_garlic_rice', 'river_prawn_tamarind', 'chocolate_fondant'],
};

/** A runs the grill and the sauce pot; B runs veg, pastry and the plate (and serves). */
export const ROLE_STATIONS: Record<Role, readonly Station[]> = { A: ['protein', 'sauce'], B: ['veg', 'pastry', 'plate'] };

const ALL = new Map([...DISHES, ...AS_DISHES].map((d) => [d.id, d]));

export function duoDishes(round: DuoRound): DishDef[] {
  return DUO_MENU[round].map((id) => {
    const d = ALL.get(id);
    if (!d) throw new Error(`unknown dish ${id}`);
    return d;
  });
}

/** P1 is A in rounds 1 and 3, B in round 2; P2 always has the other role. */
export function roleOf(round: DuoRound, seat: Seat): Role {
  const p1: Role = round === 2 ? 'B' : 'A';
  return seat === 'p1' ? p1 : p1 === 'A' ? 'B' : 'A';
}

/** The parts of this round's dishes that `role` cooks (or, for B, garnishes). */
export function roleParts(round: DuoRound, role: Role): Set<string> {
  const mine = ROLE_STATIONS[role];
  return new Set(duoDishes(round).flatMap((d) => d.recipe).filter((c) => mine.includes(component(c).station)));
}
