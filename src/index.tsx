import { Hono } from 'hono';
import { renderer } from './renderer';
import { DigiTransitClient } from './digitransit-client';
import { FeatureCollection } from './types/geojson';
import { OpenMeteoClient } from './openmeteo-client';
import { CurrentWeather } from './types/openmeteo';
import { StopArrivalInfo } from './types/digitransit';

type Bindings = {
    DIGITRANSIT_API_KEY: string;
};

const app: Hono = new Hono<{ Bindings: Bindings }>();

app.use(renderer);

function initGeolocation(): void {
    const defaultLat: number = 60.17058505551246;
    const defaultLon: number = 24.94148572534763;

    navigator.geolocation.getCurrentPosition(
        (position) => {
            const lat: number = position.coords.latitude;
            const lon: number = position.coords.longitude;

            // Check if location inside Helsinki area (approximate bounding box)
            if (lat < 59.8 || lat > 60.3 || lon < 24.5 || lon > 25.3) {
                //@ts-expect-error htmx is loaded via script tag and not typed in this context
                // eslint-disable-next-line no-undef
                htmx.ajax('GET', `/main?lat=${defaultLat}&lon=${defaultLon}`, {
                    target: '#content',
                    swap: 'outerHTML',
                });
                return;
            }

            //@ts-expect-error htmx is loaded via script tag and not typed in this context
            // eslint-disable-next-line no-undef
            htmx.ajax('GET', `/main?lat=${lat}&lon=${lon}`, {
                target: '#content',
                swap: 'outerHTML',
            });
        },
        (error) => {
            console.error('Geolocation error:', error.message);
            //@ts-expect-error htmx is loaded via script tag and not typed in this context
            // eslint-disable-next-line no-undef
            htmx.ajax('GET', `/main?lat=${defaultLat}&lon=${defaultLon}`, {
                target: '#content',
                swap: 'outerHTML',
            });
        }
    );
}

app.get('/', async (c): Promise<Response> => {
    return c.render(
        <>
            <script src="https://unpkg.com/htmx.org@1.9.10"></script>
            <div id="content">Loading...</div>
            <script
                dangerouslySetInnerHTML={{
                    __html: `(${initGeolocation.toString()})()`,
                }}
            />
        </>
    );
});

app.get('/main', async (c): Promise<Response> => {
    const lat: number = parseFloat(c.req.query('lat') || '-1000');
    const lon: number = parseFloat(c.req.query('lon') || '-1000');

    const apiKey: string | null = c.env.DIGITRANSIT_API_KEY;

    if (!apiKey) {
        return c.html(
            '<div>DigiTransit API key is not configured. Please set the DIGITRANSIT_API_KEY environment variable.</div>',
            500
        );
    }

    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
        return c.html('<div>Invalid latitude or longitude</div>', 400);
    }

    const stopsGeojson: FeatureCollection =
        await DigiTransitClient.getClosestStops(lat, lon, apiKey);

    const stopIds: string[] = stopsGeojson.features
        .map((feature) => feature.properties?.gtfsId)
        .filter((id): id is string => typeof id === 'string');

    return c.render(
        <div id="main-content">
            <script
                type="application/json"
                id="location-data"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify({ lat, lon }),
                }}
            />

            <script
                type="application/json"
                id="stop-data"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify(stopsGeojson),
                }}
            />

            <div id="map-container">
                <img id="logo-overlay" src="/logo_small.png"></img>

                <div
                    id="map-wrapper-border"
                    hx-get={`/map`}
                    hx-trigger="load"
                    hx-target="#map"
                    hx-swap="innerHTML"
                >
                    <div id="map"></div>
                </div>
            </div>

            <div
                hx-get={`/weather?lat=${lat}&lon=${lon}`}
                hx-trigger="load"
                hx-target="#weather"
                hx-swap="innerHTML"
            >
                <div id="weather">Loading weather...</div>
            </div>

            <div
                hx-get={`/arrivals?stopIds=${stopIds.join(
                    ','
                )}&lat=${lat}&lon=${lon}`}
                hx-trigger="load, every 30s"
                hx-target="#arrivals"
                hx-swap="innerHTML"
            >
                <div id="arrivals">Loading arrivals...</div>
            </div>
        </div>
    );
});

app.get('/map', async (c): Promise<Response> => {
    return c.render(
        <>
            <div id="map-wrapper"></div>
            <script src="/index.js"></script>
        </>
    );
});

app.get('/arrivals', async (c): Promise<Response> => {
    const stopIdsParam: string = c.req.query('stopIds') || '';
    const lat: number = parseFloat(c.req.query('lat') || '-1000');
    const lon: number = parseFloat(c.req.query('lon') || '-1000');
    const stopIds: string[] = stopIdsParam
        .split(',')
        .map((id) => id.trim())
        .filter((id) => id.length > 0);

    const apiKey: string | null = c.env.DIGITRANSIT_API_KEY;

    if (!apiKey) {
        return c.html(
            '<div>DigiTransit API key is not configured. Please set the DIGITRANSIT_API_KEY environment variable.</div>',
            500
        );
    }
    if (stopIds.length === 0) {
        return c.html('<div>No stop IDs provided</div>', 400);
    }

    try {
        const arrivals: StopArrivalInfo =
            await DigiTransitClient.getArrivalsOnStop(
                stopIds,
                lat,
                lon,
                apiKey
            );

        const arrivalElements: HTMLDivElement[] = arrivals.map(
            (arrival, index) => (
                <div
                    key={index}
                    class="arrival-item"
                    hx-on:click="
                    document.querySelectorAll('.arrival-item').forEach(el => el.classList.remove('selected'));
                    this.classList.add('selected');
                    "
                    data-arrival={JSON.stringify(arrival)}
                >
                    <div class="arrival-time">{arrival.realtimeDeparture} </div>
                    <div> | </div>
                    <div class="arrival-route"> {arrival.route} </div>
                    <div> - </div>
                    <div class="arrival-headsign">
                        {' '}
                        <i>{arrival.headsign}</i>{' '}
                    </div>
                </div>
            )
        );

        return c.render(<div id="arrivals-container">{arrivalElements}</div>);
    } catch (error: unknown) {
        if (error instanceof Error) {
            console.error('Error fetching arrivals:', error.message);
        } else {
            console.error('Unknown error fetching arrivals');
        }
        return c.html('<div>Failed to fetch arrivals</div>', 500);
    }
});

app.get('/weather', async (c): Promise<Response> => {
    const lat: number = parseFloat(c.req.query('lat') || '-1000');
    const lon: number = parseFloat(c.req.query('lon') || '-1000');

    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
        return c.html('<div>Invalid latitude or longitude</div>', 400);
    }

    try {
        const currentWeather: CurrentWeather =
            await OpenMeteoClient.getWeatherForLocation(lat, lon);

        return c.render(
            <div id="weather-container">
                <p>{currentWeather.temperature_2m} °C</p>
                <i>{currentWeather.icon}</i>
            </div>
        );
    } catch (error: unknown) {
        if (error instanceof Error) {
            console.error('Error fetching weather data:', error.message);
        } else {
            console.error('Unknown error fetching weather data');
        }
        return c.html('<div>Failed to fetch weather data</div>', 500);
    }
});

export default app;
