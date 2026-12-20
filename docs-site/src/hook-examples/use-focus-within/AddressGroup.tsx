import { useFocusWithin } from "@altalyst/hookify";
import { useState } from "react";

export const AddressGroup = () => {
  const [saves, setSaves] = useState(0);
  const { ref, focused } = useFocusWithin<HTMLFieldSetElement>({
    onFocusChange: (isFocused) => {
      if (!isFocused) setSaves((count) => count + 1);
    },
  });

  return (
    <fieldset ref={ref}>
      <legend>Address (saves when focus leaves the group)</legend>
      <input aria-label="Street" placeholder="Street" />{" "}
      <input aria-label="City" placeholder="City" />
      <p style={{ opacity: 0.7 }}>
        {focused ? "Editing" : "Not editing"}. Saved {saves} time
        {saves === 1 ? "" : "s"}.
      </p>
    </fieldset>
  );
};
