/**
 * The drawn picture of a place on its fact card: a landmark's own model, or a square tile cut from the game's city
 * (scripts/place-pictures/build.ts draws them all beforehand, on sheets, because the host counts files).
 */
export interface PlacePicture {
  url: string;
  /** The sheet, and the picture's rectangle on it, in sheet pixels. */
  sheet: { width: number; height: number };
  x: number; y: number; width: number; height: number;
}

export interface PlacePictureIndex {
  version: number;
  sheets: Array<{ file: string; width: number; height: number }>;
  /** Fact id to [sheet, x, y, width, height]. */
  places: Record<string, [number, number, number, number, number]>;
}

export const PLACE_PICTURES = 'place-pictures-v1/';

export class PlacePictures {
  private index: PlacePictureIndex | null = null;
  private asked = false;

  constructor(private readonly base: string, private readonly load: (url: string) => Promise<PlacePictureIndex | null> = fetchIndex) {}

  /** The picture, or null while the index is on its way and for a place without one. */
  of(id: string | undefined): PlacePicture | null {
    if (!this.asked) {
      this.asked = true;
      this.load(`${this.base}index.json`).then(index => { this.index = index; }, () => { /* the card does without */ });
    }
    const place = id ? this.index?.places[id] : undefined;
    const sheet = place && this.index!.sheets[place[0]];
    if (!place || !sheet) return null;
    const [, x, y, width, height] = place;
    return { url: `${this.base}${sheet.file}`, sheet: { width: sheet.width, height: sheet.height }, x, y, width, height };
  }
}

async function fetchIndex(url: string): Promise<PlacePictureIndex | null> {
  const response = await fetch(url);
  return response.ok ? await response.json() as PlacePictureIndex : null;
}

/** How a picture is laid on a card: as large as fits the box, as a window on its sheet. */
export function pictureStyle(picture: PlacePicture, box: { width: number; height: number }): Record<string, string> {
  const k = Math.min(box.width / picture.width, box.height / picture.height);
  const px = (n: number) => `${Math.round(n * k * 100) / 100}px`;
  return {
    width: px(picture.width), height: px(picture.height),
    backgroundImage: `url("${picture.url}")`,
    backgroundSize: `${px(picture.sheet.width)} ${px(picture.sheet.height)}`,
    backgroundPosition: `${px(-picture.x)} ${px(-picture.y)}`,
  };
}
