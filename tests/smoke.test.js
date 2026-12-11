import assert from "node:assert/strict";
import test from "node:test";
import packageMetadata from "../package.json" with { type: "json" };

test("the scaffold has a named service package", () => {
  assert.equal(packageMetadata.name, "tic-tac-toe-ui");
});
