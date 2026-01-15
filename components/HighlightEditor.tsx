import React, { useMemo, useRef } from 'react';
import { DetectedIssue } from '../types';

interface HighlightEditorProps {
  text: string;
  issues: DetectedIssue[];
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
}

export const HighlightEditor: React.FC<HighlightEditorProps> = ({ text, issues, onChange }) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  // Create a highlighted version of the text for the background layer
  const highlightedContent = useMemo(() => {
    if (!text) return null;
    
    // Sort issues by index to handle them in order
    // If overlaps occur, simple replacement might break, but sufficient for this demo
    const sortedIssues = [...issues].sort((a, b) => a.index - b.index);
    
    // Map character index to issue
    const highlightMap = new Array(text.length).fill(null);
    
    sortedIssues.forEach(issue => {
        for(let i = 0; i < issue.word.length; i++) {
            if (issue.index + i < text.length) {
                // Critical issues take precedence if overlaps occur (though rare in this simple logic)
                if (highlightMap[issue.index + i] === null || issue.severity === 'critical') {
                   highlightMap[issue.index + i] = issue.severity;
                }
            }
        }
    });

    const parts = [];
    let buffer = '';
    let currentSeverity: 'warning' | 'critical' | null = null;
    
    for (let i = 0; i < text.length; i++) {
        const charSeverity = highlightMap[i];
        
        if (charSeverity !== currentSeverity) {
            // Push previous buffer
            if (buffer) {
                if (currentSeverity === 'critical') {
                    parts.push(
                        <span key={i} className="bg-red-600 text-white rounded px-0.5 font-bold shadow-sm">{buffer}</span>
                    );
                } else if (currentSeverity === 'warning') {
                    parts.push(
                        <span key={i} className="bg-red-100 text-red-600 rounded px-0.5 border-b border-red-300">{buffer}</span>
                    );
                } else {
                    parts.push(<span key={i}>{buffer}</span>);
                }
            }
            // Reset
            buffer = text[i];
            currentSeverity = charSeverity;
        } else {
            buffer += text[i];
        }
    }
    
    // Flush last buffer
    if (buffer) {
         if (currentSeverity === 'critical') {
            parts.push(
                <span key="last" className="bg-red-600 text-white rounded px-0.5 font-bold shadow-sm">{buffer}</span>
            );
        } else if (currentSeverity === 'warning') {
            parts.push(
                <span key="last" className="bg-red-100 text-red-600 rounded px-0.5 border-b border-red-300">{buffer}</span>
            );
        } else {
            parts.push(<span key="last">{buffer}</span>);
        }
    }
    
    return parts;

  }, [text, issues]);

  const handleScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    if (backdropRef.current) {
      backdropRef.current.scrollTop = e.currentTarget.scrollTop;
    }
  };

  return (
    <div className="relative w-full min-h-[400px] border rounded-xl overflow-hidden bg-white shadow-inner focus-within:ring-2 focus-within:ring-red-100 transition-all font-sans text-base leading-relaxed">
      {/* Backdrop for highlighting */}
      <div 
        ref={backdropRef}
        className="absolute inset-0 p-6 pointer-events-none whitespace-pre-wrap break-words overflow-y-auto custom-scrollbar"
        aria-hidden="true"
        style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
      >
        {highlightedContent}
        {/* Add a generic character to ensure height matches if text ends in newline */}
        <span className="invisible">.</span>
      </div>

      {/* Actual Textarea */}
      <textarea
        ref={textareaRef}
        value={text}
        onChange={onChange}
        onScroll={handleScroll}
        className="absolute inset-0 w-full h-full p-6 bg-transparent text-transparent caret-black border-none resize-none focus:ring-0 focus:outline-none custom-scrollbar"
        placeholder="請貼上或輸入您的小紅書筆記..."
        spellCheck="false"
        style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
      />
    </div>
  );
};
