// src/components/GraphTab.jsx
import { useEffect, useMemo } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  MarkerType,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

const ROLE_COLORS = {
  entry_point: { bg: "#1a3329", border: "#2ea043", text: "#3fb950" },
  controller: { bg: "#1c2d3e", border: "#388bfd", text: "#58a6ff" },
  service: { bg: "#2a1f3e", border: "#8957e5", text: "#d2a8ff" },
  model: { bg: "#282118", border: "#9e6a03", text: "#d29922" },
  router: { bg: "#2d1c1c", border: "#da3633", text: "#ffa198" },
  utility: { bg: "#1c2128", border: "#30363d", text: "#8b949e" },
  config: { bg: "#2d1c1c", border: "#da3633", text: "#ffa198" },
};

const getRole = (fileName, hubAnalysis) => {
  const hub = hubAnalysis.find(
    (h) =>
      h.file === fileName ||
      h.file.endsWith("/" + fileName) ||
      fileName.endsWith(h.file),
  );
  return hub?.role || "utility";
};

const buildLayout = (modules) => {
  // find root nodes (not depended on by anyone)
  const allDeps = new Set(modules.flatMap((m) => m.dependsOn || []));
  const roots = modules.filter((m) => !allDeps.has(m.name));

  // simple layered layout
  const positions = {};
  const visited = new Set();
  const HGAP = 220;
  const VGAP = 120;

  const place = (name, depth, index) => {
    if (visited.has(name)) return;
    visited.add(name);
    positions[name] = { x: index * HGAP, y: depth * VGAP };
    const mod = modules.find((m) => m.name === name);
    if (mod) {
      (mod.dependsOn || []).forEach((dep, i) =>
        place(dep, depth + 1, index + i),
      );
    }
  };

  roots.forEach((r, i) => place(r.name, 0, i * 2));

  // place any unvisited nodes at the bottom
  modules.forEach((m, i) => {
    if (!positions[m.name]) {
      positions[m.name] = { x: i * HGAP, y: (roots.length + 1) * VGAP };
    }
  });

  return positions;
};

export default function GraphTab({ architecture, hubAnalysis }) {
  const modules = architecture?.mainModules || [];

  const { nodes, edges } = useMemo(() => {
    const positions = buildLayout(modules);

    const nodes = modules.map((mod) => {
      const role = getRole(mod.name, hubAnalysis);
      const colors = ROLE_COLORS[role] || ROLE_COLORS.utility;
      const shortName = mod.name.split("/").pop();

      return {
        id: mod.name,
        position: positions[mod.name] || { x: 0, y: 0 },
        data: { label: shortName },
        style: {
          background: colors.bg,
          border: `0.5px solid ${colors.border}`,
          color: colors.text,
          borderRadius: "6px",
          padding: "10px 16px",
          fontSize: "12px",
          fontFamily:
            "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
          minWidth: "120px",
          textAlign: "center",
        },
      };
    });

    const edges = modules.flatMap((mod) =>
      (mod.dependsOn || []).map((dep) => ({
        id: `${mod.name}->${dep}`,
        source: mod.name,
        target: dep,
        markerEnd: { type: MarkerType.ArrowClosed, color: "#30363d" },
        style: { stroke: "#30363d", strokeWidth: 1 },
      })),
    );

    return { nodes, edges };
  }, [modules, hubAnalysis]);

  if (!modules.length) {
    return (
      <div
        style={{
          textAlign: "center",
          paddingTop: "60px",
          color: "#484f58",
          fontSize: "13px",
        }}
      >
        No module data available
      </div>
    );
  }

  return (
    <div
      style={{
        height: "600px",
        background: "#0d1117",
        borderRadius: "8px",
        border: "0.5px solid #30363d",
        overflow: "hidden",
      }}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#21262d" gap={20} size={1} />
        <Controls
          style={{ background: "#161b22", border: "0.5px solid #30363d" }}
        />
        <MiniMap
          style={{ background: "#161b22", border: "0.5px solid #30363d" }}
          nodeColor={(node) => node.style?.border?.split(" ")[2] || "#30363d"}
        />
      </ReactFlow>

      {/* Legend */}
      <div
        style={{
          position: "absolute",
          bottom: "60px",
          left: "12px",
          background: "#161b22",
          border: "0.5px solid #30363d",
          borderRadius: "6px",
          padding: "8px 12px",
          display: "flex",
          flexDirection: "column",
          gap: "4px",
        }}
      >
        {Object.entries(ROLE_COLORS)
          .slice(0, 5)
          .map(([role, colors]) => (
            <div
              key={role}
              style={{ display: "flex", alignItems: "center", gap: "6px" }}
            >
              <div
                style={{
                  width: "10px",
                  height: "10px",
                  borderRadius: "2px",
                  background: colors.bg,
                  border: `0.5px solid ${colors.border}`,
                }}
              />
              <span style={{ color: colors.text, fontSize: "10px" }}>
                {role.replace("_", " ")}
              </span>
            </div>
          ))}
      </div>
    </div>
  );
}
