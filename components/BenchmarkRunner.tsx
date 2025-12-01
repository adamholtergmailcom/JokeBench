import React, { useEffect, useRef } from 'react';
import { NeoCard } from './ui/NeoCard';
import { NeoButton } from './ui/NeoButton';
import { RunResult, BenchmarkConfig } from '../types';

interface BenchmarkRunnerProps {
  isRunning: boolean;
  config: BenchmarkConfig;
  runs: RunResult[];
  onStart: () => void;
  onViewResults: () => void;
}

export const BenchmarkRunner: React.FC<BenchmarkRunnerProps> = ({
  isRunning,
  config,
  runs,
  onStart,
  onViewResults
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [runs]);

  const totalRuns = config.models.length * config.iterationsPerModel;
  const completedCount = runs.filter(r => r.status === 'completed').length;
  const errorCount = runs.filter(r => r.status === 'error').length;
  const progress = totalRuns > 0 ? (completedCount / totalRuns) * 100 : 0;

  return (
    <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 h-[calc(100vh-140px)]">
      
      {/* Control Panel */}
      <div className="col-span-1 flex flex-col gap-6">
        <NeoCard title="Control Deck" className="h-full flex flex-col justify-between">
          <div>
            <div className="mb-6">
              <label className="block font-mono font-bold mb-2">TARGET MODELS</label>
              <div className="border-2 border-black p-3 bg-gray-100 font-mono text-xs max-h-32 overflow-y-auto">
                {config.models.map(m => (
                    <div key={m} className="truncate border-b border-gray-300 last:border-0 py-1">{m}</div>
                ))}
              </div>
            </div>

            <div className="mb-6">
              <label className="block font-mono font-bold mb-2">STATUS</label>
              <div className="flex items-center gap-2 mb-2">
                 <div className={`w-4 h-4 border-2 border-black ${isRunning ? 'bg-green-400 animate-pulse' : 'bg-gray-300'}`}></div>
                 <span className="font-bold">{isRunning ? 'BENCHMARK RUNNING' : 'IDLE'}</span>
              </div>
              <div className="text-xs font-mono">
                  Pending: {runs.filter(r => r.status === 'pending').length} | 
                  Gen: {runs.filter(r => r.status === 'generating').length} | 
                  Judge: {runs.filter(r => r.status === 'deduplicating' || r.status === 'parsing').length}
              </div>
            </div>
            
            <div className="mb-6">
                <label className="block font-mono font-bold mb-2">GLOBAL PROGRESS</label>
                <div className="w-full border-2 border-black h-8 relative bg-white">
                    <div 
                        className="bg-black h-full transition-all duration-500"
                        style={{ width: `${progress}%` }}
                    ></div>
                    <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white mix-blend-difference z-10">
                        {Math.round(progress)}% ({completedCount}/{totalRuns})
                    </span>
                    {errorCount > 0 && (
                        <div className="absolute top-0 right-0 h-full bg-red-500 w-2" title={`${errorCount} errors`}></div>
                    )}
                </div>
            </div>
          </div>

          <div className="space-y-4">
            {!isRunning && runs.length === 0 && (
                <NeoButton onClick={onStart} className="w-full">
                INITIATE SEQUENCE
                </NeoButton>
            )}
             {!isRunning && runs.length > 0 && (
                 <div className="text-center font-mono font-bold bg-green-100 border-2 border-black p-2">
                     BENCHMARK COMPLETE
                 </div>
             )}
            <NeoButton onClick={onViewResults} variant="secondary" className="w-full" disabled={runs.length === 0 && !isRunning}>
              VIEW DATA LIBRARY
            </NeoButton>
          </div>
        </NeoCard>
      </div>

      {/* Console Output */}
      <div className="col-span-1 md:col-span-2 h-full flex flex-col">
        <NeoCard title="Live Terminal" className="flex-1 flex flex-col overflow-hidden bg-black text-green-400 !p-0 border-0">
          <div className="flex-1 overflow-y-auto font-mono text-xs space-y-2 p-4" ref={scrollRef}>
            {runs.length === 0 && (
                <div className="opacity-50">Waiting for command...</div>
            )}
            {runs.map((run) => (
                <div key={run.runId} className={`border-b border-green-900 pb-1 mb-1 ${run.status === 'error' ? 'text-red-400' : ''} ${run.status === 'pending' ? 'opacity-30' : ''}`}>
                    <div className="flex justify-between opacity-80 mb-0.5">
                        <span className="font-bold text-yellow-300">[{run.modelId}]</span>
                        <span>{run.status.toUpperCase()}</span>
                    </div>
                    <div className="pl-2 border-l border-green-800">
                        {run.status === 'generating' && <span className="animate-pulse">Generating jokes via OpenRouter...</span>}
                        {run.status === 'parsing' && "Parsing content..."}
                        {run.status === 'deduplicating' && <span className="text-blue-300">Judging & Deduplicating against DB...</span>}
                        {run.status === 'completed' && (
                            <span className="text-white">
                                &gt; +{run.parsedJokes.length} unique candidates processed.
                            </span>
                        )}
                        {run.status === 'error' && <span className="text-red-500">FAILED: {run.errorMessage}</span>}
                    </div>
                </div>
            ))}
          </div>
        </NeoCard>
      </div>
    </div>
  );
};