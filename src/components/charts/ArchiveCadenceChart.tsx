import React, { useEffect, useMemo, useRef } from 'react';
import * as echarts from 'echarts';
import type { JournalEntry } from '../../types/sovereignty';

interface ArchiveCadenceChartProps {
  entries: JournalEntry[];
  theme: 'dark' | 'light';
  reducedMotion: boolean;
}

export const ArchiveCadenceChart: React.FC<ArchiveCadenceChartProps> = ({ entries, theme, reducedMotion }) => {
  const ref = useRef<HTMLDivElement>(null);

  const monthlyStats = useMemo(() => {
    const counts = new Map<string, { entries: number; words: number }>();
    for (const e of entries) {
      const ym = e.entryDate.slice(0, 7);
      const curr = counts.get(ym) ?? { entries: 0, words: 0 };
      curr.entries += 1;
      curr.words += e.wordCount || 0;
      counts.set(ym, curr);
    }
    return Array.from(counts.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12);
  }, [entries]);

  useEffect(() => {
    if (!ref.current || monthlyStats.length === 0) return;
    const chart = echarts.init(ref.current);
    const isDark = theme === 'dark';
    const textColor = isDark ? '#b8beb4' : '#5d655d';
    const splitLine = isDark ? 'rgba(224,231,218,0.11)' : 'rgba(37,42,37,0.09)';

    chart.setOption({
      backgroundColor: 'transparent',
      animation: !reducedMotion,
      animationDurationUpdate: reducedMotion ? 0 : 320,
      tooltip: {
        trigger: 'axis',
        backgroundColor: isDark ? '#1b241e' : '#fbfaf5',
        borderColor: isDark ? 'rgba(189,139,110,0.38)' : 'rgba(153,94,73,0.35)',
        textStyle: { color: isDark ? '#efeee6' : '#252a25', fontSize: 12 },
      },
      grid: { left: 40, right: 20, top: 24, bottom: 28 },
      xAxis: {
        type: 'category',
        data: monthlyStats.map(([ym]) => ym),
        axisLabel: { color: textColor, fontSize: 11 },
        axisLine: { lineStyle: { color: splitLine } },
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: { color: textColor, fontSize: 11 },
        splitLine: { lineStyle: { color: splitLine } },
      },
      series: [
        {
          name: 'Entries Written',
          type: 'bar',
          barMaxWidth: 28,
          itemStyle: {
            color: '#bd8b6e',
            borderRadius: [3, 3, 0, 0],
          },
          data: monthlyStats.map(([, val]) => val.entries),
        },
      ],
    });

    const onResize = () => chart.resize();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      chart.dispose();
    };
  }, [monthlyStats, theme, reducedMotion]);

  if (monthlyStats.length === 0) return null;

  return <div ref={ref} role="img" className="w-full h-44" aria-label="Entries per month chart" />;
};

export default ArchiveCadenceChart;
