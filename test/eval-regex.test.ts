import * as nfa from "../src/nfa.js";
import * as re from "../src/regex.js";
import { evalNFAToMatch } from "../src/eval-regex.js";
import { expect } from "chai";
import { thompson } from "../src/thompson.js";
import { defaultShow } from "../src/symbol-iface.js";

describe("evalNFAToMatch", () => {
  describe("on the simplest NFA", () => {
    const n = thompson(
      re.or(
        re.sym("a"),
        re.sym("b"),
        re.sym("c"),
        re.sym("d"),
      )
    );

  });

  describe("on a simple NFA", () => {
    // Example from:
    // https://en.wikipedia.org/wiki/Nondeterministic_finite_automaton
    //
    // (0|1)*1(0|1)³
    // ^^^^^^ ^^^^^^
    // prefix suffix

    const n = thompson(
      re.seq(
        re.group(
          "prefix",
          re.kleene(
            re.or(
              re.sym("0"),
              re.sym("1")
            )
          ),
        ),
        re.sym("1"),
        re.group(
          "suffix",
          re.times(
            3,
            re.or(
              re.sym("0"),
              re.sym("1")
            ),
          ),
        )
      )
    );

    it("Matches 1000", () => {
      const matchOrNull = evalNFAToMatch("1000", n);
      expect(matchOrNull).to.not.be.null;

      const match = matchOrNull!;
      expect(match["prefix"]).to.be.undefined;
      expect(match["suffix"]).to.deep.equal([["0", "0", "0"]]);
    });

    it("Matches 101000", () => {
      const matchOrNull = evalNFAToMatch("101000", n);
      expect(matchOrNull).to.not.be.null;

      const match = matchOrNull!;
      expect(match["prefix"]).to.deep.equal([["1", "0"]]);
      expect(match["suffix"]).to.deep.equal([["0", "0", "0"]]);
    });
  });
});
