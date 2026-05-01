
/**
 * Types who can show themselves.
 */
export interface Show<S> {
  show(s: S): string
};

export const defaultShow: Show<any> = {
  show(s) {
    return s.toString();
  }
}

/**
 * Types which have a notion of equality between their elements.
 */
export interface Eq<S> {
  eq(a: S, b: S): boolean;
}

export const defaultEq: Eq<any> = {
  eq(a, b) {
    return a === b;
  }
};
