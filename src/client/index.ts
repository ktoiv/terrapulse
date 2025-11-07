import maplibregl from 'maplibre-gl';
import { Protocol } from 'pmtiles';
import { z } from 'zod';
import { FeatureCollection, featureCollectionSchema } from '../types/geojson';
import { LatLon, latLonSchema } from '../types/common';
import { StopArrivalInfo } from '../types/digitransit';

const protocol: Protocol = new Protocol();
maplibregl.addProtocol('pmtiles', protocol.tile);

let currenLocation: number[] = [24.94148572534763, 60.17058505551246];

function initializeMap(lat: number, lon: number): maplibregl.Map | null {
    // Check if the map container exists
    if (!document.getElementById('map')) {
        console.error('Map container not found!');
        return null;
    }

    // Initialize the map

    const map: maplibregl.Map = new maplibregl.Map({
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
}

function updateCurrentLocation(map: maplibregl.Map): void {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const newLat: number = position.coords.latitude;
                const newLon: number = position.coords.longitude;

                // Update the current location array
                currenLocation[0] = newLat;
                currenLocation[1] = newLon;

                // Update the map source with new coordinates
                const source: maplibregl.GeoJSONSource = map.getSource(
                    'current-location'
                ) as maplibregl.GeoJSONSource;
                if (source) {
                    source.setData({
                        type: 'Feature',
                        geometry: {
                            type: 'Point',
                            coordinates: [newLon, newLat], // [lon, lat]
                        },
                        properties: {},
                    });
                }
            },
            (error) => {
                console.error('Error getting location:', error);
            },
            {
                enableHighAccuracy: true,
                timeout: 5000,
                maximumAge: 0,
            }
        );
    }
}

function populateMapWithStops(map: maplibregl.Map): void {
    try {
        const stopDataElement: HTMLElement | null =
            document.getElementById('stop-data');
        const textContent: string | null = stopDataElement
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
}

(async (): Promise<void> => {
    const locationDataElement: HTMLElement | null =
        document.getElementById('location-data');

    if (locationDataElement) {
        try {
            const rawLocationData: unknown = JSON.parse(
                locationDataElement.textContent || '{}'
            ) as unknown;

            const locationData: LatLon = latLonSchema.parse(rawLocationData);

            currenLocation[0] = locationData.lat;
            currenLocation[1] = locationData.lon;
        } catch (error) {
            console.error('Error parsing location data:', error);
        }
    } else {
        console.error('Location data element not found!');
    }

    const map: maplibregl.Map = initializeMap(
        currenLocation[0],
        currenLocation[1]
    );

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

            // Add an outer pulse ring for the current location
            map.addLayer({
                id: 'current-location-pulse',
                type: 'circle',
                source: 'current-location',
                paint: {
                    'circle-radius': 25,
                    'circle-color': '#b9b99d',
                    'circle-opacity': 0.2,
                    'circle-stroke-width': 2,
                    'circle-stroke-color': '#b9b99d',
                    'circle-stroke-opacity': 0.4,
                },
            });

            // Add a circle layer for the current location
            map.addLayer({
                id: 'current-location-layer',
                type: 'circle',
                source: 'current-location',
                paint: {
                    'circle-radius': 12,
                    'circle-color': '#223745', // Blue color typical for location markers
                    'circle-stroke-width': 3,
                    'circle-stroke-color': '#FFFFFF',
                    'circle-opacity': 1,
                },
            });

            // Add inner dot for better visibility
            map.addLayer({
                id: 'current-location-center',
                type: 'circle',
                source: 'current-location',
                paint: {
                    'circle-radius': 4,
                    'circle-color': '#FFFFFF',
                    'circle-opacity': 1,
                },
            });
        });

        // Update current location every 10 seconds
        setInterval(() => {
            updateCurrentLocation(map);
        }, 10000);
    }

    window.addEventListener('arrivalSelected', (event: Event) => {
        if (!map) {
            console.error('Map is not initialized.');
            return;
        }

        const customEvent: CustomEvent = event as CustomEvent;
        const arrival: StopArrivalInfo = customEvent.detail;

        const bounds: maplibregl.LngLatBounds = new maplibregl.LngLatBounds();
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
    const target: Element | null = e.target as Element | null;
    if (!target) return;

    const arrivalItem: HTMLElement | null = target.closest(
        '.arrival-item'
    ) as HTMLElement | null;
    if (arrivalItem && arrivalItem.dataset && arrivalItem.dataset.arrival) {
        try {
            const rawArrivalData: unknown = JSON.parse(
                arrivalItem.dataset.arrival
            );

            console.log('Raw arrival data:', rawArrivalData);
            const arrival: StopArrivalInfo = rawArrivalData as StopArrivalInfo;

            window.dispatchEvent(
                new CustomEvent('arrivalSelected', { detail: arrival })
            );
        } catch (err) {
            console.error('Failed to parse arrival data:', err);
        }
    }
});
