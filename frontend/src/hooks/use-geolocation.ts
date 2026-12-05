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

// Mã lỗi GeolocationPositionError (dùng số để không phụ thuộc đối tượng lỗi của từng trình duyệt).
const GEO_PERMISSION_DENIED = 1;
const GEO_POSITION_UNAVAILABLE = 2;
const GEO_TIMEOUT = 3;

// Trình duyệt nhúng trong Zalo / Facebook / Messenger... thường chặn định vị.
function isInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Zalo|FBAN|FBAV|FB_IAB|FBIOS|Messenger|Instagram|Line\/|MicroMessenger|TikTok/i.test(
    navigator.userAgent || '',
  );
}

function requestPosition(options: PositionOptions): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

function geoErrorMessage(err: unknown): string {
  const code = (err as { code?: number } | null)?.code;
  if (code === GEO_PERMISSION_DENIED) {
    return isInAppBrowser()
      ? 'Bạn đang mở trong Zalo / Facebook, trình duyệt này thường chặn định vị. Mở trang bằng Chrome hoặc Safari rồi thử lại.'
      : 'Trình duyệt đang chặn quyền vị trí. Bấm biểu tượng ổ khóa cạnh địa chỉ trang → Vị trí → Cho phép, rồi bấm "Lấy lại vị trí".';
  }
  if (code === GEO_TIMEOUT) {
    return 'Quá thời gian lấy vị trí. Bật Vị trí và Wi-Fi của thiết bị rồi bấm "Lấy lại vị trí".';
  }
  if (code === GEO_POSITION_UNAVAILABLE) {
    return 'Không xác định được vị trí hiện tại. Bật Vị trí (GPS) và Wi-Fi của thiết bị rồi thử lại.';
  }
  return 'Không thể lấy vị trí hiện tại. Vui lòng thử lại.';
}

export function useGeolocation() {
  const [coords, setCoords] = useState<GeoLocationCoords | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Lấy vị trí: GPS chính xác cao trước; GPS chưa bắt được (trong nhà, điện thoại) thì dùng định vị mạng / Wi-Fi
  // (cho phép vị trí đã lưu trong 5 phút). Từ chối quyền thì báo ngay, không thử lại.
  const obtainPosition = useCallback(async (): Promise<GeoLocationCoords> => {
    if (typeof window !== 'undefined' && window.isSecureContext === false) {
      const errMsg = 'Trang đang mở không có HTTPS nên trình duyệt chặn định vị. Mở hệ thống bằng địa chỉ https:// rồi thử lại.';
      setError(errMsg);
      throw new Error(errMsg);
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      const errMsg = isInAppBrowser()
        ? 'Trình duyệt trong Zalo / Facebook không hỗ trợ định vị. Mở trang bằng Chrome hoặc Safari.'
        : 'Trình duyệt không hỗ trợ định vị GPS.';
      setError(errMsg);
      throw new Error(errMsg);
    }

    setIsLocating(true);
    setError(null);
    try {
      let pos: GeolocationPosition;
      try {
        pos = await requestPosition({ enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 });
      } catch (firstErr) {
        if ((firstErr as { code?: number } | null)?.code === GEO_PERMISSION_DENIED) throw firstErr;
        pos = await requestPosition({ enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
      }
      const location: GeoLocationCoords = {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
      };
      setCoords(location);
      return location;
    } catch (err) {
      const errMsg = geoErrorMessage(err);
      setError(errMsg);
      throw new Error(errMsg);
    } finally {
      setIsLocating(false);
    }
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
