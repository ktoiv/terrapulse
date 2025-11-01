import maplibregl from 'maplibre-gl';
import { Protocol } from 'pmtiles';
import { z } from 'zod';
import { FeatureCollection, featureCollectionSchema } from '../types/geojson';

const protocol = new Protocol();
maplibregl.addProtocol('pmtiles', protocol.tile);

let currenLocation = [24.94148572534763, 60.17058505551246];

const initializeMap = (lat: number, lon: number) => {
    // Check if the map container exists
    if (!document.getElementById('map')) {
        console.error('Map container not found!');
        return null;
    }

    // Initialize the map

    const map = new maplibregl.Map({
        container: 'map-wrapper', // HTML container id
        style: {
            version: 8,
            sources: {
                protomaps: {
                    type: 'vector',
                    url: 'pmtiles://https://data.terrapulse.cc/basemap.pmtiles',
                },
            },
            layers: [
                {
                    id: 'background',
                    type: 'background',
                    paint: {
                        'background-color': '#faf8f1',
                    },
                },
                {
                    id: 'roads',
                    type: 'line',
                    source: 'protomaps',
                    'source-layer': 'roads',
                    paint: {
                        'line-width': 1,
                        'line-color': '#383b1f',
                    },
                },
                {
                    id: 'buildings',
                    type: 'fill',
                    source: 'protomaps',
                    'source-layer': 'buildings',
                    filter: ['in', 'kind', 'building', 'building_part'],
                    paint: {
                        'fill-color': '#a1b39f',
                        'fill-opacity': 0.5,
                        'fill-outline-color': '#383b1f',
                    },
                },
            ],
        },

        center: [lon, lat], // starting position [lng, lat]
        zoom: 17, // starting zoom
        maxZoom: 17,
        minZoom: 14,
        attributionControl: false, // Remove default
    });

    return map;
};

const populateMapWithStops = (map: maplibregl.Map) => {
    try {
        const stopDataElement = document.getElementById('stop-data');
        const textContent = stopDataElement
            ? stopDataElement.textContent
            : null;

        const parseResult: z.ZodSafeParseResult<FeatureCollection> =
            featureCollectionSchema.safeParse(
                textContent ? JSON.parse(textContent) : {}
            );

        if (!parseResult.success) {
            console.error('Failed to parse location data:', parseResult.error);
            return;
        }

        const stopsGeojson: FeatureCollection = parseResult.data;

        const locationDataElement = document.getElementById('location-data');
        const locationTextContent = locationDataElement
            ? locationDataElement.textContent
            : null;

        2;
        map.on('load', () => {
            map.addSource('stops', {
                type: 'geojson',
                data: stopsGeojson,
            });

            map.addLayer({
                id: 'stops-layer',
                type: 'circle',
                source: 'stops',
                paint: {
                    'circle-radius': 10,
                    'circle-color': '#8f837a',
                    'circle-stroke-width': 2,
                    'circle-stroke-color': '#FFFFFF',
                },
            });
        });
    } catch (error) {
        console.error('Error populating map with stops:', error);
    }
};

(async () => {
    const locationDataElement = document.getElementById('location-data');

    if (locationDataElement) {
        try {
            const locationData = JSON.parse(
                locationDataElement.textContent || '{}'
            );
            currenLocation[0] = locationData.lat;
            currenLocation[1] = locationData.lon;
        } catch (error) {
            console.error('Error parsing location data:', error);
        }
    } else {
        console.error('Location data element not found!');
    }

    const map = initializeMap(currenLocation[0], currenLocation[1]);

    if (map) {
        populateMapWithStops(map);
    }

    // add circle at current location
    if (map) {
        map.on('load', () => {
            // Add a source for the current location
            map.addSource('current-location', {
                type: 'geojson',
                data: {
                    type: 'Feature',
                    geometry: {
                        type: 'Point',
                        coordinates: [currenLocation[1], currenLocation[0]], // [lon, lat]
                    },
                    properties: {},
                },
            });

            // Add a circle layer for the current location
            map.addLayer({
                id: 'current-location-layer',
                type: 'circle',
                source: 'current-location',
                paint: {
                    'circle-radius': 15,
                    'circle-color': '#b9b99d',
                    'circle-stroke-width': 3,
                    'circle-stroke-color': '#383b1f',
                    'circle-opacity': 0.8,
                },
            });
        });
    }

    window.addEventListener('arrivalSelected', (event: Event) => {
        if (!map) {
            console.error('Map is not initialized.');
            return;
        }

        const customEvent = event as CustomEvent;
        const arrival = customEvent.detail;

        const bounds = new maplibregl.LngLatBounds();
        bounds.extend([currenLocation[1], currenLocation[0]]); // current location [lon, lat]
        bounds.extend([arrival.stopLon, arrival.stopLat]); // stop location [lon, lat]

        map.fitBounds(bounds, {
            padding: 80, // Add padding around the bounds
            maxZoom: 17,
            essential: true,
        });

        map.setPaintProperty('stops-layer', 'circle-color', [
            'case',
            ['==', ['get', 'gtfsId'], arrival.gtfsId], // Adjust property name as needed
            '#dcb482', // Highlight color for selected stop
            '#8f837a', // Default color for other stops
        ]);

        map.setPaintProperty('stops-layer', 'circle-stroke-color', [
            'case',
            ['==', ['get', 'gtfsId'], arrival.gtfsId], // Adjust property name as needed
            '#383b1f', // Highlight color for selected stop
            '#ffffff', // Default color for other stops
        ]);

        map.setPaintProperty('stops-layer', 'circle-stroke-width', [
            'case',
            ['==', ['get', 'gtfsId'], arrival.gtfsId], // Adjust property name as needed
            2, // Highlight color for selected stop
            1, // Default color for other stops
        ]);

        // You can add more logic here to handle the selected arrival
    });
})();

document.addEventListener('click', (e) => {
    const target = e.target as Element | null;
    if (!target) return;

    const arrivalItem = target.closest('.arrival-item') as HTMLElement | null;
    if (arrivalItem && arrivalItem.dataset && arrivalItem.dataset.arrival) {
        try {
            const arrival = JSON.parse(arrivalItem.dataset.arrival);
            window.dispatchEvent(
                new CustomEvent('arrivalSelected', { detail: arrival })
            );
        } catch (err) {
            console.error('Failed to parse arrival data:', err);
        }
    }
});
