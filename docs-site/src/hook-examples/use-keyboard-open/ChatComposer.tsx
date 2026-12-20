import { useKeyboardOpen } from "@altalyst/hookify";

export const ChatComposer = () => {
  const keyboardOpen = useKeyboardOpen();

  return (
    <div>
      <h2>Chat composer</h2>
      <input aria-label="Message" placeholder="Type a message" />
      <p>
        On-screen keyboard: <strong>{keyboardOpen ? "open" : "closed"}</strong>
      </p>
      {!keyboardOpen && (
        <nav
          style={{
            display: "flex",
            gap: 12,
            padding: 8,
            borderRadius: 6,
            background: "color-mix(in srgb, CanvasText 8%, transparent)",
          }}
        >
          <span>Home</span>
          <span>Inbox</span>
          <span>Settings</span>
        </nav>
      )}
      <p style={{ opacity: 0.7 }}>
        On a phone, focus the input: the keyboard opens and the navigation bar
        hides. On a desktop browser the value stays closed.
      </p>
    </div>
  );
};
