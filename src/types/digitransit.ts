import { z } from 'zod';

const stopResponseSchema: z.ZodType = z.object({
    data: z.object({
        stopsByRadius: z.object({
            edges: z.array(
                z.object({
                    node: z.object({
                        stop: z.object({
                            gtfsId: z.string().startsWith('HSL:'),
                            name: z.string(),
                            lat: z.number().min(-90).max(90),
                            lon: z.number().min(-180).max(180),
                        }),
                    }),
                })
            ),
        }),
    }),
});

type StopResponse = z.infer<typeof stopResponseSchema>;

const tripSchema: z.ZodType = z.object({
    id: z.string(),
    route: z.object({
        shortName: z.string(),
    }),
});

const stoptimeSchema: z.ZodType = z.object({
    realtimeDeparture: z.number(),
    serviceDay: z.number(),
    headsign: z.string(),
    trip: tripSchema,
});

const stopSchema: z.ZodType = z.object({
    gtfsId: z.string(),
    name: z.string(),
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
    stoptimesWithoutPatterns: z.array(stoptimeSchema),
});

const stopArrivalSchema: z.ZodType = z
    .object({
        data: z.object({
            stop: stopSchema,
        }),
    })
    .transform((obj) =>
        obj.data.stop.stoptimesWithoutPatterns.map((st) => {
            const hours: number = Math.floor(st.realtimeDeparture / 3600) % 24;
            const minutes: number = Math.floor(
                (st.realtimeDeparture % 3600) / 60
            );
            const timeString: string =
                `${hours}:${minutes.toString().padStart(2, '0')}`.toString();
            const absoluteTime: number = st.serviceDay + st.realtimeDeparture;

            return {
                gtfsId: obj.data.stop.gtfsId,
                stopName: obj.data.stop.name,
                stopLat: obj.data.stop.lat,
                stopLon: obj.data.stop.lon,
                secondsFromMidnight: st.realtimeDeparture,
                absoluteTime: absoluteTime,
                serviceDay: st.serviceDay,
                realtimeDeparture: timeString,
                headsign: st.headsign,
                tripId: st.trip.id,
                route: st.trip.route.shortName,
            };
        })
    );

type StopArrivalInfo = z.infer<typeof stopArrivalSchema>;

const multiStopResponseSchema: z.ZodType = z.object({
    data: z.record(z.string(), stopSchema),
});

type MultiStopResponse = z.infer<typeof multiStopResponseSchema>;

export { stopResponseSchema, stopArrivalSchema, multiStopResponseSchema };
export type { StopResponse, StopArrivalInfo, MultiStopResponse };
