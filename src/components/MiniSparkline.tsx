import {useId} from 'react';
import {Area, AreaChart, ResponsiveContainer, YAxis} from 'recharts';
import type {CandlePoint} from '../types';

interface MiniSparklineProps {
  candles: CandlePoint[];
  positive: boolean;
  height?: number;
}

export function MiniSparkline({candles, positive, height = 42}: MiniSparklineProps) {
  const uid = useId().replace(/:/g, '');
  if (!candles || candles.length < 2) {
    return (
      <div
        className="w-full flex items-center justify-center text-[11px] text-slate-400"
        style={{height}}
      >
        —
      </div>
    );
  }

  const stroke = positive ? '#16A34A' : '#DC2626';
  const fillId = `spark_${uid}`;

  const data = candles.map((c) => ({date: c.date, close: c.close}));

  return (
    <div style={{width: '100%', height}}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{top: 3, right: 2, left: 2, bottom: 3}}>
          <defs>
            <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={stroke} stopOpacity={0.22} />
              <stop offset="95%" stopColor={stroke} stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis domain={['dataMin', 'dataMax']} hide />
          <Area
            type="monotone"
            dataKey="close"
            stroke={stroke}
            strokeWidth={2}
            fill={`url(#${fillId})`}
            dot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
