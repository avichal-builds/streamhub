export type SceneKind = 'train' | 'sea' | 'lamp' | 'paper' | 'truck' | 'orbit' | 'kites' | 'forest';

/** Sky from top to horizon, then foreground ink and light colour. */
export interface ScenePalette {
  sky: [string, string, string];
  ink: string;
  glow: string;
}

export interface SceneArt {
  scene: SceneKind;
  palette: ScenePalette;
}
