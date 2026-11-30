import {
  useDebounce,
  useEffectAfterMount,
  useIsomorphicLayoutEffect,
} from "@altalyst/hookify";

export const Panel = ({
  id,
  onChange,
}: {
  id: string;
  onChange: () => void;
}) => {
  // `id` and `onChange` are missing from the dependency arrays.
  useEffectAfterMount(() => {
    console.log(id);
  }, []);

  useIsomorphicLayoutEffect(() => {
    onChange();
  }, []);

  return useDebounce(onChange, 100);
};
