/** Tracks which finger (pointer id) owns an interaction, so a second finger cannot hijack or end it. */
export interface PointerOwner {
  /** True if the pointer now owns it (it was free, or already owned by this pointer). */
  claim(id: number): boolean;
  owns(id: number): boolean;
  /** True if this pointer was the owner and has now let go. */
  release(id: number): boolean;
  clear(): void;
}

export function createPointerOwner(): PointerOwner {
  let owner: number | null = null;
  return {
    claim(id) {
      if (owner !== null && owner !== id) return false;
      owner = id;
      return true;
    },
    owns: (id) => owner === id,
    release(id) {
      if (owner === null || owner !== id) return false;
      owner = null;
      return true;
    },
    clear() { owner = null; },
  };
}
