/** viewBox in base-map units: [x, y, width, height] */
export type View = [number, number, number, number];

export interface TrailStage {
  key: string;
  km: number;
  climb: number;
  highest: number;
  /** SVG path in base-map units */
  d: string;
  /** [km from start, metres] */
  profile: [number, number][];
}

/** A package map drawn over ISTRIA_NORTH: one stage per active day, each with its own camera view. */
export interface TrailMap {
  views: Record<string, View>;
  kotli: { x: number; y: number };
  /** the van's real road route from Kotli to the start of the bike stage */
  van: { km: number; d: string; label: { x: number; y: number } };
  streams: string;
  waterfalls: { name: string; x: number; y: number }[];
  places: { name: string; x: number; y: number; anchor?: 'top' }[];
  stages: TrailStage[];
}
