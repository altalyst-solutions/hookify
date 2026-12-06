import type * as ESTree from "estree";

import {
  findAll,
  type FindOptions,
  type FunctionNode,
  hookCallName,
  isFunctionNode,
  type Node,
  walk,
} from "./ast.ts";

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
