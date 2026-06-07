export interface MatchItem {
  index: number;
  match: string;
  groups: CaptureGroup[];
  length: number;
  start: number;
  end: number;
}

export interface CaptureGroup {
  index: number;
  name?: string;
  value: string;
  start: number;
  end: number;
}

export interface MatchResult {
  success: boolean;
  matches: MatchItem[];
  error?: string;
  matchCount: number;
}

export interface ReplaceResult {
  success: boolean;
  result: string;
  error?: string;
  replaceCount: number;
}

export interface RiskResult {
  hasRisk: boolean;
  details: string[];
}
