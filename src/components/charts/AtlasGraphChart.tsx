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
    const labelColor = isDark ? '#F4EEE3' : '#1C1915';
    const edgeColor = isDark ? 'rgba(216, 185, 121, 0.35)' : 'rgba(143, 104, 49, 0.38)';

    const option: echarts.EChartsOption = {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: isDark ? '#14141B' : '#FCF9F2',
        borderColor: isDark ? 'rgba(216,185,121,0.35)' : 'rgba(143,104,49,0.35)',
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
            lineStyle: { width: 3, color: '#DFC088' },
          },
          categories: [
            { name: 'Journal Entries', itemStyle: { color: '#C8A263' } },
            { name: 'Library Notes', itemStyle: { color: '#7899B2' } },
            { name: 'Studio Projects', itemStyle: { color: '#7DA689' } },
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
              symbolSize: Math.min(40, 18 + n.degree * 5 + (isSel ? 6 : 0)),
              itemStyle: {
                borderColor: isSel ? '#DFC088' : isDark ? '#0B0B0E' : '#F7F3EA',
                borderWidth: isSel ? 3 : 1.5,
                shadowBlur: isSel ? 18 : 6,
                shadowColor: isSel ? 'rgba(223,192,136,0.65)' : 'rgba(0,0,0,0.25)',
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
