import React, { useEffect, useMemo, useRef } from 'react';
import * as echarts from 'echarts/core';
import type { EChartsOption } from 'echarts';
import { BarChart, LineChart } from 'echarts/charts';
import { AriaComponent, GridComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import type { JournalEntry, UserSettings } from '../../types/sovereignty';

echarts.use([BarChart, LineChart, AriaComponent, GridComponent, TooltipComponent, CanvasRenderer]);

const MOODS = [
  ['calm', 'Calm', '#7d8a69'],
  ['bright', 'Bright', '#c67543'],
  ['grateful', 'Grateful', '#a0a05f'],
  ['tender', 'Tender', '#b86658'],
  ['anxious', 'Anxious', '#a18455'],
  ['heavy', 'Heavy', '#74716d'],
  ['hopeful', 'Hopeful', '#b3924f'],
  ['mixed', 'Mixed', '#9b7663'],
] as const;

interface InsightsChartsProps {
  entries: JournalEntry[];
  theme: UserSettings['theme'];
  reducedMotion: boolean;
}

export const InsightsCharts: React.FC<InsightsChartsProps> = ({ entries, theme, reducedMotion }) => {
  const moodElement = useRef<HTMLDivElement>(null);
  const activityElement = useRef<HTMLDivElement>(null);
  const moodChart = useRef<echarts.ECharts | null>(null);
  const activityChart = useRef<echarts.ECharts | null>(null);
  const aggregates = useMemo(() => {
    const moods = Object.fromEntries(MOODS.map(([id]) => [id, 0])) as Record<(typeof MOODS)[number][0], number>;
    const months = new Map<string, { entries: number; words: number }>();
    entries.forEach((entry) => {
      if (entry.mood) moods[entry.mood] += 1;
      const key = entry.entryDate.slice(0, 7);
      const total = months.get(key) ?? { entries: 0, words: 0 };
      total.entries += 1;
      total.words += entry.wordCount || 0;
      months.set(key, total);
    });
    const now = new Date();
    const series = Array.from({ length: 12 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 11 + index, 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      return {
        label: date.toLocaleDateString(undefined, { month: 'short' }),
        detail: date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
        ...(months.get(key) ?? { entries: 0, words: 0 }),
      };
    });
    return { moods, series };
  }, [entries]);

  useEffect(() => {
    const moodNode = moodElement.current;
    const activityNode = activityElement.current;
    if (!moodNode || !activityNode) return;
    const mood = echarts.init(moodNode, undefined, { renderer: 'canvas' });
    const activity = echarts.init(activityNode, undefined, { renderer: 'canvas' });
    moodChart.current = mood;
    activityChart.current = activity;
    const resize = () => { mood.resize(); activity.resize(); };
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    observer?.observe(moodNode);
    observer?.observe(activityNode);
    if (!observer) window.addEventListener('resize', resize);
    return () => {
      observer?.disconnect();
      if (!observer) window.removeEventListener('resize', resize);
      mood.dispose();
      activity.dispose();
      moodChart.current = null;
      activityChart.current = null;
    };
  }, []);

  useEffect(() => {
    const mood = moodChart.current;
    const activity = activityChart.current;
    if (!mood || !activity) return;
    const dark = theme === 'dark';
    const text = dark ? '#c8bba8' : '#665746';
    const grid = dark ? 'rgba(241,232,217,0.12)' : 'rgba(51,37,25,0.12)';
    const chartInk = dark ? '#f1e8d9' : '#4d4034';
    const chartAccent = dark ? '#e2745d' : '#a92d1e';
    const animation = !reducedMotion;
    mood.setOption({
      backgroundColor: 'transparent',
      animation,
      animationDurationUpdate: animation ? 420 : 0,
      aria: { enabled: true, description: 'Counts of private journal entries by selected mood.' },
      grid: { left: 76, right: 20, top: 6, bottom: 8, containLabel: true },
      xAxis: { type: 'value', minInterval: 1, axisLabel: { color: text, fontSize: 10 }, splitLine: { lineStyle: { color: grid, type: 'dashed' } } },
      yAxis: { type: 'category', data: [...MOODS].reverse().map(([, label]) => label), axisLabel: { color: text, fontSize: 11 }, axisLine: { show: false }, axisTick: { show: false } },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: dark ? '#2b221a' : '#fff9ed', borderColor: chartAccent, textStyle: { color: chartInk }, formatter: (params: unknown) => {
        const item = Array.isArray(params) ? params[0] as { axisValue?: string; value?: number } : null;
        return item ? `${item.axisValue}<br/><strong>${Number(item.value ?? 0)} ${Number(item.value) === 1 ? 'page' : 'pages'}</strong>` : '';
      } },
      series: [{ type: 'bar', barMaxWidth: 16, data: [...MOODS].reverse().map(([id, label, color]) => ({ value: aggregates.moods[id], name: label, itemStyle: { color, borderRadius: [0, 4, 4, 0] } })) }],
    } satisfies EChartsOption, { notMerge: true, lazyUpdate: true });
    activity.setOption({
      backgroundColor: 'transparent',
      animation,
      animationDurationUpdate: animation ? 420 : 0,
      aria: { enabled: true, description: 'Monthly journal entries over the last twelve months.' },
      grid: { left: 34, right: 14, top: 14, bottom: 26, containLabel: true },
      xAxis: { type: 'category', data: aggregates.series.map((item) => item.label), axisLabel: { color: text, fontSize: 10, interval: 0 }, axisLine: { lineStyle: { color: grid } }, axisTick: { show: false } },
      yAxis: { type: 'value', minInterval: 1, axisLabel: { color: text, fontSize: 10 }, axisLine: { show: false }, splitLine: { lineStyle: { color: grid, type: 'dashed' } } },
      tooltip: { trigger: 'axis', backgroundColor: dark ? '#2b221a' : '#fff9ed', borderColor: chartAccent, textStyle: { color: chartInk }, formatter: (params: unknown) => {
        const item = Array.isArray(params) ? params[0] as { dataIndex?: number; value?: number } : null;
        const month = item?.dataIndex === undefined ? undefined : aggregates.series[item.dataIndex];
        return month ? `${month.detail}<br/><strong>${Number(item?.value ?? 0)} ${Number(item?.value) === 1 ? 'page' : 'pages'}</strong>` : '';
      } },
      series: [{ type: 'line', smooth: 0.22, symbol: 'circle', symbolSize: 6, lineStyle: { color: chartAccent, width: 2 }, itemStyle: { color: chartAccent, borderColor: dark ? '#211a14' : '#fbf5e9', borderWidth: 2 }, areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: dark ? 'rgba(213,76,53,0.22)' : 'rgba(193,58,39,0.18)' }, { offset: 1, color: 'rgba(193,58,39,0.012)' }] } }, data: aggregates.series.map((item) => item.entries) }],
    } satisfies EChartsOption, { notMerge: true, lazyUpdate: true });
  }, [aggregates, theme, reducedMotion]);

  return (
    <div className="insights-charts-grid">
      <section className="insights-chart-panel" aria-labelledby="mood-chart-heading">
        <div className="insights-chart-heading"><div><span className="home-kicker">THE WEATHER WITHIN</span><h2 id="mood-chart-heading">Pages by mood</h2></div><span>{entries.filter((entry) => entry.mood).length} marked</span></div>
        <div ref={moodElement} className="insights-chart-canvas" role="img" aria-label="Journal entries grouped by mood" />
      </section>
      <section className="insights-chart-panel" aria-labelledby="activity-chart-heading">
        <div className="insights-chart-heading"><div><span className="home-kicker">A QUIET RHYTHM</span><h2 id="activity-chart-heading">Writing across the year</h2></div><span>12 months</span></div>
        <div ref={activityElement} className="insights-chart-canvas" role="img" aria-label="Monthly writing activity for the last twelve months" />
      </section>
    </div>
  );
};

export default InsightsCharts;
