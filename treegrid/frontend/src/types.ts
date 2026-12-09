export interface AG { acres: number; guntas: number }
export interface Owner { name: string; share_percent: number; khata?: string; registered_since?: string; mode?: string }
export interface Parcel {
  id: number; district: string; taluk: string; hobli: string | null; village: string;
  survey_no: string; hissa_no: string; land_id: string | null;
  boundary: { type: string; coordinates: number[][][] };
  owners: Owner[];
  extent: { total: AG; karab_a: AG; karab_b: AG; remaining: AG & { cents: number } };
  revenue: { land_revenue: number; jodi: number; cesses: number; water_rate: number; total: number };
  soil: string | null; patta: string | null; land_type: string | null;
  mutations: any[]; conversions: any[]; orders: any[];
}
export interface Obstacle { lon: number; lat: number; radius_m: number }
export interface TreePreset { sx: number; sy: number; sapling: number; lpd: number; pit: number; months: number[] }
export interface PlanParams {
  tree: string; spacing_in_row: number; spacing_between_rows: number; boundary_margin: number;
  pattern: "square" | "triangular"; direction: "ns" | "ew" | "edge" | "bearing"; bearing_deg: number;
  obstacles: Obstacle[]; rates: Record<string, number>; emitters_per_tree: number; litres_per_tree_day?: number;
}
export interface Layout {
  trees: number; rows: number; trees_per_acre: number; saplings_to_order: number; gap_fill: number;
  area_acres: number; bearing_deg: number; main_line_m: number; lateral_m: number;
  points?: [number, number][]; drip_lines?: [number, number][][];
}
export interface PlanResult {
  layout: Layout;
  cost: { rates: Record<string, number>; items: Record<string, number>; total: number; per_acre: number;
          order_sheet: { tree: string; trees_planned: number; gap_fill: number; order_quantity: number; pit_size_m3: number } };
  drip: { lateral_m: number; main_line_m: number; emitters: number; water_m3_per_day: number; water_m3_per_acre_day: number };
  intercropping: { free_strip_m: number; approx_acres: number; options: string[] };
}
