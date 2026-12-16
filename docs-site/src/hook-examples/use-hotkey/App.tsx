import { CommandPalette } from "./CommandPalette";
import { HeldKeyCounter } from "./HeldKeyCounter";
import { HelpOverlay } from "./HelpOverlay";

export default function App() {
  return (
    <>
      <CommandPalette />
      <HelpOverlay />
      <HeldKeyCounter />
    </>
  );
}
