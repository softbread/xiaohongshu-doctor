export type SeverityLevel = 'warning' | 'critical';

export interface SensitiveWordCategory {
  id: string;
  name: string;
  description: string;
  severity: SeverityLevel;
  words: string[];
}

export interface DetectedIssue {
  word: string;
  categoryName: string;
  categoryDesc: string;
  severity: SeverityLevel;
  index: number;
}

export interface ComplianceScore {
  score: number; // 0-100
  issues: DetectedIssue[];
  hasCriticalIssues: boolean;
}

// Extended analysis types
export interface KeywordAnalysis {
  coreKeywords: string[];
  longTailKeywords: string[];
  keywordLayoutScore: number;
  tagSuggestions: string[];
}

export interface TitleAnalysis {
  titleType: string;
  attractivenessScore: number;
  issues: string[];
  improvedTitle: string;
}

export interface SensitiveWord {
  word: string;
  reason: string;
  suggestion: string;
}

export interface SensitiveContentRisk {
  riskLevel: string;
  detectedWords: SensitiveWord[];
  overallAssessment: string;
}

export interface CommercialScore {
  naturalScore: number;
  commercialIndicators: string[];
  suggestions: string[];
}

export interface EngagementPotential {
  discussionTriggers: boolean;
  shareMotivation: string;
  collectionValue: number;
  suggestions: string[];
}

export interface AiAnalysisResult {
  viralScore: number; // 0-100
  sentiment: string;
  suggestions: string[];
  improvedVersion: string;
  strengths: string[];
  // Extended fields
  overallScore?: number;
  keywordAnalysis?: KeywordAnalysis;
  titleAnalysis?: TitleAnalysis;
  sensitiveContentRisk?: SensitiveContentRisk;
  commercialScore?: CommercialScore;
  engagementPotential?: EngagementPotential;
  priorityFixes?: string[];
  markdownAnalysis?: string;
}

export interface AnalysisState {
  isAnalyzing: boolean;
  compliance: ComplianceScore | null;
  aiAnalysis: AiAnalysisResult | null;
  error: string | null;
  streamingAnalysis?: string;
}
