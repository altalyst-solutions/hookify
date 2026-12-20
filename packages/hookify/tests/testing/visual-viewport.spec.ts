import { afterEach, describe, expect, it, vi } from "vitest";

import { installVisualViewport } from "@/testing";

describe("installVisualViewport", () => {
  const controllers: { restore: () => void }[] = [];

  /** Installs the fake and restores it after the test. */
  const install = (options?: Parameters<typeof installVisualViewport>[0]) => {
    const controller = installVisualViewport(options);
    controllers.push(controller);
    return controller;
  };

  afterEach(() => {
    controllers
      .splice(0)
      .reverse()
      .forEach((controller) => controller.restore());
  });

  describe("installing and restoring", () => {
    it("starts at 1024 by 768, unzoomed and unscrolled", () => {
      install();

      expect(window.visualViewport).toMatchObject({
        width: 1024,
        height: 768,
        offsetLeft: 0,
        offsetTop: 0,
        scale: 1,
      });
    });

    it("starts from the values it is given", () => {
      const visual = install({ width: 390, height: 664, scale: 2 });

      expect(visual.viewport.width).toBe(390);
      expect(visual.viewport.height).toBe(664);
      expect(visual.viewport.scale).toBe(2);
      expect(window.visualViewport).toBe(visual.viewport);
    });

    it("removes visualViewport again on restore", () => {
      expect(window.visualViewport).toBeFalsy();

      install().restore();

      expect(window.visualViewport).toBeFalsy();
      expect(
        Object.getOwnPropertyDescriptor(window, "visualViewport")
      ).toBeUndefined();
    });

    it("does nothing when restore is called twice", () => {
      const first = install({ height: 100 });
      first.restore();
      const second = install({ height: 200 });

      first.restore();
      expect(window.visualViewport?.height).toBe(200);

      second.restore();
      expect(window.visualViewport).toBeFalsy();
    });

    it("throws when there is no window", () => {
      vi.stubGlobal("window", undefined);

      expect(() => installVisualViewport()).toThrow(/needs a window/);

      vi.unstubAllGlobals();
    });
  });

  describe("setViewport", () => {
    it("fires resize when the size or scale changes", () => {
      const visual = install();
      const onResize = vi.fn();
      const onScroll = vi.fn();
      visual.viewport.addEventListener("resize", onResize);
      visual.viewport.addEventListener("scroll", onScroll);

      visual.setViewport({ height: 400 });
      visual.setViewport({ scale: 2 });

      expect(visual.viewport.height).toBe(400);
      expect(visual.viewport.scale).toBe(2);
      expect(onResize).toHaveBeenCalledTimes(2);
      expect(onScroll).not.toHaveBeenCalled();
    });

    it("fires scroll when an offset changes", () => {
      const visual = install();
      const onResize = vi.fn();
      const onScroll = vi.fn();
      visual.viewport.addEventListener("resize", onResize);
      visual.viewport.addEventListener("scroll", onScroll);

      visual.setViewport({ offsetTop: 120 });
      visual.setViewport({ offsetLeft: 8 });

      expect(visual.viewport.offsetTop).toBe(120);
      expect(visual.viewport.offsetLeft).toBe(8);
      expect(onScroll).toHaveBeenCalledTimes(2);
      expect(onResize).not.toHaveBeenCalled();
    });

    it("fires both events when both kinds of value change", () => {
      const visual = install();
      const onResize = vi.fn();
      const onScroll = vi.fn();
      visual.viewport.addEventListener("resize", onResize);
      visual.viewport.addEventListener("scroll", onScroll);

      visual.setViewport({ width: 500, offsetTop: 10 });

      expect(onResize).toHaveBeenCalledTimes(1);
      expect(onScroll).toHaveBeenCalledTimes(1);
    });

    it("reads the new values inside the listener", () => {
      const visual = install();
      const seen: number[] = [];
      visual.viewport.addEventListener("resize", () =>
        seen.push(visual.viewport.height)
      );

      visual.setViewport({ height: 300 });

      expect(seen).toEqual([300]);
    });

    it("does nothing when no value changes", () => {
      const visual = install({ height: 600 });
      const listener = vi.fn();
      visual.viewport.addEventListener("resize", listener);
      visual.viewport.addEventListener("scroll", listener);

      visual.setViewport({ height: 600, offsetTop: 0 });
      visual.setViewport({});

      expect(listener).not.toHaveBeenCalled();
    });

    it("keeps a value that is passed as undefined", () => {
      const visual = install({ height: 600 });

      visual.setViewport({ height: undefined, width: 300 });

      expect(visual.viewport.height).toBe(600);
      expect(visual.viewport.width).toBe(300);
    });
  });

  describe("listeners", () => {
    it("counts added, removed and current resize and scroll listeners", () => {
      const visual = install();
      const listener = () => {};

      visual.viewport.addEventListener("resize", listener);
      visual.viewport.addEventListener("scroll", listener);
      expect(visual.listenersAdded).toBe(2);
      expect(visual.listenerCount).toBe(2);

      visual.viewport.removeEventListener("resize", listener);
      expect(visual.listenersRemoved).toBe(1);
      expect(visual.listenerCount).toBe(1);

      visual.viewport.removeEventListener("scroll", listener);
      expect(visual.listenerCount).toBe(0);
    });

    it("counts a listener once per event type however often it is added", () => {
      const visual = install();
      const listener = () => {};

      visual.viewport.addEventListener("resize", listener);
      visual.viewport.addEventListener("resize", listener);

      expect(visual.listenersAdded).toBe(1);
      expect(visual.listenerCount).toBe(1);
    });

    it("ignores other event types and listeners that were never added", () => {
      const visual = install();
      const listener = () => {};

      visual.viewport.addEventListener("click", listener);
      visual.viewport.addEventListener("resize", null);
      visual.viewport.removeEventListener("resize", listener);
      visual.viewport.removeEventListener("click", listener);

      expect(visual.listenersAdded).toBe(0);
      expect(visual.listenersRemoved).toBe(0);
      expect(visual.listenerCount).toBe(0);
    });

    it("stops calling a listener that was removed", () => {
      const visual = install();
      const listener = vi.fn();
      visual.viewport.addEventListener("resize", listener);
      visual.viewport.removeEventListener("resize", listener);

      visual.setViewport({ width: 1 });

      expect(listener).not.toHaveBeenCalled();
    });

    it("dispatches events fired by hand", () => {
      const visual = install();
      const listener = vi.fn();
      visual.viewport.addEventListener("resize", listener);

      expect(visual.viewport.dispatchEvent(new Event("resize"))).toBe(true);

      expect(listener).toHaveBeenCalledTimes(1);
    });
  });
});
