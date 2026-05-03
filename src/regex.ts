/**
 * Defines the syntax tree of a regular expression.
 */

interface TmBase {
  type: string;
}

/**
 * A term which consumes no symbols from the input.
 */
export interface TmEpsilon<_S> extends TmBase {
  type: "TmEpsilon";
}

export function epsilon<S>(): TmEpsilon<S> {
  return { type: "TmEpsilon" };
}

/**
 * A term which matches precisely `sym` from the input.
 */
export interface TmSym<S> extends TmBase {
  type: "TmSym";
  sym: S;
}

export function sym<S>(sym: S): TmSym<S> {
  return { type: "TmSym", sym };
}

/**
 * A term which matches `lhs` OR `rhs`.
 */
export interface TmOr<S> extends TmBase {
  type: "TmOr";
  lhs: RegExpTm<S>;
  rhs: RegExpTm<S>;
}

export function or<S>(...tms: RegExpTm<S>[]): RegExpTm<S> {
  if(tms.length === 0) return epsilon();
  if(tms.length === 1) return tms[0];
  return tms.slice(1).reduce((lhs, rhs) => ({ type: "TmOr", lhs, rhs }), tms[0]);
}

/**
 * A term which matches `lhs` followed by `rhs`.
 */
export interface TmSeq<S> extends TmBase {
  type: "TmSeq";
  lhs: RegExpTm<S>;
  rhs: RegExpTm<S>;
}

export function seq<S>(...tms: RegExpTm<S>[]): RegExpTm<S> {
  if(tms.length === 0) return epsilon();
  if(tms.length === 1) return tms[0];
  return tms.slice(1).reduce((lhs, rhs) => ({ type: "TmSeq", lhs, rhs }), tms[0]);
}

export function times<S>(n: number, tm: RegExpTm<S>): RegExpTm<S> {
  return seq(...Array.from({ length: n }, _ => tm));
}

/**
 * A term which matches zero or more occurances of `t`.
 */
export interface TmKleene<S> extends TmBase {
  type: "TmKleene";
  t: RegExpTm<S>;
}

export function kleene<S>(t: RegExpTm<S>): TmKleene<S> {
  return { type: "TmKleene", t };
}

export interface TmGroup<S> extends TmBase {
  type: "TmGroup";
  key: string;
  t: RegExpTm<S>;
}

export function group<S>(key: string, t: RegExpTm<S>): TmGroup<S> {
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
export type RegExpTm<S> =
TmEpsilon<S>
| TmSym<S>
| TmOr<S>
| TmSeq<S>
| TmKleene<S>
| TmGroup<S>;
