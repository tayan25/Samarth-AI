export function getContext(fields) {
  return {
    intent: "start_business",
    businessIdea: fields["idea"].value.trim(),
    location: fields["location"].value.trim(),
    businessType: fields["type"].value,
    investment: fields["investment"].value,
    existingBusiness: fields["existing"].value,
  };
}
