import React, { useEffect, useRef } from 'react';
import * as echarts from 'echarts';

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

  useEffect(() => {
    if (!containerRef.current) return;
    const chart = echarts.init(containerRef.current);
    chartRef.current = chart;

    const handleResize = () => chart.resize();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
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

    const option: echarts.EChartsOption = {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: isDark ? '#1b241e' : '#fbfaf5',
        borderColor: isDark ? 'rgba(189,139,110,0.38)' : 'rgba(153,94,73,0.35)',
        textStyle: { color: labelColor, fontSize: 12 },
        formatter: (params: unknown) => {
          const p = params as { dataType?: string; data?: { name?: string; subtitle?: string; labelText?: string } };
          if (p.dataType === 'edge') {
            return `<span>${p.data?.labelText || 'connected'}</span>`;
          }
          return `<strong>${p.data?.name ?? ''}</strong><br/><span style="opacity:0.75;font-size:11px">${
            p.data?.subtitle ?? ''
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
            const isSel = selectedNodeId === n.id;
            return {
              id: n.id,
              name: n.title,
              subtitle: n.subtitle,
              category: CATEGORY_INDEX[n.type],
              symbolSize: Math.min(36, 17 + n.degree * 4 + (isSel ? 5 : 0)),
              itemStyle: {
                borderColor: isSel ? '#d5a48a' : isDark ? '#101512' : '#f7f5ee',
                borderWidth: isSel ? 2.5 : 1.5,
                shadowBlur: isSel ? 10 : 0,
                shadowColor: isSel ? 'rgba(213,164,138,0.48)' : 'transparent',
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

    chart.setOption(option, true);
    chart.off('click');
    chart.on('click', (params) => {
      if (params.dataType === 'node' && params.data && typeof (params.data as { id?: string }).id === 'string') {
        onSelectNode((params.data as { id: string }).id);
      }
    });
  }, [nodes, edges, selectedNodeId, theme, reducedMotion, onSelectNode]);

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
