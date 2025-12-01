import React from 'react';

interface NeoCardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
}

export const NeoCard: React.FC<NeoCardProps> = ({ children, className = '', title }) => {
  return (
    <div className={`bg-white border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] p-6 ${className}`}>
      {title && (
        <h3 className="font-mono text-xl font-bold border-b-2 border-black pb-2 mb-4 uppercase tracking-tighter">
          {title}
        </h3>
      )}
      {children}
    </div>
  );
};