const MONTHS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
] as const;

type Props = {
  activeMonth: number;
};

export function MonthStrip({ activeMonth }: Props) {
  return (
    <div className="month-strip" aria-label="Calendar months">
      {MONTHS.map((label, i) => (
        <span
          key={label}
          className={`month-btn${i === activeMonth ? " active" : ""}`}
          aria-current={i === activeMonth ? "date" : undefined}
        >
          {label}
        </span>
      ))}
    </div>
  );
}