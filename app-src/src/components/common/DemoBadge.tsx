import React from 'react';

interface DemoBadgeProps {
  label?: string;
  className?: string;
}

export const DemoBadge: React.FC<DemoBadgeProps> = ({ label = 'DEMO DATA', className = '' }) => {
  return (
    <span
      className={`inline-flex items-center text-[10px] font-semibold tracking-wider uppercase text-amber-700 bg-amber-50 border border-amber-200/80 px-1.5 py-0.5 rounded ${className}`}
      title="Realistic demonstration data calibrated for Bangladesh RMG sector"
    >
      {label}
    </span>
  );
};
