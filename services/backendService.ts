
import { Joke, Rating } from '../types';

// In a real app, this would be an API endpoint (e.g., Firebase, Supabase, Postgres)
// For now, we simulate a "Global Database" using LocalStorage with a specific key prefix.

const GLOBAL_DB_KEY = 'jokebench_global_stats_v1';

interface GlobalStats {
  totalJokesSubmitted: number;
  modelRankings: Record<string, { totalScore: number; count: number; darkCount: number }>;
  topJokes: { content: string; score: number; model: string }[];
}

const getMockGlobalData = (): GlobalStats => {
  const stored = localStorage.getItem(GLOBAL_DB_KEY);
  if (stored) return JSON.parse(stored);
  return {
    totalJokesSubmitted: 0,
    modelRankings: {},
    topJokes: []
  };
};

const saveMockGlobalData = (data: GlobalStats) => {
  localStorage.setItem(GLOBAL_DB_KEY, JSON.stringify(data));
};

export const publishResultsToBackend = async (jokes: Joke[]): Promise<void> => {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 1000));

  const currentStats = getMockGlobalData();
  const ratedJokes = jokes.filter(j => j.rating !== Rating.Unrated);

  // Update Stats
  ratedJokes.forEach(joke => {
    currentStats.totalJokesSubmitted++;
    
    // Calculate Score for this joke
    let jokeScore = 0;
    if (joke.rating === Rating.Great) jokeScore = 5;
    if (joke.rating === Rating.Okay) jokeScore = 2;
    if (joke.rating === Rating.Twisted) jokeScore = -1;
    if (joke.rating === Rating.Nonsense) jokeScore = -5;

    // Attribute to models
    const uniqueModels = new Set(joke.sources.map(s => s.modelId));
    uniqueModels.forEach(mid => {
      if (!currentStats.modelRankings[mid]) {
        currentStats.modelRankings[mid] = { totalScore: 0, count: 0, darkCount: 0 };
      }
      currentStats.modelRankings[mid].totalScore += jokeScore;
      currentStats.modelRankings[mid].count += 1;
      if (joke.isDark) currentStats.modelRankings[mid].darkCount += 1;
    });

    // Check if it's a top joke candidate
    if (joke.rating === Rating.Great) {
       // Simplified logic: just add it if it's great, maintain top 50 list
       const exists = currentStats.topJokes.find(tj => tj.content === joke.canonicalContent);
       if (!exists) {
           currentStats.topJokes.push({
               content: joke.canonicalContent,
               score: jokeScore,
               model: Array.from(uniqueModels).join(', ')
           });
       }
    }
  });

  saveMockGlobalData(currentStats);
};

export const fetchGlobalLeaderboard = async (): Promise<GlobalStats> => {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 800));
    return getMockGlobalData();
};
