import { uploadFile } from '../backend/api';

export const minPhotos = 2;
export const maxPhotos = 6;

// A photo is either new (picture) or already saved (file), or both once it has uploaded.
export type Photo = { url: string; picture?: Blob; file?: string };

export const photosProblem = (photos: Photo[]) =>
  photos.length < minPhotos ? `Add at least ${minPhotos} photos of yourself.` : '';

// Remembers what has uploaded, so trying again doesn't send the same photo twice.
export async function uploadPhotos(photos: Photo[], onChange: (photos: Photo[]) => void): Promise<string[]> {
  const done = [...photos];
  try {
    for (const [index, photo] of done.entries()) {
      if (!photo.file) done[index] = { ...photo, file: await uploadFile('photos', photo.picture!) };
    }
  } finally {
    onChange(done);
  }
  return done.map((photo) => photo.file!);
}

// Draws the picture again at a sensible size. This also removes hidden details,
// such as the place where the photo was taken.
export async function shrink(source: ImageBitmap | HTMLVideoElement, width: number, height: number): Promise<Blob> {
  const scale = Math.min(1, 1280 / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext('2d')!.drawImage(source, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.85, 0.7, 0.5]) {
    const picture = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', quality));
    if (picture && picture.size <= 1_400_000) return picture;
  }
  throw new Error('We couldn’t use that photo. Please try another one.');
}
