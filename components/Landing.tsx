import React from 'react';
import { NeoCard } from './ui/NeoCard';
import { NeoButton } from './ui/NeoButton';
import { BenchmarkConfig } from '../types';

interface LandingProps {
  onStart: () => void;
  onOpenSettings: () => void;
  config: BenchmarkConfig;
}

export const Landing: React.FC<LandingProps> = ({ onStart, onOpenSettings, config }) => {
  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center space-y-4 mb-12">
        <h1 className="text-6xl font-black font-mono tracking-tighter uppercase leading-none">
          Joke<span className="text-transparent bg-clip-text bg-gradient-to-r from-gray-500 to-black stroke-black" style={{WebkitTextStroke: '2px black'}}>Bench</span>
        </h1>
        <p className="text-xl font-bold bg-black text-white inline-block px-4 py-1 rotate-[-2deg]">
          Is your AI actually funny?
        </p>
      </div>

      <NeoCard title="The Problem">
        <p className="text-lg leading-relaxed mb-4 text-black font-medium">
          Most LLMs aren't funny. They recycle the same 20 jokes, twist good jokes into nonsense, or hallucinate existential toaster crises.
        </p>
        <p className="text-lg leading-relaxed text-black font-medium">
          We need a standardized way to test creativity.
        </p>
      </NeoCard>

      <NeoCard title="Current Protocol Configuration">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm font-mono mb-4">
            <div className="p-3 bg-gray-100 border-l-4 border-black">
                <span className="block font-bold opacity-50 mb-1">TARGET MODELS ({config.models.length})</span>
                <ul className="list-disc list-inside">
                    {config.models.slice(0, 3).map(m => <li key={m} className="truncate">{m}</li>)}
                    {config.models.length > 3 && <li>...and {config.models.length - 3} more</li>}
                </ul>
            </div>
             <div className="p-3 bg-gray-100 border-l-4 border-black flex flex-col justify-center gap-2">
                <div>
                    <span className="font-bold opacity-50">ITERATIONS:</span> {config.iterationsPerModel}x per model
                </div>
                <div>
                    <span className="font-bold opacity-50">TEMP:</span> {config.randomizeConfig ? 'Randomized' : config.temperature}
                </div>
            </div>
        </div>
        <NeoButton variant="secondary" onClick={onOpenSettings} className="w-full text-sm py-2">
            ADJUST CONFIGURATION (MODELS & SETTINGS)
        </NeoButton>
      </NeoCard>

      <div className="flex justify-center pt-8">
        <NeoButton onClick={onStart} className="text-xl px-12 py-4 w-full md:w-auto">
          START BENCHMARK ({config.models.length * config.iterationsPerModel} RUNS) ->
        </NeoButton>
      </div>
    </div>
  );
};