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

/**
 * A term which matches precisely `sym` from the input.
 */
export interface TmSym<S> extends TmBase {
  type: "TmSym";
  sym: S;
}

/**
 * A term which matches `lhs` OR `rhs`.
 */
export interface TmOr<S> extends TmBase {
  type: "TmOr";
  lhs: RegExpTm<S>;
  rhs: RegExpTm<S>;
}

/**
 * A term which matches `lhs` followed by `rhs`.
 */
export interface TmSeq<S> extends TmBase {
  type: "TmSeq";
  lhs: RegExpTm<S>;
  rhs: RegExpTm<S>;
}

/**
 * A term which matches zero or more occurances of `t`.
 */
export interface TmKleene<S> extends TmBase {
  type: "TmKleene";
  t: RegExpTm<S>;
}

/**
 * A regular expression term.
 */
export type RegExpTm<S> = TmEpsilon<S> | TmSym<S> | TmOr<S> | TmSeq<S> | TmKleene<S>;
