import type { Rule, Scope } from "eslint";
import type * as ESTree from "estree";

import {
  type Deprecation,
  findDeprecation,
  HOOKIFY_MODULE,
} from "../deprecations.ts";

/**
 * Finds a node's parent, which ESLint adds while it traverses the code.
 *
 * @param node - Any node.
 * @returns The parent, or `undefined` for the program.
 */
const parentOf = (node: ESTree.Node): ESTree.Node | undefined =>
  (node as Rule.Node).parent as ESTree.Node | undefined;

/**
 * Checks whether two nodes cover the same text, as the two names in
 * `import { a }` do, unlike those in `import { a as b }`.
 *
 * @param a - A node.
 * @param b - Another node.
 * @returns `true` when they start and end at the same place.
 */
const sameRange = (a: ESTree.Node, b: ESTree.Node): boolean =>
  a.range![0] === b.range![0] && a.range![1] === b.range![1];

/**
 * Checks whether code between a variable's references and its scope already
 * uses a name, which would capture or clash with a renamed variable.
 *
 * @param variable - The imported variable that would be renamed.
 * @param name - The name it would get.
 * @returns `true` when the module scope, or a scope that holds one of the
 *   variable's references, already declares `name`.
 */
const isNameTaken = (variable: Scope.Variable, name: string): boolean => {
  const moduleScope = variable.scope;
  if (moduleScope.set.has(name)) return true;
  return variable.references.some(({ from }) => {
    for (
      let scope: Scope.Scope | null = from;
      scope && scope !== moduleScope;
      scope = scope.upper
    ) {
      if (scope.set.has(name)) return true;
    }
    return false;
  });
};

/**
 * Rewrites a reference to a renamed import.
 *
 * Two forms use one name for two things, so a plain rename would change the
 * code's meaning: `export { name }` would export the new name, and
 * `{ name }` would give the property the new name. They keep the old name for
 * the export or the property.
 *
 * @param fixer - ESLint's fixer.
 * @param identifier - The reference.
 * @param replacement - The new name.
 * @returns The fix.
 */
const rewriteReference = (
  fixer: Rule.RuleFixer,
  identifier: ESTree.Identifier,
  replacement: string
): Rule.Fix => {
  const parent = parentOf(identifier);
  if (
    parent?.type === "ExportSpecifier" &&
    parent.local === identifier &&
    sameRange(parent.local, parent.exported)
  ) {
    return fixer.replaceText(
      identifier,
      `${replacement} as ${identifier.name}`
    );
  }
  if (parent?.type === "Property" && parent.shorthand) {
    return fixer.replaceText(identifier, `${identifier.name}: ${replacement}`);
  }
  return fixer.replaceText(identifier, replacement);
};

/** A `TSQualifiedName`, such as the `hookify.UseThrottleOptions` of a type. */
interface QualifiedName {
  type: "TSQualifiedName";
  left: ESTree.Node;
  right: ESTree.Node;
}

/**
 * Reports uses of deprecated `@altalyst/hookify` exports and replaces them.
 *
 * It covers named imports, aliased imports, type-only imports, namespace
 * imports and re-exports. The replacement comes from the generated
 * {@link findDeprecation | deprecation map}.
 */
export const noDeprecatedHooks: Rule.RuleModule = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow deprecated @altalyst/hookify hooks and types, and replace them with their successors.",
    },
    fixable: "code",
    schema: [],
    messages: {
      deprecated:
        "'{{name}}' is a deprecated {{kind}} and will be removed in a future release. Use '{{replacement}}' instead.",
      scheduled:
        "'{{name}}' is a deprecated {{kind}} and will be removed in version {{removedIn}}. Use '{{replacement}}' instead.",
      removed:
        "'{{name}}' is a {{kind}} that was removed in version {{removedIn}}. Use '{{replacement}}' instead.",
    },
  },

  create(context) {
    const { sourceCode } = context;

    /**
     * Reports one deprecated export.
     *
     * @param node - Where to report.
     * @param name - The deprecated name.
     * @param deprecation - What replaces it.
     * @param fix - The fix, or `null` when it isn't safe to fix.
     */
    const report = (
      node: ESTree.Node,
      name: string,
      deprecation: Deprecation,
      fix: Rule.ReportFixer | null
    ) => {
      context.report({
        node,
        messageId: deprecation.removed
          ? "removed"
          : deprecation.removedIn
            ? "scheduled"
            : "deprecated",
        data: {
          name,
          kind: deprecation.kind,
          replacement: deprecation.replacement,
          removedIn: deprecation.removedIn ?? "",
        },
        fix,
      });
    };

    /**
     * Checks one `import { name }` specifier.
     *
     * Without an alias the local variable is renamed too, along with every use
     * of it, unless the new name is already taken where it would be used. With
     * an alias only the imported name changes, so the code that uses the alias
     * keeps working.
     *
     * @param specifier - The specifier.
     */
    const checkImportSpecifier = (specifier: ESTree.ImportSpecifier) => {
      const { imported, local } = specifier;
      if (imported.type !== "Identifier") return;
      const deprecation = findDeprecation(imported.name);
      if (!deprecation) return;
      const { replacement } = deprecation;

      if (!sameRange(imported, local)) {
        report(imported, imported.name, deprecation, (fixer) =>
          fixer.replaceText(imported, replacement)
        );
        return;
      }

      const variable = sourceCode.getDeclaredVariables(specifier)[0];
      if (!variable || isNameTaken(variable, replacement)) {
        report(imported, imported.name, deprecation, null);
        return;
      }
      report(imported, imported.name, deprecation, (fixer) => [
        fixer.replaceText(imported, replacement),
        ...variable.references.map(({ identifier }) =>
          rewriteReference(fixer, identifier, replacement)
        ),
      ]);
    };

    /**
     * Checks the uses of `import * as ns`, such as `ns.useDebounce` and the
     * type `ns.UseThrottleOptions`.
     *
     * @param specifier - The namespace specifier.
     */
    const checkNamespace = (specifier: ESTree.ImportNamespaceSpecifier) => {
      const variable = sourceCode.getDeclaredVariables(specifier)[0];
      for (const { identifier } of variable?.references ?? []) {
        const parent = parentOf(identifier);
        let member: ESTree.Node | undefined;
        if (
          parent?.type === "MemberExpression" &&
          parent.object === identifier &&
          !parent.computed
        ) {
          member = parent.property;
        } else if (
          (parent as unknown as QualifiedName | undefined)?.type ===
            "TSQualifiedName" &&
          (parent as unknown as QualifiedName).left === identifier
        ) {
          member = (parent as unknown as QualifiedName).right;
        }
        if (member?.type !== "Identifier") continue;

        const deprecation = findDeprecation(member.name);
        if (!deprecation) continue;
        const property = member;
        report(property, member.name, deprecation, (fixer) =>
          fixer.replaceText(property, deprecation.replacement)
        );
      }
    };

    /**
     * Checks one `export { name } from "@altalyst/hookify"` specifier.
     *
     * Without an alias the module keeps exporting the old name, so what
     * imports from it doesn't break. The replacement is exported under the old
     * name, as `useDebouncedCallback as useDebounce`.
     *
     * @param specifier - The specifier.
     */
    const checkReExport = (specifier: ESTree.ExportSpecifier) => {
      const { local, exported } = specifier;
      if (local.type !== "Identifier") return;
      const deprecation = findDeprecation(local.name);
      if (!deprecation) return;

      const replacement = sameRange(local, exported)
        ? `${deprecation.replacement} as ${local.name}`
        : deprecation.replacement;
      report(local, local.name, deprecation, (fixer) =>
        fixer.replaceText(local, replacement)
      );
    };

    return {
      ImportDeclaration(node) {
        if (node.source.value !== HOOKIFY_MODULE) return;
        for (const specifier of node.specifiers) {
          if (specifier.type === "ImportSpecifier") {
            checkImportSpecifier(specifier);
          } else if (specifier.type === "ImportNamespaceSpecifier") {
            checkNamespace(specifier);
          }
        }
      },
      ExportNamedDeclaration(node) {
        if (node.source?.value !== HOOKIFY_MODULE) return;
        for (const specifier of node.specifiers) checkReExport(specifier);
      },
    };
  },
};
