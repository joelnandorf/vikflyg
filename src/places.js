// Launch spots. height = metres above the ground where the throw happens.
// target = landing circle for the "Träffa målet" mode: bearing in degrees, dist and r in metres
// from the launch point. Targets sit at roughly half of what the best model can glide in calm air.
export const PLACES = [
  { id: 'kaknas', name: 'Kaknästornet, Stockholm', lat: 59.3041, lon: 18.1546, height: 128, psi: 270, wind: { x: 2, y: 0 }, target: { bearing: 270, dist: 300, r: 40 } },
  { id: 'eiffel', name: 'Eiffeltornet, Paris', lat: 48.8584, lon: 2.2945, height: 276, psi: 90, wind: { x: -2, y: 1 }, target: { bearing: 90, dist: 650, r: 60 } },
  { id: 'goldengate', name: 'Golden Gate-bron, San Francisco', lat: 37.8199, lon: -122.4783, height: 67, psi: 90, wind: { x: 3, y: 0 }, target: { bearing: 90, dist: 200, r: 25 } },
  { id: 'burj', name: 'Burj Khalifa, Dubai', lat: 25.1972, lon: 55.2744, height: 450, psi: 0, wind: { x: 1, y: 1 }, target: { bearing: 0, dist: 1100, r: 80 } },
  { id: 'spaceneedle', name: 'Space Needle, Seattle', lat: 47.6205, lon: -122.3493, height: 158, psi: 0, wind: { x: 0, y: -1 }, target: { bearing: 0, dist: 400, r: 40 } },
  { id: 'empire', name: 'Empire State Building, New York', lat: 40.7484, lon: -73.9857, height: 320, psi: 180, wind: { x: 1, y: 2 }, target: { bearing: 180, dist: 750, r: 50 } },
  { id: 'bigben', name: 'Big Ben, London', lat: 51.5007, lon: -0.1246, height: 96, psi: 90, wind: { x: -1, y: 0 }, target: { bearing: 90, dist: 250, r: 30 } },
];
