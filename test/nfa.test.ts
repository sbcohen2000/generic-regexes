import * as nfa from "../src/nfa.js";
import fc from "fast-check";
import { expect } from "chai";

describe("evaluateEventChains", () => {
  describe("on a simple NFA", () => {
    // Example from:
    // https://en.wikipedia.org/wiki/Nondeterministic_finite_automaton
    const n: nfa.NFA<string> = {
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
        { symbol: "1", toState: 0 },
        { symbol: "0", toState: 1 },
        { symbol: "0", toState: 2 },
        { symbol: "0", toState: 3 },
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
        { symbol: "0", toState: -1 },
        { symbol: "1", toState: 0 },
        { symbol: "0", toState: 1 },
        { symbol: "0", toState: 2 },
        { symbol: "0", toState: 3 },
      ]);
    });

    it("Accepts 0101010", () => {
      const eventChains = nfa.evaluateEventChains("0101010", n);
      expect(eventChains).to.have.length(1);

      const flt = nfa.flattenEventChain(eventChains[0]);
      expect(flt).to.deep.equal([
        { symbol: "0", toState: -1 },
        { symbol: "1", toState: -1 },
        { symbol: "0", toState: -1 },
        { symbol: "1", toState: 0 },
        { symbol: "0", toState: 1 },
        { symbol: "1", toState: 2 },
        { symbol: "0", toState: 3 },
      ]);
    });
  });

  describe("On an NFA which detects an even number of 1s or 0s", () => {
    // Example from:
    // https://en.wikipedia.org/wiki/Nondeterministic_finite_automaton
    const n: nfa.NFA<number> = {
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
        { symbol: 1, toState: 1 },
        { symbol: 0, toState: 2 },
        { symbol: 0, toState: 1 },
      ])
    });

    it("Can accept 00110", () => {
      const eventChains = nfa.evaluateEventChains([0, 0, 1, 1, 0], n);
      expect(eventChains).to.have.length(1);

      const flt = nfa.flattenEventChain(eventChains[0]);
      expect(flt).to.deep.equal([
        { symbol: 0, toState: 3 },
        { symbol: 0, toState: 3 },
        { symbol: 1, toState: 4 },
        { symbol: 1, toState: 3 },
        { symbol: 0, toState: 3 },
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
});
