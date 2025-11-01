import { z } from 'zod';
import {
    MultiStopResponse,
    multiStopResponseSchema,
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

function getHeaders(apiKey: string): DigiTransitHeaders {
    return {
        'Content-Type': 'application/json',
        'digitransit-subscription-key': apiKey,
    };
}

async function getClosestStops(
    lat: number,
    lon: number,
    apiKey: string
): Promise<FeatureCollection> {
    const query: string = `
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

    const parseResult: z.ZodSafeParseResult<MultiStopResponse> = z.safeParse(
        multiStopResponseSchema,
        data
    );

    if (!parseResult.success) {
        console.error('Failed to parse response:', parseResult.error);
        throw new Error('Failed to parse response');
    }

    const multiStopResponse: MultiStopResponse = parseResult.data;
    const allArrivals: StopArrivalInfo = [];

    for (const stop of Object.values(multiStopResponse.data)) {
        const data: { data: StopArrivalInfo } = { data: { stop } };
        const stopParseResult: z.ZodSafeParseResult<StopArrivalInfo> =
            stopArrivalSchema.safeParse(data);

        if (stopParseResult.success) {
            allArrivals.push(...stopParseResult.data);
        } else {
            console.error(
                'Failed to parse stop arrivals:',
                stopParseResult.error
            );
        }
    }

    // Filter duplicates by trip ID, keeping only the closest stop
    const tripMap: Map<string, StopArrivalInfo> = new Map<
        string,
        StopArrivalInfo
    >();

    for (const arrival of allArrivals) {
        const distance: number = Math.sqrt(
            Math.pow(arrival.stopLat - lat, 2) +
                Math.pow(arrival.stopLon - lon, 2)
        );

        const existing: StopArrivalInfo = tripMap.get(arrival.tripId);
        if (!existing) {
            tripMap.set(arrival.tripId, arrival);
        } else {
            const existingDistance: number = Math.sqrt(
                Math.pow(existing.stopLat - lat, 2) +
                    Math.pow(existing.stopLon - lon, 2)
            );

            if (distance < existingDistance) {
                tripMap.set(arrival.tripId, arrival);
            }
        }
    }

    const filteredArrivals: StopArrivalInfo[] = Array.from(tripMap.values());
    const sortedArrivals: StopArrivalInfo[] = filteredArrivals.sort(
        (a, b) => a.absoluteTime - b.absoluteTime
    );
    const slicedArrivals: StopArrivalInfo[] = sortedArrivals.slice(0, 10);

    return slicedArrivals;
}

type DigiTransitClientType = {
    getClosestStops: (
        lat: number,
        lon: number,
        apiKey: string
    ) => Promise<FeatureCollection>;
    getArrivalsOnStop: (
        stopIds: string[],
        lat: number,
        lon: number,
        apiKey: string
    ) => Promise<StopArrivalInfo>;
};

export const DigiTransitClient: DigiTransitClientType = {
    getClosestStops,
    getArrivalsOnStop,
};
