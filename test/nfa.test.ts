import * as nfa from "../src/nfa.js";
import fc from "fast-check";
import { expect } from "chai";

function event<S, E>(symbol: S, toState: number, effects: E[] = []): nfa.Event<S, E> {
  return { symbol, toState, effects };
}

describe("evaluateEventChains", () => {
  describe("on a simple NFA", () => {
    // Example from:
    // https://en.wikipedia.org/wiki/Nondeterministic_finite_automaton
    const n: nfa.NFA<string, void> = {
      // Note that we use -1 to denote the state `x` from the example.
      maxState: 3,
      transitions: new Map([
        [-1, [["0", -1], ["1", -1], ["1", 0]]],
        [0,  [["0",  1], ["1",  1]]],
        [1,  [["0",  2], ["1",  2]]],
        [2,  [["0",  3], ["1",  3]]],
      ]),
      start: -1,
      accepting: new Set([3])
    };

    it("Accepts 1000", () => {
      const eventChains = nfa.evaluateEventChains("1000", n);
      expect(eventChains).to.have.length(1);

      const flt = nfa.flattenEventChain(eventChains[0]);
      expect(flt).to.deep.equal([
        event(null, -1),
        event("1", 0),
        event("0", 1),
        event("0", 2),
        event("0", 3),
      ]);
    })

    it("Rejects 100", () => {
      const eventChains = nfa.evaluateEventChains("100", n);
      expect(eventChains).to.be.empty;
    });

    it("Accepts 01000", () => {
      const eventChains = nfa.evaluateEventChains("01000", n);
      expect(eventChains).to.have.length(1);

      const flt = nfa.flattenEventChain(eventChains[0]);
      expect(flt).to.deep.equal([
        event(null, -1),
        event("0", -1),
        event("1", 0),
        event("0", 1),
        event("0", 2),
        event("0", 3),
      ]);
    });

    it("Accepts 0101010", () => {
      const eventChains = nfa.evaluateEventChains("0101010", n);
      expect(eventChains).to.have.length(1);

      const flt = nfa.flattenEventChain(eventChains[0]);
      expect(flt).to.deep.equal([
        event(null, -1),
        event("0", -1),
        event("1", -1),
        event("0", -1),
        event("1", 0),
        event("0", 1),
        event("1", 2),
        event("0", 3),
      ]);
    });
  });

  describe("On an NFA which detects an even number of 1s or 0s", () => {
    // Example from:
    // https://en.wikipedia.org/wiki/Nondeterministic_finite_automaton
    const n: nfa.NFA<number, void> = {
      maxState: 4,
      transitions: new Map([
        [0, [["epsilon", 1], ["epsilon", 3]]],
        [1, [[1, 1], [0, 2]]],
        [2, [[0, 1], [1, 2]]],
        [3, [[0, 3], [1, 4]]],
        [4, [[0, 4], [1, 3]]],
      ]),
      start: 0,
      accepting: new Set([1, 3])
    };

    it("Can accept 100", () => {
      const eventChains = nfa.evaluateEventChains([1, 0, 0], n);
      expect(eventChains).to.have.length(1);

      const flt = nfa.flattenEventChain(eventChains[0]);
      expect(flt).to.deep.equal([
        event(null, 1),
        event(1, 1),
        event(0, 2),
        event(0, 1),
      ])
    });

    it("Can accept 00110", () => {
      const eventChains = nfa.evaluateEventChains([0, 0, 1, 1, 0], n);
      expect(eventChains).to.have.length(1);

      const flt = nfa.flattenEventChain(eventChains[0]);
      expect(flt).to.deep.equal([
        event(null, 3),
        event(0, 3),
        event(0, 3),
        event(1, 4),
        event(1, 3),
        event(0, 3),
      ])
    });

    it("Can reject 01", () => {
      const eventChains = nfa.evaluateEventChains([0, 1], n);
      expect(eventChains).to.have.length(0);
    });

    it("Rejects or accepts random bit strings accordingly", () => {
      const bit = fc.oneof(fc.constant(0), fc.constant(1));
      const bits = fc.array(bit);

      fc.assert(
        fc.property(bits, string => {
          const n1s = string.reduce((count: number, n) => count + n, 0);
          const even1s = n1s % 2 === 0;
          const even0s = (string.length - n1s) % 2 === 0;

          const shouldAccept = even1s || even0s;
          const chains = nfa.evaluateEventChains(string, n);

          return (shouldAccept && chains.length >= 1) || chains.length === 0;
        })
      );
    });
  });

  describe("On a simple NFA with effects", () => {
    const n: nfa.NFA<string, string> = {
      // Note that we use -1 to denote the state `x` from the example.
      maxState: 3,
      transitions: new Map([
        [-1, [["0", -1], ["1", -1], ["1", 0]]],
        [0,  [["0",  1], ["1",  1]]],
        [1,  [["0",  2], ["1",  2]]],
        [2,  [["0",  3], ["1",  3]]],
      ]),
      start: -1,
      accepting: new Set([3]),
      effects: new Map([
        [-1, ["in-state-x"]],
        [2,  ["in-state-2"]]
      ])
    };

    it("Accepts 1000", () => {
      const eventChains = nfa.evaluateEventChains("1000", n);
      expect(eventChains).to.have.length(1);

      const flt = nfa.flattenEventChain(eventChains[0]);
      expect(flt).to.deep.equal([
        event(null, -1, ["in-state-x"]),
        event("1", 0),
        event("0", 1),
        event("0", 2, ["in-state-2"]),
        event("0", 3),
      ]);
    });

    it("Accepts 0101010", () => {
      const eventChains = nfa.evaluateEventChains("0101010", n);
      expect(eventChains).to.have.length(1);

      const flt = nfa.flattenEventChain(eventChains[0]);
      expect(flt).to.deep.equal([
        event(null, -1, ["in-state-x"]),
        event("0", -1, ["in-state-x"]),
        event("1", -1, ["in-state-x"]),
        event("0", -1, ["in-state-x"]),
        event("1", 0),
        event("0", 1),
        event("1", 2, ["in-state-2"]),
        event("0", 3),
      ]);
    });
  });

  describe("On an NFA with epsilon transitions and effects", () => {
    // The NFA:
    //
    //           e₀
    //   ,- ϵ -> 1 - ϵ ---v        e₂       e₃
    //  0                 3 - x -> 4 - ϵ -> 5
    //   `- ϵ -> 2 - ϵ ---^
    //           e₁
    //
    // Note that there is here a nondeterministic choice in the effect
    // e₀ and e₁.

    const n: nfa.NFA<string, string> = {
      maxState: 5,
      transitions: new Map([
        [0, [["epsilon", 1], ["epsilon", 2]]],
        [1, [["epsilon", 3]]],
        [2, [["epsilon", 3]]],
        [3, [["x", 4]]],
        [4, [["epsilon", 5]]],
      ]),
      start: 0,
      accepting: new Set([5]),
      effects: new Map([
        [1, ["e₀"]],
        [2, ["e₁"]],
        [4, ["e₂"]],
        [5, ["e₃"]]
      ])
    };

    it("Accepts x", () => {
      const eventChains = nfa.evaluateEventChains("x", n);
      expect(eventChains).to.have.length(1);

      const flt = nfa.flattenEventChain(eventChains[0]);
      expect(flt).to.have.length(2);

      const [ev0, ev1] = flt;

      expect(ev0.symbol).to.be.null;
      expect(ev0.effects).to.have.length(1);
      expect(ev0.effects).to.deep.oneOf([["e₀"], ["e₁"]]);

      expect(ev1.symbol).to.equal("x");
      expect(ev1.effects).to.have.length(2);
      expect(ev1.effects).to.have.members(["e₂", "e₃"]);
    });
  });
});
