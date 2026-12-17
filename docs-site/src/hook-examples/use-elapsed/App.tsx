import { SlowRequestNotice } from "./SlowRequestNotice";
import { SpinnerDelay } from "./SpinnerDelay";

export default function App() {
  return (
    <>
      <SlowRequestNotice />
      <SpinnerDelay />
    </>
  );
}
