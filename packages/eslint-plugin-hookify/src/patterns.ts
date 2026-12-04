import type * as ESTree from "estree";

import {
  type Effect,
  effectsOf,
  findAll,
  findEffects,
  type FunctionNode,
  globalCallName,
  globalCalls,
  isConstant,
  isFunctionNode,
  isInsideComponentOrHook,
  methodCalls,
  type Node,
  noteOtherWork,
  refAssignments,
  referencedNames,
  referenceKey,
  refsOf,
  rootName,
  walk,
} from "./ast.ts";

/** The hand-written patterns the rule knows. */
export type PatternId =
  | "event-listener-in-effect"
  | "debounced-value-in-effect"
  | "debounced-callback"
  | "timeout-flag-reset"
  | "intersection-observer-in-effect"
  | "match-media-listener"
  | "previous-value-ref";

/** One place where a hookify hook could replace hand-written code. */
export interface Finding {
  /** The code that the hook would replace. */
  node: Node;
  /** Which pattern was found. */
  pattern: PatternId;
  /** The hook that could replace the code, such as `useEventListener`. */
  hook: string;
  /** One sentence on what the code does and why the hook fits. */
  reason: string;
}

/**
 * Every hook the rule can suggest. Tests check that each one is a current
 * export of the library.
 */
export const SUGGESTED_HOOKS = [
  "useDebouncedCallback",
  "useDebouncedValue",
  "useEventListener",
  "useIntersectionObserver",
  "useMediaQuery",
  "usePrevious",
  "useTimeout",
] as const;

/** Matches the name of a React state setter, such as `setQuery`. */
const SETTER_NAME = /^set[A-Z]/;

/** Array methods whose callbacks run once for each item. */
const ITERATION_METHODS = new Set([
  "forEach",
  "map",
  "filter",
  "some",
  "every",
  "reduce",
  "flatMap",
]);

/** Statements that repeat. */
const LOOPS = new Set([
  "ForStatement",
  "ForInStatement",
  "ForOfStatement",
  "WhileStatement",
  "DoWhileStatement",
]);

/** Methods that subscribe to a `MediaQueryList`, the current and the deprecated one. */
const SUBSCRIBE_METHODS = ["addEventListener", "addListener"];

/**
 * Finds the variables that hold the result of `matchMedia(...)`.
 *
 * @param program - The parsed file.
 * @returns The names they start with, such as `query` for `const query = ...`
 *   and `media` for `media.current = ...`, so the event listener pattern leaves
 *   these subscriptions to the `matchMedia` one.
 */
const matchMediaNames = (program: Node): Set<string> => {
  const names = new Set<string>();
  walk(program, (node) => {
    if (
      node.type === "VariableDeclarator" &&
      node.id.type === "Identifier" &&
      node.init?.type === "CallExpression" &&
      globalCallName(node.init) === "matchMedia"
    ) {
      names.add(node.id.name);
    } else if (
      node.type === "AssignmentExpression" &&
      node.right.type === "CallExpression" &&
      globalCallName(node.right) === "matchMedia"
    ) {
      const name = rootName(node.left);
      if (name !== undefined) names.add(name);
    }
  });
  return names;
};

/**
 * Finds the names declared in a function that hold objects the code creates
 * itself, such as a `WebSocket`. A hook can't listen on those, because they
 * don't exist until the effect runs.
 *
 * @param root - The effect's function.
 * @returns The variable names.
 */
const createdNames = (root: Node): Set<string> => {
  const names = new Set<string>();
  for (const declarator of findAll(
    root,
    (node): node is ESTree.VariableDeclarator =>
      node.type === "VariableDeclarator"
  )) {
    const { id, init } = declarator;
    if (id.type !== "Identifier" || !init) continue;
    const createsElement =
      init.type === "CallExpression" &&
      init.callee.type === "MemberExpression" &&
      init.callee.property.type === "Identifier" &&
      init.callee.property.name === "createElement";
    if (init.type === "NewExpression" || createsElement) names.add(id.name);
  }
  return names;
};

/**
 * Finds an effect that adds an event listener and removes it in its cleanup.
 *
 * @param effects - Every effect in the file.
 * @param mediaLists - The names that hold a `matchMedia` result.
 * @returns The findings.
 */
const eventListeners = (
  effects: Effect[],
  mediaLists: Set<string>
): Finding[] => {
  const findings: Finding[] = [];
  for (const effect of effects) {
    const created = createdNames(effect.callback);
    const added = methodCalls(effect.callback, "addEventListener").filter(
      (call) => {
        const { callee } = call;
        if (callee.type !== "MemberExpression") return false;
        const { object } = callee;
        if (object.type === "CallExpression") {
          return globalCallName(object) !== "matchMedia";
        }
        const name = rootName(object);
        return (
          name === undefined || (!created.has(name) && !mediaLists.has(name))
        );
      }
    );
    if (added.length === 0) continue;
    if (methodCalls(effect.callback, "removeEventListener").length === 0)
      continue;

    findings.push({
      node: effect.call,
      pattern: "event-listener-in-effect",
      hook: "useEventListener",
      reason: noteOtherWork(
        "Adds an event listener in an effect and removes it in the cleanup; useEventListener does both and always calls the latest handler.",
        effect
      ),
    });
  }
  return findings;
};

/**
 * Names the state that a setter updates.
 *
 * @param call - A call to a setter such as `setQuery(...)`.
 * @returns `query`, following the `[query, setQuery]` naming convention, or an
 *   empty string if the callee isn't a name.
 */
const stateNameOf = (call: ESTree.CallExpression): string => {
  if (call.callee.type !== "Identifier") return "";
  const name = call.callee.name.slice(3);
  return name.charAt(0).toLowerCase() + name.slice(1);
};

/**
 * Finds effects that delay copying a value to state until it stops changing:
 * they depend on the value, start a `setTimeout` that passes it to a state
 * setter, and clear the timer in the cleanup.
 *
 * @param effects - Every effect in the file.
 * @returns The findings.
 */
const debouncedValues = (effects: Effect[]): Finding[] => {
  const findings: Finding[] = [];
  for (const effect of effects) {
    if (effect.deps?.type !== "ArrayExpression") continue;
    if (effect.deps.elements.length === 0) continue;
    if (!effect.cleanup) continue;
    if (globalCalls(effect.cleanup, "clearTimeout").length === 0) continue;

    const deps = referencedNames(effect.deps);
    const debounces = globalCalls(effect.callback, "setTimeout").some(
      (timeout) => {
        const [callback, delay] = timeout.arguments;
        if (!callback || !isFunctionNode(callback)) return false;
        // A delay that depends on a condition, such as `ok ? delay : 0`, only
        // waits sometimes, but useDebouncedValue always waits.
        if (
          delay?.type === "ConditionalExpression" ||
          delay?.type === "LogicalExpression"
        ) {
          return false;
        }
        return findAll(
          callback.body,
          (node): node is ESTree.CallExpression =>
            node.type === "CallExpression"
        ).some((call) => {
          if (
            call.callee.type !== "Identifier" ||
            !SETTER_NAME.test(call.callee.name)
          ) {
            return false;
          }
          const usesDependency = call.arguments.some(
            (argument) =>
              !isConstant(argument) &&
              [...referencedNames(argument)].some((name) => deps.has(name))
          );
          // A setter whose state is also a dependency schedules its own next
          // run, like a countdown, rather than delaying another value.
          return usesDependency && !deps.has(stateNameOf(call));
        });
      }
    );
    if (!debounces) continue;

    findings.push({
      node: effect.call,
      pattern: "debounced-value-in-effect",
      hook: "useDebouncedValue",
      reason:
        "Waits in an effect with setTimeout, clearing it when the value changes, before copying the value to state; useDebouncedValue does exactly that.",
    });
  }
  return findings;
};

/**
 * Checks whether a `setTimeout` callback does nothing but set state to fixed
 * values, which is how a temporary flag is reset.
 *
 * @param timeout - The `setTimeout(...)` call.
 * @returns `true` if every call in the callback is a setter with constant arguments.
 */
const resetsFlag = (timeout: ESTree.CallExpression): boolean => {
  const [callback] = timeout.arguments;
  if (!callback || !isFunctionNode(callback)) return false;
  const calls = findAll(
    callback.body,
    (node): node is ESTree.CallExpression => node.type === "CallExpression"
  );
  return (
    calls.length > 0 &&
    calls.every(
      (call) =>
        call.callee.type === "Identifier" &&
        SETTER_NAME.test(call.callee.name) &&
        call.arguments.every(isConstant)
    )
  );
};

/**
 * Finds a function that cancels its pending timer and starts a new one, which
 * is how a debounce is usually written by hand. Only functions inside a
 * component or a hook count, since only those can use a hook.
 *
 * @param functions - Every function in the file, with its ancestors.
 * @param effectCallbacks - The functions that are effects, which other patterns cover.
 * @returns The findings.
 */
const debouncedCallbacks = (
  functions: { node: FunctionNode; ancestors: Node[] }[],
  effectCallbacks: Set<Node>
): Finding[] => {
  const findings: Finding[] = [];
  for (const { node, ancestors } of functions) {
    if (effectCallbacks.has(node) || !isInsideComponentOrHook(ancestors))
      continue;

    const clears = globalCalls(node, "clearTimeout", { nested: false });
    const starts = findAll(
      node,
      (child): child is ESTree.AssignmentExpression =>
        child.type === "AssignmentExpression" &&
        child.right.type === "CallExpression" &&
        globalCallName(child.right) === "setTimeout",
      { nested: false }
    );

    const restarted = clears.flatMap((clear) => {
      const key = clear.arguments[0] && referenceKey(clear.arguments[0]);
      return key === undefined
        ? []
        : starts.filter(
            (start) =>
              referenceKey(start.left) === key &&
              (start.range?.[0] ?? 0) > (clear.range?.[0] ?? 0)
          );
    });
    if (restarted.length === 0) continue;

    // Restarting a timer that only sets state to constants is a flag that
    // resets itself, such as "Copied!" feedback, not a debounce.
    if (
      restarted.every((start) =>
        resetsFlag(start.right as ESTree.CallExpression)
      )
    ) {
      findings.push({
        node,
        pattern: "timeout-flag-reset",
        hook: "useTimeout",
        reason:
          "Restarts a setTimeout that only resets state to a fixed value, such as a temporary flag; useTimeout runs the reset after a delay, restarts it with start and clears it on unmount.",
      });
      continue;
    }

    findings.push({
      node,
      pattern: "debounced-callback",
      hook: "useDebouncedCallback",
      reason:
        "Clears a pending setTimeout and starts a new one on every call, which is a hand-written debounce; useDebouncedCallback adds cancel, flush and leading or trailing calls.",
    });
  }
  return findings;
};

/**
 * Finds the `observe` calls on a variable that are made once, not for every
 * item of a collection. The hook watches one element, so an observer that
 * watches many elements isn't something it replaces.
 *
 * @param effect - The effect.
 * @param name - The observer variable's name.
 * @returns The single-element `observe` calls.
 */
const singleObserveCalls = (
  effect: Effect,
  name: string
): ESTree.CallExpression[] => {
  const found: ESTree.CallExpression[] = [];
  walk(effect.callback, (node, ancestors) => {
    if (
      node.type !== "CallExpression" ||
      node.callee.type !== "MemberExpression" ||
      node.callee.object.type !== "Identifier" ||
      node.callee.object.name !== name ||
      node.callee.property.type !== "Identifier" ||
      node.callee.property.name !== "observe"
    ) {
      return;
    }
    const repeated = ancestors.some(
      (ancestor) =>
        LOOPS.has(ancestor.type) ||
        (ancestor.type === "CallExpression" &&
          ancestor.callee.type === "MemberExpression" &&
          ancestor.callee.property.type === "Identifier" &&
          ITERATION_METHODS.has(ancestor.callee.property.name))
    );
    if (!repeated) found.push(node);
  });
  return found;
};

/**
 * Finds an effect that creates an `IntersectionObserver` for one element and
 * disconnects it in the cleanup.
 *
 * @param effects - Every effect in the file.
 * @returns The findings.
 */
const intersectionObservers = (effects: Effect[]): Finding[] => {
  const findings: Finding[] = [];
  for (const effect of effects) {
    walk(effect.callback, (node, ancestors) => {
      if (
        node.type !== "NewExpression" ||
        globalCallName(node) !== "IntersectionObserver"
      ) {
        return;
      }
      const parent = ancestors.at(-1);
      if (
        parent?.type !== "VariableDeclarator" ||
        parent.id.type !== "Identifier"
      ) {
        return;
      }
      if (singleObserveCalls(effect, parent.id.name).length === 0) return;
      const cleanedUp =
        methodCalls(effect.callback, "disconnect").length > 0 ||
        methodCalls(effect.callback, "unobserve").length > 0;
      if (!cleanedUp) return;

      findings.push({
        node: effect.call,
        pattern: "intersection-observer-in-effect",
        hook: "useIntersectionObserver",
        reason: noteOtherWork(
          "Creates an IntersectionObserver in an effect and disconnects it in the cleanup; useIntersectionObserver does the same and handles the element ref.",
          effect
        ),
      });
    });
  }
  return findings;
};

/**
 * Checks whether a subscription call is for `change` events, the only ones a
 * media query list fires.
 *
 * @param call - The `addEventListener` or `addListener` call.
 * @returns `false` when it names another event type.
 */
const isChangeSubscription = (call: ESTree.CallExpression): boolean => {
  const [type] = call.arguments;
  return !(type?.type === "Literal" && type.value !== "change");
};

/**
 * Checks whether code subscribes to a `MediaQueryList` held in a variable or a
 * ref.
 *
 * @param scope - The code to look in.
 * @param key - How the code refers to it, such as `query` or `media.current`.
 * @returns `true` when it subscribes to `change` events on it, or assigns
 *   `onchange`.
 */
const subscribesTo = (scope: Node, key: string): boolean =>
  SUBSCRIBE_METHODS.some((method) =>
    methodCalls(scope, method).some(
      (call) =>
        call.callee.type === "MemberExpression" &&
        referenceKey(call.callee.object) === key &&
        isChangeSubscription(call)
    )
  ) ||
  findAll(
    scope,
    (node): node is ESTree.AssignmentExpression =>
      node.type === "AssignmentExpression" &&
      node.left.type === "MemberExpression" &&
      referenceKey(node.left.object) === key &&
      node.left.property.type === "Identifier" &&
      node.left.property.name === "onchange"
  ).length > 0;

/**
 * Finds a `matchMedia` query that is subscribed to by hand.
 *
 * @param program - The parsed file.
 * @returns The findings.
 */
const matchMediaListeners = (program: Node): Finding[] => {
  const findings: Finding[] = [];
  walk(program, (node, ancestors) => {
    if (
      node.type !== "CallExpression" ||
      globalCallName(node) !== "matchMedia"
    ) {
      return;
    }
    const parent = ancestors.at(-1);
    let subscribes = false;

    if (parent?.type === "MemberExpression" && parent.object === node) {
      const grandparent = ancestors.at(-2);
      subscribes =
        !parent.computed &&
        parent.property.type === "Identifier" &&
        SUBSCRIBE_METHODS.includes(parent.property.name) &&
        grandparent?.type === "CallExpression" &&
        isChangeSubscription(grandparent);
    } else {
      let key: string | undefined;
      if (
        parent?.type === "VariableDeclarator" &&
        parent.id.type === "Identifier"
      ) {
        key = parent.id.name;
      } else if (parent?.type === "AssignmentExpression") {
        key = referenceKey(parent.left);
      }
      if (key !== undefined) {
        const scope = ancestors.findLast(isFunctionNode) ?? program;
        subscribes = subscribesTo(scope, key);
      }
    }

    if (subscribes) {
      findings.push({
        node,
        pattern: "match-media-listener",
        hook: "useMediaQuery",
        reason:
          "Subscribes to a matchMedia query by hand; useMediaQuery returns whether it matches, updates on change and is safe to hydrate.",
      });
    }
  });
  return findings;
};

/**
 * Checks whether a function reads `ref.current` while it renders, which means
 * outside any function nested in it, and not as the target of an assignment.
 *
 * @param fn - The component or custom hook.
 * @param name - The ref's variable name.
 * @returns `true` when the render reads the ref.
 */
const readsDuringRender = (fn: FunctionNode, name: string): boolean => {
  let reads = false;
  walk(fn, (node, ancestors) => {
    if (node !== fn && isFunctionNode(node)) return false;
    if (
      node.type !== "MemberExpression" ||
      referenceKey(node) !== `${name}.current`
    ) {
      return;
    }
    const parent = ancestors.at(-1);
    if (parent?.type === "AssignmentExpression" && parent.left === node) return;
    reads = true;
  });
  return reads;
};

/**
 * Finds a ref that an effect does nothing but set to a variable and that the
 * render reads, which is how "the value from the last render" is written by
 * hand.
 *
 * @param functions - Every function in the file, with its ancestors.
 * @returns The findings.
 */
const previousValueRefs = (
  functions: { node: FunctionNode; ancestors: Node[] }[]
): Finding[] => {
  const findings: Finding[] = [];
  for (const { node } of functions) {
    const refs = refsOf(node);
    if (refs.length === 0) continue;

    for (const effect of effectsOf(node)) {
      const statements =
        effect.callback.body.type === "BlockStatement"
          ? effect.callback.body.body
          : [effect.callback.body];

      for (const { name } of refs) {
        const assignments = refAssignments(effect.callback, name, {
          nested: false,
        }).filter((assignment) => !isConstant(assignment.right));
        if (assignments.length !== 1 || statements.length !== 1) continue;
        if (!readsDuringRender(node, name)) continue;

        findings.push({
          node: effect.call,
          pattern: "previous-value-ref",
          hook: "usePrevious",
          reason:
            "Stores a value in a ref in an effect and reads the ref while rendering to get the previous value; usePrevious does that without the ref bookkeeping.",
        });
      }
    }
  }
  return findings;
};

/**
 * Finds hand-written code that a hookify hook could replace.
 *
 * It only reports patterns where the whole hand-written shape is there,
 * including the cleanup, so what it reports is almost always replaceable.
 *
 * @param program - The parsed file.
 * @returns The findings, in source order.
 */
export const detectPatterns = (program: Node): Finding[] => {
  const effects = findEffects(program);
  const effectCallbacks = new Set<Node>(
    effects.map(({ callback }) => callback)
  );

  const functions: { node: FunctionNode; ancestors: Node[] }[] = [];
  walk(program, (node, ancestors) => {
    if (isFunctionNode(node))
      functions.push({ node, ancestors: [...ancestors] });
  });

  return [
    ...eventListeners(effects, matchMediaNames(program)),
    ...debouncedValues(effects),
    ...debouncedCallbacks(functions, effectCallbacks),
    ...intersectionObservers(effects),
    ...matchMediaListeners(program),
    ...previousValueRefs(functions),
  ].sort((a, b) => (a.node.range?.[0] ?? 0) - (b.node.range?.[0] ?? 0));
};
