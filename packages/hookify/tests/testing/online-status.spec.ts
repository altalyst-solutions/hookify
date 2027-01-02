import { afterEach, describe, expect, it, vi } from "vitest";

import { installOnlineStatus } from "@/testing";

describe("installOnlineStatus", () => {
  const controllers: { restore: () => void }[] = [];

  /** Installs the fake and restores it after the test. */
  const install = (options?: Parameters<typeof installOnlineStatus>[0]) => {
    const controller = installOnlineStatus(options);
    controllers.push(controller);
    return controller;
  };

  afterEach(() => {
    controllers
      .splice(0)
      .reverse()
      .forEach((controller) => controller.restore());
  });

  it("starts online by default, or in the state it is given", () => {
    const network = install();
    expect(navigator.onLine).toBe(true);
    expect(network.online).toBe(true);

    network.restore();
    install({ online: false });
    expect(navigator.onLine).toBe(false);
  });

  it("gives the window and navigator their original properties back", () => {
    const { addEventListener, removeEventListener } = window;
    const network = install({ online: false });

    network.restore();
    network.restore();

    expect(
      Object.getOwnPropertyDescriptor(navigator, "onLine")
    ).toBeUndefined();
    expect(navigator.onLine).toBe(true);
    expect(window.addEventListener).toBe(addEventListener);
    expect(window.removeEventListener).toBe(removeEventListener);
  });

  it("fires offline and online only when the value changes", () => {
    const network = install();
    const seen: [string, boolean][] = [];
    const listener = (event: Event) =>
      seen.push([event.type, navigator.onLine]);
    window.addEventListener("online", listener);
    window.addEventListener("offline", listener);

    network.setOnline(true);
    network.setOnline(false);
    network.setOnline(false);
    network.setOnline(true);

    expect(seen).toEqual([
      ["offline", false],
      ["online", true],
    ]);
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  });

  it("counts the online and offline listeners added and removed", () => {
    const network = install();
    const listener = () => {};

    window.addEventListener("online", listener);
    window.addEventListener("online", listener);
    window.addEventListener("offline", listener);
    window.addEventListener("resize", listener);
    expect(network.listenerCount).toBe(2);
    expect(network.listenersAdded).toBe(2);

    window.removeEventListener("online", listener);
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
    window.removeEventListener("resize", listener);
    expect(network.listenerCount).toBe(0);
    expect(network.listenersRemoved).toBe(2);
  });

  it("throws when there is no window", () => {
    vi.stubGlobal("window", undefined);

    expect(() => installOnlineStatus()).toThrow(/needs a window/);
    vi.unstubAllGlobals();
  });
});
