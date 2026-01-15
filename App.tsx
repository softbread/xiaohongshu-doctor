import React, { useState, useEffect, useCallback } from 'react';
import { SENSITIVE_DICTIONARY } from './constants';
import { DetectedIssue, AnalysisState, ComplianceScore } from './types';
import { analyzeContentWithAIStream } from './services/aiService';
import { HighlightEditor } from './components/HighlightEditor';
import { ComplianceChart } from './components/ComplianceChart';
import { AlertTriangle, CheckCircle, Sparkles, AlertOctagon, TrendingUp, Copy, BookOpen, Loader2, Ban } from 'lucide-react';
import { Streamdown } from 'streamdown';

declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
}

const App: React.FC = () => {
  const [inputText, setInputText] = useState('');
  const [state, setState] = useState<AnalysisState>({
    isAnalyzing: false,
    compliance: null,
    aiAnalysis: null,
    error: null,
  });

  // Client-side Compliance Check (Regex/Dictionary based)
  const runComplianceCheck = useCallback((text: string): ComplianceScore => {
    const issues: DetectedIssue[] = [];
    
    SENSITIVE_DICTIONARY.forEach(category => {
      category.words.forEach(word => {
        // Find all occurrences
        const regex = new RegExp(word, 'g');
        let match;
        while ((match = regex.exec(text)) !== null) {
          issues.push({
            word: word,
            categoryName: category.name,
            categoryDesc: category.description,
            severity: category.severity,
            index: match.index
          });
        }
      });
    });

    const hasCriticalIssues = issues.some(i => i.severity === 'critical');

    // Basic scoring logic: 
    // If critical: Score is 0 immediately.
    // If warning: Start at 100, deduct points.
    let score = 100;

    if (hasCriticalIssues) {
      score = 0;
    } else {
      let deduction = issues.length * 5;
      if (deduction > 100) deduction = 100;
      score = Math.max(0, 100 - deduction);
    }
    
    return {
      score,
      issues,
      hasCriticalIssues
    };
  }, []);

  // Real-time compliance check as user types (debounced slightly by nature of React updates)
  useEffect(() => {
    const complianceResult = runComplianceCheck(inputText);
    setState(prev => ({
      ...prev,
      compliance: complianceResult,
    }));
  }, [inputText, runComplianceCheck]);

  // AI Analysis Trigger
  const handleAnalyze = async () => {
    if (!inputText.trim()) return;
    
    console.log('Starting analysis...');
    setState(prev => ({ 
      ...prev, 
      isAnalyzing: true, 
      error: null,
      streamingAnalysis: '' 
    }));

    try {
      await analyzeContentWithAIStream(inputText, (chunk) => {
        console.log('Received chunk:', chunk.length);
        setState(prev => ({
          ...prev,
          streamingAnalysis: (prev.streamingAnalysis || '') + chunk
        }));
      });
      console.log('Analysis stream finished.');
    } catch (err: any) {
      console.error('Analysis error in component:', err);
      setState(prev => ({
        ...prev,
        error: "AI Analysis failed. Please check your network or API quota."
      }));
    } finally {
      setState(prev => ({
        ...prev,
        isAnalyzing: false
      }));
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(inputText);
    alert('Content copied!');
  };

  return (
    <div className="min-h-screen bg-[#f8f8f8] text-[#333]">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-[#ff2442] text-white p-1.5 rounded-lg">
              <BookOpen size={20} />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-[#333]">小紅書筆記檢測站</h1>
          </div>
          <div className="flex items-center text-sm text-gray-500">
             <span className="hidden sm:inline">打造優質、合規的爆款筆記</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* LEFT COLUMN: Main Editing & Analysis Area (66%) */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            
            {/* 1. Editor Section */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <span className="w-1.5 h-6 bg-[#ff2442] rounded-full"></span>
                  筆記草稿
                </h2>
                <div className="flex gap-2">
                  <button 
                    onClick={() => setInputText('')}
                    className="text-gray-400 hover:text-gray-600 transition-colors text-sm px-2 py-1 rounded hover:bg-gray-100"
                  >
                    清空
                  </button>
                  <button 
                    onClick={copyToClipboard}
                    className="text-gray-400 hover:text-[#ff2442] transition-colors flex items-center gap-1 text-sm font-medium px-2 py-1 rounded hover:bg-red-50"
                  >
                    <Copy size={16} /> 複製
                  </button>
                </div>
              </div>
              
              <HighlightEditor 
                text={inputText} 
                onChange={(e) => setInputText(e.target.value)} 
                issues={state.compliance?.issues || []}
              />

              <div className="mt-4 flex justify-between items-center">
                <div className="flex items-center gap-4 text-sm text-gray-400">
                  <span>字數: {inputText.length}</span>
                  {inputText.length > 0 && inputText.length < 50 && (
                    <span className="text-orange-400 flex items-center gap-1"><AlertTriangle size={12}/> 字數偏少</span>
                  )}
                </div>
                <button
                  onClick={handleAnalyze}
                  disabled={state.isAnalyzing || !inputText.trim()}
                  className={`
                    flex items-center gap-2 px-8 py-3 rounded-full font-bold text-white transition-all shadow-md hover:shadow-xl
                    ${state.isAnalyzing || !inputText.trim() ? 'bg-gray-300 cursor-not-allowed' : 'bg-[#ff2442] hover:bg-[#e01d3a] hover:-translate-y-0.5 active:transform active:scale-95'}
                  `}
                >
                  {state.isAnalyzing ? (
                    <>
                      <Loader2 className="animate-spin" size={20} />
                      正在深入分析...
                    </>
                  ) : (
                    <>
                      <Sparkles size={20} />
                      一鍵智能診斷
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* 2. AI Analysis Result (Moved to Left) */}
            {(state.isAnalyzing || (state.streamingAnalysis && state.streamingAnalysis.length > 0)) && (
              <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 border-t-4 border-t-[#ff2442] min-h-[400px]">
                <div className="flex items-center justify-between mb-6 border-b border-gray-100 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-red-50 p-2 rounded-lg">
                      <Sparkles className="text-[#ff2442]" size={24} />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-800">AI 智能診斷報告</h3>
                      <p className="text-xs text-gray-400 mt-1">Based on Claude 4.5 Sonnet</p>
                    </div>
                  </div>
                  {state.isAnalyzing && (
                    <div className="flex items-center gap-2 text-[#ff2442] text-sm font-medium bg-red-50 px-3 py-1.5 rounded-full">
                       <Loader2 className="animate-spin" size={16} />
                       AI 正在思考與撰寫中...
                    </div>
                  )}
                </div>

                <div className="prose prose-slate max-w-none text-gray-700 min-h-[100px] prose-headings:text-[#333] prose-a:text-[#ff2442]">
                  {state.streamingAnalysis ? (
                    <Streamdown mode="streaming">
                      {state.streamingAnalysis}
                    </Streamdown>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-20 text-gray-400 space-y-4">
                       <Loader2 className="animate-spin text-[#ff2442]" size={32} />
                       <div className="text-center">
                         <p className="font-medium text-gray-600">正在連接 AI 大腦...</p>
                         <p className="text-sm mt-1">正在分析您的筆記結構、關鍵詞與吸引力</p>
                       </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Placeholder when no result */}
            {(!state.isAnalyzing && !state.streamingAnalysis) && (
              <div className="bg-white/50 rounded-2xl border border-dashed border-gray-300 p-12 flex flex-col items-center justify-center text-center text-gray-400">
                <Sparkles size={48} className="mb-4 text-gray-300" />
                <h3 className="text-lg font-medium text-gray-500 mb-2">等待分析</h3>
                <p className="max-w-md mx-auto">
                  在上方輸入您的筆記草稿，點擊「一鍵智能診斷」，可以獲取關於關鍵詞、標題、違規風險的深度建議。
                </p>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Sidebar (33%) */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            
            {/* 1. Compliance Scores (Static / Client-side) - Only show if issues found */}
            {(state.compliance && state.compliance.issues.length > 0) && (
            <div className={`rounded-2xl p-6 shadow-sm border ${state.compliance?.hasCriticalIssues ? 'bg-red-50 border-red-200' : 'bg-white border-gray-100'}`}>
              <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <span className={`w-1.5 h-6 rounded-full ${state.compliance?.hasCriticalIssues ? 'bg-red-600' : 'bg-[#ff2442]'}`}></span>
                基礎合規檢測
              </h2>
              
              {state.compliance?.hasCriticalIssues && (
                <div className="bg-red-100 border border-red-200 rounded-xl p-6 text-center mb-6 animate-pulse">
                   <div className="flex justify-center mb-3">
                     <Ban size={48} className="text-red-600" />
                   </div>
                   <h3 className="text-xl font-bold text-red-700 mb-2">嚴 重 違 規 警 報</h3>
                   <p className="text-red-600 font-medium">檢測到高危敏感詞，筆記發佈後將面臨極大「違規封號」風險！</p>
                </div>
              )}

              {/* Warnings List */}
              <div className="space-y-3 mt-4">
                <div className="flex justify-between items-center mb-2">
                   <h3 className="text-sm font-semibold text-gray-700">敏感詞檢測</h3>
                   <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-600">
                     {state.compliance?.issues.length || 0} 個問題
                   </span>
                </div>
                
                <div className="max-h-60 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                  {state.compliance.issues.map((issue, idx) => (
                    <div key={idx} className={`flex items-start gap-3 p-3 rounded-lg border ${issue.severity === 'critical' ? 'bg-red-100 border-red-300' : 'bg-orange-50 border-orange-100'}`}>
                      {issue.severity === 'critical' ? (
                        <Ban className="text-red-600 shrink-0 mt-0.5" size={16} />
                      ) : (
                        <AlertTriangle className="text-orange-500 shrink-0 mt-0.5" size={16} />
                      )}
                      <div>
                        <p className={`text-sm font-bold ${issue.severity === 'critical' ? 'text-red-800' : 'text-gray-800'}`}>
                          發現「{issue.word}」{issue.severity === 'critical' && <span className="bg-red-600 text-white text-[10px] px-1.5 py-0.5 rounded ml-2">高危</span>}
                        </p>
                        <p className={`text-xs mt-0.5 ${issue.severity === 'critical' ? 'text-red-600' : 'text-gray-500'}`}>
                          {issue.categoryName}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            )}

            {/* 2. Keyword Dictionary (Moved to Right) */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 sticky top-24">
               <h3 className="text-md font-semibold mb-4 text-gray-700 flex items-center gap-2">
                 <BookOpen size={18} className="text-gray-400"/>
                 違規詞彙參考庫
               </h3>
               <div className="space-y-4 max-h-[calc(100vh-400px)] overflow-y-auto pr-2 custom-scrollbar">
                 {SENSITIVE_DICTIONARY.map(cat => (
                   <div key={cat.id} className={`rounded-lg p-3 border ${cat.severity === 'critical' ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-100'}`}>
                     <div className="flex items-center gap-2 mb-2">
                       {cat.severity === 'critical' ? (
                          <Ban size={14} className="text-red-600" />
                       ) : (
                          <AlertOctagon size={14} className="text-[#ff2442]" />
                       )}
                       <span className={`font-bold text-sm ${cat.severity === 'critical' ? 'text-red-700' : 'text-gray-800'}`}>{cat.name}</span>
                     </div>
                     <p className={`text-xs mb-2 ${cat.severity === 'critical' ? 'text-red-500' : 'text-gray-500'}`}>{cat.description}</p>
                     <div className="flex flex-wrap gap-1.5">
                       {cat.words.slice(0, 10).map(w => (
                         <span key={w} className={`text-xs px-2 py-0.5 rounded border ${cat.severity === 'critical' ? 'bg-white text-red-600 border-red-100' : 'bg-white text-gray-600 border-gray-200'}`}>{w}</span>
                       ))}
                       {cat.words.length > 10 && <span className="text-xs text-gray-400 self-center">...</span>}
                     </div>
                   </div>
                 ))}
               </div>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
};

export default App;