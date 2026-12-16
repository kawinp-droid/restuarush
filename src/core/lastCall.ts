export const LAST_CALL_SEC = 10;
export const BIG_NUMBER_SEC = 3;

/**
 * What the round's clock does as the whole seconds left go from `prev` to `sec` (-1 before the first
 * frame): tick through the last ten, speed the song up once as they begin, show the last three big.
 */
export function lastCall(prev: number, sec: number): { tick: boolean; hurry: boolean; big: boolean } {
  const on = prev !== -1 && sec !== prev && sec > 0;
  const tick = on && sec <= LAST_CALL_SEC;
  return { tick, hurry: tick && prev > LAST_CALL_SEC, big: on && sec <= BIG_NUMBER_SEC };
}
