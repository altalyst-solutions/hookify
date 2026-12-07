import type * as ESTree from "estree";

import type { Confidence, Finding, PatternId } from "./patterns/types.ts";

/** Any ESTree node. TypeScript nodes from the parser are walked too. */
export type Node = ESTree.Node;

/** Every kind of node that has its own `this`, arguments and scope. */
export type FunctionNode =
  | ESTree.ArrowFunctionExpression
  | ESTree.FunctionDeclaration
  | ESTree.FunctionExpression;

/** Node properties that hold positions, comments or the parent, not code. */
const NON_CODE_KEYS = new Set([
  "parent",
  "loc",
  "range",
  "start",
  "end",
  "extra",
  "tokens",
  "comments",
  "leadingComments",
  "trailingComments",
  "innerComments",
]);

/**
 * Checks whether a value is an AST node.
 *
 * @param value - Anything.
 * @returns `true` when it is an object with a string `type`.
 */
const isNode = (value: unknown): value is Node =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as { type?: unknown }).type === "string";

/**
 * Lists the direct children of a node, in source order.
 *
 * It reads the node's own properties instead of the parser's visitor keys, so
 * it also works for the TypeScript nodes that typescript-eslint adds.
 *
 * @param node - The parent.
 * @returns Its child nodes.
 */
const childNodes = (node: Node): Node[] => {
  const children: Node[] = [];
  for (const [key, value] of Object.entries(node)) {
    if (NON_CODE_KEYS.has(key)) continue;
    if (Array.isArray(value)) {
      for (const item of value) if (isNode(item)) children.push(item);
    } else if (isNode(value)) {
      children.push(value);
    }
  }
  return children.sort((a, b) => (a.range?.[0] ?? 0) - (b.range?.[0] ?? 0));
};

/**
 * Called for each node. Return `false` to skip the node's children.
 *
 * `ancestors` lists the parents of the node, from the walk's root to the
 * closest one.
 */
export type Visitor = (
  node: Node,
  ancestors: readonly Node[]
) => boolean | void;

/**
 * Visits a node and everything under it, parents before children.
 *
 * @param root - Where to start.
 * @param visit - Called for each node.
 * @param ancestors - The parents of `root`. Leave it out.
 */
export const walk = (
  root: Node,
  visit: Visitor,
  ancestors: Node[] = []
): void => {
  if (visit(root, ancestors) === false) return;
  ancestors.push(root);
  for (const child of childNodes(root)) walk(child, visit, ancestors);
  ancestors.pop();
};

/**
 * Checks whether a node is a function.
 *
 * @param node - The node.
 * @returns `true` for arrow functions, function expressions and declarations.
 */
export const isFunctionNode = (node: Node): node is FunctionNode =>
  (node.type === "ArrowFunctionExpression" ||
    node.type === "FunctionExpression" ||
    node.type === "FunctionDeclaration") &&
  // Babel gives an overload signature or an abstract method the same type as a
  // function but no body, and there is no code in it to analyze.
  (node as { body?: unknown }).body != null;

/**
 * Finds the function that most closely encloses some code.
 *
 * @param ancestors - The code's parents, outermost first.
 * @returns The function, or `undefined` at the top level.
 */
export const nearestFunction = (
  ancestors: readonly Node[]
): FunctionNode | undefined => ancestors.findLast(isFunctionNode);

/** Options for {@link findAll}. */
export interface FindOptions {
  /** Look inside functions nested in the root. Default is `true`. */
  nested?: boolean;
}

/**
 * Finds the nodes under a root that satisfy a test.
 *
 * @param root - Where to look. It is tested too.
 * @param test - A type guard.
 * @param options - See {@link FindOptions}.
 * @returns The matching nodes in source order.
 */
export const findAll = <T extends Node>(
  root: Node,
  test: (node: Node) => node is T,
  options: FindOptions = {}
): T[] => {
  const { nested = true } = options;
  const found: T[] = [];
  walk(root, (node) => {
    if (!nested && node !== root && isFunctionNode(node)) return false;
    if (test(node)) found.push(node);
  });
  return found;
};

/** Objects that hold the global scope, so `window.setTimeout` is `setTimeout`. */
const GLOBAL_OBJECTS = new Set(["window", "globalThis", "self"]);

/**
 * Names the function a call or `new` expression uses, looking through the
 * global object.
 *
 * @param call - The expression.
 * @returns `setTimeout` for `setTimeout()` and `window.setTimeout()`, or
 *   `undefined` for anything else, such as `timers.setTimeout()`.
 */
export const globalCallName = (
  call: ESTree.CallExpression | ESTree.NewExpression
): string | undefined => {
  const { callee } = call;
  if (callee.type === "Identifier") return callee.name;
  if (
    callee.type === "MemberExpression" &&
    !callee.computed &&
    callee.object.type === "Identifier" &&
    GLOBAL_OBJECTS.has(callee.object.name) &&
    callee.property.type === "Identifier"
  ) {
    return callee.property.name;
  }
  return undefined;
};

/**
 * Names the hook a call uses, looking through `React.`.
 *
 * @param call - The call.
 * @returns `useEffect` for `useEffect()` and `React.useEffect()`.
 */
export const hookCallName = (
  call: ESTree.CallExpression
): string | undefined => {
  const { callee } = call;
  if (callee.type === "Identifier") return callee.name;
  if (
    callee.type === "MemberExpression" &&
    !callee.computed &&
    callee.object.type === "Identifier" &&
    callee.object.name === "React" &&
    callee.property.type === "Identifier"
  ) {
    return callee.property.name;
  }
  return undefined;
};

/**
 * Finds the calls to a method, such as `target.addEventListener(...)`.
 *
 * @param root - Where to look.
 * @param method - The method name.
 * @param options - See {@link FindOptions}.
 * @returns The calls, whatever object they are made on.
 */
export const methodCalls = (
  root: Node,
  method: string,
  options?: FindOptions
): ESTree.CallExpression[] =>
  findAll(
    root,
    (node): node is ESTree.CallExpression =>
      node.type === "CallExpression" &&
      node.callee.type === "MemberExpression" &&
      !node.callee.computed &&
      node.callee.property.type === "Identifier" &&
      node.callee.property.name === method,
    options
  );

/**
 * Finds the calls to a global function, such as `setTimeout(...)`.
 *
 * @param root - Where to look.
 * @param name - The function name.
 * @param options - See {@link FindOptions}.
 * @returns The calls to `name` or `window.name`.
 */
export const globalCalls = (
  root: Node,
  name: string,
  options?: FindOptions
): ESTree.CallExpression[] =>
  findAll(
    root,
    (node): node is ESTree.CallExpression =>
      node.type === "CallExpression" && globalCallName(node) === name,
    options
  );

/**
 * Writes a plain reference, such as `timer.current`, as text so two
 * references can be compared.
 *
 * @param node - The expression.
 * @returns The text, or `undefined` for anything that is not a plain name or a
 *   chain of dotted names.
 */
export const referenceKey = (node: Node): string | undefined => {
  if (node.type === "Identifier") return node.name;
  if (node.type === "ThisExpression") return "this";
  if (
    node.type === "MemberExpression" &&
    !node.computed &&
    node.property.type === "Identifier"
  ) {
    const object = referenceKey(node.object);
    return object === undefined ? undefined : `${object}.${node.property.name}`;
  }
  return undefined;
};

/**
 * Finds the name a chain of property accesses starts with.
 *
 * @param node - An expression such as `socket.current`.
 * @returns `socket`, or `undefined` if the chain doesn't start with a name.
 */
export const rootName = (node: Node): string | undefined => {
  let current: Node = node;
  while (current.type === "MemberExpression") current = current.object;
  return current.type === "Identifier" ? current.name : undefined;
};

/**
 * Checks whether an expression is a fixed value that can't carry state, such
 * as `false`, `null`, a plain string or a function.
 *
 * @param node - The expression.
 * @returns `true` for literals, `undefined` and functions.
 */
export const isConstant = (node: Node): boolean => {
  switch (node.type) {
    case "Literal":
    case "ArrowFunctionExpression":
    case "FunctionExpression":
      return true;
    case "TemplateLiteral":
      return node.expressions.length === 0;
    case "Identifier":
      return node.name === "undefined";
    case "UnaryExpression":
      return isConstant(node.argument);
    default:
      return false;
  }
};

/**
 * Collects the names an expression refers to.
 *
 * @param node - The expression, such as a dependency array.
 * @returns The names it starts a reference with, such as `query` for
 *   `query.trim()` and `props.id`.
 */
export const referencedNames = (node: Node): Set<string> => {
  const names = new Set<string>();
  walk(node, (child, ancestors) => {
    if (child.type !== "Identifier") return;
    const parent = ancestors.at(-1);
    const isProperty =
      parent?.type === "MemberExpression" &&
      parent.property === child &&
      !parent.computed;
    const isKey =
      parent?.type === "Property" && parent.key === child && !parent.computed;
    if (!isProperty && !isKey) names.add(child.name);
  });
  return names;
};

/** A ref created with `useRef`. */
export interface RefDeclaration {
  /** The variable the ref is stored in. */
  name: string;
  /** The argument given to `useRef`. */
  init: Node | undefined;
}

/**
 * Finds the refs a function creates itself with `const name = useRef(...)`.
 *
 * @param fn - The function, such as a component or a custom hook.
 * @returns The refs in source order.
 */
export const refsOf = (fn: FunctionNode): RefDeclaration[] =>
  findAll(
    fn,
    (node): node is ESTree.VariableDeclarator =>
      node.type === "VariableDeclarator" &&
      node.id.type === "Identifier" &&
      node.init?.type === "CallExpression" &&
      hookCallName(node.init) === "useRef",
    { nested: false }
  ).map((declarator) => ({
    name: (declarator.id as ESTree.Identifier).name,
    init: (declarator.init as ESTree.CallExpression).arguments[0],
  }));

/**
 * Finds the assignments `name.current = ...` to a ref.
 *
 * @param root - Where to look.
 * @param name - The ref's variable name.
 * @param options - See {@link FindOptions}.
 * @returns The assignments.
 */
export const refAssignments = (
  root: Node,
  name: string,
  options?: FindOptions
): ESTree.AssignmentExpression[] =>
  findAll(
    root,
    (node): node is ESTree.AssignmentExpression =>
      node.type === "AssignmentExpression" &&
      node.operator === "=" &&
      referenceKey(node.left) === `${name}.current`,
    options
  );

/** Names that look like a component or a hook: `Panel`, `useSearch`. */
const COMPONENT_OR_HOOK = /^(?:use[A-Z0-9]|[A-Z])/;

/**
 * Names the function a variable holds, looking through wrappers such as
 * `memo(() => ...)` and `forwardRef(function ...)`.
 *
 * @param fn - The function.
 * @param parent - The node that contains it.
 * @param grandparent - The node that contains `parent`.
 * @returns Its name, or `undefined` for an anonymous function.
 */
const functionName = (
  fn: FunctionNode,
  parent: Node | undefined,
  grandparent: Node | undefined
): string | undefined => {
  if (fn.type !== "ArrowFunctionExpression" && fn.id) return fn.id.name;
  const holder =
    parent?.type === "CallExpression" &&
    (parent.arguments as Node[]).includes(fn)
      ? grandparent
      : parent;
  return holder?.type === "VariableDeclarator" &&
    holder.id.type === "Identifier"
    ? holder.id.name
    : undefined;
};

/**
 * Checks whether code is inside a React component or a hook: a function named
 * like one, or an argument of a hook call such as `useCallback`.
 *
 * @param ancestors - The parents of the code, outermost first.
 * @returns `true` when one of them is a component, a hook or a hook call.
 */
export const isInsideComponentOrHook = (ancestors: readonly Node[]): boolean =>
  ancestors.some((ancestor, index) => {
    if (ancestor.type === "CallExpression") {
      return /^use[A-Z]/.test(hookCallName(ancestor) ?? "");
    }
    if (!isFunctionNode(ancestor)) return false;
    const name = functionName(
      ancestor,
      ancestors[index - 1],
      ancestors[index - 2]
    );
    return name !== undefined && COMPONENT_OR_HOOK.test(name);
  });

/** Names for the storage objects the browser provides. */
const STORAGE_NAMES = new Set(["localStorage", "sessionStorage"]);

/**
 * Checks whether an expression is `localStorage` or `sessionStorage`, with or
 * without `window.`.
 *
 * @param node - The expression.
 * @returns `true` when it is.
 */
export const isStorage = (node: Node): boolean =>
  (node.type === "Identifier" && STORAGE_NAMES.has(node.name)) ||
  (node.type === "MemberExpression" &&
    !node.computed &&
    node.object.type === "Identifier" &&
    GLOBAL_OBJECTS.has(node.object.name) &&
    node.property.type === "Identifier" &&
    STORAGE_NAMES.has(node.property.name));

/**
 * Finds the calls of a method on `localStorage` or `sessionStorage`.
 *
 * @param root - Where to look.
 * @param method - `getItem` or `setItem`.
 * @param options - See {@link FindOptions}.
 * @returns The calls.
 */
export const storageCalls = (
  root: Node,
  method: string,
  options?: FindOptions
): ESTree.CallExpression[] =>
  methodCalls(root, method, options).filter(
    (call) =>
      call.callee.type === "MemberExpression" && isStorage(call.callee.object)
  );

/**
 * Builds a finding for a node.
 *
 * @param pattern - The detector's pattern.
 * @param hook - The hook to suggest.
 * @param confidence - How sure the detector is.
 * @param exact - Whether the whole shape is there, so a lint rule can report it.
 * @param reason - Why the hook fits.
 * @param node - The code the hook would replace.
 * @returns The finding.
 */
export const makeFinding = (
  pattern: PatternId,
  hook: string,
  confidence: Confidence,
  exact: boolean,
  reason: string,
  node: Node
): Finding => ({ pattern, hook, confidence, exact, reason, node });
