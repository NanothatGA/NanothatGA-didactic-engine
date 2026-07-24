import React, { useState, useEffect } from 'react';
import { BookOpen, Sparkles, Loader2, BrainCircuit } from 'lucide-react';
import { ExtractedData, Message } from '../types';
import FlashcardView from './FlashcardView';

interface StudyWorkspaceProps {
  chatHistory: Message[];
}

export default function StudyWorkspace({ chatHistory }: StudyWorkspaceProps) {
  const [data, setData] = useState<ExtractedData | null>(() => {
    const saved = localStorage.getItem('galactic_study_data');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved study data', e);
      }
    }
    return null;
  });
  const [isExtracting, setIsExtracting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (data) {
      localStorage.setItem('galactic_study_data', JSON.stringify(data));
    }
  }, [data]);

  const extractData = async () => {
    // Only send the chat history to the extraction endpoint
    const history = chatHistory.filter((msg) => msg.id !== 'init-1');
    if (history.length === 0) return;

    setIsExtracting(true);
    setError(null);
    try {
      const response = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          history: history.map((msg) => ({ role: msg.role, text: msg.text })),
        }),
      });

      if (!response.ok) {
        let errorMsg = 'Failed to extract data';
        try {
          const errorData = await response.json();
          if (errorData.error) {
            errorMsg = errorData.error;
          }
        } catch (e) {}
        throw new Error(errorMsg);
      }

      const extracted = await response.json();
      setData(extracted);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to extract data');
    } finally {
      setIsExtracting(false);
    }
  };

  return (
    <div className="w-full h-full bg-slate-900/60 backdrop-blur-md rounded-2xl shadow-[0_0_40px_rgba(0,0,0,0.5)] border border-purple-500/20 flex flex-col overflow-hidden relative">
      <div className="absolute inset-0 bg-gradient-to-t from-cyan-900/10 to-purple-900/10 pointer-events-none"></div>

      <div className="p-4 sm:p-6 border-b border-purple-900/50 flex items-center justify-between bg-slate-900/80 backdrop-blur-xl relative z-10">
        <h2 className="text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-purple-400" />
          Stellar Archives
        </h2>
        <button
          onClick={extractData}
          disabled={isExtracting || chatHistory.length <= 1}
          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600/80 to-pink-600/80 text-white rounded-lg font-medium text-sm hover:from-purple-500/80 hover:to-pink-500/80 transition-all disabled:opacity-50 shadow-[0_0_15px_rgba(192,38,211,0.3)] disabled:shadow-none border border-purple-400/30"
        >
          {isExtracting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4 text-pink-200" />
          )}
          Synthesize Data
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-8 relative z-10 scrollbar-thin scrollbar-thumb-purple-900/50">
        {error && (
          <div className="bg-red-950/40 border border-red-800/50 rounded-xl p-4 text-sm text-red-300 shadow-lg">
            <span className="font-bold">Anomaly Detected:</span> {error}
          </div>
        )}

        {!data && !isExtracting && (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-4">
            <div className="w-16 h-16 rounded-full bg-slate-800/80 border border-purple-500/30 flex items-center justify-center shadow-[0_0_30px_rgba(168,85,247,0.2)]">
              <BrainCircuit className="w-8 h-8 text-purple-400" />
            </div>
            <p className="text-center text-sm max-w-[250px] text-slate-400">
              Commune with the tutor, then select "Synthesize Data" to extract cosmic concepts and neural cards.
            </p>
          </div>
        )}

        {isExtracting && (
          <div className="h-full flex flex-col items-center justify-center text-purple-400 space-y-4">
            <Loader2 className="w-8 h-8 animate-spin" />
            <p className="text-sm font-medium animate-pulse text-purple-300">Extracting universal knowledge...</p>
          </div>
        )}

        {data && !isExtracting && (
          <>
            <section>
              <h3 className="text-sm font-bold text-cyan-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                <span className="w-6 h-[1px] bg-cyan-800 block"></span>
                Core Concepts
                <span className="w-full h-[1px] bg-gradient-to-r from-cyan-800 to-transparent block"></span>
              </h3>
              <ul className="space-y-3">
                {data.concepts.map((concept, i) => (
                  <li key={i} className="flex items-start gap-3 bg-slate-800/60 backdrop-blur-sm rounded-xl p-4 border border-cyan-900/50 shadow-inner">
                    <div className="w-6 h-6 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800 flex items-center justify-center shrink-0 text-xs font-bold mt-0.5 shadow-[0_0_10px_rgba(34,211,238,0.2)]">
                      {i + 1}
                    </div>
                    <span className="text-slate-300 leading-relaxed font-medium">{concept}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h3 className="text-sm font-bold text-pink-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                <span className="w-6 h-[1px] bg-pink-800 block"></span>
                Neural Cards
                <span className="w-full h-[1px] bg-gradient-to-r from-pink-800 to-transparent block"></span>
              </h3>
              <div className="grid grid-cols-1 gap-4">
                {data.flashcards.map((card, i) => (
                  <FlashcardView key={i} card={card} />
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
