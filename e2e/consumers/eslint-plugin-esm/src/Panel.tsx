import { useDebounce, useEffectAfterMount } from "@altalyst/hookify";

export const Panel = ({
  id,
  onSearch,
}: {
  id: string;
  onSearch: () => void;
}) => {
  // The hand-written listener is for prefer-hookify, the empty dependency
  // array for react-hooks, and useDebounce for no-deprecated-hooks.
  useEffect(() => {
    window.addEventListener("resize", onSearch);
    return () => window.removeEventListener("resize", onSearch);
  }, [onSearch]);

  useEffectAfterMount(() => {
    console.log(id);
  }, []);

  return useDebounce(onSearch, 100);
};
