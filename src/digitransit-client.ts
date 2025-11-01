import { z } from 'zod';
import {
    StopArrivalInfo,
    stopArrivalSchema,
    StopResponse,
    stopResponseSchema,
} from './types/digitransit';
import {
    Feature,
    FeatureCollection,
    featureCollectionSchema,
} from './types/geojson';

type DigiTransitHeaders = {
    'Content-Type': string;
    'digitransit-subscription-key': string;
};

const getHeaders = (apiKey: string): DigiTransitHeaders => ({
    'Content-Type': 'application/json',
    'digitransit-subscription-key': apiKey,
});

async function getStopInfo(stopId: string, apiKey: string): Promise<any> {
    const query = `
    {
      stop(id: "${stopId}") {
        name
        lat
        lon
      }
    }
  `;

    const headers: DigiTransitHeaders = getHeaders(apiKey);
    const response: Response = await fetch(
        'https://api.digitransit.fi/routing/v2/hsl/gtfs/v1',
        {
            method: 'POST',
            headers: headers,
            body: JSON.stringify({ query }),
        }
    );

    console.log('Fetch response:', response);
    if (!response.ok) {
        throw new Error('Network response was not ok');
    }

    const data = await response.json();
    console.log(data);
    return data.data.stop;
}

async function getClosestStops(
    lat: number,
    lon: number,
    apiKey: string
): Promise<FeatureCollection> {
    const query = `
    {
      stopsByRadius(lat: ${lat}, lon: ${lon}, radius: 750) {
        edges {
          node {
            stop {
              gtfsId
              name
              lat
              lon
            }
          }
        }
      }
    }
  `;

    const headers: DigiTransitHeaders = getHeaders(apiKey);
    const response: Response = await fetch(
        'https://api.digitransit.fi/routing/v2/hsl/gtfs/v1',
        {
            method: 'POST',
            headers: headers,
            body: JSON.stringify({ query }),
        }
    );

    if (!response.ok) {
        throw new Error('Network response was not ok');
    }

    const data: unknown = await response.json();

    const parseResult: z.ZodSafeParseResult<StopResponse> = z.safeParse(
        stopResponseSchema,
        data
    );

    if (!parseResult.success) {
        console.error('Failed to parse response:', parseResult.error);
        throw new Error('Failed to parse response');
    }

    const stopsResponse: StopResponse = parseResult.data;

    const features: Feature[] = stopsResponse.data.stopsByRadius.edges.map(
        (edge) => {
            const coords: [number, number] = [
                edge.node.stop.lon,
                edge.node.stop.lat,
            ];
            return {
                type: 'Feature' as const,
                geometry: {
                    type: 'Point' as const,
                    coordinates: coords,
                },
                properties: {
                    gtfsId: edge.node.stop.gtfsId,
                    name: edge.node.stop.name,
                },
            };
        }
    );

    const geojson: FeatureCollection = {
        type: 'FeatureCollection' as const,
        features: features,
    };

    const geojsonParseResult: z.ZodSafeParseResult<FeatureCollection> =
        z.safeParse(featureCollectionSchema, geojson);

    if (!geojsonParseResult.success) {
        console.error('Failed to parse GeoJSON:', geojsonParseResult.error);
        throw new Error('Failed to parse GeoJSON');
    }

    return geojsonParseResult.data;
}

async function getArrivalsOnStop(
    stopIds: string[],
    lat: number,
    lon: number,
    apiKey: string
): Promise<StopArrivalInfo> {
    const stopQueries: string = stopIds
        .map(
            (id, index) => `
        stop${index}: stop(id: "${id}") {
            gtfsId
            name
            lat
            lon
            stoptimesWithoutPatterns {
                realtimeDeparture
                headsign
                serviceDay
                trip {
                    id
                    route {
                        shortName
                    }
                }
            }
        }
    `
        )
        .join('\n');

    const query: string = `
    {
        ${stopQueries}
    }
    `;

    const headers: DigiTransitHeaders = getHeaders(apiKey);
    const response: Response = await fetch(
        'https://api.digitransit.fi/routing/v2/hsl/gtfs/v1',
        {
            method: 'POST',
            headers: headers,
            body: JSON.stringify({ query }),
        }
    );

    if (!response.ok) {
        throw new Error('Network response was not ok');
    }

    const data: unknown = await response.json();
    const allArrivals: StopArrivalInfo = [];

    const responseData = data as any;
    for (const key in responseData.data) {
        const stopData = { data: { stop: responseData.data[key] } };
        const parseResult = stopArrivalSchema.safeParse(stopData);

        if (parseResult.success) {
            allArrivals.push(...parseResult.data);
        }
    }

    // Filter duplicates by trip ID, keeping only the closest stop
    const tripMap = new Map<string, (typeof allArrivals)[0]>();

    for (const arrival of allArrivals) {
        const distance = Math.sqrt(
            Math.pow(arrival.stopLat - lat, 2) +
                Math.pow(arrival.stopLon - lon, 2)
        );

        const existing = tripMap.get(arrival.tripId);
        if (!existing) {
            tripMap.set(arrival.tripId, arrival);
        } else {
            const existingDistance = Math.sqrt(
                Math.pow(existing.stopLat - lat, 2) +
                    Math.pow(existing.stopLon - lon, 2)
            );

            if (distance < existingDistance) {
                tripMap.set(arrival.tripId, arrival);
            }
        }
    }

    const filteredArrivals = Array.from(tripMap.values());
    const sortedArrivals = filteredArrivals.sort(
        (a, b) => a.absoluteTime - b.absoluteTime
    );
    const slicedArrivals = sortedArrivals.slice(0, 10);

    return slicedArrivals;
}

export const DigiTransitClient = {
    getStopInfo,
    getClosestStops,
    getArrivalsOnStop,
};
