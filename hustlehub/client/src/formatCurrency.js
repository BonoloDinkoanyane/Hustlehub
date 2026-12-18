export function formatCurrency(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return 'R 0.00';

  const [whole, decimals] = amount.toFixed(2).split('.');
  const formattedWhole = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `R ${formattedWhole}.${decimals}`;
}