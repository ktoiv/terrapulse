import { z } from 'zod';

const latLonSchema: z.ZodType = z.object({
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
});

type LatLon = z.infer<typeof latLonSchema>;

export { latLonSchema };
export type { LatLon };
