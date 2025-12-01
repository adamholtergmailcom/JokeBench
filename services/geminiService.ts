import { GoogleGenAI, Type } from "@google/genai";
import { JUDGE_MODEL_NAME, EXTRACT_JOKES_SYSTEM_INSTRUCTION, JUDGE_SYSTEM_INSTRUCTION } from "../constants";

let ai: GoogleGenAI | null = null;

const getAI = () => {
  if (!ai) {
    ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }
  return ai;
};

// Helper: Tokenize and clean text
const tokenize = (text: string): Set<string> => {
  const clean = text
    .toLowerCase()
    .replace(/[^\w\s]/g, '') // remove punctuation
    .replace(/\s+/g, ' ')
    .trim();
  return new Set(clean.split(' '));
};

// Helper: Calculate Jaccard Similarity between two sets of tokens
const calculateSimilarity = (text1: string, text2: string): number => {
  const set1 = tokenize(text1);
  const set2 = tokenize(text2);

  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);

  if (union.size === 0) return 0;
  return intersection.size / union.size;
};

// Helper: Clean markdown manually if API misses it
const cleanMarkdown = (text: string): string => {
  return text
    .replace(/\*\*/g, '') // bold
    .replace(/\*/g, '')   // italics
    .replace(/`/g, '')    // code
    .replace(/^[\d\-\.\)]+\s*/, '') // Remove list markers like "1. ", "1)", "- "
    .trim();
};

// 1. Generate Jokes - MOVED TO OpenRouterService
// This service now strictly handles Parsing and Judging (Deduplication)

// 2. Parse Raw Output into Array
export const parseJokesToArray = async (rawText: string): Promise<string[]> => {
  const client = getAI();
  try {
    const response = await client.models.generateContent({
      model: JUDGE_MODEL_NAME,
      contents: `Extract the jokes from this text into a JSON list of strings. Strip all Markdown (bold/italics) and list numbers. KEEP JOKES WITH MULTIPLE SENTENCES AS A SINGLE STRING:\n\n${rawText}`,
      config: {
        systemInstruction: EXTRACT_JOKES_SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });

    const jsonStr = response.text || "[]";
    const jokes: string[] = JSON.parse(jsonStr);
    
    // Extra manual cleaning layer
    return jokes.map(cleanMarkdown).filter(j => j.length > 5);
  } catch (error) {
    console.error("Error parsing jokes:", error);
    
    // Fallback Strategy if JSON parsing fails
    
    // 1. Try splitting by numbered lists (e.g., "1. ", "2. ", "10) ")
    // We look for a newline, followed by digits, followed by a dot or parenthesis
    const splitByNumber = rawText.split(/\n\s*\d+[\.\)]\s+/);
    if (splitByNumber.length > 3) {
         // The first element might be empty or introductory text, filter aggressively
         return splitByNumber.map(s => cleanMarkdown(s)).filter(s => s.length > 15);
    }

    // 2. Try splitting by bullets (- or *)
    const splitByBullet = rawText.split(/\n\s*[\-\*]\s+/);
    if (splitByBullet.length > 3) {
         return splitByBullet.map(s => cleanMarkdown(s)).filter(s => s.length > 15);
    }

    // 3. Fallback to Double Newline (Standard paragraph split)
    // We use double newline (\n\n) to assume joke separation. 
    // Single newlines are preserved because they likely separate setup and punchline within a joke.
    return rawText.split(/\n\s*\n/).map(s => cleanMarkdown(s)).filter(s => s.length > 15);
  }
};

// 3. Deduplicate / Judge
interface ExistingJokeSummary {
  id: string;
  content: string;
}

export const findMatchingJokeId = async (newJoke: string, existingJokes: ExistingJokeSummary[]): Promise<string | null> => {
  if (existingJokes.length === 0) return null;

  // 1. Programmatic Filter
  const candidates: { id: string; content: string; score: number }[] = [];

  for (const existing of existingJokes) {
    const score = calculateSimilarity(newJoke, existing.content);
    
    // Tier 1: Almost exact match (High Confidence) -> Return immediately
    if (score > 0.95) {
      // console.log(`[Dedupe] High confidence match (${score.toFixed(2)}) for: "${newJoke.substring(0, 30)}..."`);
      return existing.id;
    }

    // Tier 2: Potential match -> Add to candidates for AI
    if (score > 0.50) {
      candidates.push({ ...existing, score });
    }
  }

  // Tier 3: If no candidates have > 50% similarity, assume unique
  if (candidates.length === 0) {
    return null;
  }

  // 2. AI Judge for tricky cases (Tier 2)
  const client = getAI();
  try {
    // console.log(`[Dedupe] AI Judging "${newJoke.substring(0, 30)}..." against ${candidates.length} candidates.`);
    
    const payload = {
      newJoke,
      existingJokes: candidates.map(c => ({ id: c.id, content: c.content }))
    };

    const response = await client.models.generateContent({
      model: JUDGE_MODEL_NAME,
      contents: JSON.stringify(payload),
      config: {
        systemInstruction: JUDGE_SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
         responseSchema: {
          type: Type.OBJECT,
          properties: {
            matchFound: { type: Type.BOOLEAN },
            matchedId: { type: Type.STRING, nullable: true },
          },
          required: ["matchFound"]
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    return result.matchFound && result.matchedId ? result.matchedId : null;
  } catch (error) {
    console.error("Error in judge logic:", error);
    return null;
  }
};