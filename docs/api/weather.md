# Weather

The dashboard requests browser geolocation and calls GET /weather with latitude and longitude. The header shows current conditions and the probability for the next reporting interval, with a link to [the seven-day panel](http://127.0.0.1:5500/dashboard#farm-weather). The app falls back to Kolkata at 22.5726, 88.3639 when location or weather lookup fails. That forecast is marked as an example. When the place-name lookup fails but the response coordinates exactly match the device, the location is labeled Device location.

## Seven-day outlook

The API requests eight local dates from [Open-Meteo](https://open-meteo.com/en/docs) to include the final interval ending at midnight, displays seven days, and keeps the existing six-hour planner feed. The optional `outlook` object has Unix seconds in `time`, the provider time zone in `zone`, and arrays of `days` and `hours`. Daily cards show high and low temperature in °C, peak hourly precipitation probability and daily precipitation in mm. Hourly probabilities and precipitation refer to the preceding hour, including precipitation other than rain. Temperature, wind in km/h and relative humidity are forecast readings at the indicated hourly boundary. Only remaining intervals are shown. Missing readings display as a dash.

The dashboard flags the first occurrence of each forecast risk in the next 24 hours. App thresholds are thunderstorm codes 95/96/99, heavy precipitation codes 65/82 or at least 10 mm in an hour, gusts of at least 50 km/h or wind of at least 40 km/h, temperature at least 40 °C or at most 0 °C. These are screening rules. Consult the [India Meteorological Department](https://mausam.imd.gov.in/) for official warnings. Missing or incomplete data can hide risks.

Field planning uses the first matching period on the selected date. Each hour must have complete data, weather code 0–3, zero precipitation, probability at most 20%, temperature above 4 °C and daylight. A dash means no qualifying period was found.

- Harvest planning screens three consecutive hours starting at least one hour after sunrise, at most 35 °C, humidity at most 80%, wind at most 20 km/h and gusts at most 30 km/h.
- Spray planning screens four consecutive hours starting at least two hours after sunrise, at most 30 °C, humidity 45–85%, wind 5–12 km/h and gusts at most 16 km/h. Only the first hour is shown for review. The forecast cannot confirm crop readiness, spray suitability, local wind direction, temperature inversions or product-specific rainfast periods. Check the label and local conditions. See [UC Agriculture and Natural Resources on inversions](https://ucanr.edu/blog/topics-subtropics/article/surface-inversions-cause-spray-drift) and [UF/IFAS on spray drift](https://ask.ifas.ufl.edu/publication/PI232).

Listen to forecast uses browser speech synthesis in the interface language. Availability depends on device voices. The summary includes current conditions, upcoming risks, due guide crops, a moisture check and the selected day's outlook. Custom plot names and free-form crop text are excluded. Listening stops on a language or summary change and when the dashboard voice assistant is in use. Example, expired and future-dated forecasts do not produce local activity guidance or spoken summaries.

Use /weather-test for individual checks. The [original guides](../weather/) are historical references. Their standalone HTML and JavaScript setup instructions predate React.

## Daily farm plan

The planner uses the [Open-Meteo hourly precipitation probability](https://open-meteo.com/en/docs) in the optional `forecast` object. Both `time` and the entries in `hours` use Unix seconds. The reference time is the provider's current conditions timestamp. The browser refreshes weather every 30 minutes while visible and on reconnect or return to the tab.

The planner displays the highest of the next three hourly probabilities. At 60% or higher it adds a soil moisture check to due tasks. It ignores missing hours, future or hour-old timestamps, unknown locations and fallback coordinates. Regular care checks continue without a forecast. Weather reflects the browser's current location and is shared across plantings. Plot locations are not stored.

Schedules use Indian calendar dates. A future sowing date delays the first task. Otherwise it is due today. Done and Dismiss advance by the selected 1, 2, 3 or 7 days. Tomorrow postpones one day. The latest action is retained until the next action. Reminders default to off.
