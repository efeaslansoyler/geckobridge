import assert from "node:assert/strict";
import test from "node:test";
import { countUnexplainedComments } from "../scripts/support/comments.ts";

const count = (source) => countUnexplainedComments(source, "sample.ts");

test("a why comment may continue on the following // lines", () => {
  assert.equal(count("// why: first line\n// second line\n// third line\nconst a = 1;\n"), 0);
  assert.equal(count("function f() {\n  // why: one\n  //   indented\n  return 1;\n}\n"), 0);
});

test("a plain comment, or one after a blank or code line, still counts", () => {
  assert.equal(count("// note\nconst a = 1;\n"), 1);
  assert.equal(count("// why: one\n\n// not a continuation\nconst a = 1;\n"), 1);
  assert.equal(count("// why: one\nconst a = 1; // trailing\n"), 1);
  assert.equal(count("const a = 1;\n// stray\n// stray too\n"), 2);
});

test("a trailing why comment does not start a block, and block comments never continue one", () => {
  assert.equal(count("const a = 1; // why: x\n// not continued\n"), 1);
  assert.equal(count("// why: one\n/* block */\nconst a = 1;\n"), 1);
});

test("directives are ignored", () => {
  assert.equal(count("// eslint-disable-next-line no-console\nconsole.log(1);\n// @ts-expect-error x\nfoo();\n"), 0);
});
