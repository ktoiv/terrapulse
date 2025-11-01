import { z } from 'zod';

const featureSchema: z.ZodType = z.object({
    type: z.literal('Feature'),
    geometry: z.object({
        type: z.literal('Point'),
        coordinates: z.tuple([
            z.number().min(-180).max(180),
            z.number().min(-90).max(90),
        ]),
    }),
    properties: z.record(z.string(), z.any()),
});

const featureCollectionSchema: z.ZodType = z.object({
    type: z.literal('FeatureCollection'),
    features: z.array(featureSchema),
});

type Feature = z.infer<typeof featureSchema>;
type FeatureCollection = z.infer<typeof featureCollectionSchema>;

export { featureSchema, featureCollectionSchema };
export type { Feature, FeatureCollection };
