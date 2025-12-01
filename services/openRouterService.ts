
import { OpenRouterModel } from "../types";

const SITE_URL = window.location.origin;
const SITE_NAME = "JokeBench AI";

export const fetchOpenRouterModels = async (): Promise<OpenRouterModel[]> => {
  try {
    const response = await fetch("https://openrouter.ai/api/v1/models");
    const data = await response.json();
    return data.data || [];
  } catch (error) {
    console.error("Failed to fetch OpenRouter models:", error);
    return [];
  }
};

export const generateJokeCompletion = async (
  apiKey: string,
  modelId: string, 
  prompt: string, 
  temperature: number
): Promise<string> => {
  if (!apiKey) {
    throw new Error("Missing OpenRouter API Key. Please configure it in Settings.");
  }

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "HTTP-Referer": SITE_URL,
        "X-Title": SITE_NAME,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: modelId,
        messages: [
          { role: "user", content: prompt }
        ],
        temperature: temperature,
      })
    });

    if (!response.ok) {
        const errText = await response.text();
        throw new Error(`OpenRouter Error: ${response.status} - ${errText}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || "";
  } catch (error) {
    console.error(`Generation failed for model ${modelId}:`, error);
    throw error;
  }
};
