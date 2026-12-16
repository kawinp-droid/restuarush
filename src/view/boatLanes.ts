export type Lane = 'near' | 'far';

/** How each lane of the canal is drawn: far boats are smaller, higher on the water and behind the near
 *  ones. The lanes are only a picture: every boat keeps the same speed and gap (core/branch/gimmicks). */
export const LANES: Record<Lane, { scale: number; lift: number; depth: number }> = {
  near: { scale: 1, lift: 0, depth: 7 },
  far: { scale: 0.65, lift: 36, depth: 4 },
};

/** Boats take the near and the far lane in turn as they arrive, and keep theirs. */
export class BoatLanes {
  private lanes = new Map<number, Lane>();

  /** `farOnly`: a boss is moored in the near lane, so everyone else passes behind him. */
  constructor(private farOnly = false) {}

  of(boat: number): Lane {
    let lane = this.lanes.get(boat);
    if (!lane) {
      lane = this.farOnly || this.lanes.size % 2 ? 'far' : 'near';
      this.lanes.set(boat, lane);
    }
    return lane;
  }
}
