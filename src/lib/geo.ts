export const geoEnabled =
  process.env.CLUBSMART_GEO !== "0" &&
  process.env.CLUBSMART_ESTABLISHMENTS !== "0";

export function coordinates(form: FormData) {
  const [lat, lon] = ["latitude", "longitude"].map((key) =>
    String(form.get(key) ?? "")
      .trim()
      .replace(",", "."),
  );
  if (!lat && !lon) return { latitude: null, longitude: null };
  if (
    ![lat, lon].every((x) => /^-?\d+(\.\d+)?$/.test(x)) ||
    Math.abs(Number(lat)) > 90 ||
    Math.abs(Number(lon)) > 180
  )
    return null;
  return { latitude: Number(lat), longitude: Number(lon) };
}
