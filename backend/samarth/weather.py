import httpx
from fastapi import APIRouter, Depends, HTTPException, Query

from .security import limited
from .outlook import DAILY, HOURLY, outlook, valid

router = APIRouter(dependencies=[Depends(limited)])


def rain_forecast(data):
    """Use the provider's time, not the time the browser opened the page."""
    stamp = data["current"].get("time")
    hourly = data.get("hourly") or {}
    if type(stamp) is not int or not isinstance(hourly, dict):
        return None
    times = hourly.get("time")
    chances = hourly.get("precipitation_probability")
    if not isinstance(times, list) or not isinstance(chances, list):
        return None
    hours = [
        {"time": when, "chance": chance}
        for when, chance in zip(times, chances, strict=False)
        if type(when) is int
        and stamp < when <= stamp + 6 * 3600
        and type(chance) in (float, int)
        and 0 <= chance <= 100
    ]
    return {"time": stamp, "hours": hours}


@router.get("/weather")
async def get_weather(
    latitude: float = Query(ge=-90, le=90), longitude: float = Query(ge=-180, le=180)
):
    """
    Fetch weather data for given coordinates using Open-Meteo API.
    Also reverse geocode to get location name using geocoding service.
    """
    try:
        # Fetch weather data from Open-Meteo API
        weather_url = "https://api.open-meteo.com/v1/forecast"
        weather_params = {
            "latitude": latitude,
            "longitude": longitude,
            "current": "temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m",
            "timezone": "auto",
            "timeformat": "unixtime",
            "hourly": ",".join(field for field, *_ in HOURLY.values()),
            "daily": ",".join(field for field, *_ in DAILY.values()),
            "forecast_days": 8,
        }

        async with httpx.AsyncClient(timeout=6) as client:
            weather_response = await client.get(weather_url, params=weather_params)
            weather_response.raise_for_status()
            weather_data = weather_response.json()

            # Get current weather
            current = weather_data["current"]
            for key in ("temp", "code", "humidity", "wind"):
                field, low, high = HOURLY[key]
                if not valid(current[field], low, high):
                    raise TypeError("Incomplete weather data")

            # Reverse geocode to get location name
            geocoding_url = "https://nominatim.openstreetmap.org/reverse"
            geocoding_params = {"lat": latitude, "lon": longitude, "format": "json"}

            try:
                geocoding_response = await client.get(
                    geocoding_url,
                    params=geocoding_params,
                    timeout=3,
                    headers={"User-Agent": "Samarth-AI"},
                )
                geocoding_response.raise_for_status()
                address = geocoding_response.json().get("address") or {}
            except (httpx.HTTPError, ValueError, AttributeError):
                address = {}
            if not isinstance(address, dict):
                address = {}
            location_name = (
                address.get("city")
                or address.get("town")
                or address.get("village")
                or "Unknown"
            )
            state = address.get("state", "")

            if state:
                location_display = f"{location_name}, {state}"
            else:
                location_display = location_name

            # Interpret weather code
            weather_code = current.get("weather_code", 0)
            weather_description = interpret_weather_code(weather_code)

            week = outlook(weather_data)
            first = week["hours"][0] if week and week["hours"] else None
            rain_chance = first["chance"] if first and first["time"] <= week["time"] + 3600 else None

            return {
                "location": location_display,
                "forecast": rain_forecast(weather_data),
                "outlook": week,
                "latitude": latitude,
                "longitude": longitude,
                "temperature": round(current.get("temperature_2m", 0)),
                "condition": weather_description,
                "humidity": current.get("relative_humidity_2m", 0),
                "wind_speed": round(current.get("wind_speed_10m", 0)),
                "rain_chance": rain_chance,
                "spraying_recommendation": "Check local conditions",
                "advice": "Monitor weather and plan accordingly.",
            }

    except (httpx.HTTPError, KeyError, ValueError, TypeError) as exc:
        raise HTTPException(502, "Weather service unavailable") from exc


def interpret_weather_code(code: int) -> str:
    """Convert WMO weather codes to human-readable descriptions."""
    codes = {
        0: "Clear sky",
        1: "Mainly clear",
        2: "Partly cloudy",
        3: "Overcast",
        45: "Foggy",
        48: "Foggy",
        51: "Light drizzle",
        53: "Moderate drizzle",
        55: "Dense drizzle",
        61: "Slight rain",
        63: "Moderate rain",
        65: "Heavy rain",
        71: "Slight snow",
        73: "Moderate snow",
        75: "Heavy snow",
        80: "Slight rain showers",
        81: "Moderate rain showers",
        82: "Violent rain showers",
        85: "Slight snow showers",
        86: "Heavy snow showers",
        95: "Thunderstorm",
        96: "Thunderstorm with hail",
        99: "Thunderstorm with hail",
    }
    return codes.get(code, "Unknown")
