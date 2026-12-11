const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCurrency(value: number | string): string {
  const amount = Number(value);
  return Number.isFinite(amount) ? inrFormatter.format(amount) : "—";
}
