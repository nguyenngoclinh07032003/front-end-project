import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface AttendanceMapProps {
  userLocation: { latitude: number; longitude: number; accuracy?: number | null } | null;
  officeArea?: { latitude: number; longitude: number; radiusM?: number; radius_m?: number } | null;
  className?: string;
}

export function AttendanceMap({
  userLocation,
  officeArea,
  className = 'h-64 w-full rounded-lg border',
}: AttendanceMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layersGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const defaultCenter: [number, number] = officeArea
        ? [officeArea.latitude, officeArea.longitude]
        : userLocation
        ? [userLocation.latitude, userLocation.longitude]
        : [10.7769, 106.7009]; // Ho Chi Minh City default

      const map = L.map(mapContainerRef.current, {
        center: defaultCenter,
        zoom: 16,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      const layerGroup = L.layerGroup().addTo(map);
      layersGroupRef.current = layerGroup;
      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;
    const layers = layersGroupRef.current;
    if (!map || !layers) return;

    layers.clearLayers();

    const bounds = L.latLngBounds([]);

    // Draw Office Area if present
    if (officeArea) {
      const officeLatLng = L.latLng(officeArea.latitude, officeArea.longitude);
      bounds.extend(officeLatLng);

      const radiusM = officeArea.radiusM ?? officeArea.radius_m ?? 100;
      // Office circle
      L.circle(officeLatLng, {
        color: '#2563eb', // blue-600
        fillColor: '#3b82f6',
        fillOpacity: 0.15,
        radius: radiusM,
        weight: 2,
      })
        .bindPopup(`<b>Văn phòng làm việc</b><br/>Bán kính: ${radiusM}m`)
        .addTo(layers);

      // Office center marker
      L.circleMarker(officeLatLng, {
        radius: 6,
        color: '#1d4ed8',
        fillColor: '#2563eb',
        fillOpacity: 1,
        weight: 2,
      })
        .bindTooltip('Văn phòng')
        .addTo(layers);
    }

    // Draw User Location if present
    if (userLocation) {
      const userLatLng = L.latLng(userLocation.latitude, userLocation.longitude);
      bounds.extend(userLatLng);

      // User location marker
      L.circleMarker(userLatLng, {
        radius: 8,
        color: '#ffffff',
        fillColor: '#10b981', // emerald-500
        fillOpacity: 1,
        weight: 3,
      })
        .bindPopup(
          `<b>Vị trí của bạn</b>${
            userLocation.accuracy
              ? `<br/>Độ chính xác: ~${Math.round(userLocation.accuracy)}m`
              : ''
          }`,
        )
        .addTo(layers);

      if (userLocation.accuracy && userLocation.accuracy > 15) {
        L.circle(userLatLng, {
          color: '#10b981',
          fillColor: '#10b981',
          fillOpacity: 0.08,
          radius: userLocation.accuracy,
          weight: 1,
        }).addTo(layers);
      }
    }

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [30, 30], maxZoom: 17 });
    }

    // Invalidate size in case dialog or tabs animated
    setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => {
      // Don't remove map on every state change, only on unmount
    };
  }, [userLocation, officeArea]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        layersGroupRef.current = null;
      }
    };
  }, []);

  return <div ref={mapContainerRef} className={className} />;
}
