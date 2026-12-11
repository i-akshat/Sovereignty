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
    const labelColor = isDark ? '#efeee6' : '#252a25';
    const edgeColor = isDark ? 'rgba(189, 139, 110, 0.32)' : 'rgba(153, 94, 73, 0.34)';

    const option: EChartsOption = {
      backgroundColor: 'transparent',
      aria: {
        enabled: true,
        description: `An interactive knowledge graph with ${nodes.length} items and ${edges.length} connections. Use the index list to browse items with the keyboard.`,
        decal: { show: true },
      },
      tooltip: {
        trigger: 'item',
        backgroundColor: isDark ? '#1b241e' : '#fbfaf5',
        borderColor: isDark ? 'rgba(189,139,110,0.38)' : 'rgba(153,94,73,0.35)',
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
            lineStyle: { width: 2.5, color: '#d5a48a' },
          },
          categories: [
            { name: 'Journal Entries', itemStyle: { color: '#bd8b6e' } },
            { name: 'Library Notes', itemStyle: { color: '#84a1b1' } },
            { name: 'Studio Projects', itemStyle: { color: '#91a582' } },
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
                borderColor: isDark ? '#101512' : '#f7f5ee',
                borderWidth: 1.5,
              },
              label: {
                show: true,
                position: 'bottom',
                color: labelColor,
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
