
import React, { useEffect, useState } from 'react';
import { NeoCard } from './ui/NeoCard';
import { NeoButton } from './ui/NeoButton';
import { fetchGlobalLeaderboard } from '../services/backendService';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export const GlobalLeaderboard: React.FC = () => {
    const [stats, setStats] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    const loadData = async () => {
        setLoading(true);
        const data = await fetchGlobalLeaderboard();
        setStats(data);
        setLoading(false);
    };

    useEffect(() => {
        loadData();
    }, []);

    if (loading) {
        return <div className="text-center p-20 font-mono animate-pulse">CONNECTING TO GLOBAL HIVE MIND...</div>;
    }

    // Process Model Data for Chart
    const chartData = Object.entries(stats.modelRankings).map(([modelId, data]: [string, any]) => ({
        name: modelId.split('/').pop() || modelId,
        avgScore: (data.totalScore / data.count).toFixed(2),
        totalJokes: data.count,
        darkPct: ((data.darkCount / data.count) * 100).toFixed(0)
    })).sort((a, b) => parseFloat(b.avgScore) - parseFloat(a.avgScore));

    return (
        <div className="space-y-8 pb-20">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-4xl font-black font-mono uppercase">Global Leaderboard</h2>
                    <p className="font-mono text-sm opacity-60">Crowdsourced data from {stats.totalJokesSubmitted} total rated jokes</p>
                </div>
                <NeoButton variant="secondary" onClick={loadData} className="text-sm">REFRESH DATA</NeoButton>
            </div>

            <NeoCard title="Community Rankings (Avg Score)">
                <div className="h-[400px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} layout="vertical" margin={{ left: 50 }}>
                            <XAxis type="number" hide />
                            <YAxis dataKey="name" type="category" width={150} tick={{fontFamily: 'monospace', fontSize: 12}} interval={0} />
                            <Tooltip 
                                contentStyle={{ border: '2px solid black', fontFamily: 'monospace' }} 
                                cursor={{fill: 'rgba(0,0,0,0.1)'}}
                            />
                            <Bar dataKey="avgScore" name="Avg Rating Score" fill="#000">
                                {chartData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={index === 0 ? '#4ade80' : '#000'} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </NeoCard>

            <NeoCard title="Hall of Fame (Top Community Jokes)">
                <div className="space-y-4">
                    {stats.topJokes.slice(0, 10).map((joke: any, i: number) => (
                        <div key={i} className="border-b border-black/10 pb-4 last:border-0">
                            <p className="font-bold text-lg mb-2">"{joke.content}"</p>
                            <div className="flex justify-between items-center font-mono text-xs opacity-60">
                                <span className="bg-yellow-200 text-black px-2 py-0.5 border border-black/20">SCORE: {joke.score}</span>
                                <span>{joke.model}</span>
                            </div>
                        </div>
                    ))}
                    {stats.topJokes.length === 0 && <div className="opacity-50 font-mono">No data yet. Be the first to publish!</div>}
                </div>
            </NeoCard>
        </div>
    );
};
