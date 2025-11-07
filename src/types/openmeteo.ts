import { z } from 'zod';
import { getWeatherIcon } from '../utils/weather-logos';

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
        icon: getWeatherIcon(data.weather_code),
    }));

const weatherDataSchema: z.ZodType = z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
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
