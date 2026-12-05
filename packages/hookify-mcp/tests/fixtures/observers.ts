import type { Fixtures } from "./types.ts";

/** Samples for the detectors of IntersectionObserver and ResizeObserver, by pattern. */
export const OBSERVERS_FIXTURES: Record<string, Fixtures> = {
  "intersection-observer-in-effect": {
    positive: [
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
        expected: [
          [
            "intersection-observer-in-effect",
            "useIntersectionObserver",
            "high",
          ],
        ],
      },
      {
        name: "an observer that is never disconnected",
        code: `
          useEffect(() => {
            const observer = new window.IntersectionObserver(onChange);
            observer.observe(node);
          }, []);`,
        expected: [
          [
            "intersection-observer-in-effect",
            "useIntersectionObserver",
            "medium",
          ],
        ],
      },
    ],
    negative: [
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
        name: "an observer created outside an effect",
        code: `
          const observer = new IntersectionObserver(onChange);
          observer.observe(node);`,
      },
    ],
  },
  "resize-observer-in-effect": {
    positive: [
      {
        name: "a callback that reads the size",
        code: `
          useEffect(() => {
            const observer = new ResizeObserver(([entry]) => {
              setSize({
                width: entry.contentRect.width,
                height: entry.contentRect.height,
              });
            });
            observer.observe(ref.current);
            return () => observer.disconnect();
          }, []);`,
        expected: [["resize-observer-in-effect", "useElementSize", "high"]],
      },
      {
        name: "a callback that reacts to the resize",
        code: `
          useEffect(() => {
            const observer = new ResizeObserver(() => onResize());
            observer.observe(ref.current);
            return () => observer.unobserve(ref.current);
          }, [onResize]);`,
        expected: [["resize-observer-in-effect", "useResizeObserver", "high"]],
      },
      {
        name: "an observer that is never disconnected",
        code: `
          useEffect(() => {
            const observer = new ResizeObserver(() => onResize());
            observer.observe(ref.current);
          }, []);`,
        expected: [
          ["resize-observer-in-effect", "useResizeObserver", "medium"],
        ],
      },
    ],
    negative: [
      {
        name: "an observer that watches several elements",
        code: `
          useEffect(() => {
            const observer = new ResizeObserver(onResize);
            elements.map((element) => observer.observe(element));
            return () => observer.disconnect();
          }, [elements]);`,
      },
      {
        name: "an observer created outside an effect",
        code: `
          const observer = new ResizeObserver(onResize);
          observer.observe(node);`,
      },
    ],
  },
};
