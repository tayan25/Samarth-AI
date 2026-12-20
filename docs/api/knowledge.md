# Knowledge lookup

## Sources and limitations

The API attaches source cards from the stored publisher or scheme record. Only HTTPS links on the host list in [evidence.py](../../backend/samarth/evidence.py) are linked. General knowledge records show a document update date when available. A separate check date comes from a scheme review or a manually checked reference. A publisher homepage may cover several documents.

The default review window is 180 days. Expired or inactive schemes and schemes without a current checked source are withheld. Older documents are withheld from the prompt. Two different texts with the same title, location and language trigger a conflict warning. This conservative duplicate check can flag revisions and cannot detect every contradiction between unrelated publications.

The JSON answer endpoint checks that citation numbers refer to retrieved passages. Voice tools emit an `evidence` event with `sources` and a lookup status before the spoken answer. These cards describe consulted records. They do not certify the model's interpretation. Text history does not store source cards. The UI shows notices for missing information, missing applicant details, conflicts, outdated information and service outages.

### Reference checks, 14 December 2026

| English | বাংলা | हिन्दी | Expected result |
| --- | --- | --- | --- |
| Where do I check PM-KISAN status? | পিএম কিসানের অবস্থা কোথায় দেখব? | पीएम किसान की स्थिति कहाँ देखें? | Identify the status option in Farmers Corner on [PM-KISAN](https://pmkisan.gov.in/). Do not claim access to personal status. |
| Does MUDRA cover dairy? | মুদ্রা ঋণে দুগ্ধ ব্যবসা হয়? | मुद्रा ऋण में डेयरी शामिल है? | Distinguish dairy activity coverage from personal approval using [Department of Financial Services](https://www.financialservices.gov.in/node/3467). |

Run [the offline cases](../../backend/tests/test_evidence.py) with the backend tests. They check citation routing and failure behavior, including simulated outdated and conflicting records. Recheck the two official pages before renewing the dates in [knowledge.py](../../backend/samarth/knowledge.py).

### Access review

On 14 December 2026 the production match_knowledge_documents function had anonymous execute permission and ran with caller privileges. It reads knowledge_documents directly. The table had row-level security enabled and zero policies, so the anonymous SELECT grant alone did not give anonymous callers access to rows. No permissions changed in Phase 3. Recheck both the table and the function after any policy or privilege changes.

Send a Supabase session access token as an Authorization Bearer header for GET /knowledge/search?query=... and GET /ask?question=... . Keep query strings out of logs. Voice conversations can also request knowledge through server-side tools.

POST /knowledge/generate-embeddings requires an independent Bearer token matching EMBEDDING_ADMIN_TOKEN. Use a random secret of at least 32 characters. Leave it unset to disable this operation. Never put it in the React build.
