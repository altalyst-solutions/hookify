import type { RuleTester } from "eslint";

import { suggests } from "./helpers.ts";

/** Observers: code the rule must leave alone. */
export const VALID_OBSERVERS: RuleTester.ValidTestCase[] = [
  // IntersectionObserver.
  {
    name: "an observer that watches every item",
    code: `
        useEffect(() => {
          const observer = new IntersectionObserver(onChange);
          items.forEach((item) => observer.observe(item));
          return () => observer.disconnect();
        }, [items]);`,
  },
  {
    name: "an observer that watches in a loop",
    code: `
        useEffect(() => {
          const observer = new IntersectionObserver(onChange);
          for (const node of nodes) observer.observe(node);
          return () => observer.disconnect();
        }, [nodes]);`,
  },
  {
    name: "an observer that watches nothing",
    code: `
        useEffect(() => {
          const observer = new IntersectionObserver(onChange);
          return () => observer.disconnect();
        }, []);`,
  },
  {
    name: "an observer that is never disconnected",
    code: `
        useEffect(() => {
          const observer = new IntersectionObserver(onChange);
          observer.observe(node);
        }, []);`,
  },
  {
    name: "an observer created outside an effect",
    code: `
        const observer = new IntersectionObserver(onChange);
        observer.observe(node);`,
  },
  {
    name: "a ResizeObserver, which this rule doesn't cover",
    code: `
        useEffect(() => {
          const observer = new ResizeObserver(onResize);
          observer.observe(node);
          return () => observer.disconnect();
        }, []);`,
  },
];

/** Observers: code the rule must report. */
export const INVALID_OBSERVERS: RuleTester.InvalidTestCase[] = [
  // IntersectionObserver.
  {
    name: "an observer disconnected in the cleanup",
    code: `
        useEffect(() => {
          const observer = new IntersectionObserver(([entry]) => {
            setVisible(entry.isIntersecting);
          }, { threshold: 0.5 });
          observer.observe(ref.current);
          return () => observer.disconnect();
        }, []);`,
    errors: [suggests("use-intersection-observer", 2)],
  },
  {
    name: "window.IntersectionObserver that is unobserved",
    code: `
        useEffect(() => {
          const observer = new window.IntersectionObserver(onChange);
          observer.observe(node);
          return () => observer.unobserve(node);
        }, []);`,
    errors: [suggests("use-intersection-observer")],
  },
];
