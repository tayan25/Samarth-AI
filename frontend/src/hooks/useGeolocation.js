export function getCoordinates(options) {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation)
      return reject(new Error("Geolocation not supported"));
    navigator.geolocation.getCurrentPosition(
      (position) => resolve(position.coords),
      reject,
      options,
    );
  });
}
