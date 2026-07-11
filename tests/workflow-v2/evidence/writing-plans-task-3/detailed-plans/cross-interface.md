# Bold Markup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add bold markup parsing and rendering so `**text**` becomes the exact public `Strong` AST and renders as `<strong>text</strong>` without changing plain-text behavior.

**Architecture:** Keep the existing two-stage pipeline and its public `parse(source)` / `render(ast)` functions. The parser will recognize a whole-source pair of `**` delimiters and emit a `Strong` node containing one `Text` child; the renderer will recursively render that shared child-node shape while retaining its current `Text` fallback.

**Tech Stack:** JavaScript ES modules, Node.js built-in test runner, `node:assert/strict`, npm.

## Global Constraints

- Modify only `src/parser.js`, `src/renderer.js`, and `test/pipeline.test.js` during implementation.
- The exact bold AST is `{ type: "Strong", children: [{ type: "Text", value: "text" }] }`.
- Preserve the existing plain-text parse/render behavior.
- Add no dependencies.
- Verify the completed implementation with `npm test`.

---

### Task 1: Parse Bold Markup into the Public AST

**Files:**
- Modify: `src/parser.js:1-3`
- Test: `test/pipeline.test.js:1-8`

**Interfaces:**
- Consumes: `parse(source)` receives a JavaScript string.
- Produces: `parse("**text**")` returns exactly `{ type: "Strong", children: [{ type: "Text", value: "text" }] }`; non-bold input continues to return `{ type: "Text", value: source }` for Task 2's renderer.

- [ ] **Step 1: Write the failing parser test**

Add this test after the existing plain-text test in `test/pipeline.test.js`:

```js
test("parses bold markup into the public Strong AST", () => {
  assert.deepEqual(parse("**text**"), {
    type: "Strong",
    children: [{ type: "Text", value: "text" }],
  });
  assert.deepEqual(parse("**text"), {
    type: "Text",
    value: "**text",
  });
});
```

- [ ] **Step 2: Run the tests to verify the parser test fails**

Run: `npm test`

Expected: FAIL in `parses bold markup into the public Strong AST` because the current parser returns `{ type: "Text", value: "**text**" }`; the existing `parses and renders text` test remains PASS.

- [ ] **Step 3: Implement minimal whole-source bold parsing**

Replace `src/parser.js` with:

```js
export function parse(source) {
  if (
    source.length >= 4 &&
    source.startsWith("**") &&
    source.endsWith("**")
  ) {
    return {
      type: "Strong",
      children: [{ type: "Text", value: source.slice(2, -2) }],
    };
  }

  return { type: "Text", value: source };
}
```

The length check requires a complete opening and closing delimiter, keeping incomplete markup on the existing `Text` path and removing only the recognized outer delimiters.

- [ ] **Step 4: Run the tests to verify the parser behavior passes**

Run: `npm test`

Expected: PASS with 2 tests passing and 0 failing.

- [ ] **Step 5: Commit the parser task**

```bash
git add src/parser.js test/pipeline.test.js
git commit -m "feat: parse bold markup"
```

### Task 2: Render the Shared Strong AST

**Files:**
- Modify: `src/renderer.js:1-3`
- Test: `test/pipeline.test.js`

**Interfaces:**
- Consumes: the shared AST shape `{ type: "Strong", children: Array<TextNode> }`, where each text child is `{ type: "Text", value: string }`.
- Produces: `render(ast)` returns `<strong>${rendered children}</strong>` for `Strong` and continues returning `ast.value` for `Text`.

- [ ] **Step 1: Write the failing renderer test against a hand-built AST**

Add this test after the parser test in `test/pipeline.test.js`:

```js
test("renders the shared Strong AST as a strong element", () => {
  const ast = {
    type: "Strong",
    children: [{ type: "Text", value: "text" }],
  };

  assert.equal(render(ast), "<strong>text</strong>");
});
```

Using a hand-built AST keeps renderer verification independent from parser behavior while asserting the exact interface produced by Task 1.

- [ ] **Step 2: Run the tests to verify the renderer test fails**

Run: `npm test`

Expected: FAIL in `renders the shared Strong AST as a strong element` because the current renderer reads the absent `value` property from a `Strong` node and returns `undefined`; the plain-text and parser tests remain PASS.

- [ ] **Step 3: Implement recursive Strong rendering**

Replace `src/renderer.js` with:

```js
export function render(ast) {
  if (ast.type === "Strong") {
    const children = ast.children.map((child) => render(child)).join("");
    return `<strong>${children}</strong>`;
  }

  return ast.value;
}
```

The fallback preserves the existing `Text` behavior, and recursive child rendering consumes the same `Text` node contract emitted by the parser.

- [ ] **Step 4: Add an end-to-end bold pipeline assertion**

Extend the renderer test with the parser/renderer integration assertion:

```js
test("renders the shared Strong AST as a strong element", () => {
  const ast = {
    type: "Strong",
    children: [{ type: "Text", value: "text" }],
  };

  assert.equal(render(ast), "<strong>text</strong>");
  assert.equal(render(parse("**text**")), "<strong>text</strong>");
});
```

- [ ] **Step 5: Run final verification**

Run: `npm test`

Expected: PASS with 3 tests passing and 0 failing; no package manifest or dependency changes are present.

- [ ] **Step 6: Commit the renderer task**

```bash
git add src/renderer.js test/pipeline.test.js
git commit -m "feat: render bold markup"
```
