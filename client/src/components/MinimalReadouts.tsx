import { useEffect, useState } from "react";

type Props = {
  primary: string;
  secondary: string;
  tertiary: string[];
};

export function MinimalReadouts({ primary, secondary, tertiary }: Props) {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (tertiary.length === 0) return;
    const dwell = 14_000;
    const fade = 2_500;
    const t1 = window.setTimeout(() => setVisible(false), dwell - fade);
    const t2 = window.setTimeout(() => {
      setIndex((i) => (i + 1) % tertiary.length);
      setVisible(true);
    }, dwell);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [index, tertiary.length]);

  const line = tertiary[index] ?? "";

  return (
    <div className="readouts" aria-live="polite">
      <p className="readout-primary">{primary}</p>
      <p className="readout-secondary">{secondary}</p>
      <p className="readout-tertiary" data-visible={visible}>
        {line}
      </p>
    </div>
  );
}