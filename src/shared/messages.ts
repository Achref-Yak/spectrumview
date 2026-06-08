import type { Mode, Settings, SiteProfile } from '../core/types';

export type Message =
  | { kind: 'apply'; settings: Settings }
  | { kind: 'disable' }
  | { kind: 'get-status' }
  | { kind: 'status'; settings: Settings; mode: Mode; host: string; siteProfile?: SiteProfile }
  | { kind: 'open-inspector' }
  | { kind: 'inspector-sample'; pairs: InspectorPair[] }
  | { kind: 'inspector-request' }
  | { kind: 'set-site'; host: string; profile: SiteProfile | null }
  | { kind: 'list-sites' }
  | { kind: 'list-sites-result'; sites: Record<string, SiteProfile> }
  | { kind: 'detection-result'; result: DetectionResult };

export interface InspectorPair {
  selector: string;
  text: string;
  original: string;
  accessible: string;
  ratio: number;
  elementId?: string;
}

export interface DetectionResult {
  host: string;
  concerns: DetectionConcern[];
}

export interface DetectionConcern {
  type: 'low-contrast' | 'cvd-confusion' | 'chart-detected' | 'heatmap-detected';
  selector: string;
  description: string;
  affectedModes: Mode[];
}
