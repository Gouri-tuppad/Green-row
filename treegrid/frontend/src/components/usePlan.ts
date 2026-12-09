import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import type { Parcel, PlanParams, PlanResult, TreePreset } from "../types";

export const defaultsFor = (tree: string, presets: Record<string, TreePreset>): PlanParams => {
  const p = presets[tree] || presets.Coconut;
  return {
    tree, spacing_in_row: p.sx, spacing_between_rows: p.sy, boundary_margin: p.sx / 2, pattern: "square",
    direction: "ns", bearing_deg: 45, obstacles: [], rates: {}, emitters_per_tree: 2,
  };
};

export function usePlan(parcel: Parcel, presets: Record<string, TreePreset>) {
  const [params, setParams] = useState<PlanParams>(() => defaultsFor("Coconut", presets));
  const [result, setResult] = useState<PlanResult | null>(null);
  const [error, setError] = useState("");
  const seq = useRef(0);

  useEffect(() => {
    const id = ++seq.current;
    const timer = setTimeout(() => {
      api.preview({
        parcel_id: parcel.id, tree: params.tree, spacing_in_row: params.spacing_in_row,
        spacing_between_rows: params.spacing_between_rows, boundary_margin: params.boundary_margin,
        pattern: params.pattern, direction: params.direction,
        bearing_deg: params.direction === "bearing" ? params.bearing_deg : null,
        obstacles: params.obstacles, include_points: true, rates: params.rates,
        emitters_per_tree: params.emitters_per_tree, litres_per_tree_day: params.litres_per_tree_day ?? null,
      }).then((r) => { if (id === seq.current) { setResult(r); setError(""); } })
        .catch((e) => { if (id === seq.current) setError(e.message); });
    }, 250);
    return () => clearTimeout(timer);
  }, [params, parcel.id]);

  const set = (patch: Partial<PlanParams>) => setParams((p) => ({ ...p, ...patch }));
  const setTree = (tree: string) => setParams(defaultsFor(tree, presets));
  return { params, result, error, set, setTree, reset: () => setParams(defaultsFor("Coconut", presets)) };
}
export type PlanState = ReturnType<typeof usePlan>;
