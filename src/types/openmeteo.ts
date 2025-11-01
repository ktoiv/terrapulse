import { z } from 'zod';

const weatherCodeToIcon: { [key: number]: string } = {
    0: '🌣', // Clear sky
    1: '🌤', // Mainly clear,
    2: '🌥', // Partly cloudy
    3: '☁', // Overcast
    45: '🌫', // Fog
    48: '🌫',
    51: '🌦', // Drizzle: Light
    53: '🌦', // Drizzle: Moderate
    55: '🌧', // Drizzle: Dense intensity
    56: '🌧', // Freezing Drizzle: Light
    57: '🌧', // Freezing Drizzle: Dense intensity,
    61: '🌧', // Rain: Slight
    63: '🌧', // Rain: Moderate
    65: '🌧', // Rain: Heavy intensity
    66: '🌧', // Freezing Rain: Light
    67: '🌧', // Freezing Rain: Heavy intensity
    71: '🌨', // Snow fall: Slight
    73: '🌨', // Snow fall: Moderate
};

const currentWeatherSchema: z.ZodType = z
    .object({
        time: z.string(),
        interval: z.number(),
        temperature_2m: z.number(),
        weather_code: z.number(),
        rain: z.number(),
        is_day: z.number(),
    })
    .transform((data) => ({
        ...data,
        icon: weatherCodeToIcon[data.weather_code] || '🌥',
    }));

const weatherDataSchema: z.ZodType = z.object({
    latitude: z.number(),
    longitude: z.number(),
    generationtime_ms: z.number(),
    utc_offset_seconds: z.number(),
    timezone: z.string(),
    timezone_abbreviation: z.string(),
    elevation: z.number(),
    current_units: z.object({
        time: z.string(),
        interval: z.string(),
        temperature_2m: z.string(),
        weather_code: z.string(),
        rain: z.string(),
        is_day: z.string(),
    }),
    current: currentWeatherSchema,
});

type WeatherData = z.infer<typeof weatherDataSchema>;
type CurrentWeather = z.infer<typeof currentWeatherSchema>;

export { weatherDataSchema, currentWeatherSchema };
export type { WeatherData, CurrentWeather };
