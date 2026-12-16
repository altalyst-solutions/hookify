import { ClientOnlyButton } from "./ClientOnlyButton";
import { HydrationStatus } from "./HydrationStatus";

export default function App() {
  return (
    <>
      <HydrationStatus />
      <ClientOnlyButton />
    </>
  );
}
