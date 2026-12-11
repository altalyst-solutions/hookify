import ExecutionEnvironment from "@docusaurus/ExecutionEnvironment";

/** The class of the search field in the navbar. */
const SEARCH_INPUT_CLASS = "navbar__search-input";

/**
 * Publishes the height of the area that is really visible as the CSS variable
 * `--visual-viewport-height`. On iOS the on-screen keyboard covers the page
 * without changing `100vh` or `100dvh`, so a results panel sized from those
 * would end up behind the keyboard. The visual viewport shrinks when the
 * keyboard opens (and so do the window on Android), so the panel can use it.
 */
const trackVisibleHeight = (): void => {
  const viewport = window.visualViewport;
  const update = (): void => {
    document.documentElement.style.setProperty(
      "--visual-viewport-height",
      `${viewport?.height ?? window.innerHeight}px`
    );
  };

  update();
  viewport?.addEventListener("resize", update);
  window.addEventListener("resize", update);
};

/**
 * Closes the search when a finger touches the page outside of it. iOS Safari
 * keeps a text field focused (and the keyboard open) when a non-interactive
 * part of the page is tapped, so without this the results panel could only be
 * dismissed with the keyboard or the clear button.
 */
const closeOnOutsidePress = (): void => {
  document.addEventListener(
    "pointerdown",
    (event) => {
      const active = document.activeElement;
      if (
        !(active instanceof HTMLInputElement) ||
        !active.classList.contains(SEARCH_INPUT_CLASS)
      ) {
        return;
      }

      const search = active.closest("[class*='searchBarContainer']");
      if (!(event.target instanceof Node) || search?.contains(event.target)) {
        return;
      }

      active.blur();
    },
    { passive: true }
  );
};

if (ExecutionEnvironment.canUseDOM) {
  trackVisibleHeight();
  closeOnOutsidePress();
}
