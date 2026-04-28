import { useEffect, useMemo, useRef } from 'react';
import * as d3 from 'd3';
import { useAppStore } from '../store';
import type { Pipeline, Task, TaskStatus } from '../types';

const NODE_W = 210;
const NODE_H = 62;
const COL_GAP = 110;
const ROW_GAP = 22;
const STAGE_PAD_TOP = 180;
const STAGE_PAD_LEFT = 80;
const HEADER_OFFSET = 150;

const statusColor: Record<TaskStatus, string> = {
  success: 'var(--green)',
  running: 'var(--amber)',
  failed: 'var(--rose)',
  pending: 'var(--fg-ghost)',
  skipped: 'var(--fg-ghost)',
};

interface LayoutNode {
  task: Task;
  stageIndex: number;
  x: number;
  y: number;
}

interface Layout {
  nodes: LayoutNode[];
  lookup: Map<string, LayoutNode>;
  width: number;
  height: number;
  stages: { name: string; index: number; x: number; h: number }[];
}

function layoutPipeline(pipeline: Pipeline): Layout {
  const nodes: LayoutNode[] = [];
  const lookup = new Map<string, LayoutNode>();
  const stages: Layout['stages'] = [];

  let maxRows = 0;
  pipeline.stages.forEach((stage, si) => {
    const x = STAGE_PAD_LEFT + si * (NODE_W + COL_GAP);
    stage.tasks.forEach((task, ti) => {
      const y = STAGE_PAD_TOP + ti * (NODE_H + ROW_GAP);
      const n: LayoutNode = { task, stageIndex: si, x, y };
      nodes.push(n);
      lookup.set(task.id, n);
    });
    maxRows = Math.max(maxRows, stage.tasks.length);
    stages.push({
      name: stage.name,
      index: si,
      x,
      h: stage.tasks.length * (NODE_H + ROW_GAP),
    });
  });

  const width = STAGE_PAD_LEFT * 2 + pipeline.stages.length * (NODE_W + COL_GAP);
  const height = STAGE_PAD_TOP + maxRows * (NODE_H + ROW_GAP) + 100;

  return { nodes, lookup, width, height, stages };
}

export function Canvas() {
  const pipeline = useAppStore((s) => s.getActivePipeline());
  const selectedTask = useAppStore((s) => s.selectedTask);
  const setSelectedTask = useAppStore((s) => s.setSelectedTask);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const gRef = useRef<SVGGElement | null>(null);
  const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  const layout = useMemo(() => (pipeline ? layoutPipeline(pipeline) : null), [pipeline]);

  useEffect(() => {
    if (!svgRef.current || !gRef.current || !layout) return;
    const svg = d3.select(svgRef.current);
    const g = d3.select(gRef.current);

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.4, 2.5])
      .on('zoom', (event) => {
        g.attr('transform', event.transform.toString());
      });
    zoomRef.current = zoom;
    svg.call(zoom);

    const bbox = svgRef.current.getBoundingClientRect();
    const scale = Math.min(1, (bbox.width - 60) / layout.width);
    const tx = (bbox.width - layout.width * scale) / 2;
    const ty = HEADER_OFFSET - STAGE_PAD_TOP * scale + 40;
    svg.call(
      zoom.transform,
      d3.zoomIdentity.translate(tx, ty).scale(scale),
    );

    return () => {
      svg.on('.zoom', null);
    };
  }, [layout]);

  if (!pipeline || !layout) {
    return (
      <div className="canvas-wrap">
        <div className="canvas-empty">select a pipeline.json from the explorer —</div>
      </div>
    );
  }

  const { nodes, lookup, width, height, stages } = layout;

  const edges: { from: LayoutNode; to: LayoutNode; status: TaskStatus }[] = [];
  nodes.forEach((n) => {
    n.task.dependencies.forEach((depId) => {
      const from = lookup.get(depId);
      if (from) edges.push({ from, to: n, status: n.task.status });
    });
  });

  const zoomBy = (factor: number) => {
    if (!svgRef.current || !zoomRef.current) return;
    d3.select(svgRef.current).transition().duration(200).call(zoomRef.current.scaleBy, factor);
  };
  const resetZoom = () => {
    if (!svgRef.current || !zoomRef.current || !layout) return;
    const bbox = svgRef.current.getBoundingClientRect();
    const scale = Math.min(1, (bbox.width - 60) / layout.width);
    const tx = (bbox.width - layout.width * scale) / 2;
    const ty = HEADER_OFFSET - STAGE_PAD_TOP * scale + 40;
    d3.select(svgRef.current)
      .transition()
      .duration(300)
      .call(zoomRef.current.transform, d3.zoomIdentity.translate(tx, ty).scale(scale));
  };

  return (
    <div className="canvas-wrap">
      <div className="canvas-header">
        <div className="eyebrow">Pipeline · {pipeline.stages.length.toString().padStart(2, '0')} stages</div>
        <h1>
          {pipeline.name.split(' · ')[0]} <em>{pipeline.name.split(' · ')[1] ?? ''}</em>
        </h1>
        <p>{pipeline.description}</p>
      </div>

      <svg ref={svgRef} className="pipeline-svg">
        <defs>
          <marker
            id="arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M0,0 L10,5 L0,10 z" fill="currentColor" />
          </marker>
        </defs>
        <g ref={gRef}>
          {/* Stage bands */}
          {stages.map((s) => (
            <g key={s.name} className="stage-band" transform={`translate(${s.x - 14}, ${STAGE_PAD_TOP - 80})`}>
              <text className="stage-index">{String(s.index + 1).padStart(2, '0')}</text>
              <text y={32}>{s.name}</text>
              <line x1={0} y1={50} x2={NODE_W + 28} y2={50} stroke="var(--line-soft)" />
            </g>
          ))}

          {/* Edges */}
          <g style={{ color: 'var(--line)' }}>
            {edges.map((e, i) => {
              const x1 = e.from.x + NODE_W;
              const y1 = e.from.y + NODE_H / 2;
              const x2 = e.to.x;
              const y2 = e.to.y + NODE_H / 2;
              const midX = (x1 + x2) / 2;
              const path = `M ${x1},${y1} C ${midX},${y1} ${midX},${y2} ${x2},${y2}`;
              const cls = `edge ${e.status === 'running' ? 'running' : ''} ${e.status === 'failed' ? 'failed' : ''}`;
              return <path key={i} d={path} className={cls} markerEnd="url(#arrow)" />;
            })}
          </g>

          {/* Nodes */}
          {nodes.map((n) => {
            const isSelected = selectedTask?.id === n.task.id;
            const color = statusColor[n.task.status];
            return (
              <g
                key={n.task.id}
                className={`node-group ${isSelected ? 'selected' : ''}`}
                transform={`translate(${n.x}, ${n.y})`}
                onClick={() => setSelectedTask(n.task)}
              >
                <rect className="node-card" width={NODE_W} height={NODE_H} rx={4} />
                {/* left accent */}
                <rect x={0} y={0} width={3} height={NODE_H} fill={color} />
                <text className="node-sub" x={16} y={18}>
                  {n.task.type}
                </text>
                <text className="node-title" x={16} y={36}>
                  {n.task.name}
                </text>
                <text className="node-duration" x={16} y={52}>
                  {n.task.duration ?? '—'} · {n.task.status}
                </text>
                {n.task.status === 'running' && (
                  <circle cx={NODE_W - 14} cy={14} r={3} fill={color}>
                    <animate attributeName="opacity" values="1;0.2;1" dur="1.4s" repeatCount="indefinite" />
                  </circle>
                )}
                {n.task.status === 'failed' && (
                  <text x={NODE_W - 14} y={18} textAnchor="end" style={{ fontFamily: 'var(--mono)', fontSize: 10, fill: color }}>!</text>
                )}
              </g>
            );
          })}
        </g>
        {/* Invisible padding to preserve scroll */}
        <rect x={0} y={0} width={width} height={height} fill="transparent" pointerEvents="none" />
      </svg>

      <div className="canvas-legend">
        <span><i style={{ background: 'var(--green)' }} />Success</span>
        <span><i style={{ background: 'var(--amber)' }} />Running</span>
        <span><i style={{ background: 'var(--rose)' }} />Failed</span>
        <span><i style={{ background: 'var(--fg-ghost)' }} />Pending</span>
      </div>

      <div className="canvas-controls">
        <button onClick={() => zoomBy(1.25)} title="Zoom in">+</button>
        <button onClick={() => zoomBy(0.8)} title="Zoom out">−</button>
        <button onClick={resetZoom} title="Fit">⤢</button>
      </div>
    </div>
  );
}
