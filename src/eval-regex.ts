import * as nfa from "./nfa.js";
import * as re from "./regex.js";
import { defaultEq, Eq } from "./symbol-iface.js";
import { thompson } from "./thompson.js";

type Match<S> = Record<string, S[][]>;

/**
 * Given the write effects of a state, partition the effects into two
 * sets, one representing the groups to begin writing, and one
 * representing the groups to stop writing.
 */
function partitionWriteEffects(
  effects: re.Effect[]
): {
  beginWriting: Set<string>,
  endWriting: Set<string>
} {
  let beginWriting: Set<string> = new Set();
  let endWriting: Set<string> = new Set();
  for(const effect of effects) {
    if("beginWriting" in effect) {
      beginWriting.add(effect.beginWriting);
    } else {
      endWriting.add(effect.endWriting);
    }
  }
  return { beginWriting, endWriting };
}

/**
 * Evaluate the NFA `n` on `string`, producing `null` if the string
 * didn't match, or an object whose keys are groups in the NFA, and
 * whose values are lists of symbols which inhabited the group during
 * evaluation.
 */
export function evalNFAToMatch<S>(
  string: Iterable<S>,
  n: nfa.NFA<S, re.Effect>,
  methods: Eq<S> = { ...defaultEq }
): null | Match<S> {
  const eventChains = nfa.evaluateEventChains(string, n, methods);
  if(eventChains.length === 0) return null;

  const [eventChain] = eventChains;
  const events = nfa.flattenEventChain(eventChain);

  let activeGroups: Map<string, S[]> = new Map();
  let match: Match<S> = {};

  /** Push a new match to `matches` */
  const pushMatch = (key: string, value: S[]) => {
    let values = match[key];
    if(values === undefined) {
      values = [];
      match[key] = values;
    }
    values.push(value);
  };

  for(const event of events) {
    // Append the symbol to each of the `activeKey`s.
    for(const v of activeGroups.values()) {
      v.push(event.symbol!);
    }

    // Update the `activeKey`s.
    let { beginWriting, endWriting } = partitionWriteEffects(event.effects);

    for(const key of endWriting) {
      const grp = activeGroups.get(key);
      if(!grp) {
        continue;
      }

      pushMatch(key, grp);
      activeGroups.delete(key);
    }

    for(const key of beginWriting) {
      activeGroups.set(key, []);
    }
  }

  return match;
}

export class Matcher<S, O> {
  n: nfa.NFA<S, re.Effect>;
  methods: Eq<S>;

  constructor(re: re.RegExpTm<S, any, O>, methods: Eq<S> = { ...defaultEq }) {
    this.n = thompson(re);
    this.methods = methods;
  }

  match(s: Iterable<S>): O {
    return evalNFAToMatch(s, this.n, this.methods) as O;
  }
}
