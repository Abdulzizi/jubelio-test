const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export const money = (n: number) => currency.format(n);

export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
