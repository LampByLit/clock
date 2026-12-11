import { type ReactNode, useEffect, useState } from "react";

type Props = {
  items: string[];
  dwellMs: number;
  fadeMs: number;
};

export function StatCarousel({ items, dwellMs, fadeMs }: Props) {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (items.length === 0) return;
    const fadeOutAt = dwellMs - fadeMs;
    const t1 = window.setTimeout(() => setVisible(false), fadeOutAt);
    const t2 = window.setTimeout(() => {
      setIndex((i) => (i + 1) % items.length);
      setVisible(true);
    }, dwellMs);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [index, items.length, dwellMs, fadeMs]);

  const text = items[index] ?? "";

  return (
    <Card className="carousel" data-visible={visible}>
      <span className="pixel carousel-text">{text}</span>
    </Card>
  );
}

function Card({
  className,
  children,
  ...rest
}: {
  className?: string;
  children: ReactNode;
  "data-visible"?: boolean;
}) {
  return (
    <div className={className} {...rest}>
      {children}
    </div>
  );
}