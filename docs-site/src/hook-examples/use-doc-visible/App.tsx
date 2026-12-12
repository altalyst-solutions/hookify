import { ApiPoller } from "./ApiPoller";
import { CountdownTimer } from "./CountdownTimer";
import { EngagementTracker } from "./EngagementTracker";
import { VideoPlayer } from "./VideoPlayer";

export default function App() {
  return (
    <>
      <VideoPlayer />
      <ApiPoller />
      <CountdownTimer />
      <EngagementTracker />
    </>
  );
}
