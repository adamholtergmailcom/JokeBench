
import React, { useState, useRef } from 'react';
import { Joke, Rating } from '../types';
import { NeoCard } from './ui/NeoCard';
import { NeoButton } from './ui/NeoButton';
import { NeoRatingGroup } from './ui/NeoRatingGroup';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { publishResultsToBackend } from '../services/backendService';

interface JokeLibraryProps {
  jokes: Joke[];
  totalRuns: number;
  onRateJoke: (id: string, rating: Rating) => void;
  onToggleDark: (id: string, isDark: boolean) => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onViewReport: () => void;
}

export const JokeLibrary: React.FC<JokeLibraryProps> = ({ 
  jokes, 
  totalRuns, 
  onRateJoke, 
  onToggleDark,
  onExport, 
  onImport,
  onViewReport
}) => {
  const [filterRating, setFilterRating] = useState<Rating | 'All'>('All');
  const [filterModel, setFilterModel] = useState<string>('All');
  const [sort, setSort] = useState<'frequency' | 'newest'>('frequency');
  const [isPublishing, setIsPublishing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Extract unique models from jokes
  const allModels = Array.from(new Set(jokes.flatMap(j => j.sources.map(s => s.modelId))));

  const filteredJokes = jokes
    .filter(j => filterRating === 'All' ? true : j.rating === filterRating)
    .filter(j => filterModel === 'All' ? true : j.sources.some(s => s.modelId === filterModel))
    .sort((a, b) => {
      if (sort === 'frequency') return b.frequency - a.frequency;
      return b.firstSeenAt - a.firstSeenAt;
    });

  // Stats
  const totalUnique = jokes.length;
  const totalGenerated = jokes.reduce((acc, curr) => acc + curr.frequency, 0);
  const duplicationRate = totalGenerated > 0 ? ((totalGenerated - totalUnique) / totalGenerated * 100).toFixed(1) : 0;
  const ratedCount = jokes.filter(j => j.rating !== Rating.Unrated).length;

  // Chart Data: Frequency Distribution
  const frequencyDist = jokes.reduce((acc, joke) => {
      const freq = joke.frequency;
      acc[freq] = (acc[freq] || 0) + 1;
      return acc;
  }, {} as Record<number, number>);
  
  const chartData = Object.keys(frequencyDist).map(k => ({
      freq: `x${k}`,
      count: frequencyDist[parseInt(k)]
  }));

  const getRatingColor = (r: Rating, isDark: boolean) => {
      if (isDark) return 'bg-purple-50 border-purple-900';
      switch(r) {
          case Rating.Great: return 'bg-green-50 border-green-900';
          case Rating.Okay: return 'bg-blue-50 border-blue-900';
          case Rating.Common: return 'bg-yellow-50 border-yellow-900';
          case Rating.Twisted: return 'bg-orange-50 border-orange-900';
          case Rating.Nonsense: return 'bg-red-50 border-red-900';
          default: return 'bg-white';
      }
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImport(file);
    }
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePublish = async () => {
      if (ratedCount === 0) {
          alert("Please rate some jokes before publishing.");
          return;
      }
      if (confirm("This will anonymously submit your rated jokes to the global leaderboard. Continue?")) {
          setIsPublishing(true);
          await publishResultsToBackend(jokes);
          setIsPublishing(false);
          alert("Successfully published results!");
      }
  };

  return (
    <div className="space-y-8 pb-20">
      
      {/* Stats Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <NeoCard className="!bg-black !text-white flex flex-col justify-between">
          <div className="text-sm font-mono opacity-70">UNIQUE JOKES</div>
          <div className="text-4xl font-bold">{totalUnique}</div>
          <div className="text-xs font-mono text-green-400 mt-2">{ratedCount} RATED</div>
        </NeoCard>
        <NeoCard>
          <div className="text-sm font-mono opacity-70">TOTAL GENERATED</div>
          <div className="text-4xl font-bold">{totalGenerated}</div>
        </NeoCard>
        <NeoCard>
          <div className="text-sm font-mono opacity-70">DUPLICATION RATE</div>
          <div className="text-4xl font-bold">{duplicationRate}%</div>
        </NeoCard>
        <NeoCard className="p-2 flex flex-col">
            <div className="text-xs font-mono mb-1">REPETITION GRAPH</div>
            <div className="flex-1 min-h-[60px]">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                        <XAxis dataKey="freq" hide />
                        <Tooltip cursor={{fill: 'transparent'}} contentStyle={{ border: '2px solid black', fontFamily: 'monospace' }} />
                        <Bar dataKey="count" fill="#000" />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </NeoCard>
      </div>

      {/* Action Bar */}
      <div className="flex flex-col xl:flex-row gap-4 justify-between items-center bg-white p-4 border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
        <div className="flex gap-2 flex-wrap justify-center">
            <NeoButton onClick={onExport} variant="secondary" className="text-sm py-2 px-4">
                EXPORT JSON
            </NeoButton>
            <NeoButton onClick={() => fileInputRef.current?.click()} variant="secondary" className="text-sm py-2 px-4">
                IMPORT JSON
            </NeoButton>
            <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                accept=".json"
            />
            <NeoButton 
                onClick={handlePublish} 
                variant="secondary" 
                className="text-sm py-2 px-4 bg-yellow-200 hover:bg-yellow-300"
                disabled={isPublishing}
            >
                {isPublishing ? 'PUBLISHING...' : 'PUBLISH TO LEADERBOARD'}
            </NeoButton>
        </div>
        <NeoButton onClick={onViewReport} className="w-full md:w-auto bg-green-500 hover:bg-green-600 text-black border-black">
            SUBMIT & ANALYZE REPORT ->
        </NeoButton>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-4 bg-white border-2 border-black p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
        
        {/* Row 1: Rating Filters */}
        <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0 w-full no-scrollbar">
          {['All', ...Object.values(Rating)].map((r) => (
            <button
              key={r}
              onClick={() => setFilterRating(r as any)}
              className={`px-3 py-1 text-sm font-mono border-2 border-black whitespace-nowrap transition-all flex-shrink-0
                ${filterRating === r ? 'bg-black text-white' : 'bg-white hover:bg-gray-100'}`}
            >
              {r}
            </button>
          ))}
        </div>

        {/* Row 2: Model & Sort */}
        <div className="flex flex-col md:flex-row justify-between gap-4">
            <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-sm">MODEL:</span>
                <select 
                    value={filterModel}
                    onChange={(e) => setFilterModel(e.target.value)}
                    className="border-2 border-black p-1 font-mono text-sm bg-white max-w-[200px]"
                >
                    <option value="All">All Models</option>
                    {allModels.map(m => (
                        <option key={m} value={m}>{m}</option>
                    ))}
                </select>
            </div>

            <div className="flex items-center gap-2">
                 <span className="font-mono font-bold text-sm">SORT:</span>
                <select 
                    value={sort} 
                    onChange={(e) => setSort(e.target.value as any)}
                    className="border-2 border-black p-1 font-mono text-sm bg-white"
                >
                    <option value="frequency">Most Frequent</option>
                    <option value="newest">Newest</option>
                </select>
            </div>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredJokes.map((joke) => (
          <NeoCard key={joke.id} className={`flex flex-col h-full transition-colors duration-300 ${getRatingColor(joke.rating, joke.isDark)}`}>
            
            {/* Header: Frequency and Sources */}
            <div className="flex flex-col gap-2 mb-4 border-b-2 border-black/20 pb-2">
                <div className="flex justify-between items-start">
                    <span className="font-mono text-xs font-bold bg-black text-white px-2 py-0.5 rounded-sm">
                        SEEN {joke.frequency}x
                    </span>
                    <span className="font-mono text-xs font-bold opacity-60">
                        {new Date(joke.firstSeenAt).toLocaleTimeString()}
                    </span>
                </div>
                {/* Source Models List */}
                <div className="flex flex-wrap gap-1">
                    {Array.from(new Set(joke.sources.map(s => s.modelId))).map(mid => (
                        <span key={mid} className="text-[10px] font-mono border border-black/50 px-1 rounded-full bg-white/50 truncate max-w-[150px]" title={mid}>
                            {mid}
                        </span>
                    ))}
                </div>
            </div>
            
            <p className="font-bold text-lg mb-6 flex-grow whitespace-pre-wrap">
              {joke.canonicalContent}
            </p>

            {joke.variations.length > 0 && (
                <details className="mb-4 text-xs font-mono opacity-70 cursor-pointer">
                    <summary>View {joke.variations.length} variations</summary>
                    <ul className="list-disc list-inside mt-2 bg-white/50 p-2 rounded">
                        {joke.variations.map((v, i) => (
                            <li key={i}>{v.substring(0, 50)}...</li>
                        ))}
                    </ul>
                </details>
            )}

            <div className="mt-auto pt-4 border-t-2 border-black/20">
              <NeoRatingGroup 
                currentRating={joke.rating}
                isDark={joke.isDark}
                onRate={(r) => onRateJoke(joke.id, r)}
                onToggleDark={(isDark) => onToggleDark(joke.id, isDark)}
              />
            </div>
          </NeoCard>
        ))}
      </div>

      {filteredJokes.length === 0 && (
          <div className="text-center py-20 opacity-50 font-mono">
              NO JOKES FOUND IN THIS CATEGORY
          </div>
      )}
    </div>
  );
};
