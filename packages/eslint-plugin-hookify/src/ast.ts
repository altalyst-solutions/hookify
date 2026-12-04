import type * as ESTree from "estree";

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
  node.type === "ArrowFunctionExpression" ||
  node.type === "FunctionExpression" ||
  node.type === "FunctionDeclaration";

/** Options for {@link findAll}. */
interface FindOptions {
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

/** The hooks that run an effect. */
const EFFECT_HOOKS = new Set([
  "useEffect",
  "useLayoutEffect",
  "useInsertionEffect",
]);

/** An effect hook call, taken apart. */
export interface Effect {
  /** The `useEffect(...)` call. */
  call: ESTree.CallExpression;
  /** The function that runs the effect. */
  callback: ESTree.ArrowFunctionExpression | ESTree.FunctionExpression;
  /** The dependency array argument, if there is one. */
  deps: Node | undefined;
  /** The function the effect returns to clean up, if it returns one. */
  cleanup: FunctionNode | undefined;
}

/**
 * Finds a function declared by name, as `function name() {}` or
 * `const name = () => {}`.
 *
 * @param root - Where to look.
 * @param name - The function's name.
 * @returns The function, or `undefined`.
 */
const declaredFunction = (
  root: Node,
  name: string
): FunctionNode | undefined => {
  for (const node of findAll(
    root,
    (
      candidate
    ): candidate is ESTree.FunctionDeclaration | ESTree.VariableDeclarator =>
      candidate.type === "FunctionDeclaration" ||
      candidate.type === "VariableDeclarator"
  )) {
    if (node.type === "FunctionDeclaration") {
      if (node.id?.name === name) return node;
    } else if (
      node.id.type === "Identifier" &&
      node.id.name === name &&
      node.init &&
      isFunctionNode(node.init)
    ) {
      return node.init;
    }
  }
  return undefined;
};

/**
 * Finds the function an effect returns.
 *
 * @param callback - The effect's function.
 * @returns The cleanup function, which can be returned inline or by name.
 */
const cleanupOf = (
  callback: ESTree.ArrowFunctionExpression | ESTree.FunctionExpression
): FunctionNode | undefined => {
  const returned: Node[] = [];
  if (callback.body.type !== "BlockStatement") {
    returned.push(callback.body);
  } else {
    for (const statement of findAll(
      callback,
      (node): node is ESTree.ReturnStatement => node.type === "ReturnStatement",
      { nested: false }
    )) {
      if (statement.argument) returned.push(statement.argument);
    }
  }

  for (const value of returned) {
    if (isFunctionNode(value)) return value;
    if (value.type !== "Identifier") continue;
    const named = declaredFunction(callback, value.name);
    if (named) return named;
  }
  return undefined;
};

/**
 * Takes an effect hook call apart.
 *
 * @param node - Any node.
 * @returns The effect, or `undefined` if the node isn't a call to
 *   `useEffect`, `useLayoutEffect` or `useInsertionEffect` with a function.
 */
export const asEffect = (node: Node): Effect | undefined => {
  if (node.type !== "CallExpression") return undefined;
  const name = hookCallName(node);
  if (name === undefined || !EFFECT_HOOKS.has(name)) return undefined;
  const [callback, deps] = node.arguments;
  if (
    callback?.type !== "ArrowFunctionExpression" &&
    callback?.type !== "FunctionExpression"
  ) {
    return undefined;
  }
  return { call: node, callback, deps, cleanup: cleanupOf(callback) };
};

/** Calls that set up or tear down what a hook manages, such as a listener. */
const SETUP_CALLS = new Set([
  "addEventListener",
  "removeEventListener",
  "observe",
  "unobserve",
  "disconnect",
  "setInterval",
  "clearInterval",
]);

/**
 * Names the function an expression statement calls, looking through an
 * assignment such as `id = setInterval(...)`.
 *
 * @param expression - The statement's expression.
 * @returns The called name, or `undefined` if it isn't a call.
 */
const setupName = (expression: Node): string | undefined => {
  if (expression.type === "AssignmentExpression")
    return setupName(expression.right);
  if (expression.type === "ChainExpression")
    return setupName(expression.expression);
  if (expression.type !== "CallExpression") return undefined;
  const { callee } = expression;
  if (callee.type === "Identifier") return callee.name;
  if (
    callee.type === "MemberExpression" &&
    callee.property.type === "Identifier"
  ) {
    return callee.property.name;
  }
  return undefined;
};

/**
 * Checks whether an effect does something besides the setup and cleanup that
 * a hook replaces, such as calling the handler once up front or reading an
 * initial value. Declarations, `return` and early-exit guards don't count.
 *
 * @param effect - The effect.
 * @returns `true` if a hook would replace only part of the effect.
 */
export const doesOtherWork = (effect: Effect): boolean => {
  const { body } = effect.callback;
  if (body.type !== "BlockStatement") return false;
  return body.body.some((statement) => {
    switch (statement.type) {
      case "VariableDeclaration":
      case "FunctionDeclaration":
      case "ReturnStatement":
        return false;
      case "IfStatement":
        return !(
          statement.alternate == null &&
          (statement.consequent.type === "ReturnStatement" ||
            (statement.consequent.type === "BlockStatement" &&
              statement.consequent.body.every(
                (inner) => inner.type === "ReturnStatement"
              )))
        );
      case "ExpressionStatement": {
        const name = setupName(statement.expression);
        return name === undefined || !SETUP_CALLS.has(name);
      }
      default:
        return true;
    }
  });
};

/** Added to a reason when a hook replaces only part of an effect. */
const OTHER_WORK_NOTE =
  " The effect also does other work, which stays in your code.";

/**
 * Adds a note to a reason when the effect does more than the hook replaces.
 *
 * @param reason - The reason for the suggestion.
 * @param effect - The effect that holds the pattern.
 * @returns The reason, with the note if the effect does other work.
 */
export const noteOtherWork = (reason: string, effect: Effect): string =>
  doesOtherWork(effect) ? `${reason}${OTHER_WORK_NOTE}` : reason;

/**
 * Finds the effects under a node.
 *
 * @param root - Where to look.
 * @param options - See {@link FindOptions}.
 * @returns The effects in source order.
 */
export const findEffects = (
  root: Node,
  options: FindOptions = {}
): Effect[] => {
  const effects: Effect[] = [];
  const { nested = true } = options;
  walk(root, (node) => {
    if (!nested && node !== root && isFunctionNode(node)) return false;
    const effect = asEffect(node);
    if (effect) effects.push(effect);
  });
  return effects;
};

/**
 * Finds the effects a function declares itself, which excludes those in
 * functions nested in it.
 *
 * @param fn - The function, such as a component or a custom hook.
 * @returns Its effects.
 */
export const effectsOf = (fn: FunctionNode): Effect[] =>
  findEffects(fn, { nested: false });

/** A ref created with `useRef`. */
export interface RefDeclaration {
  /** The variable the ref is stored in. */
  name: string;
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
  ).map((declarator) => ({ name: (declarator.id as ESTree.Identifier).name }));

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
