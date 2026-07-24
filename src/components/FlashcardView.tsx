import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Flashcard } from '../types';

export default function FlashcardView({ card }: { card: Flashcard }) {
  const [isFlipped, setIsFlipped] = useState(false);

  return (
    <div 
      className="relative w-full h-40 cursor-pointer perspective-1000"
      onClick={() => setIsFlipped(!isFlipped)}
    >
      <motion.div
        className="w-full h-full preserve-3d"
        animate={{ rotateX: isFlipped ? 180 : 0 }}
        transition={{ duration: 0.4, type: "spring", stiffness: 260, damping: 20 }}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Front */}
        <div 
          className="absolute inset-0 w-full h-full bg-slate-900/80 backdrop-blur-sm border border-pink-500/30 rounded-xl shadow-[0_0_20px_rgba(244,114,182,0.1)] p-4 flex flex-col items-center justify-center text-center backface-hidden"
          style={{ backfaceVisibility: 'hidden' }}
        >
          <span className="text-xs font-bold text-pink-500 uppercase tracking-wider mb-2 drop-shadow-[0_0_8px_rgba(236,72,153,0.8)]">Query</span>
          <p className="text-pink-100 font-medium">{card.front}</p>
        </div>

        {/* Back */}
        <div 
          className="absolute inset-0 w-full h-full bg-cyan-950/80 backdrop-blur-sm border border-cyan-500/50 rounded-xl shadow-[0_0_20px_rgba(34,211,238,0.2)] p-4 flex flex-col items-center justify-center text-center backface-hidden"
          style={{ backfaceVisibility: 'hidden', transform: 'rotateX(180deg)' }}
        >
          <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-2 drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]">Data</span>
          <p className="text-cyan-50 font-medium">{card.back}</p>
        </div>
      </motion.div>
    </div>
  );
}
