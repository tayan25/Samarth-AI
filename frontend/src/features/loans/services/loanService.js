export function getContext(fields) {
  return {
    intent: "loan_support",

    loanPurpose: fields["loan-purpose"].value,

    loanAmount: fields["loan-amount"].value,

    businessStatus: fields["business-status"].value,

    businessType: fields["business-type"].value,

    location: fields["location"].value,

    existingLoan: fields["existing-loan"].value,

    monthlyIncome: fields["monthly-income"].value,

    creditHistory: fields["credit-history"].value,
  };
}
