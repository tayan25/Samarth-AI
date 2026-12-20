"""Normalize Open-Meteo arrays without shifting gaps or filling missing values."""

HOURLY = {
    "chance": ("precipitation_probability", 0, 100),
    "mm": ("precipitation", 0, 2000),
    "temp": ("temperature_2m", -100, 70),
    "humidity": ("relative_humidity_2m", 0, 100),
    "wind": ("wind_speed_10m", 0, 500),
    "gust": ("wind_gusts_10m", 0, 600),
    "code": ("weather_code", 0, 99),
}
DAILY = {
    "low": ("temperature_2m_min", -100, 70),
    "high": ("temperature_2m_max", -100, 70),
    "chance": ("precipitation_probability_max", 0, 100),
    "mm": ("precipitation_sum", 0, 4000),
    "code": ("weather_code", 0, 99),
    "rise": ("sunrise", 1, 4102444800),
    "set": ("sunset", 1, 4102444800),
}


def valid(value, low, high):
    return type(value) in (int, float) and low <= value <= high


def rows(group, schema, limit):
    if not isinstance(group, dict) or not isinstance(group.get("time"), list):
        return []
    result = []
    for i, stamp in enumerate(group["time"][:limit]):
        if type(stamp) is not int or not 0 < stamp < 4102444800:
            continue
        row = {"time": stamp}
        for key, (field, low, high) in schema.items():
            values = group.get(field)
            value = values[i] if isinstance(values, list) and i < len(values) else None
            row[key] = value if valid(value, low, high) else None
        result.append(row)
    return result


def outlook(data):
    stamp = data["current"].get("time")
    if type(stamp) is not int or not 0 < stamp < 4102444800:
        return None
    hours = rows(data.get("hourly"), HOURLY, 200)
    # The extra day supplies the interval ending at midnight on day seven.
    return {
        "time": stamp,
        "zone": data.get("timezone"),
        "days": rows(data.get("daily"), DAILY, 7),
        "hours": [h for h in hours if stamp < h["time"] <= stamp + 7 * 86400],
    }
