/**
 * This module does't define any value-level tests. It just tests that
 * the expected type of several regexes is what we expect.
 */
import * as re from "../src/regex.js";
import { Matcher } from "../src/eval-regex.js";

const expectType = <T>(_value: T) => {};

expectType<{}>(new Matcher(re.sym(0)).match([]));

expectType<{
  x: number[]
}>(new Matcher(re.group("x", re.sym(0))).match([]));

expectType<{
  y: number[]
  x: number[]
}>(new Matcher(
  re.group("y",
    re.group("x",
      re.sym(0)))).match([]));

expectType<{
  y: number[]
  x: number[][]
}>(new Matcher(
  re.group("y",
    re.kleene(
      re.group("x",
        re.sym(0))))).match([]));

{
  const r = re.or(
    re.sym("a"),
    re.group("b", re.sym("b")),
    re.group("c", re.sym("c")),
  );

  // @ts-expect-error Due to missing {} case
  expectType< { b: string[] } | { c: string[] } >(new Matcher(r).match([]));
}

expectType<
  {} | { b: string[] } | { c: string[] }
>(new Matcher(
  re.or(
    re.sym("a"),
    re.group("b", re.sym("b")),
    re.group("c", re.sym("c")),
  )).match([]));

expectType<
  { bb: string[] } | { c: string[] }
>(new Matcher(
  re.or(
    re.group("bb", re.or(re.sym("a"), re.sym("b"))),
    re.group("c", re.sym("c")),
  )).match([]));
