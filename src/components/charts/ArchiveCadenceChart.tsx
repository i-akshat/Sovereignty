import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as echarts from 'echarts/core';
import type { EChartsOption } from 'echarts';
import { BarChart } from 'echarts/charts';
import { AriaComponent, GridComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import type { JournalEntry } from '../../types/sovereignty';

echarts.use([BarChart, AriaComponent, GridComponent, TooltipComponent, CanvasRenderer]);

interface ArchiveCadenceChartProps {
  entries: JournalEntry[];
  theme: 'dark' | 'light';
  reducedMotion: boolean;
}

type WritingMeasure = 'entries' | 'words';

export const ArchiveCadenceChart: React.FC<ArchiveCadenceChartProps> = ({
  entries,
  theme,
  reducedMotion,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const [measure, setMeasure] = useState<WritingMeasure>('entries');

  const months = useMemo(() => {
    const totals = new Map<string, { entries: number; words: number }>();
    for (const entry of entries) {
      const key = entry.entryDate.slice(0, 7);
      const total = totals.get(key) ?? { entries: 0, words: 0 };
      total.entries += 1;
      total.words += entry.wordCount || 0;
      totals.set(key, total);
    }

    const now = new Date();
    const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const newestDate = entries.reduce(
      (latest, entry) => entry.entryDate > latest ? entry.entryDate : latest,
      entries[0]?.entryDate ?? '',
    );
    const newestMonthDate = newestDate ? new Date(`${newestDate}T12:00:00`) : currentMonth;
    const activityEnd = new Date(
      newestMonthDate.getFullYear(),
      newestMonthDate.getMonth(),
      1,
    );
    if (activityEnd > currentMonth) activityEnd.setTime(currentMonth.getTime());
    return Array.from({ length: 12 }, (_, index) => {
      const date = new Date(activityEnd.getFullYear(), activityEnd.getMonth() - 11 + index, 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      return {
        key,
        label: date.toLocaleDateString(undefined, { month: 'short' }),
        detail: date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
        entries: totals.get(key)?.entries ?? 0,
        words: totals.get(key)?.words ?? 0,
      };
    });
  }, [entries]);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const chart = echarts.init(element, undefined, { renderer: 'canvas' });
    chartRef.current = chart;
    const resizeChart = () => chart.resize();
    const resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(resizeChart)
      : null;
    resizeObserver?.observe(element);
    if (!resizeObserver) window.addEventListener('resize', resizeChart);

    return () => {
      resizeObserver?.disconnect();
      if (!resizeObserver) window.removeEventListener('resize', resizeChart);
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    const isDark = theme === 'dark';
    const textColor = isDark ? '#c8bba8' : '#665746';
    const splitLine = isDark ? 'rgba(241,232,217,0.12)' : 'rgba(51,37,25,0.12)';
    const chartInk = isDark ? '#f1e8d9' : '#4d4034';
    const chartAccent = isDark ? '#e2745d' : '#a92d1e';
    const values = months.map((month) => month[measure]);
    const total = values.reduce((sum, value) => sum + value, 0);
    const unit = measure === 'entries' ? 'pages' : 'words';

    const option: EChartsOption = {
      backgroundColor: 'transparent',
      animation: !reducedMotion,
      animationDurationUpdate: reducedMotion ? 0 : 320,
      aria: {
        enabled: true,
        description: `A bar chart showing ${unit} written each month over the last 12 months. ${total.toLocaleString()} ${unit} in total.`,
        decal: { show: true },
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: isDark ? '#2b221a' : '#fff9ed',
        borderColor: isDark ? 'rgba(213,76,53,0.48)' : 'rgba(169,45,30,0.38)',
        textStyle: { color: chartInk, fontSize: 12 },
        formatter: (params: unknown) => {
          const point = Array.isArray(params) ? params[0] as { dataIndex?: number; value?: number } : null;
          const month = point?.dataIndex === undefined ? undefined : months[point.dataIndex];
          const value = point?.value ?? 0;
          return month ? `${month.detail}<br/><strong>${Number(value).toLocaleString()} ${unit}</strong>` : '';
        },
      },
      grid: { left: 46, right: 14, top: 14, bottom: 30, containLabel: true },
      xAxis: {
        type: 'category',
        data: months.map((month) => month.label),
        boundaryGap: true,
        axisLabel: { color: textColor, fontSize: 10, interval: 0 },
        axisLine: { lineStyle: { color: splitLine } },
        axisTick: { show: false },
      },
      yAxis: {
        type: 'value',
        name: measure === 'entries' ? 'Pages' : 'Words',
        nameTextStyle: { color: textColor, fontSize: 10, padding: [0, 0, 8, 0] },
        minInterval: 1,
        axisLabel: { color: textColor, fontSize: 10 },
        axisLine: { show: false },
        splitLine: { lineStyle: { color: splitLine, type: 'dashed' } },
      },
      series: [
        {
          name: measure === 'entries' ? 'Pages written' : 'Words written',
          type: 'bar',
          barMaxWidth: 30,
          showBackground: true,
          backgroundStyle: { color: isDark ? 'rgba(241,232,217,0.035)' : 'rgba(51,37,25,0.035)', borderRadius: [3, 3, 0, 0] },
          itemStyle: { color: chartAccent, borderRadius: [3, 3, 0, 0] },
          emphasis: { itemStyle: { color: isDark ? '#f08a6f' : '#c13a27' } },
          data: values,
        },
      ],
    };

    chart.setOption(option, { notMerge: true, lazyUpdate: true });
  }, [months, measure, theme, reducedMotion]);

  if (!entries.length) return null;

  return (
    <div className="archive-cadence">
      <div className="archive-cadence-heading">
        <div>
          <span className="home-kicker">YOUR WRITING, OVER TIME</span>
          <h3 className="archive-cadence-title">A year in pages</h3>
          <span className="archive-cadence-period">{months[0]?.detail} — {months[11]?.detail}</span>
        </div>
        <div className="archive-cadence-switch" role="group" aria-label="Writing measure">
          {(['entries', 'words'] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={measure === option}
              onClick={() => setMeasure(option)}
            >
              {option === 'entries' ? 'Pages' : 'Words'}
            </button>
          ))}
        </div>
      </div>
      <div
        ref={containerRef}
        role="img"
        aria-label={`Monthly writing activity for the last 12 months, measured in ${measure}.`}
        className="w-full h-48"
      />
    </div>
  );
};

export default ArchiveCadenceChart;
