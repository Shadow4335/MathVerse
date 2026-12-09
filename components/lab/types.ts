import type { LucideIcon } from "lucide-react";
import type { z } from "zod";
import type { GraphSchema } from "@/lib/content/schema";
export type GraphT = z.infer<typeof GraphSchema>;
export type FieldDef = { key: string; label: string; kind?: "number" | "text" | "select" | "range"; def: string; options?: { v: string; label: string }[]; min?: number; max?: number; step?: number; hint?: string };
export type Block =
  | { k: "md"; title?: string; md: string }
  | { k: "steps"; title?: string; steps: { tex: string; note?: string }[] }
  | { k: "table"; title?: string; headers: string[]; rows: (string | number)[][] }
  | { k: "list"; title: string; items: string[]; note?: string }
  | { k: "graph"; graph: GraphT; draggable?: { x: string; y: string }[] }
  | { k: "euclid"; a: number; b: number }
  | { k: "limit"; expr: string; c: number };
export type LabOutput = { blocks: Block[] };
export interface Ctx { num: (k: string) => number; int: (k: string) => number; str: (k: string) => string; opt: (k: string) => number | null; raw: (k: string) => string }
export interface LabToolConfig { id: string; title: string; blurb: string; icon: LucideIcon; fields: FieldDef[]; how: string; compute: (c: Ctx) => LabOutput }
