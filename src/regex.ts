/**
 * Defines the syntax tree of a regular expression.
 *
 * Each syntax tree node has three type variables. E.g.:
 *
 * ```
 * interface TmSym<S, V, O> {
 *                 |  |  |_ The type of group matches underneath this node.
 *                 |  |____ The value of _this_ node, were it to be grouped.
 *                 |_______ The type of symbols.
 * ```
 *
 * The final two arguments are phantom types which model the type of
 * matches that this regular expression will produce.
 */

interface TmBase {
  type: string;
}

/**
 * A term which consumes no symbols from the input.
 */
export interface TmEpsilon<_S, _V, _O> extends TmBase {
  type: "TmEpsilon";
}

export function epsilon<S>(): TmEpsilon<S, void, {}> {
  return { type: "TmEpsilon" };
}

/**
 * A term which matches precisely `sym` from the input.
 */
export interface TmSym<S, _V, _O> extends TmBase {
  type: "TmSym";
  sym: S;
}

export function sym<S>(sym: S): TmSym<S, S[], {}> {
  return { type: "TmSym", sym };
}

/**
 * A term which matches `lhs` OR `rhs`.
 */
export interface TmOr<S, _V, _O> extends TmBase {
  type: "TmOr";
  lhs: RegExpTm<S, any, any>;
  rhs: RegExpTm<S, any, any>;
}

type ObjectOf<T> = T extends RegExpTm<any, any, infer O> ? O : never;
type ValueOf<T> = T extends RegExpTm<any, infer V, any> ? V : never;

type ObjectsOf<Tms extends any[]> = {
  [K in keyof Tms]: ObjectOf<Tms[K]>
};

type ValuesOf<Tms extends any[]> = {
  [K in keyof Tms]: ValueOf<Tms[K]>
};

type Union<T extends any[]> =
  T extends [infer Hd, ...infer Tl]
    ? Hd | Union<Tl>
    : never;

export function or<S, Tms extends RegExpTm<S, any, any>[]>(...tms: Tms): RegExpTm<S, Union<ValuesOf<Tms>>, Union<ObjectsOf<Tms>>> {
  if(tms.length === 0) return epsilon();
  if(tms.length === 1) return tms[0];
  return tms.slice(1).reduce((lhs, rhs) => ({ type: "TmOr", lhs, rhs }), tms[0]);
}

/**
 * A term which matches `lhs` followed by `rhs`.
 */
export interface TmSeq<S, _V, _O> extends TmBase {
  type: "TmSeq";
  lhs: RegExpTm<S, any, any>;
  rhs: RegExpTm<S, any, any>;
}

type Intersection<T extends any[]> =
  T extends [infer Hd, ...infer Tl]
    ? Hd & Intersection<Tl>
    : {};

export function seq<S, Tms extends RegExpTm<S, any, any>[]>(...tms: Tms): RegExpTm<S, Intersection<ValuesOf<Tms>>, Intersection<ObjectsOf<Tms>>> {
  if(tms.length === 0) return epsilon();
  if(tms.length === 1) return tms[0];
  return tms.slice(1).reduce((lhs, rhs) => ({ type: "TmSeq", lhs, rhs }), tms[0]);
}

export function times<S, V, O>(n: number, tm: RegExpTm<S, V, O>): RegExpTm<S, V, O> {
  return seq(...Array.from({ length: n }, _ => tm));
}

/**
 * A term which matches zero or more occurances of `t`.
 */
export interface TmKleene<S, _V, _O> extends TmBase {
  type: "TmKleene";
  t: RegExpTm<S, any, any>;
}

type ListsOf<S, O extends Object> = {
  [K in keyof O]: O[K] extends S[][] ? O[K] : O[K][]
};

export function kleene<S, V, O extends Object>(t: RegExpTm<S, V, O>): TmKleene<S, V, ListsOf<S, O>> {
  return { type: "TmKleene", t };
}

export interface TmGroup<S, _V, _O> extends TmBase {
  type: "TmGroup";
  key: string;
  t: RegExpTm<S, any, any>;
}

export function group<S, V, O extends Object, K extends string>(key: K, t: RegExpTm<S, V, O>): TmGroup<S, V, O & { [P in K]: V }> {
  return { type: "TmGroup", key, t };
}

/**
 * The type of `Effect`s is used to implement groups. Each group is
 * assigned a key, which in turn is assigned to the RHS of
 * `beginWriting` at the first state in the group, and `endWriting` at
 * the last state of the group.
 *
 * When simulating the NFA, these tags can be used to find the
 * string(s) contained within each group.
 */
export type Effect = { beginWriting: string } | { endWriting: string };

/**
 * A regular expression term.
 */
export type RegExpTm<S, V, O> =
TmEpsilon<S, V, O>
| TmSym<S, V, O>
| TmOr<S, V, O>
| TmSeq<S, V, O>
| TmKleene<S, V, O>
| TmGroup<S, V, O>;
