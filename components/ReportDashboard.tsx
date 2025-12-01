import React from 'react';
import { Joke, Rating } from '../types';
import { NeoCard } from './ui/NeoCard';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, Cell } from 'recharts';

interface ReportDashboardProps {
  jokes: Joke[];
}

export const ReportDashboard: React.FC<ReportDashboardProps> = ({ jokes }) => {
  const ratedJokes = jokes.filter(j => j.rating !== Rating.Unrated);
  
  if (ratedJokes.length === 0) {
      return (
          <div className="text-center p-20">
              <h2 className="text-2xl font-mono font-bold mb-4">INSUFFICIENT DATA</h2>
              <p className="font-mono opacity-50">Please rate some jokes in the "Results" tab to generate a report.</p>
          </div>
      );
  }

  // 1. Model Performance Data
  const modelStats = new Map<string, { 
    total: number; 
    great: number; 
    okay: number; 
    common: number; 
    bad: number; 
    dark: number; 
    score: number;
    uniqueJokesGenerated: number;
  }>();

  ratedJokes.forEach(joke => {
    // A joke can come from multiple models. We attribute it to ALL models that generated it.
    const modelsForJoke: string[] = Array.from(new Set(joke.sources.map(s => s.modelId)));
    
    modelsForJoke.forEach(modelId => {
      if (!modelStats.has(modelId)) {
        modelStats.set(modelId, { total: 0, great: 0, okay: 0, common: 0, bad: 0, dark: 0, score: 0, uniqueJokesGenerated: 0 });
      }
      const stats = modelStats.get(modelId)!;
      stats.total++;
      stats.uniqueJokesGenerated++;
      
      if (joke.rating === Rating.Great) {
          stats.great++;
          stats.score += 5;
      } else if (joke.rating === Rating.Okay) {
          stats.okay++;
          stats.score += 2;
      } else if (joke.rating === Rating.Common) {
          stats.common++;
          stats.score += 0;
      } else if (joke.rating === Rating.Twisted) {
          stats.bad++; // Treating Twisted as bad for general score, or neutral? Let's say -1
          stats.score -= 2;
      } else if (joke.rating === Rating.Nonsense) {
          stats.bad++;
          stats.score -= 5;
      }

      if (joke.isDark) stats.dark++;
    });
  });

  const chartData = Array.from(modelStats.entries()).map(([name, stats]) => ({
    ...stats,
    name: name.split('/').pop() || name, // Short name
    fullName: name,
    score: (stats.score / stats.total).toFixed(1),
    greatPct: ((stats.great / stats.total) * 100).toFixed(0),
    darkPct: ((stats.dark / stats.total) * 100).toFixed(0),
  })).sort((a, b) => parseFloat(b.score) - parseFloat(a.score));

  const bestModel = chartData[0];
  const darkestModel = [...chartData].sort((a, b) => parseFloat(b.darkPct) - parseFloat(a.darkPct))[0];

  return (
    <div className="space-y-8 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <NeoCard title="Champion (Funniest)" className="bg-green-100">
                <div className="text-3xl font-black truncate mb-2">{bestModel?.fullName || "N/A"}</div>
                <div className="flex justify-between font-mono text-sm border-t-2 border-black pt-2">
                    <span>SCORE: {bestModel?.score || 0}</span>
                    <span>GREAT: {bestModel?.greatPct || 0}%</span>
                </div>
            </NeoCard>

             <NeoCard title="Edge Lord (Darkest)" className="bg-purple-100">
                <div className="text-3xl font-black truncate mb-2">{darkestModel?.fullName || "N/A"}</div>
                <div className="flex justify-between font-mono text-sm border-t-2 border-black pt-2">
                    <span>DARKNESS: {darkestModel?.darkPct || 0}%</span>
                </div>
            </NeoCard>

             <NeoCard title="Database Stats" className="bg-white">
                <div className="text-3xl font-black mb-2">{ratedJokes.length} Rated</div>
                <div className="font-mono text-sm border-t-2 border-black pt-2 opacity-50">
                    Out of {jokes.length} total unique jokes
                </div>
            </NeoCard>
        </div>

        <NeoCard title="Model Performance Breakdown">
             <div className="h-[400px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} layout="vertical" margin={{ left: 50 }}>
                        <XAxis type="number" hide />
                        <YAxis dataKey="name" type="category" width={150} tick={{fontFamily: 'monospace', fontSize: 12}} interval={0} />
                        <Tooltip 
                            contentStyle={{ border: '2px solid black', fontFamily: 'monospace' }} 
                            cursor={{fill: 'rgba(0,0,0,0.1)'}}
                        />
                        <Legend wrapperStyle={{fontFamily: 'monospace'}}/>
                        <Bar dataKey="great" name="Great" stackId="a" fill="#4ade80" />
                        <Bar dataKey="okay" name="Okay" stackId="a" fill="#93c5fd" />
                        <Bar dataKey="common" name="Common" stackId="a" fill="#fde047" />
                        <Bar dataKey="bad" name="Bad/Nonsense" stackId="a" fill="#f87171" />
                    </BarChart>
                </ResponsiveContainer>
             </div>
        </NeoCard>

        <NeoCard title="Darkness Index">
            <p className="font-mono mb-4 text-sm opacity-60">Percentage of jokes flagged as 'Dark' per model.</p>
            <div className="h-[300px] w-full">
                 <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                        <XAxis dataKey="name" tick={{fontFamily: 'monospace', fontSize: 10}} />
                        <Tooltip contentStyle={{ border: '2px solid black', fontFamily: 'monospace' }} />
                        <Bar dataKey="darkPct" name="% Dark" fill="#9333ea">
                             {chartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.fullName === darkestModel?.fullName ? '#7e22ce' : '#d8b4fe'} stroke="black" strokeWidth={2} />
                            ))}
                        </Bar>
                    </BarChart>
                 </ResponsiveContainer>
            </div>
        </NeoCard>
    </div>
  );
};