import React, { useEffect, useMemo, useRef } from 'react';
import * as echarts from 'echarts';
import type { JournalEntry } from '../../types/sovereignty';

interface ArchiveCadenceChartProps {
  entries: JournalEntry[];
  theme: 'dark' | 'light';
}

export const ArchiveCadenceChart: React.FC<ArchiveCadenceChartProps> = ({ entries, theme }) => {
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
    const textColor = isDark ? '#B7AE9E' : '#564F45';
    const splitLine = isDark ? 'rgba(216,185,121,0.1)' : 'rgba(28,25,21,0.08)';

    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: isDark ? '#14141B' : '#FCF9F2',
        borderColor: isDark ? 'rgba(216,185,121,0.35)' : 'rgba(143,104,49,0.35)',
        textStyle: { color: isDark ? '#F4EEE3' : '#1C1915', fontSize: 12 },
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
            color: '#C8A263',
            borderRadius: [4, 4, 0, 0],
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
  }, [monthlyStats, theme]);

  if (monthlyStats.length === 0) return null;

  return <div ref={ref} className="w-full h-44" aria-label="Entries per month chart" />;
};

export default ArchiveCadenceChart;
