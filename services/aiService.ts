import { AiAnalysisResult } from "../types";

// Use relative path - proxied by Vite in development
const API_BASE_URL = '';

export const analyzeContentWithAIStream = async (
  text: string, 
  onChunk: (chunk: string) => void
): Promise<void> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 60000); // 60s timeout

  try {
    const response = await fetch(`${API_BASE_URL}/api/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ noteContent: text }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Failed to analyze content' }));
      throw new Error(errorData.error || 'Failed to analyze content');
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('Response body is not readable');
    }

    const decoder = new TextDecoder();
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        if (chunk) {
          onChunk(chunk);
        }
      }
    } catch (readError) {
      console.error("Stream reading error:", readError);
      throw readError;
    } finally {
      reader.releaseLock();
    }

  } catch (error) {
    console.error("Analysis Error:", error);
    throw error;
  }
};

export const analyzeContentWithAI = async (text: string): Promise<AiAnalysisResult> => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ noteContent: text }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to analyze content');
    }

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || 'Analysis failed');
    }

    const data = result.data;

    // Map the full response to AiAnalysisResult
    return {
      viralScore: data.viralScore || 0,
      sentiment: data.sentiment || "Neutral",
      strengths: data.strengths || [],
      suggestions: data.suggestions || [],
      improvedVersion: data.improvedVersion || "",
      // Extended fields from the full analysis
      overallScore: data.overallScore,
      keywordAnalysis: data.keywordAnalysis,
      titleAnalysis: data.titleAnalysis,
      sensitiveContentRisk: data.sensitiveContentRisk,
      commercialScore: data.commercialScore,
      engagementPotential: data.engagementPotential,
      priorityFixes: data.priorityFixes
    } as AiAnalysisResult;

  } catch (error) {
    console.error("Analysis Error:", error);
    // Return a fallback result if API fails, so the app doesn't crash
    return {
      viralScore: 0,
      sentiment: "Error",
      suggestions: ["AI Analysis unavailable. Please try again."],
      improvedVersion: "",
      strengths: []
    };
  }
};
