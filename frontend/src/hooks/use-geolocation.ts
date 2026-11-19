import { useState, useCallback } from 'react';

export interface GeoLocationCoords {
  latitude: number;
  longitude: number;
  accuracy: number;
}

export function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371e3; // Earth's radius in meters
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) *
      Math.cos(phi2) *
      Math.sin(deltaLambda / 2) *
      Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
}

export function useGeolocation() {
  const [coords, setCoords] = useState<GeoLocationCoords | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const obtainPosition = useCallback((): Promise<GeoLocationCoords> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        const errMsg = 'Trình duyệt không hỗ trợ định vị GPS.';
        setError(errMsg);
        reject(new Error(errMsg));
        return;
      }

      setIsLocating(true);
      setError(null);

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setIsLocating(false);
          const location: GeoLocationCoords = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          };
          setCoords(location);
          resolve(location);
        },
        (err) => {
          setIsLocating(false);
          let errMsg = 'Không thể lấy vị trí hiện tại.';
          if (err.code === err.PERMISSION_DENIED) {
            errMsg = 'Cần bật định vị để chấm công (Bạn đã từ chối quyền truy cập vị trí).';
          } else if (err.code === err.TIMEOUT) {
            errMsg = 'Quá thời gian lấy vị trí GPS (15 giây). Vui lòng thử lại.';
          } else if (err.code === err.POSITION_UNAVAILABLE) {
            errMsg = 'Không xác định được vị trí GPS hiện tại.';
          }
          setError(errMsg);
          reject(new Error(errMsg));
        },
        { enableHighAccuracy: true, timeout: 15000 },
      );
    });
  }, []);

  const calculateDistanceTo = useCallback(
    (targetLat: number, targetLng: number): number | null => {
      if (!coords) return null;
      return calculateHaversineDistance(
        coords.latitude,
        coords.longitude,
        targetLat,
        targetLng,
      );
    },
    [coords],
  );

  return {
    coords,
    setCoords,
    isLocating,
    error,
    setError,
    obtainPosition,
    calculateDistanceTo,
  };
}
