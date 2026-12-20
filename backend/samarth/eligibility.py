import json


def evaluate_scheme_rule(rule, user_data):
    """
    Evaluate one structured eligibility rule against user data.

    Returns:
        PASS
        FAIL
        UNKNOWN
    """

    field_name = rule.get("field_name")
    operator = rule.get("operator")
    expected_value = rule.get("expected_value")

    if not field_name or not operator:
        return "UNKNOWN"

    # This condition does not require user information.
    if str(operator).strip().lower() == "not_required":
        return "PASS"

    # ---------------------------------------------
    # Project cost vs annual turnover
    # ---------------------------------------------

    if field_name == "project_cost_vs_turnover":
        if str(operator).strip() not in [
            "<=",
            "less_than_or_equal",
            "less_than_or_equal_to",
        ]:
            return "UNKNOWN"

        project_cost = user_data.get("project_cost")
        annual_turnover = user_data.get("annual_turnover")

        if project_cost is None or annual_turnover is None:
            return "UNKNOWN"

        try:
            return "PASS" if float(project_cost) <= float(annual_turnover) else "FAIL"
        except (ValueError, TypeError):
            return "UNKNOWN"

    # User has not provided the information required
    # to evaluate this rule.
    if field_name not in user_data:
        return "UNKNOWN"

    actual_value = user_data.get(field_name)

    if actual_value is None or actual_value == "":
        return "UNKNOWN"

    try:
        # Normalize operator
        op = str(operator).strip().lower()

        # ---------------------------------------------
        # Manual review for conditional exceptions
        # ---------------------------------------------

        if op == "manual_review_below":
            try:
                actual_number = float(actual_value)
                threshold = float(expected_value)

                if actual_number < threshold:
                    return "MANUAL_REVIEW"

                return "PASS"

            except (ValueError, TypeError):
                return "UNKNOWN"

        # ---------------------------------------------
        # Equality
        # ---------------------------------------------

        if op in ["=", "==", "equals", "equal"]:
            return "PASS" if actual_value == expected_value else "FAIL"

        # ---------------------------------------------
        # Not equal
        # ---------------------------------------------

        if op in ["!=", "not_equals", "not_equal"]:
            return "PASS" if actual_value != expected_value else "FAIL"

        # ---------------------------------------------
        # Greater than
        # ---------------------------------------------

        if op in [">", "greater_than"]:
            return "PASS" if float(actual_value) > float(expected_value) else "FAIL"

        # ---------------------------------------------
        # Greater than or equal
        # ---------------------------------------------

        if op in [">=", "greater_than_or_equal", "greater_than_or_equal_to"]:
            return "PASS" if float(actual_value) >= float(expected_value) else "FAIL"

        # ---------------------------------------------
        # Less than
        # ---------------------------------------------

        if op in ["<", "less_than"]:
            return "PASS" if float(actual_value) < float(expected_value) else "FAIL"

        # ---------------------------------------------
        # Less than or equal
        # ---------------------------------------------

        if op in ["<=", "less_than_or_equal", "less_than_or_equal_to"]:
            return "PASS" if float(actual_value) <= float(expected_value) else "FAIL"

        # ---------------------------------------------
        # IN
        # ---------------------------------------------

        if op == "in":
            values = expected_value

            if isinstance(values, str):
                try:
                    values = json.loads(values)
                except json.JSONDecodeError:
                    values = [item.strip() for item in values.split(",")]

            if not isinstance(values, list):
                return "UNKNOWN"

            return "PASS" if actual_value in values else "FAIL"

        # ---------------------------------------------
        # NOT IN
        # ---------------------------------------------

        if op == "not_in":
            values = expected_value

            if isinstance(values, str):
                try:
                    values = json.loads(values)
                except json.JSONDecodeError:
                    values = [item.strip() for item in values.split(",")]

            if not isinstance(values, list):
                return "UNKNOWN"

            return "PASS" if actual_value not in values else "FAIL"

        # ---------------------------------------------
        # Boolean conditions
        # ---------------------------------------------

        if op in ["is_true", "true", "is_false", "false"]:
            # Normalize user-provided boolean values safely.
            if isinstance(actual_value, bool):
                normalized_value = actual_value

            elif isinstance(actual_value, str):
                value = actual_value.strip().lower()

                if value in ["true", "yes", "1"]:
                    normalized_value = True

                elif value in ["false", "no", "0"]:
                    normalized_value = False

                else:
                    return "UNKNOWN"

            elif isinstance(actual_value, (int, float)) and actual_value in [0, 1]:
                normalized_value = bool(actual_value)

            else:
                return "UNKNOWN"

            expected_boolean = op in ["is_true", "true"]

            return "PASS" if normalized_value is expected_boolean else "FAIL"

        # ---------------------------------------------
        # Special scheme-rule operators
        # ---------------------------------------------

        # A "required" rule means the supplied user value
        # must satisfy the expected value.
        if op == "required":
            if isinstance(expected_value, bool):
                if isinstance(actual_value, str):
                    normalized = actual_value.strip().lower()

                    if normalized in ["true", "yes", "1"]:
                        actual_value = True
                    elif normalized in ["false", "no", "0"]:
                        actual_value = False

                return "PASS" if actual_value is expected_value else "FAIL"

            return "PASS" if actual_value == expected_value else "FAIL"

        # "preferred" is a ranking/preference condition,
        # NOT a hard eligibility condition.
        #
        # Therefore, failing a preference must never
        # make the user ineligible.
        if op == "preferred":
            values = expected_value

            if isinstance(values, str):
                try:
                    values = json.loads(values)
                except json.JSONDecodeError:
                    values = [values]

            if isinstance(values, list):
                if actual_value in values:
                    return "PASS"
                return "UNKNOWN"

            if actual_value == values:
                return "PASS"

            return "UNKNOWN"

        # This condition applies specifically to a
        # subsidy component and cannot be evaluated
        # without knowing which benefit the user wants.
        if op == "required_for_subsidy":
            if isinstance(actual_value, str):
                value = actual_value.strip().lower()

                if value in ["true", "yes", "1"]:
                    actual_value = True
                elif value in ["false", "no", "0"]:
                    actual_value = False
                else:
                    return "UNKNOWN"

            if isinstance(actual_value, bool):
                return "PASS" if actual_value is True else "FAIL"

            return "UNKNOWN"

        # ---------------------------------------------
        # Other semantic operators
        # ---------------------------------------------

        if op in [
            "depends_on",
            "conditional",
            "less_than_or_equal_to_annual_turnover",
            "project_cost_vs_turnover",
        ]:
            return "UNKNOWN"

        # ---------------------------------------------
        # Unsupported operator
        # ---------------------------------------------

        return "UNKNOWN"

    except (ValueError, TypeError):
        return "UNKNOWN"


def evaluate_scheme_rules(rules, user_data):
    """
    Evaluate all eligibility rules for a scheme.

    Supported results:
        PASS
        FAIL
        UNKNOWN
        MANUAL_REVIEW
    """

    results = []

    passed = 0
    failed = 0
    unknown = 0
    manual_review = 0

    for rule in rules:
        result = evaluate_scheme_rule(rule, user_data)

        if result == "PASS":
            passed += 1

        elif result == "FAIL":
            failed += 1

        elif result == "MANUAL_REVIEW":
            manual_review += 1

        else:
            unknown += 1

        results.append(
            {
                "rule_id": rule.get("rule_id"),
                "rule_type": rule.get("rule_type"),
                "field_name": rule.get("field_name"),
                "operator": rule.get("operator"),
                "expected_value": rule.get("expected_value"),
                "mandatory": rule.get("mandatory"),
                "exclusion_rule": rule.get("exclusion_rule"),
                "priority": rule.get("priority"),
                "result": result,
                "rule_description": rule.get("rule_description"),
            }
        )

    return {
        "total_rules": len(rules),
        "passed": passed,
        "failed": failed,
        "unknown": unknown,
        "manual_review": manual_review,
        "results": results,
    }


# -------------------------
# Overall Scheme Eligibility Assessment
# -------------------------


def assess_scheme_eligibility(rules, user_data):
    """
    Evaluate scheme eligibility safely.

    Possible assessments:
        eligible
        potentially_eligible
        needs_more_information
        manual_review_required
        not_eligible
    """

    evaluation = evaluate_scheme_rules(rules, user_data)

    hard_failures = []
    unknown_mandatory = []
    unknown_optional_non_preference = []
    manual_review_rules = []

    preferences_passed = 0
    preferences_unknown = 0

    for result in evaluation["results"]:
        rule_result = result["result"]
        operator = str(result.get("operator") or "").strip().lower()
        mandatory = result.get("mandatory") is True
        exclusion_rule = result.get("exclusion_rule") is True

        if exclusion_rule and rule_result == "FAIL":
            hard_failures.append(result)
            continue

        if mandatory and rule_result == "FAIL":
            hard_failures.append(result)
            continue

        if mandatory and rule_result == "UNKNOWN":
            unknown_mandatory.append(result)

        if not mandatory and rule_result == "UNKNOWN" and operator != "preferred":
            unknown_optional_non_preference.append(result)

        if rule_result == "MANUAL_REVIEW":
            manual_review_rules.append(result)

        if operator == "preferred":
            if rule_result == "PASS":
                preferences_passed += 1

            elif rule_result == "UNKNOWN":
                preferences_unknown += 1

    # Overall assessment

    if hard_failures:
        assessment = "not_eligible"

    elif manual_review_rules:
        assessment = "manual_review_required"

    elif unknown_mandatory:
        assessment = "needs_more_information"

    elif unknown_optional_non_preference:
        assessment = "potentially_eligible"

    else:
        assessment = "eligible"

    # Explanation

    if assessment == "not_eligible":
        explanation = (
            "One or more mandatory eligibility or exclusion "
            "conditions are not satisfied."
        )

    elif assessment == "manual_review_required":
        explanation = (
            "One or more conditions require manual verification "
            "or consideration of an exception. Final eligibility "
            "cannot be confirmed automatically."
        )

    elif assessment == "needs_more_information":
        explanation = (
            "One or more mandatory conditions need additional "
            "information before eligibility can be assessed."
        )

    elif assessment == "potentially_eligible":
        explanation = (
            "No mandatory condition has failed, but some "
            "additional conditions still need verification."
        )

    else:
        explanation = (
            "All evaluated mandatory eligibility conditions "
            "are satisfied. Optional preferences do not affect "
            "this assessment."
        )

    return {
        "assessment": assessment,
        "explanation": explanation,
        "total_rules": evaluation["total_rules"],
        "passed": evaluation["passed"],
        "failed": evaluation["failed"],
        "unknown": evaluation["unknown"],
        "manual_review": evaluation["manual_review"],
        "hard_failures": hard_failures,
        "unknown_mandatory": unknown_mandatory,
        "unknown_optional_non_preference": unknown_optional_non_preference,
        "manual_review_rules": manual_review_rules,
        "preferences_passed": preferences_passed,
        "preferences_unknown": preferences_unknown,
        "rule_results": evaluation["results"],
    }
