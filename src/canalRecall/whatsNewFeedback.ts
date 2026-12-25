/**
 * What a feedback note from the What's New page is about (David, 2026-12-25:
 * a feedback button on every entry and every photo). whats-new.html passes the
 * result to window.CanalFeedback.open, so the notes land in the same
 * canalFeedback queue as ride notes; the id prefix and `context.whatsNew` say
 * which entry, photo or model card was meant.
 */
import type { Context, Subject } from './feedback/note';

export interface WhatsNewEntry { date: string; title: string; where?: readonly number[] }
export interface WhatsNewPhoto { src: string; caption?: string; alt?: string }
export interface WhatsNewModel { id: string; name: string; kind: string; modelUrl?: string; version?: string; lng?: number | null; lat?: number | null }

export interface FeedbackTarget { id: string; label: string; subject?: Subject; context: () => Context }

const lngLat = (lng: unknown, lat: unknown): [number, number] | undefined =>
  typeof lng === 'number' && typeof lat === 'number' && Number.isFinite(lng) && Number.isFinite(lat) ? [lng, lat] : undefined;

/** The whole entry, or one photo of it when `photo` is given. */
export function entryFeedback(entry: WhatsNewEntry, photo?: WhatsNewPhoto): FeedbackTarget {
  const at = lngLat(entry.where?.[0], entry.where?.[1]);
  const photoName = photo && (photo.caption || photo.alt || photo.src);
  const target: FeedbackTarget = {
    id: photo ? `whats-new-photo:${photo.src}` : `whats-new:${entry.date}:${entry.title}`,
    label: `What's New ${entry.date}: ${entry.title}${photoName ? ` (photo: ${photoName})` : ''}`,
    context: () => ({ whatsNew: { date: entry.date, title: entry.title, where: at ?? null, photo: photo ? { src: photo.src, caption: photo.caption ?? '' } : null } }),
  };
  if (at) target.subject = { kind: 'point', lngLat: at };
  return target;
}

/** One 3D model card in the feed. */
export function modelFeedback(model: WhatsNewModel): FeedbackTarget {
  const at = lngLat(model.lng, model.lat);
  return {
    id: `whats-new-model:${model.id}`,
    label: model.name,
    // firestore.rules caps a subject id at 64 characters; the full id is in the target id and the context.
    subject: { kind: 'model', ...(model.id.length <= 64 ? { id: model.id } : {}), ...(at ? { lngLat: at } : {}) },
    context: () => ({ whatsNew: { model: model.id, kind: model.kind, modelUrl: model.modelUrl ?? null, assetVersion: model.version ?? null } }),
  };
}
