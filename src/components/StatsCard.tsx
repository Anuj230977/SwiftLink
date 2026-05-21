import React from 'react';

interface StatsCardProps {
  id?: string;
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  accentColor?: string;
}

export function StatsCard({ id, title, value, subtitle, icon, accentColor = 'bg-blue-500' }: StatsCardProps) {
  return (
    <div
      id={id}
      className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs flex items-start space-x-4 transition-all hover:shadow-sm hover:border-slate-300"
    >
      <div className={`p-3 rounded-lg text-white ${accentColor} shrink-0 shadow-xs`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-slate-500 tracking-wider uppercase mb-1">{title}</p>
        <p className="text-2xl font-bold font-mono text-slate-850 tracking-tight leading-none mb-1">{value}</p>
        {subtitle && <p className="text-xs text-slate-400 font-medium truncate">{subtitle}</p>}
      </div>
    </div>
  );
}
