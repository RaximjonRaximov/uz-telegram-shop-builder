export function formatPrice(amount: number, currency = 'UZS') {
  return `${new Intl.NumberFormat('uz-UZ').format(Math.round(amount))} ${currency}`;
}

export function classNames(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(' ');
}
