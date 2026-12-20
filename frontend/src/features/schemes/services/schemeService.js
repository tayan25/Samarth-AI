export function getContext(fields) {
  return {
    intent: "government_schemes",

    occupation: fields["occupation"].value,

    business: fields["business"].value,

    ageGroup: fields["age-group"].value,

    annualIncome: fields["annual-income"].value,

    gender: fields["gender"].value,

    location: fields["location"].value,
  };
}
