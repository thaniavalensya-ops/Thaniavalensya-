import { useState } from 'react';
import { motion } from 'motion/react';
import type { MonthlyTrendPoint } from '../types/kol';
import { formatCompactNumber } from '../utils/kolEngine';

interface TrendAreaChartProps {
  data: MonthlyTrendPoint[];
  metric: 'engagementRate' | 'followers' | 'reach';
}

export function TrendAreaChart({ data, metric }: TrendAreaChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-[#655980]">
        Belum ada data tren bulanan untuk ditampilkan.
      </div>
    );
  }

  const width = 620;
  const height = 220;
  const padLeft = 48;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 34;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const values = data.map((d) => d[metric]);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const padding = (rawMax - rawMin) * 0.22 || (rawMax * 0.1 || 1);
  const minVal = Math.max(0, rawMin - padding);
  const maxVal = rawMax + padding;
  const range = maxVal - minVal || 1;

  const points = data.map((d, i) => {
    const x = padLeft + (i / Math.max(1, data.length - 1)) * chartW;
    const y = padTop + chartH - ((d[metric] - minVal) / range) * chartH;
    return { x, y, item: d };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} Z`;

  const yTicks = [0, 0.5, 1].map((t) => {
    const val = minVal + t * range;
    const y = padTop + chartH - t * chartH;
    return { val, y };
  });

  const formatTick = (val: number) => {
    if (metric === 'engagementRate') return `${val.toFixed(1)}%`;
    return formatCompactNumber(Math.round(val));
  };

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];
  const animationKey = `${metric}-${data.map((d) => d[metric]).join('-')}`;

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs text-[#655980]">
        <span>
          Periode: <strong className="text-[#251942] font-medium">{activePoint.item.month} 2026</strong>
        </span>
        <div className="flex items-center gap-3 font-mono-num">
          <span>
            Pengikut: <strong className="text-[#251942]">{formatCompactNumber(activePoint.item.followers)}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            ER: <strong className="text-[#6B49C0]">{activePoint.item.engagementRate.toFixed(2)}%</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Jangkauan: <strong className="text-[#251942]">{formatCompactNumber(activePoint.item.reach)}</strong>
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-52 overflow-visible"
        role="img"
        aria-label="Grafik tren performa bulanan KOL"
      >
        <defs>
          <linearGradient id="kolTrendFill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#B9A1FF" stopOpacity="0.52" />
            <stop offset="65%" stopColor="#F5C5E8" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#F5C5E8" stopOpacity="0.03" />
          </linearGradient>
          <linearGradient id="kolTrendStroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#7A56D4" />
            <stop offset="55%" stopColor="#9274D8" />
            <stop offset="100%" stopColor="#D678B8" />
          </linearGradient>
        </defs>

        {yTicks.map((tick, idx) => (
          <g key={idx}>
            <line
              x1={padLeft}
              y1={tick.y}
              x2={width - padRight}
              y2={tick.y}
              stroke="rgba(146, 116, 216, 0.16)"
              strokeDasharray="4 4"
            />
            <text
              x={padLeft - 8}
              y={tick.y + 4}
              textAnchor="end"
              className="fill-[#655980] text-[10px]"
              style={{ fontFamily: 'JetBrains Mono, monospace' }}
            >
              {formatTick(tick.val)}
            </text>
          </g>
        ))}

        <motion.path
          key={`area-${animationKey}`}
          d={areaPath}
          fill="url(#kolTrendFill)"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
        />
        <motion.path
          key={`line-${animationKey}`}
          d={linePath}
          fill="none"
          stroke="url(#kolTrendStroke)"
          strokeWidth="2.85"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0.4 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        />

        {points.map((pt, idx) => {
          const isActive = hoveredIdx === idx || (hoveredIdx === null && idx === points.length - 1);
          return (
            <g
              key={pt.item.month}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <rect
                x={pt.x - chartW / data.length / 2}
                y={padTop}
                width={chartW / data.length}
                height={chartH + padBottom}
                fill="transparent"
              />
              {isActive && (
                <line
                  x1={pt.x}
                  y1={padTop}
                  x2={pt.x}
                  y2={padTop + chartH}
                  stroke="rgba(146, 116, 216, 0.38)"
                  strokeWidth="1"
                />
              )}
              {isActive && (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={10}
                  fill="rgba(185, 161, 255, 0.28)"
                />
              )}
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isActive ? 5.5 : 3.5}
                fill={isActive ? '#7E5CD6' : '#FFFFFF'}
                stroke="#7E5CD6"
                strokeWidth="2"
                style={{ transition: 'r 160ms ease' }}
              />
              <text
                x={pt.x}
                y={height - 10}
                textAnchor="middle"
                className={`text-[11px] ${isActive ? 'fill-[#251942] font-semibold' : 'fill-[#655980]'}`}
              >
                {pt.item.month}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

interface AuthenticityDonutProps {
  realPct: number;
  massPct: number;
  botPct: number;
}

export function AuthenticityDonut({ realPct, massPct, botPct }: AuthenticityDonutProps) {
  const size = 156;
  const strokeWidth = 16;
  const center = size / 2;
  const radius = center - strokeWidth / 2 - 4;
  const circumference = 2 * Math.PI * radius;

  const realDash = (realPct / 100) * circumference;
  const massDash = (massPct / 100) * circumference;
  const botDash = (botPct / 100) * circumference;

  return (
    <div className="flex items-center gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <defs>
            <linearGradient id="authRealGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#7A56D4" />
              <stop offset="100%" stopColor="#B9A1FF" />
            </linearGradient>
          </defs>
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="rgba(185, 161, 255, 0.18)"
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="url(#authRealGrad)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            initial={{ strokeDasharray: `0 ${circumference}` }}
            animate={{ strokeDasharray: `${realDash} ${circumference}` }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            strokeDashoffset={0}
          />
          <motion.circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#F5C5E8"
            strokeWidth={strokeWidth}
            initial={{ strokeDasharray: `0 ${circumference}` }}
            animate={{ strokeDasharray: `${massDash} ${circumference}` }}
            transition={{ duration: 0.7, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            strokeDashoffset={-realDash}
          />
          <motion.circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#D9468F"
            strokeWidth={strokeWidth}
            initial={{ strokeDasharray: `0 ${circumference}` }}
            animate={{ strokeDasharray: `${botDash} ${circumference}` }}
            transition={{ duration: 0.7, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
            strokeDashoffset={-(realDash + massDash)}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <motion.span
            key={realPct}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25 }}
            className="font-display text-2xl font-bold text-[#251942] font-mono-num"
          >
            {realPct}%
          </motion.span>
          <span className="text-[11px] text-[#655980]">Audiens Asli</span>
        </div>
      </div>

      <div className="flex-1 space-y-2.5 text-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-[#2A2438]">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#8668DC] shrink-0" />
            Pengikut Organik Asli
          </span>
          <span className="font-mono-num font-semibold text-[#251942]">{realPct}%</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-[#2A2438]">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#F5C5E8] border border-[#D895C6] shrink-0" />
            Pengikut Massal Pasif
          </span>
          <span className="font-mono-num font-semibold text-[#251942]">{massPct}%</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-[#2A2438]">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#D9468F] shrink-0" />
            Indikasi Bot / Tidak Aktif
          </span>
          <span className="font-mono-num font-semibold text-[#9F1239]">{botPct}%</span>
        </div>
      </div>
    </div>
  );
}

interface SentimentBarProps {
  positivePct: number;
  neutralPct: number;
  negativePct: number;
}

export function SentimentDistributionBar({ positivePct, neutralPct, negativePct }: SentimentBarProps) {
  return (
    <div className="space-y-2.5">
      <div className="h-3 w-full rounded-full overflow-hidden flex bg-[#EDE7FE]">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${positivePct}%` }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          style={{ background: 'linear-gradient(90deg, #7E5CD6 0%, #B9A1FF 100%)' }}
          className="h-full"
          title={`Positif ${positivePct}%`}
        />
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${neutralPct}%` }}
          transition={{ duration: 0.55, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
          style={{ backgroundColor: '#F5C5E8' }}
          className="h-full"
          title={`Netral ${neutralPct}%`}
        />
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${negativePct}%` }}
          transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          style={{ backgroundColor: '#D9468F' }}
          className="h-full"
          title={`Negatif ${negativePct}%`}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#655980]">
        <span className="font-mono-num">
          Positif <strong className="text-[#251942]">{positivePct}%</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span className="font-mono-num">
          Netral <strong className="text-[#251942]">{neutralPct}%</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span className="font-mono-num">
          Negatif <strong className="text-[#9F1239]">{negativePct}%</strong>
        </span>
      </div>
    </div>
  );
}
