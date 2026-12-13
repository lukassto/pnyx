// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Reading direction of a flowchart or one of its groups. */
export type FlowDirection = 'LR' | 'RL' | 'TB' | 'BT';

/** Outline of a node, from the bracket pair around its label. */
export type FlowShape =
  'rect' | 'round' | 'stadium' | 'circle' | 'cylinder' | 'diamond' | 'hexagon' | 'subroutine';

/** One box of a flowchart. `group` is the innermost subgraph that holds it. */
export interface FlowNode {
  readonly id: string;
  readonly label: string;
  readonly shape: FlowShape;
  readonly group: string | undefined;
}

/** A subgraph: a labelled frame around nodes and other groups. */
export interface FlowGroup {
  readonly id: string;
  readonly label: string;
  readonly parent: string | undefined;
  /** Set by a `direction` line inside the group. Undefined means it follows its parent. */
  readonly direction: FlowDirection | undefined;
}

/** A connection between two nodes or groups. */
export interface FlowEdge {
  readonly from: string;
  readonly to: string;
  readonly label: string | undefined;
  readonly line: 'solid' | 'dotted' | 'thick';
  /** Arrow heads at the start and the end. */
  readonly head: { readonly start: boolean; readonly end: boolean };
}

/** A flowchart as plain data. Ids and labels are text only, nothing here is markup. */
export interface FlowGraph {
  readonly direction: FlowDirection;
  /** Nodes in the order the source first names them. */
  readonly nodes: readonly FlowNode[];
  /** Groups in the order the source opens them. */
  readonly groups: readonly FlowGroup[];
  readonly edges: readonly FlowEdge[];
}
