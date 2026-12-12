import React, { useEffect, useRef } from 'react';
import * as echarts from 'echarts/core';
import type { EChartsOption } from 'echarts';
import { GraphChart } from 'echarts/charts';
import { AriaComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

echarts.use([GraphChart, AriaComponent, LegendComponent, TooltipComponent, CanvasRenderer]);

export interface AtlasNodeItem {
  id: string;
  type: 'entry' | 'doc' | 'project';
  title: string;
  subtitle: string;
  tags: string[];
  route: string;
  degree: number;
}

export interface AtlasEdgeItem {
  id: string;
  sourceId: string;
  targetId: string;
  label: string;
}

interface AtlasGraphChartProps {
  nodes: AtlasNodeItem[];
  edges: AtlasEdgeItem[];
  selectedNodeId: string | null;
  theme: 'dark' | 'light';
  reducedMotion: boolean;
  onSelectNode: (id: string) => void;
}

const CATEGORY_INDEX: Record<AtlasNodeItem['type'], number> = {
  entry: 0,
  doc: 1,
  project: 2,
};

function escapeTooltipText(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[character];
  });
}

export const AtlasGraphChart: React.FC<AtlasGraphChartProps> = ({
  nodes,
  edges,
  selectedNodeId,
  theme,
  reducedMotion,
  onSelectNode,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const onSelectNodeRef = useRef(onSelectNode);
  onSelectNodeRef.current = onSelectNode;

  useEffect(() => {
    if (!containerRef.current) return;
    const chart = echarts.init(containerRef.current);
    chartRef.current = chart;

    const resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => chart.resize())
      : null;
    resizeObserver?.observe(containerRef.current);
    const handleResize = () => chart.resize();
    if (!resizeObserver) window.addEventListener('resize', handleResize);
    chart.on('click', (params) => {
      if (params.dataType !== 'node' || !params.data) return;
      const id = (params.data as { id?: unknown }).id;
      if (typeof id === 'string') onSelectNodeRef.current(id);
    });

    return () => {
      resizeObserver?.disconnect();
      if (!resizeObserver) window.removeEventListener('resize', handleResize);
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    const isDark = theme === 'dark';
    const labelColor = isDark ? '#f1e8d9' : '#4d4034';
    const edgeColor = isDark ? 'rgba(218, 157, 103, 0.34)' : 'rgba(103, 73, 45, 0.24)';

    const option: EChartsOption = {
      backgroundColor: 'transparent',
      aria: {
        enabled: true,
        description: `An interactive knowledge graph with ${nodes.length} items and ${edges.length} connections. Use the index list to browse items with the keyboard.`,
        decal: { show: true },
      },
      tooltip: {
        trigger: 'item',
        backgroundColor: isDark ? '#2b221a' : '#fff9ed',
        borderColor: isDark ? 'rgba(213,76,53,0.48)' : 'rgba(169,45,30,0.38)',
        textStyle: { color: labelColor, fontSize: 12 },
        formatter: (params: unknown) => {
          const p = params as { dataType?: string; data?: { name?: string; subtitle?: string; labelText?: string } };
          if (p.dataType === 'edge') {
            return `<span>${escapeTooltipText(p.data?.labelText || 'connected')}</span>`;
          }
          return `<strong>${escapeTooltipText(p.data?.name ?? '')}</strong><br/><span style="opacity:0.75;font-size:11px">${
            escapeTooltipText(p.data?.subtitle ?? '')
          }</span>`;
        },
      },
      legend: {
        top: 12,
        left: 16,
        textStyle: { color: labelColor, fontSize: 11 },
        data: ['Journal Entries', 'Library Notes', 'Studio Projects'],
      },
      series: [
        {
          type: 'graph',
          layout: 'force',
          roam: true,
          draggable: true,
          animation: !reducedMotion,
          emphasis: {
            focus: 'adjacency',
            lineStyle: { width: 2.5, color: isDark ? '#e2745d' : '#a92d1e' },
          },
          categories: [
            { name: 'Journal Entries', itemStyle: { color: isDark ? '#e2745d' : '#bd3926' } },
            { name: 'Library Notes', itemStyle: { color: isDark ? '#a7bc91' : '#59734f' } },
            { name: 'Studio Projects', itemStyle: { color: isDark ? '#d0ad70' : '#9b753b' } },
          ],
          force: {
            repulsion: 260,
            gravity: 0.08,
            edgeLength: [90, 165],
            layoutAnimation: !reducedMotion,
          },
          data: nodes.map((n) => {
            return {
              id: n.id,
              name: n.title,
              subtitle: n.subtitle,
              category: CATEGORY_INDEX[n.type],
              symbolSize: Math.min(36, 17 + n.degree * 4),
              itemStyle: {
                borderColor: isDark ? '#17120e' : '#fbf5e9',
                borderWidth: 1.5,
              },
              label: {
                show: true,
                position: 'bottom',
                color: labelColor,
                fontFamily: 'Newsreader Variable, Georgia, serif',
                fontSize: 11,
                formatter: (val: { name: string }) =>
                  val.name.length > 22 ? `${val.name.slice(0, 20)}…` : val.name,
              },
            };
          }),
          links: edges.map((e) => ({
            source: e.sourceId,
            target: e.targetId,
            labelText: e.label,
            lineStyle: {
              color: edgeColor,
              width: 1.5,
              curveness: 0.14,
            },
          })),
        },
      ],
    };

    chart.setOption(option, { notMerge: true, lazyUpdate: true });
  }, [nodes, edges, theme, reducedMotion]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    chart.dispatchAction({ type: 'downplay', seriesIndex: 0 });
    const dataIndex = nodes.findIndex((node) => node.id === selectedNodeId);
    if (dataIndex >= 0) chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex });
  }, [nodes, selectedNodeId]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label="Interactive knowledge constellation graph"
      className="w-full h-[460px] sm:h-[540px]"
    />
  );
};

export default AtlasGraphChart;
