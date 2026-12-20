KNOWLEDGE_BASE_TOOL = {
    "function_declarations": [
        {
            "name": "search_knowledge_base",
            "description": """
Search Samarth AI's verified knowledge base.

Use this tool whenever information is needed from
Samarth's verified knowledge base.

The knowledge base may contain information about ANY topic,
including but not limited to:

- agriculture
- farming
- crops
- government schemes
- loans
- businesses
- vehicles
- machines
- products
- people
- places
- documents
- services
- rural development
- finance
- plans
- and other entities.

IMPORTANT CONTEXT RULE:

If the user's question refers to something mentioned
earlier in the conversation using words such as:

"this"
"that"
"it"
"its"
"they"
"them"
"their"
"same"
"above"
"this variety"
"this vehicle"
"this machine"
"that scheme"
"that product"

then use the previous conversation to identify the
actual entity.

The query sent to this tool MUST be self-contained.

For example:

Previous:
"Tell me about Samarth Golden-84729"

Current:
"How deep should this variety be planted?"

Correct tool query:
"How deep should Samarth Golden-84729 be planted?"

Do NOT send:
"How deep should this variety be planted?"

Do NOT ask the user to repeat the entity when it is
already known from the conversation.

This rule applies to every topic, not only agriculture.

Do not use this tool for casual conversation,
greetings, jokes, or general conversation.
""",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "query": {
                        "type": "STRING",
                        "description": """
                            The user's question or information request about ANY topic
                            covered by Samarth AI's knowledge base.

                            This is NOT limited to agriculture.

                            The query may refer to:
                            - agriculture
                            - crops
                            - farming
                            - government schemes
                            - loans
                            - businesses
                            - vehicles
                            - machines
                            - products
                            - people
                            - places
                            - documents
                            - services
                            - rural development
                            - finance
                            - plans
                            - or any other knowledge-base topic.

                            If the user asks a follow-up question about something
                            mentioned earlier, the query must still be resolved using
                            the previous conversation before searching.
                            """,
                    }
                },
                "required": ["query"],
            },
        }
    ]
}

# -------------------------
# Gemini Function Tool
# Structured Government Scheme Search
# -------------------------

GOVERNMENT_SCHEME_TOOL = {
    "function_declarations": [
        {
            "name": "get_government_scheme",
            "description": """
Retrieve complete verified information about a specific
government scheme from Samarth's structured scheme database.

Use this tool when the user asks detailed questions about a
specific government scheme, including:

- scheme benefits
- subsidy or financial assistance
- eligibility
- required documents
- application process
- application links
- official sources
- scheme conditions
- related schemes

The scheme must be identified using its scheme_id.

Known scheme IDs may include:
- PMFME
- PMMY
- PMEGP
- PM-KISAN
- PMVISHWAKARMA
- PMSVANIDHI
- AIF

Do not invent a scheme_id.
""",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "scheme_id": {
                        "type": "STRING",
                        "description": """
The exact scheme_id of the government scheme being requested.
For example: PMFME, PMMY, PMEGP, PM-KISAN, AIF.
""",
                    }
                },
                "required": ["scheme_id"],
            },
        }
    ]
}

# -------------------------
# Gemini Function Tool
# Gemini tool for benefit-specific eligibility checking
# -------------------------


BENEFIT_ELIGIBILITY_TOOL = {
    "function_declarations": [
        {
            "name": "check_benefit_eligibility",
            "description": """
Evaluate an applicant's eligibility for a specific
benefit under a government scheme.

Use this tool when:
- The user asks whether they qualify for a specific benefit.
- The user wants their eligibility checked.
- The necessary applicant information has been collected.

Before calling this tool:
1. Identify the exact scheme_id and benefit_id.
2. Collect the relevant applicant information.
3. Do not guess missing information.
4. If mandatory information is missing, ask the user
   a follow-up question instead of calling the tool.

The user_data object must contain the applicant's
known information using the exact field names expected
by the eligibility rules.

The tool returns:
- eligible
- potentially_eligible
- needs_more_information
- manual_review_required
- not_eligible
""",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "scheme_id": {
                        "type": "STRING",
                        "description": "Exact government scheme ID, for example PMFME.",
                    },
                    "benefit_id": {
                        "type": "STRING",
                        "description": "Exact benefit ID, for example PMFME-SHG-SEED-CAPITAL.",
                    },
                    "user_data": {
                        "type": "OBJECT",
                        "properties": {
                            "member_food_processing_status": {
                                "type": "STRING",
                                "description": "Whether the applicant is currently an SHG member engaged in food processing. Use exactly 'current_food_processing_member' or an appropriate non-eligible value.",
                            },
                            "seed_capital_use": {
                                "type": "STRING",
                                "description": "Intended use of SHG seed capital. Use exactly 'working_capital' or 'small_tools' for eligible uses.",
                            },
                            "odop_product_status": {
                                "type": "STRING",
                                "description": "Optional ODOP preference information. Use 'district_odop' when applicable.",
                            },
                        },
                        "required": [
                            "member_food_processing_status",
                            "seed_capital_use",
                        ],
                    },
                },
                "required": ["scheme_id", "benefit_id", "user_data"],
            },
        }
    ]
}
