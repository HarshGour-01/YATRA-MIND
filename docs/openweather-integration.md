# OpenWeather integration notes

The current-conditions adapter resolves a city through OpenWeather's Direct Geocoding API and then requests the Current Weather API by latitude/longitude. This avoids the provider's deprecated built-in city-name geocoder.

The official geocoding endpoint is `https://api.openweathermap.org/geo/1.0/direct`; it accepts `q`, optional `limit` (up to 5), and required `appid`, and returns location `name`, `lat`, `lon`, `country`, and optional `state`. The official current-weather endpoint is `https://api.openweathermap.org/data/2.5/weather`; it accepts required `lat`, `lon`, and `appid`, plus `units=metric` for Celsius. The JSON response includes a `dt` Unix UTC observation time, temperature, humidity, wind, a weather description, and location metadata.

Use HTTPS, bounded timeouts, no request-URL logging (the provider key is a query parameter), safe provider errors, and server-only `OPENWEATHER_API_KEY`. A successful provider response is labelled `LIVE` with provider name, observed time and fetch time; missing credentials or failed lookups remain `UNAVAILABLE` and never fall back to fabricated conditions.

Sources:
- [OpenWeather Current Weather API](https://openweathermap.org/current)
- [OpenWeather Geocoding API](https://openweathermap.org/api/geocoding-api)
