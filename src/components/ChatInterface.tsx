import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { Message } from '../types';

interface ChatInterfaceProps {
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
}

export default function ChatInterface({ messages, setMessages }: ChatInterfaceProps) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: input.trim(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Map to SDK format for the API request history
      const history = messages
        .filter((msg) => msg.id !== 'init-1') // We exclude the initial greeting to keep history clean for the AI
        .map((msg) => ({
          role: msg.role,
          parts: [{ text: msg.text }],
        }));

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          history,
          message: userMessage.text,
        }),
      });

      if (!response.ok) {
        let errorMsg = 'Network response was not ok';
        try {
          const errorData = await response.json();
          if (errorData.error) {
            errorMsg = errorData.error;
          }
        } catch (e) {
          // ignore parse error
        }
        throw new Error(errorMsg);
      }

      const data = await response.json();
      
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: data.text,
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (error: any) {
      console.error('Failed to send message:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: `Error: ${error.message || "I encountered an error connecting to the server. Please check the logs."}`,
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full h-full bg-slate-900/60 backdrop-blur-md rounded-2xl shadow-[0_0_40px_rgba(0,0,0,0.5)] border border-purple-500/20 flex flex-col overflow-hidden relative">
      <div className="absolute inset-0 bg-gradient-to-b from-cyan-900/10 to-purple-900/10 pointer-events-none"></div>
      
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 relative z-10 scrollbar-thin scrollbar-thumb-purple-900/50">
        {messages.map((msg) => (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            key={msg.id}
            className={`flex gap-4 ${
              msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 shadow-lg ${
                msg.role === 'user'
                  ? 'bg-cyan-600 text-white shadow-cyan-900/50'
                  : 'bg-purple-900 text-purple-200 shadow-purple-900/50 border border-purple-500/30'
              }`}
            >
              {msg.role === 'user' ? <User size={20} /> : <Bot size={20} />}
            </div>
            <div
              className={`max-w-[85%] sm:max-w-[80%] rounded-2xl px-5 py-3.5 shadow-md ${
                msg.role === 'user'
                  ? 'bg-cyan-900/80 text-cyan-50 rounded-tr-sm border border-cyan-700/50 backdrop-blur-sm'
                  : 'bg-slate-800/80 border border-purple-500/30 text-slate-200 rounded-tl-sm backdrop-blur-sm'
              }`}
            >
              {msg.role === 'user' ? (
                <div className="whitespace-pre-wrap leading-relaxed">{msg.text}</div>
              ) : (
                <div className="markdown-body prose prose-sm sm:prose-base max-w-none prose-invert prose-p:leading-relaxed prose-pre:bg-slate-950 prose-pre:text-slate-300 prose-pre:border prose-pre:border-slate-800">
                  <ReactMarkdown>{msg.text}</ReactMarkdown>
                </div>
              )}
            </div>
          </motion.div>
        ))}
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex gap-4 flex-row"
          >
            <div className="w-10 h-10 rounded-full bg-purple-900 text-purple-200 flex items-center justify-center shrink-0 shadow-lg border border-purple-500/30">
              <Bot size={20} />
            </div>
            <div className="bg-slate-800/80 border border-purple-500/30 shadow-md rounded-2xl rounded-tl-sm px-5 py-3.5 flex items-center text-slate-400 backdrop-blur-sm">
              <Loader2 className="w-5 h-5 animate-spin text-purple-400" />
              <span className="ml-3 text-sm font-medium">Computing variables...</span>
            </div>
          </motion.div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 border-t border-purple-900/50 bg-slate-900/80 backdrop-blur-xl relative z-10">
        <form
          onSubmit={handleSubmit}
          className="max-w-4xl mx-auto flex items-end gap-3"
        >
          <div className="flex-1 bg-slate-950/50 rounded-xl border border-slate-700 shadow-inner focus-within:ring-2 focus-within:ring-cyan-500/30 focus-within:border-cyan-500/50 transition-all">
            <textarea
              rows={1}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = Math.min(e.target.scrollHeight, 200) + 'px';
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder="Transmit your message across the void..."
              className="w-full max-h-[200px] bg-transparent resize-none outline-none py-3.5 px-4 text-slate-200 placeholder:text-slate-600 block"
            />
          </div>
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="p-3.5 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-xl hover:from-cyan-500 hover:to-blue-500 disabled:opacity-50 transition-all shadow-[0_0_15px_rgba(8,145,178,0.4)] disabled:shadow-none shrink-0 flex items-center justify-center border border-cyan-400/30"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
        <p className="text-center text-xs text-slate-500 mt-3 flex items-center justify-center gap-1.5">
          <Bot size={12} className="text-purple-500" />
          The Galactic Tutor uses cosmic Socratic questioning to expand your mind.
        </p>
      </div>
    </div>
  );
}
