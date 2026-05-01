import { defaultEq, defaultShow, Eq, Show } from "./symbol-iface.js";

export interface NFA<S> {
  /**
   * The maximal state in the NFA. The NFA's states are represented by
   * integers, and `maxState` is expected to be the largest one.
   */
  maxState: number;
  /**
   * The transition function of the NFA, which is represented as a map
   * from current state (represented as a number), to an association
   * list of symbols `S` to next states. Note that this association
   * list is permitted to contain duplicates, representing the `N` in
   * `NFA`.
   *
   * The transition can also be marked by "epsilon", meaning that a
   * transition can occur even when no symbol is consumed.
   */
  transitions: Map<number, [S | "epsilon", number][]>;
  /**
   * The starting state.
   */
  start: number;
  /**
   * The accepting states.
   */
  accepting: Set<number>;
}

type Event<S> = {
  /**
   * The accepted symbol.
   */
  symbol: S | null;
  /**
   * The state _entered_ by acceptance of the `symbol`.
   */
  toState: number;
}

type EventChain<S> = Event<S> & {
  /**
   * The previous link in the chain, or `null` if this is the first
   * link.
   */
  prev: EventChain<S> | null;
}

/**
 * Find the epsilon closure of the given `state`. That's the set of
 * states which are reachable from `state` by following only epsilon
 * transitions.
 */
function epsilonClosure<S>(state: number, nfa: NFA<S>): number[] {
  // Keep track of the states we've visited as to not get ourselves
  // into an infinite loop.
  let visited: Set<number> = new Set();
  let q: number[] = [state];
  let nVisited: number;

  do {
    nVisited = visited.size;
    const st = q.pop();

    // If there's no more states in our queue, we must be done.
    if(st === undefined) {
      break;
    }

    // If we've already visited this state, continue so that we don't
    // add its transitions again.
    if(visited.has(st)) {
      continue;
    }

    visited.add(st);

    // If this state has no transitions, then we can just move on to
    // the next state.
    const outOfSt = nfa.transitions.get(st);
    if(!outOfSt) {
      continue;
    }

    for(const [sym, nextState] of outOfSt) {
      if(sym === "epsilon") q.push(nextState);
    }
  } while(visited.size !== nVisited);

  return [...visited.values()];
}

/**
 * Evaluate an `NFA` on a `string` to a set of `EventChain`s, which
 * represent the transitions that occured which led to an accepting
 * state.
 */
export function evaluateEventChains<S>(
  string: Iterable<S>,
  nfa: NFA<S>,
  methods: Eq<S> = { ...defaultEq }
): EventChain<S>[] {
  let eventChains: EventChain<S>[] =
    epsilonClosure(nfa.start, nfa).map(toState => ({
      symbol: null,
      toState,
      prev: null
    }));

  for(const curSym of string) {
    // For each active state...
    eventChains = eventChains.flatMap(chain => {

      const transitions = nfa.transitions.get(chain.toState);
      if(!transitions) {
        return [];
      }

      // Attempt to traverse each transition by consuming `curSym`.
      return transitions.flatMap(([symbol, toState]) => {
        if(symbol !== "epsilon" && methods.eq(curSym, symbol)) {
          // Then, we have a valid transition. Find the epsilon
          // closure of the destination state, and append to the
          // current chain all of the possible transitions.

          const closure = epsilonClosure(toState, nfa);
          return closure.map(st => ({
            symbol: curSym,
            toState: st,
            prev: chain
          }));
        } else {
          return [];
        }
      });
    });
  }

  // Find the `EventChain`s which end in an accepting state.
  return eventChains.filter(lastEvent => nfa.accepting.has(lastEvent.toState));
}

/**
 * Flatten an event chain into a sequence of `Event`s.
 */
export function flattenEventChain<S>(eventChain: EventChain<S>): Event<S>[] {
  let cur: EventChain<S> | null = eventChain;
  let out: Event<S>[] = [];
  while(cur !== null) {
    out.push({
      symbol: cur.symbol,
      toState: cur.toState
    });
    cur = cur.prev;
  }
  out.reverse();
  return out;
}

/**
 * Produce a Graphviz DOT representation of an NFA.
 */
export function toDOT<S>(nfa: NFA<S>, methods: Show<S> = { ...defaultShow }): string  {
  return `strict digraph {
  start [shape=point];
  ${[...Array.from({ length: nfa.maxState + 1 }).map((_, state) =>
    `${state} [shape=${nfa.accepting.has(state) ? "underline" : "none"}]`)
  ].join("\n")}
  start -> ${nfa.start};
  ${[...nfa.transitions.entries().map(([begin, transitions]): string =>
    transitions.map(([symbol, end]): string =>
      `${begin} -> ${end} [label=${symbol === "epsilon" ? "ϵ" : methods.show(symbol)}];`
    ).join("\n")
  )].join("\n")}
}
`;
}
