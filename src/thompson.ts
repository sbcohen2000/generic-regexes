/**
 * This module implements Thompson's construction algorithm, which
 * converts a regular expression into an equivalent NFA.
 *
 * https://en.wikipedia.org/wiki/Thompson%27s_construction
 */

import * as nfa from "./nfa.js";
import * as re from "./regex.js";

/**
 * Produce the description of an NFA from a regular expression term.
 */
export function thompson<S, E>(regex: re.RegExpTm<S>): nfa.NFA<S, E> {
  let nextState: number = 0;

  /** Produce a fresh state ID */
  const freshState = () => nextState++;

  const transitions: Map<number, [S | "epsilon", number][]> = new Map();

  /** Add a new transition between `initialState`, and `finalState`. */
  const addTransition = (edge: S | "epsilon", initialState: number, finalState: number) => {
    let tr = transitions.get(initialState);
    if(tr === undefined) {
      tr = [];
      transitions.set(initialState, tr);
    }
    tr.push([ edge, finalState ]);
  };

  const go = (tm: re.RegExpTm<S>, initialState: number, finalState: number) => {
    switch(tm.type) {
      case "TmEpsilon": addTransition("epsilon", initialState, finalState); break;
      case "TmSym":     addTransition(tm.sym,    initialState, finalState); break;
      case "TmOr": {
        const lhsInitial = freshState();
        const lhsFinal   = freshState();
        const rhsInitial = freshState();
        const rhsFinal   = freshState();
        addTransition("epsilon", initialState, lhsInitial);
        addTransition("epsilon", initialState, rhsInitial);
        addTransition("epsilon", lhsFinal, finalState);
        addTransition("epsilon", rhsFinal, finalState);
        go(tm.lhs, lhsInitial, lhsFinal);
        go(tm.rhs, rhsInitial, rhsFinal);
      } break;
      case "TmSeq": {
        const intermediate = freshState();
        go(tm.lhs, initialState, intermediate);
        go(tm.rhs, intermediate, finalState);
      } break;
      case "TmKleene": {
        const tInitial = freshState();
        const tFinal   = freshState();
        addTransition("epsilon", initialState, tInitial);
        addTransition("epsilon", tFinal, finalState);
        addTransition("epsilon", initialState, finalState);
        addTransition("epsilon", tFinal, tInitial);
        go(tm.t, tInitial, tFinal);
      } break;
    }
  }

  const initialState = freshState();
  const finalState = freshState();
  go(regex, initialState, finalState);

  return {
    maxState: nextState - 1,
    transitions,
    start: initialState,
    accepting: new Set([finalState])
  }
}
