# Chat and advisory forms

Each form writes its original field names to the session storage key `samarthBusinessContext`. Chat reads this on entry and selects the corresponding heading, description, return link and quick questions.

| Intent | Form |
| --- | --- |
| start_business | Business idea, location, type, investment, current business |
| loan_support | Loan purpose, amount, business status and type, location, loans, monthly income, credit history |
| government_schemes | Occupation, business, age, income, gender, location |

Both typed messages and audio use [the same socket](voice.md). The chat sends JSON containing a text field. The existing GET /ask route still accepts a question parameter.
