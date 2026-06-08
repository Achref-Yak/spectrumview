export type Mode = 'off' | 'deuteranopia' | 'protanopia' | 'tritanopia' | 'monochromacy';

export type CVDMode = Exclude<Mode, 'off' | 'monochromacy'>;

export const CVD_MODES: readonly CVDMode[] = ['deuteranopia', 'protanopia', 'tritanopia'] as const;

export const ALL_MODES: readonly Mode[] = ['off', 'deuteranopia', 'protanopia', 'tritanopia', 'monochromacy'] as const;

export interface Settings {
  mode: Mode;
  strength: number;
  preserveBranding: boolean;
  improveContrast: boolean;
  applyToImages: boolean;
  monochromacy: {
    grayscale: boolean;
    patterns: boolean;
    extremeContrast: boolean;
  };
}

export const DEFAULT_SETTINGS: Settings = {
  mode: 'off',
  strength: 80,
  preserveBranding: true,
  improveContrast: true,
  applyToImages: true,
  monochromacy: {
    grayscale: true,
    patterns: true,
    extremeContrast: false,
  },
};

export interface SiteProfile {
  enabled: boolean;
  overrides?: Partial<Settings>;
}

export interface Store {
  settings: Settings;
  sites: Record<string, SiteProfile>;
}

export const DEFAULT_STORE: Store = {
  settings: DEFAULT_SETTINGS,
  sites: {},
};
