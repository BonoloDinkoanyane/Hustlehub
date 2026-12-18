// progressive bracket walk and primary rebate for SA,
// applied to a freelancer's cumulative platform income  

const BRACKETS_2027 = [
  { upTo: 245100, rate: 0.18, base: 0 },
  { upTo: 383100, rate: 0.26, base: 44118 },
  { upTo: 530200, rate: 0.31, base: 79998 },
  { upTo: 695800, rate: 0.36, base: 125599 },
  { upTo: 887000, rate: 0.39, base: 185215 },
  { upTo: 1878600, rate: 0.41, base: 259783 },
  { upTo: Infinity, rate: 0.45, base: 666339 },
];

const PRIMARY_REBATE_2027 = 17820;
const TAX_THRESHOLD_2027 = 99000;

function calculateAnnualTax(taxableIncome) {
  if (typeof taxableIncome !== 'number' || Number.isNaN(taxableIncome) || taxableIncome < 0) {
    throw new Error('taxableIncome must be a non-negative number');
  }

  const bracketIndex = BRACKETS_2027.findIndex((b) => taxableIncome <= b.upTo);
  const bracket = BRACKETS_2027.at(bracketIndex);
  const lowerBound = bracketIndex === 0 ? 0 : BRACKETS_2027.at(bracketIndex - 1).upTo;
  const grossTaxBeforeRebate = bracket.base + (taxableIncome - lowerBound) * bracket.rate;
  const taxPayable = Math.max(0, grossTaxBeforeRebate - PRIMARY_REBATE_2027);
  const effectiveRate = taxableIncome > 0 ? (taxPayable / taxableIncome) * 100 : 0;

  return {
    taxableIncome,
    grossTaxBeforeRebate: Number(grossTaxBeforeRebate.toFixed(2)),
    rebate: PRIMARY_REBATE_2027,
    taxPayable: Number(taxPayable.toFixed(2)),
    marginalRate: bracket.rate,
    effectiveRate: Number(effectiveRate.toFixed(2)),
  };
}

// turns the tax breakdown into one sentence the dashboard can render
function explainTax(tax, totalEarned, threshold) {
  if (totalEarned <= threshold) {
    return `Total earnings (R ${totalEarned.toFixed(2)}) fall below the R${threshold.toLocaleString()}/yr income tax threshold; no tax is payable.`;
  }
  return `R${tax.taxPayable.toFixed(2)} estimated on R${totalEarned.toFixed(2)} earned, an effective rate of ${tax.effectiveRate}% (marginal rate ${(tax.marginalRate * 100).toFixed(0)}%).`;
}

module.exports = {
  calculateAnnualTax,
  explainTax,
  BRACKETS_2027,
  PRIMARY_REBATE_2027,
  TAX_THRESHOLD_2027,
};
/*
 * References
 * South African Revenue Service (SARS), 2026. Rates of tax for individuals. [online] Available at:
 * <https://www.sars.gov.za/tax-rates/income-tax/rates-of-tax-for-individuals/> 
 * [Accessed 7 November 2026]
 */