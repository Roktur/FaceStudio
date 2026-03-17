import React from 'react';
import { Key } from 'lucide-react';

interface HeaderProps {
  onApiKeyClick?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onApiKeyClick }) => {
  return (
    <header className="relative flex flex-col items-center justify-center py-10 space-y-2 group">
      {onApiKeyClick && (
        <button 
          onClick={onApiKeyClick}
          className="absolute right-0 top-1/2 -translate-y-1/2 p-3 text-gray-400 hover:text-neon-pink transition-all rounded-full hover:bg-white/5 opacity-0 group-hover:opacity-100 focus:opacity-100"
          title="Change API Key"
        >
          <Key className="w-5 h-5" />
        </button>
      )}
      <h1 className="text-4xl md:text-5xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-r from-neon-blue via-neon-purple to-neon-pink text-center drop-shadow-[0_0_15px_rgba(168,85,247,0.5)]">
        ⭐️ PEOPLE GENERATION ⭐️
      </h1>
      <p className="text-gray-400 text-sm md:text-base text-center max-w-md">
        Машина для ИИ ËПТ!
      </p>
    </header>
  );
};