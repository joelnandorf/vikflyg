// Launch spots live in content/places.json so they can be edited in Pages CMS (see .pages.yml).
// height = metres above the ground where the throw happens.
// target = landing circle for the "Träffa målet" mode: bearing in degrees, dist and r in metres
// from the launch point. Targets sit at roughly half of what the best model can glide in calm air.
import places from '../content/places.json' with { type: 'json' };
export const PLACES = places;
