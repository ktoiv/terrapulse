import { JSX } from 'hono/jsx';

type SVGGenerator = (width: number, height: number) => JSX.Element;

const sunnyIcon: SVGGenerator = (width = 48, height = 48) => (
    <svg
        width={width}
        height={height}
        viewBox="0 0 48 48"
        fill="none"
        stroke="black"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
    >
        <g transform="scale(2)">
            <circle cx="12" cy="12" r="4" />
            <line x1="12" y1="2" x2="12" y2="6" />
            <line x1="12" y1="18" x2="12" y2="22" />
            <line x1="2" y1="12" x2="6" y2="12" />
            <line x1="18" y1="12" x2="22" y2="12" />
            <line x1="4.6" y1="4.6" x2="7.2" y2="7.2" />
            <line x1="16.8" y1="16.8" x2="19.4" y2="19.4" />
            <line x1="4.6" y1="19.4" x2="7.2" y2="16.8" />
            <line x1="16.8" y1="7.2" x2="19.4" y2="4.6" />
        </g>
    </svg>
);

const partlyCloudyIcon: SVGGenerator = (width = 48, height = 48) => (
    <svg
        width={width}
        height={height}
        viewBox="0 0 48 48"
        fill="none"
        stroke="black"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
    >
        <g transform="scale(2)">
            <circle cx="9" cy="9" r="3" />
            <line x1="9" y1="2" x2="9" y2="5" />
            <line x1="9" y1="13" x2="9" y2="16" />
            <line x1="2" y1="9" x2="5" y2="9" />
            <line x1="13" y1="9" x2="16" y2="9" />
            <line x1="4.8" y1="4.8" x2="6.6" y2="6.6" />
            <line x1="11.4" y1="11.4" x2="13.2" y2="13.2" />
            <line x1="4.8" y1="13.2" x2="6.6" y2="11.4" />
            <line x1="11.4" y1="6.6" x2="13.2" y2="4.8" />

            <path
                d="M4 17h12a3.5 3.5 0 0 0 0-7
               5.5 5.5 0 0 0-10.6 1.8
               3.5 3.5 0 0 0-1.4 5.2z"
            />
        </g>
    </svg>
);

const overcastIcon: SVGGenerator = (width = 48, height = 48) => (
    <svg
        width={width}
        height={height}
        viewBox="0 0 48 48"
        fill="none"
        stroke="black"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
    >
        <g transform="scale(2)">
            <path
                d="M3.5 15.5H17a3.5 3.5 0 0 0 0-7
               5.5 5.5 0 0 0-10.6 1.8
               3.5 3.5 0 0 0-2.9 5.2z"
            />
        </g>
    </svg>
);

const fogIcon: SVGGenerator = (width = 48, height = 48) => (
    <svg
        width={width}
        height={height}
        viewBox="0 0 48 48"
        fill="none"
        stroke="black"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
    >
        <g transform="scale(2)">
            <path
                d="M4 14h12a4 4 0 0 0 0-8
               6 6 0 0 0-11.5 2
               A3.5 3.5 0 0 0 4 14z"
            />

            <line x1="6" y1="18" x2="18" y2="18" />
            <line x1="8" y1="21" x2="16" y2="21" />
        </g>
    </svg>
);

const rainIcon: SVGGenerator = (width = 48, height = 48) => (
    <svg
        width={width}
        height={height}
        viewBox="0 0 48 48"
        fill="none"
        stroke="black"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
    >
        <g transform="scale(2)">
            <path
                d="M4 16h12a4 4 0 0 0 0-8 6 6 0 0 0-11.5 2
               A3.5 3.5 0 0 0 4 16z"
            />

            <line x1="9" y1="20" x2="9" y2="22" />
            <line x1="12" y1="20" x2="12" y2="23" />
            <line x1="15" y1="20" x2="15" y2="22" />
        </g>
    </svg>
);

const snowIcon: SVGGenerator = (width = 48, height = 48) => (
    <svg
        width={width}
        height={height}
        viewBox="0 0 48 48"
        fill="none"
        stroke="black"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
    >
        <g transform="scale(2)">
            <path
                d="M4 16h12a4 4 0 0 0 0-8 6 6 0 0 0-11.5 2
               A3.5 3.5 0 0 0 4 16z"
            />

            {/* Snowflakes represented as asterisks or simple crosses */}
            <g transform="translate(9,20)">
                <line x1="0" y1="-2" x2="0" y2="2" />
                <line x1="-2" y1="0" x2="2" y2="0" />
            </g>
            <g transform="translate(12,20)">
                <line x1="0" y1="-2" x2="0" y2="2" />
                <line x1="-2" y1="0" x2="2" y2="0" />
            </g>
            <g transform="translate(15,20)">
                <line x1="0" y1="-2" x2="0" y2="2" />
                <line x1="-2" y1="0" x2="2" y2="0" />
            </g>
        </g>
    </svg>
);

const weatherCodeToIcon: { [key: number]: JSX.Element } = {
    0: sunnyIcon(), // Clear sky
    1: partlyCloudyIcon(), // Mainly clear
    2: partlyCloudyIcon(), // Partly cloudy
    3: overcastIcon(), // Overcast
    45: fogIcon(), // Fog
    48: fogIcon(), // Depositing rime fog
    51: rainIcon(), // Drizzle: Light
    53: rainIcon(), // Drizzle: Moderate
    55: rainIcon(), // Drizzle: Dense intensity
    56: rainIcon(), // Freezing Drizzle: Light
    57: rainIcon(), // Freezing Drizzle: Dense intensity
    61: rainIcon(), // Rain: Slight
    63: rainIcon(), // Rain: Moderate
    65: rainIcon(), // Rain: Heavy intensity
    66: rainIcon(), // Freezing Rain: Light
    67: rainIcon(), // Freezing Rain: Heavy intensity
    71: snowIcon(), // Snow fall: Slight
    73: snowIcon(), // Snow fall: Moderate
    75: snowIcon(), // Snow fall: Heavy intensity
};

export function getWeatherIcon(weatherCode: number): JSX.Element {
    return (
        weatherCodeToIcon[weatherCode] || overcastIcon() // Default icon if code not found
    );
}
