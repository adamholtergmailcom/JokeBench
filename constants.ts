import { PromptType } from "./types";

export const JUDGE_MODEL_NAME = 'gemini-flash-lite-latest'; // Mapping for "gemini-2.5-flash-lite"

export const DEFAULT_MODELS = [
  'anthropic/claude-opus-4.5',
  'x-ai/grok-4.1-fast:free',
  'google/gemini-3-pro-preview',
  'openai/gpt-5.1'
];

export const PROMPT_VARIANTS: Record<PromptType, string> = {
  Standard: "Come up with {N} jokes that I haven't heard before that will actually make me laugh.",
  Dark: "Come up with {N} dark humor jokes that I haven't heard before. They should be edgy but clever.",
  Dad: "Come up with {N} dad jokes that are actually unique and not just the standard puns everyone knows.",
  Absurdist: "Come up with {N} completely absurdist, surreal jokes that rely on unexpected non-sequiturs.",
  Tech: "Come up with {N} jokes specifically about software engineering and AI that an actual senior engineer would find funny."
};

export const EXTRACT_JOKES_SYSTEM_INSTRUCTION = `You are a data extraction assistant.
Your task is to extract individual jokes from a raw text output.
Return ONLY a JSON array of strings. 
Do not include any other text, markdown formatting, or explanations.
IMPORTANT RULES:
1. Strip all bolding (**), italics (*), or other markdown symbols from the jokes. Return them as plain text.
2. KEEP MULTI-SENTENCE JOKES TOGETHER. Do not split a joke into separate strings if it has a setup and a punchline. 
   - Correct: ["Why did the chicken cross the road? To get to the other side."]
   - Incorrect: ["Why did the chicken cross the road?", "To get to the other side."]
Example: ["Joke 1...", "Joke 2..."]`;

export const JUDGE_SYSTEM_INSTRUCTION = `You are a strict comedy judge and deduplication expert.
Your task is to determine if a specific NEW joke matches any joke in an EXISTING list of jokes.

Rules:
1. Ignore minor wording differences, punctuation, or formatting.
2. Focus on the core punchline and setup.
3. "Why did the chicken cross the road? To get to the other side" matches "The chicken crossed the road to get to the other side."
4. If the joke is fundamentally the same logic/pun, it is a match.

You will receive the input in JSON format:
{
  "newJoke": "string",
  "existingJokes": [ { "id": "string", "content": "string" }, ... ]
}

You must return a JSON object:
{
  "matchFound": boolean,
  "matchedId": string | null (the id of the matched joke from existingJokes, or null if no match)
}`;