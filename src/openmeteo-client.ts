import z from 'zod';
import {
    CurrentWeather,
    WeatherData,
    weatherDataSchema,
} from './types/openmeteo';

type OpenMeteoClientType = {
    getWeatherForLocation: (
        lat: number,
        lon: number
    ) => Promise<CurrentWeather>;
};

async function getWeatherForLocation(
    lat: number,
    lon: number
): Promise<CurrentWeather> {
    const response: Response = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,rain,is_day&wind_speed_unit=ms`
    );

    if (!response.ok) {
        const message: string = await response.text();
        throw new Error(
            'Open-Meteo API request failed. Status: ' +
                response.status +
                ' Message:',
            message
        );
    }

    const data: unknown = await response.json();

    const parseResult: z.ZodSafeParseResult<WeatherData> =
        weatherDataSchema.safeParse(data);

    if (!parseResult.success) {
        console.error('Failed to parse weather data:', parseResult.error);
        throw new Error('Failed to parse weather data');
    }

    const weatherData: WeatherData = parseResult.data;
    const currentWeather: CurrentWeather = weatherData.current;

    return currentWeather;
}

export const OpenMeteoClient: OpenMeteoClientType = {
    getWeatherForLocation,
};
