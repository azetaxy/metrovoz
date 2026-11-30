import { Station, Route } from '../types';
// Import JSON as module
const stationsData = require('../../assets/stations.json');

export const stations: Station[] = stationsData.stations;
export const routes: Route[] = stationsData.routes;

export function getStationByName(name: string): Station | undefined {
  return stations.find(s => s.name.toLowerCase() === name.toLowerCase());
}

export function getStationBySlug(slug: string): Station | undefined {
  return stations.find(s => s.slug === slug);
}

export function getStationsByService(serviceName: string): Station[] {
  return stations.filter(s => s.services.some(svc => svc.name === serviceName));
}

export function getRouteByName(name: string): Route | undefined {
  return routes.find(r => r.name === name);
}

export function findRouteBetweenStations(
  startStation: Station,
  endStation: Station
): Route | null {
  const startSeq = startStation.sequence;
  const endSeq = endStation.sequence;
  const direction = startSeq < endSeq ? 'north' : 'south';
  
  const candidateRoutes = routes.filter(r => r.direction === direction);
  
  for (const route of candidateRoutes) {
    const hasStart = route.stops.some(s => s.troncal === startStation.troncal);
    const hasEnd = route.stops.some(s => s.troncal === endStation.troncal);
    if (hasStart && hasEnd) {
      return route;
    }
  }
  
  return null;
}

export function estimateDuration(startStation: Station, endStation: Station): number {
  const distance = Math.abs(startStation.sequence - endStation.sequence);
  return Math.max(5, distance * 2);
}

export function searchStations(query: string): Station[] {
  const lower = query.toLowerCase();
  return stations.filter(s => 
    s.name.toLowerCase().includes(lower) ||
    s.slug.toLowerCase().includes(lower)
  );
}
