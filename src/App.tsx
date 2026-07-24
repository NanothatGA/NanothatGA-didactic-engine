/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import ChatInterface from './components/ChatInterface';
import StudyWorkspace from './components/StudyWorkspace';
import { Message } from './types';
import { Download } from 'lucide-react';

export default function App() {
  const [messages, setMessages] = useState<Message[]>(() => {
    const saved = localStorage.getItem('didactic_messages');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved messages', e);
      }
    }
    return [
      {
        id: 'init-1',
        role: 'model',
        text: "Greetings, traveler of the cosmos. I'm your Galactic Didactic Tutor. What concept shall we explore in this vast universe today?",
      },
    ];
  });

  useEffect(() => {
    localStorage.setItem('didactic_messages', JSON.stringify(messages));
  }, [messages]);

  const handleExport = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(messages, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "galactic_tutor_backup.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  return (
    <div className="h-screen bg-slate-950 text-slate-100 flex flex-col font-sans relative overflow-hidden galactic-bg">
      <div className="stars"></div>
      <div className="twinkling"></div>
      
      <header className="bg-slate-900/80 backdrop-blur-md border-b border-purple-900/50 px-6 py-4 flex items-center justify-between shadow-[0_4px_30px_rgba(0,0,0,0.5)] z-10 shrink-0">
        <h1 className="text-xl font-bold bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent flex items-center gap-2">
          <span className="text-2xl">🌌</span> Galactic Monolith
        </h1>
        <button 
          onClick={handleExport}
          className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-cyan-400 bg-cyan-950/40 border border-cyan-800/50 rounded-lg hover:bg-cyan-900/60 transition-colors shadow-[0_0_15px_rgba(34,211,238,0.1)]"
          title="Backup Session Data"
        >
          <Download size={16} />
          Backup
        </button>
      </header>
      <main className="flex-1 overflow-y-auto lg:overflow-hidden p-4 md:p-6 lg:p-8 flex flex-col lg:flex-row items-stretch gap-6 w-full max-w-[1600px] mx-auto z-10 relative">
        <div className="flex-1 min-w-0 h-[600px] lg:h-full shrink-0">
          <ChatInterface messages={messages} setMessages={setMessages} />
        </div>
        <div className="flex-1 min-w-0 h-[600px] lg:h-full shrink-0">
          <StudyWorkspace chatHistory={messages} />
        </div>
      </main>
    </div>
  );
}

