/**
 * Defines the representation of an NFA, and functions for simulating
 * them.
 */

import { defaultEq, defaultShow, Eq, Show } from "./symbol-iface.js";

export interface NFA<S, E> {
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
  /**
   * A mapping from states to effects of type `E`. This is effectively
   * some extra data that can be associated with each state. It's
   * called an effect because it is included in the matched event
   * chain, and events are coalesced when we traverse multiple states
   * for a single input symbol, in the case of epsilon edges.
   */
  effects?: Map<number, E[]>;
}

/**
 * Return the effects for a state in the `nfa`, or an empty list of
 * the `NFA` doesn't define any effects, or if the state doesn't have
 * any effects.
 */
function effectsOfState<S, E>(st: number, nfa: NFA<S, E>): E[] {
  if(nfa.effects) {
    const effects = nfa.effects.get(st);
    if(effects) return effects;
  }
  return [];
}

export type Event<S, E> = {
  /**
   * The accepted symbol.
   */
  symbol: S | null;
  /**
   * The state _entered_ by acceptance of the `symbol`.
   */
  toState: number;
  /**
   * The effects of `toState`, plus any effects that were evaluated in
   * getting to `toState` via epsilon edges.
   */
  effects: E[];
}

type EventChain<S, E> = Event<S, E> & {
  /**
   * The previous link in the chain, or `null` if this is the first
   * link.
   */
  prev: EventChain<S, E> | null;
};

/**
 * Find the epsilon closure of the given `state`. That's the set of
 * states which are reachable from `state` by following only epsilon
 * transitions.
 *
 * For each reachable state, the function returns the set of effects
 * encountered to reach the state. Note that if there are two paths to
 * a state using epsilon transitions, and the paths contain different
 * effects, it is undefined which set of effects will be returned.
 *
 * For example, consider the following NFA:
 *
 * ```
 *           e₀
 *   ,- ϵ -> 1 - ϵ --.         e₂       e₃
 *  0                 3 - x -> 4 - ϵ -> 5
 *   `- ϵ -> 2 - ϵ --'
 *           e₁
 * ```
 *
 * The epsilon closure of state 0 contains states 0, 1, 2, and 3. But,
 * the effects returned for state 3 may be _either_ e₀ _or_ e₁, and it
 * is not determined which one will be returned (but one of e₀ or e₁
 * will certainly be returned).
 */
function epsilonClosure<S, E>(state: number, nfa: NFA<S, E>): [ number, E[] ][] {
  // Keep track of the states we've visited as to not get ourselves
  // into an infinite loop.
  const visited: Set<number> = new Set();
  const q:   [ number, E[] ][] = [[state, effectsOfState(state, nfa)]];
  const out: [ number, E[] ][] = [];
  let nVisited: number;

  do {
    nVisited = visited.size;
    const top = q.pop();

    // If there's no more states in our queue, we must be done.
    if(top === undefined) {
      break;
    }

    const [st, eff] = top;

    // If we've already visited this state, continue so that we don't
    // add its transitions again.
    if(visited.has(st)) {
      continue;
    } else {
      out.push(top);
    }

    visited.add(st);

    // If this state has no transitions, then we can just move on to
    // the next state.
    const outOfSt = nfa.transitions.get(st);
    if(!outOfSt) {
      continue;
    }

    for(const [sym, nextState] of outOfSt) {
      if(sym === "epsilon") {
        q.push([ nextState, effectsOfState(nextState, nfa).concat(eff) ]);
      }
    }
  } while(visited.size !== nVisited);

  return out;
}

/**
 * Evaluate an `NFA` on a `string` to a set of `EventChain`s, which
 * represent the transitions that occured which led to an accepting
 * state.
 */
export function evaluateEventChains<S, E>(
  string: Iterable<S>,
  nfa: NFA<S, E>,
  methods: Eq<S> = { ...defaultEq }
): EventChain<S, E >[] {
  const closure = epsilonClosure(nfa.start, nfa);

  let eventChains: EventChain<S, E>[] =
    closure.map(([ toState, effects ]) => {
      return {
        symbol: null,
        toState,
        prev: null,
        effects
      }
    });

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

          return closure.map(([toState, effects]) => ({
            symbol: curSym,
            toState,
            prev: chain,
            effects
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
export function flattenEventChain<S, E>(eventChain: EventChain<S, E>): Event<S, E>[] {
  let cur: EventChain<S, E> | null = eventChain;
  let out: Event<S, E>[] = [];
  while(cur !== null) {
    out.push({
      symbol: cur.symbol,
      toState: cur.toState,
      effects: cur.effects
    });
    cur = cur.prev;
  }
  out.reverse();
  return out;
}

function stateLabel<S, E>(st: number, nfa: NFA<S, E>, effectMethods: Show<E> = { ...defaultShow }): string {
  let label = st.toString();
  const effects = effectsOfState(st, nfa).map(effect => effectMethods.show(effect));
  if(effects.length > 0) {
    label += ` (${effects.join(", ")})`;
  }
  return label;
}

/**
 * Produce a Graphviz DOT representation of an NFA.
 */
export function toDOT<S, E>(
  nfa: NFA<S, E>,
  stateMethods: Show<S> = { ...defaultShow },
  effectMethods: Show<E> = { ...defaultShow }
): string  {
  return `strict digraph {
  start [shape=point];
  ${[...Array.from({ length: nfa.maxState + 1 }).map((_, state) => {
    const shape = nfa.accepting.has(state) ? "underline" : "none";
    const label = JSON.stringify(stateLabel(state, nfa, effectMethods));
    return `${state} [shape=${shape}, label=${label}]`
  })
  ].join("\n")}
  start -> ${nfa.start};
  ${[...nfa.transitions.entries().map(([begin, transitions]): string =>
    transitions.map(([symbol, end]): string => {
      const label = JSON.stringify(symbol === "epsilon" ? "ϵ" : stateMethods.show(symbol));
      return `${begin} -> ${end} [label=${label}];`
    }).join("\n")
  )].join("\n")}
}
`;
}
