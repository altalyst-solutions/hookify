import { useEffectAfterMount } from "@altalyst/hookify";

export const Complete = ({ id }: { id: string }) => {
  useEffectAfterMount(() => {
    console.log(id);
  }, [id]);

  return null;
};
