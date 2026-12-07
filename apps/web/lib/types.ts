export type SceneKind = 'train' | 'sea' | 'lamp' | 'paper' | 'truck' | 'orbit' | 'kites' | 'forest';

/** Sky from top to horizon, then foreground ink and light colour. */
export interface ScenePalette {
  sky: [string, string, string];
  ink: string;
  glow: string;
}

export interface Episode {
  name: string;
  minutes: number;
}

export interface Title {
  id: string;
  name: string;
  kind: 'Movie' | 'Series';
  year: number;
  genre: string;
  rating: string;
  length: string;
  line: string;
  about: string;
  scene: SceneKind;
  palette: ScenePalette;
  episodes?: Episode[];
}

export type CoverKind = 'rings' | 'bars' | 'waves' | 'tiles' | 'petals' | 'steps';

export interface Album {
  id: string;
  name: string;
  artist: string;
  mood: string;
  cover: CoverKind;
  /** Background, main shape, second shape. */
  colors: [string, string, string];
}

export interface Track {
  id: string;
  name: string;
  albumId: string;
  seconds: number;
}

export interface Video {
  id: string;
  name: string;
  channel: string;
  length: string;
  scene: SceneKind;
  palette: ScenePalette;
}
