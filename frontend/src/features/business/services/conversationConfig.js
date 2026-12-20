export function conversationConfig(businessContext, t = (text) => text) {
  const conversationConfigs = {
    start_business: {
      title: "Start a New Business",

      subtitle: "Your conversation with Samarth",

      icon: "shop",
      welcome: "Let's plan your business",

      heading: "Business planning session",

      description: businessContext
        ? `${businessContext.businessIdea} • ${businessContext.location} • ${t(businessContext.investment)}`
        : t("Let's plan your business."),

      questions: [
        ["What should I do first?", "What should I do first?"],
        ["Estimate my initial costs", "What will my initial costs be?"],
        ["Government schemes", "What government schemes can help me?"],
        ["Financing options", "What financing options can I consider?"],
      ],
    },

    loan_support: {
      title: "Get Loan Support",

      subtitle: "Your conversation with Samarth",

      icon: "loan",
      welcome: "Let's understand your financing needs.",

      heading: "Loan planning session",

      description: businessContext
        ? `${t("Purpose")}: ${t(businessContext.loanPurpose)}
                • ${t("Loan amount")}: ${t(businessContext.loanAmount)}
                • ${t("Business status")}: ${t(businessContext.businessStatus)}
                • ${t("Business type")}: ${t(businessContext.businessType)}
                • ${t("Location")}: ${businessContext.location}
                • ${t("Existing loans")}: ${t(businessContext.existingLoan)}
                • ${t("Monthly income")}: ${t(businessContext.monthlyIncome)}
                • ${t("Credit history")}: ${t(businessContext.creditHistory)}`
        : t("Let's understand your financing needs."),

      questions: [
        [
          "Which loan options suit me?",
          "Which loan options may be suitable for me?",
        ],
        ["Check eligibility", "What factors affect my loan eligibility?"],
        ["Required documents", "What documents will I need?"],
        [
          "Government schemes",
          "Are there government schemes that can help me?",
        ],
      ],
    },

    government_schemes: {
      title: "Government Schemes",

      subtitle: "Find relevant support with Samarth",

      icon: "schemes",
      welcome: "Let's find support relevant to you.",

      heading: "Scheme discovery session",

      description: businessContext
        ? `${t("Occupation")}: ${t(businessContext.occupation)}
                • ${t("Age group")}: ${t(businessContext.ageGroup)}
                • ${t("Annual income")}: ${t(businessContext.annualIncome)}
                • ${t("Gender")}: ${t(businessContext.gender)}
                • ${t("Business status")}: ${t(businessContext.business === "yes" ? "Yes" : "No")}
                • ${t("Location")}: ${businessContext.location}`
        : t("Let's find support relevant to you."),

      questions: [
        [
          "Find schemes for me",
          "Which government schemes may be relevant to me?",
        ],
        ["Eligibility", "What eligibility requirements should I know about?"],
        ["Benefits", "What benefits can these schemes provide?"],
        ["How to apply", "How do I apply for a suitable scheme?"],
      ],
    },
  };

  const currentConfig =
    conversationConfigs[businessContext?.intent] ||
    conversationConfigs.start_business;
  return currentConfig;
}
