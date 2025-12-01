import React from 'react';
import { Rating } from '../../types';

interface NeoRatingGroupProps {
  currentRating: Rating;
  isDark: boolean;
  onRate: (rating: Rating) => void;
  onToggleDark: (isDark: boolean) => void;
}

export const NeoRatingGroup: React.FC<NeoRatingGroupProps> = ({ currentRating, isDark, onRate, onToggleDark }) => {
  
  const ratings = [
    { value: Rating.Great, label: 'GREAT', color: 'bg-green-400', shape: 'rounded-none' },
    { value: Rating.Okay, label: 'OKAY', color: 'bg-blue-300', shape: 'rounded-tl-xl rounded-br-xl' },
    { value: Rating.Common, label: 'COMMON', color: 'bg-yellow-300', shape: 'rounded-full' },
    { value: Rating.Twisted, label: 'TWISTED', color: 'bg-orange-400', shape: 'skew-x-6' },
    { value: Rating.Nonsense, label: 'NONSENSE', color: 'bg-red-500 text-white', shape: 'rounded-lg rotate-1' },
  ];

  return (
    <div className="flex flex-wrap gap-3 items-center">
      <div className="flex flex-wrap gap-2">
        {ratings.map((r) => (
          <button
            key={r.value}
            onClick={() => onRate(r.value)}
            className={`
              ${r.shape} px-3 py-1 font-mono text-xs font-bold border-2 border-black transition-all transform active:scale-95
              ${currentRating === r.value ? `${r.color} shadow-[2px_2px_0px_0px_black] -translate-y-1` : 'bg-white hover:bg-gray-100 opacity-70 hover:opacity-100'}
            `}
            title={r.value}
          >
            {r.label}
          </button>
        ))}
      </div>
      
      <div className="h-6 w-px bg-black/20 mx-1"></div>

      <label className="flex items-center gap-2 cursor-pointer select-none group">
        <div className={`
          w-6 h-6 border-2 border-black flex items-center justify-center transition-colors
          ${isDark ? 'bg-purple-600 text-white' : 'bg-white group-hover:bg-purple-100'}
        `}>
          {isDark && "💀"}
        </div>
        <input 
          type="checkbox" 
          className="hidden" 
          checked={isDark} 
          onChange={(e) => onToggleDark(e.target.checked)} 
        />
        <span className={`font-mono text-xs font-bold ${isDark ? 'text-purple-700' : 'text-gray-500'}`}>DARK?</span>
      </label>
    </div>
  );
};