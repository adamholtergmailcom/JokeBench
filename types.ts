
export enum Rating {
  Great = 'Great',
  Okay = 'Okay',
  Common = 'Common',
  Twisted = 'Common (Twisted)',
  Nonsense = 'Terrible Nonsense',
  Unrated = 'Unrated'
}

export type PromptType = 'Standard' | 'Dark' | 'Dad' | 'Absurdist' | 'Tech';

export interface Joke {
  id: string;
  canonicalContent: string;
  variations: string[];
  frequency: number;
  sources: { modelId: string; runId: string }[]; // Track which model/run produced it
  rating: Rating;
  isDark: boolean;
  firstSeenAt: number;
}

export interface RunResult {
  runId: string;
  modelId: string;
  temperature: number;
  rawOutput: string;
  parsedJokes: string[];
  timestamp: number;
  status: 'pending' | 'generating' | 'parsing' | 'deduplicating' | 'completed' | 'error';
  errorMessage?: string;
}

export type Tab = 'landing' | 'benchmark' | 'library' | 'report' | 'global';

export interface OpenRouterModel {
  id: string;
  name: string;
  description?: string;
  context_length?: number;
  pricing?: {
    prompt: string;
    completion: string;
  };
}

export interface BenchmarkConfig {
  models: string[];
  temperature: number;
  randomizeConfig: boolean;
  iterationsPerModel: number;
  jokesPerQuery: number;
  promptType: PromptType;
}

export interface AppState {
  jokes: Joke[];
  runs: RunResult[];
  isRunning: boolean;
  config: BenchmarkConfig;
}
