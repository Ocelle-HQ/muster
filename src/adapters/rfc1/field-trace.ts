/** RFC-1 field attribution carried alongside the resolver's Standard Merge. */
type Mapping = Record<string, unknown>;
type Phase = "local" | "reference" | "profile" | "state";
interface Source {
  phase: Phase;
  file: string;
  route: readonly string[];
  path: readonly string[];
  value: unknown;
}
export interface FieldRow extends Source {
  kind: "assignment" | "removal";
}
export interface FieldTrace {
  rows: readonly FieldRow[];
}
export interface TraceRequest {
  path: readonly string[];
  capture: (trace: FieldTrace) => void;
}

function mapping(v: unknown): v is Mapping {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** A missing member in an open mapping contributes nothing. A scalar/list
 * encountered earlier on the path replaces that entire ancestor. */
function inspect(data: Mapping, path: readonly string[]) {
  let value: unknown = data;
  let depth = 0;
  for (const key of path) {
    if (!mapping(value)) break;
    if (!Object.hasOwn(value, key)) return undefined;
    value = value[key];
    depth++;
  }
  return { depth, value };
}

export class BranchTrace {
  readonly rows: FieldRow[] = [];
  private surviving: FieldRow[] = [];
  private blocker?: Source;
  private readonly states = new Map<string, Source>();

  constructor(
    readonly path: readonly string[],
    readonly file: string,
    readonly route: readonly string[] = [],
  ) {}

  child(file: string, edge: string): BranchTrace {
    return new BranchTrace(this.path, file, [...this.route, edge]);
  }

  private apply(assignments: FieldRow[], blocker?: Source): void {
    if (blocker) {
      if (this.route.length === 0 && this.surviving.some((row) => !mapping(row.value))) {
        this.rows.push({ ...blocker, kind: "removal" });
      }
      this.surviving = [];
      this.blocker = blocker;
    } else {
      for (const assignment of assignments) {
        if (this.route.length === 0) this.rows.push(assignment);
        this.surviving.push(assignment);
      }
      this.blocker = undefined;
    }
  }

  private source(data: Mapping, phase: Phase, prefix: readonly string[]): Source | undefined {
    const hit = inspect(data, this.path);
    if (!hit) return undefined;
    return {
      phase,
      file: this.file,
      route: this.route,
      path: [...prefix, ...this.path.slice(0, hit.depth)],
      value: hit.value,
    };
  }

  /** Accumulate individual state-field origins only for incoming state edits.
   * A whole-container replacement invalidates its previous descendants. */
  private recordStates(
    data: Mapping,
    origin: (name: string, entry: Mapping) => Source | undefined,
  ): void {
    if (!Object.hasOwn(data, "state")) return;
    const state = data.state;
    if (mapping(state) && !Object.hasOwn(state, "states")) return;
    if (!mapping(state) || !mapping(state.states)) {
      this.states.clear();
      return;
    }
    for (const [name, entry] of Object.entries(state.states)) {
      if (!mapping(entry)) {
        this.states.delete(name);
      } else if (inspect(entry, this.path)) {
        const author = origin(name, entry);
        if (author) this.states.set(name, author);
      }
    }
  }

  authored(data: Mapping, phase: Phase, prefix: readonly string[] = []): void {
    const source = this.source(data, phase, prefix);
    if (source) {
      if (source.path.length === prefix.length + this.path.length) {
        this.apply([{ ...source, kind: "assignment" }]);
      } else this.apply([], source);
    }
    this.recordStates(data, (name, entry) =>
      this.source(entry, phase, [...prefix, "state", "states", name]),
    );
  }

  importChild(data: Mapping, child: BranchTrace): void {
    const hit = inspect(data, this.path);
    if (hit?.depth === this.path.length) this.apply(child.surviving);
    else if (hit && child.blocker) this.apply([], child.blocker);
    this.recordStates(data, (name) => child.states.get(name));
  }

  stateApplied(name: string, overlay: Mapping): void {
    const hit = inspect(overlay, this.path);
    const author = this.states.get(name);
    if (!hit || !author) return;
    const source: Source = { ...author, phase: "state" };
    if (hit.depth === this.path.length) this.apply([{ ...source, kind: "assignment" }]);
    else this.apply([], source);
  }
}
