function toNumber(value) {
  return Number(value || 0);
}

export function calculateWeeklyEscrow(mortgage) {
  const annualTax = toNumber(mortgage.annualRealEstateTax);
  const annualInsurance = toNumber(mortgage.annualInsurancePremium);
  return (annualTax + annualInsurance) / 52;
}

export function calculateWeeklyMortgagePayment(mortgage) {
  const weeklyPI = toNumber(mortgage.weeklyPIAmount);
  const weeklyEscrow = calculateWeeklyEscrow(mortgage);
  return weeklyPI + weeklyEscrow;
}

export function calculateWeeklyGrant(mortgage) {
  const weeklyIncome = toNumber(mortgage.combinedGrossWeeklyIncome);
  const totalWeeklyPayment = calculateWeeklyMortgagePayment(mortgage);
  const maxAffordablePayment = weeklyIncome * 0.28;
  return Math.max(0, totalWeeklyPayment - maxAffordablePayment);
}

export function calculateWeeklyFunds({
  investments = [],
  operatingExpense = {},
  mortgages = [],
}) {
  const totalAnnualReturn = investments.reduce((sum, investment) => {
    return sum + toNumber(investment.estimatedAnnualReturn);
  }, 0);

  const weeklyInvestmentIncome = totalAnnualReturn / 52;
  const weeklyOperatingExpense =
    toNumber(operatingExpense.estimatedAnnualOperatingExpense) / 52;

  const totalMortgageRepayment = mortgages.reduce((sum, mortgage) => {
    return sum + calculateWeeklyMortgagePayment(mortgage);
  }, 0);

  const totalGrant = mortgages.reduce((sum, mortgage) => {
    return sum + calculateWeeklyGrant(mortgage);
  }, 0);

  const borrowerPaymentTotal = totalMortgageRepayment - totalGrant;
  const amountAvailable =
    weeklyInvestmentIncome -
    weeklyOperatingExpense +
    totalMortgageRepayment -
    totalGrant;

  return {
    weeklyInvestmentIncome,
    weeklyOperatingExpense,
    totalMortgageRepayment,
    totalGrant,
    borrowerPaymentTotal,
    amountAvailable,
  };
}

export function formatCurrency(value) {
  return toNumber(value).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  });
}
