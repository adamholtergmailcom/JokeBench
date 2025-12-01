
import React, { useState, useCallback, useEffect } from 'react';
import { Landing } from './components/Landing';
import { BenchmarkRunner } from './components/BenchmarkRunner';
import { JokeLibrary } from './components/JokeLibrary';
import { SettingsModal } from './components/SettingsModal';
import { ReportDashboard } from './components/ReportDashboard';
import { GlobalLeaderboard } from './components/GlobalLeaderboard';
import { Tab, Joke, RunResult, Rating, BenchmarkConfig } from './types';
import { parseJokesToArray, findMatchingJokeId } from './services/geminiService';
import { generateJokeCompletion } from './services/openRouterService';
import { DEFAULT_MODELS, PROMPT_VARIANTS } from './constants';

const generateId = () => Math.random().toString(36).substr(2, 9);

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('landing');
  const [jokes, setJokes] = useState<Joke[]>([]);
  const [runs, setRuns] = useState<RunResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [openRouterKey, setOpenRouterKey] = useState('');
  
  const [config, setConfig] = useState<BenchmarkConfig>({
    models: DEFAULT_MODELS,
    temperature: 0.9,
    randomizeConfig: false,
    iterationsPerModel: 2,
    jokesPerQuery: 20,
    promptType: 'Standard'
  });

  // Load Key from LocalStorage on mount
  useEffect(() => {
    const storedKey = localStorage.getItem('JOKE_BENCH_OPENROUTER_KEY');
    if (storedKey) setOpenRouterKey(storedKey);
  }, []);

  const handleRateJoke = (id: string, rating: Rating) => {
    setJokes(prev => prev.map(j => j.id === id ? { ...j, rating } : j));
  };

  const handleToggleDark = (id: string, isDark: boolean) => {
    setJokes(prev => prev.map(j => j.id === id ? { ...j, isDark } : j));
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(jokes, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `jokebench_data_${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const importedJokes = JSON.parse(e.target?.result as string);
            // Basic validation
            if (Array.isArray(importedJokes) && importedJokes.length > 0 && importedJokes[0].id) {
                setJokes(importedJokes);
                alert(`Imported ${importedJokes.length} jokes successfully.`);
                setActiveTab('library');
            } else {
                alert("Invalid JSON format.");
            }
        } catch (err) {
            alert("Failed to parse JSON file.");
        }
    };
    reader.readAsText(file);
  };

  const handleSaveConfig = (newConfig: BenchmarkConfig, newKey: string) => {
    setConfig(newConfig);
    setOpenRouterKey(newKey);
    localStorage.setItem('JOKE_BENCH_OPENROUTER_KEY', newKey);
    setIsSettingsOpen(false);
  };

  const startBenchmark = useCallback(async () => {
    if (isRunning) return;
    
    if (!openRouterKey) {
        alert("Please configure your OpenRouter API Key in settings first.");
        setIsSettingsOpen(true);
        return;
    }

    setIsRunning(true);
    setActiveTab('benchmark');
    
    // Reset previous runs
    setRuns([]);
    
    // 1. Create Run Objects (Pending State)
    const newRuns: RunResult[] = [];
    config.models.forEach(modelId => {
        for (let i = 0; i < config.iterationsPerModel; i++) {
            newRuns.push({
                runId: generateId(),
                modelId,
                temperature: config.randomizeConfig ? Math.random() * 2 : config.temperature,
                timestamp: Date.now(),
                status: 'pending',
                rawOutput: '',
                parsedJokes: []
            });
        }
    });
    setRuns(newRuns);

    // 2. Parallel Generation Phase
    const generationPromises = newRuns.map(async (run) => {
        setRuns(prev => prev.map(r => r.runId === run.runId ? { ...r, status: 'generating' } : r));
        
        try {
            const promptTemplate = PROMPT_VARIANTS[config.promptType];
            const finalPrompt = promptTemplate.replace('{N}', config.jokesPerQuery.toString());

            // Pass key here
            const rawText = await generateJokeCompletion(openRouterKey, run.modelId, finalPrompt, run.temperature);
            
            setRuns(prev => prev.map(r => r.runId === run.runId ? { ...r, status: 'parsing', rawOutput: rawText } : r));
            
            // 3. Parse Phase (Stateless)
            const parsed = await parseJokesToArray(rawText);
            
            setRuns(prev => prev.map(r => r.runId === run.runId ? { ...r, status: 'deduplicating', parsedJokes: parsed } : r));
            
            return { runId: run.runId, parsedJokes: parsed, error: null };
        } catch (err: any) {
            setRuns(prev => prev.map(r => r.runId === run.runId ? { ...r, status: 'error', errorMessage: err.message } : r));
            return { runId: run.runId, parsedJokes: [], error: err };
        }
    });

    const results = await Promise.all(generationPromises);

    // 4. Sequential Deduplication Phase
    let currentJokesState = [...jokes];

    for (const res of results) {
        if (res.error || res.parsedJokes.length === 0) continue;

        const runDef = newRuns.find(r => r.runId === res.runId);
        if (!runDef) continue;

        for (const newJokeText of res.parsedJokes) {
            const summariesForCheck = currentJokesState.map(j => ({ id: j.id, content: j.canonicalContent }));
            const matchId = await findMatchingJokeId(newJokeText, summariesForCheck);

            if (matchId) {
                currentJokesState = currentJokesState.map(j => {
                    if (j.id === matchId) {
                        return {
                            ...j,
                            frequency: j.frequency + 1,
                            sources: [...j.sources, { modelId: runDef.modelId, runId: runDef.runId }],
                            variations: j.canonicalContent !== newJokeText ? [...j.variations, newJokeText] : j.variations
                        };
                    }
                    return j;
                });
            } else {
                currentJokesState.push({
                    id: generateId(),
                    canonicalContent: newJokeText,
                    variations: [],
                    frequency: 1,
                    sources: [{ modelId: runDef.modelId, runId: runDef.runId }],
                    rating: Rating.Unrated,
                    isDark: false,
                    firstSeenAt: Date.now()
                });
            }
        }

        setRuns(prev => prev.map(r => r.runId === res.runId ? { ...r, status: 'completed' } : r));
        setJokes(currentJokesState);
    }

    setIsRunning(false);
  }, [config, isRunning, jokes, openRouterKey]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white border-b-2 border-black p-4 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setActiveTab('landing')}>
          <div className="w-8 h-8 bg-black"></div>
          <span className="font-mono font-bold text-xl tracking-tighter">JOKE_BENCH</span>
        </div>
        
        <nav className="flex gap-4">
            <button 
                onClick={() => setActiveTab('landing')}
                className={`font-mono text-sm font-bold hover:underline ${activeTab === 'landing' ? 'underline decoration-2' : 'opacity-50'}`}
            >
                Start
            </button>
            <button 
                onClick={() => setActiveTab('benchmark')}
                className={`font-mono text-sm font-bold hover:underline ${activeTab === 'benchmark' ? 'underline decoration-2' : 'opacity-50'}`}
            >
                Run
            </button>
            <button 
                onClick={() => setActiveTab('library')}
                className={`font-mono text-sm font-bold hover:underline ${activeTab === 'library' ? 'underline decoration-2' : 'opacity-50'}`}
            >
                Results ({jokes.length})
            </button>
             <button 
                onClick={() => setActiveTab('report')}
                className={`font-mono text-sm font-bold hover:underline ${activeTab === 'report' ? 'underline decoration-2' : 'opacity-50'}`}
            >
                Report
            </button>
             <button 
                onClick={() => setActiveTab('global')}
                className={`font-mono text-sm font-bold hover:underline text-purple-600 ${activeTab === 'global' ? 'underline decoration-2' : 'opacity-50'}`}
            >
                Global
            </button>
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 max-w-full w-full">
        {activeTab === 'landing' && (
            <Landing 
                onStart={startBenchmark} 
                config={config}
                onOpenSettings={() => setIsSettingsOpen(true)}
            />
        )}
        
        {activeTab === 'benchmark' && (
            <BenchmarkRunner 
                isRunning={isRunning}
                config={config}
                runs={runs}
                onStart={startBenchmark}
                onViewResults={() => setActiveTab('library')}
            />
        )}

        {activeTab === 'library' && (
            <JokeLibrary 
                jokes={jokes}
                totalRuns={runs.length}
                onRateJoke={handleRateJoke}
                onToggleDark={handleToggleDark}
                onExport={handleExport}
                onImport={handleImport}
                onViewReport={() => setActiveTab('report')}
            />
        )}

        {activeTab === 'report' && (
            <ReportDashboard jokes={jokes} />
        )}

        {activeTab === 'global' && (
            <GlobalLeaderboard />
        )}
      </main>
      
      {/* Settings Modal */}
      <SettingsModal 
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        config={config}
        apiKey={openRouterKey}
        onSave={handleSaveConfig}
      />
      
      {/* Footer */}
      <footer className="bg-black text-white p-2 text-center text-xs font-mono">
          POWERED BY OPENROUTER & GEMINI // NEO-BRUTALIST INTERFACE SYSTEM v2.1
      </footer>
    </div>
  );
};

export default App;
