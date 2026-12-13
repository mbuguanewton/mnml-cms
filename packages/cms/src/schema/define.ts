import { z } from 'zod';
import { normalizeDatetime } from './datetime.js';
import { COLUMN_TYPES, FILTER_TYPES } from './list-config.js';
import type { JSONContent } from '@tiptap/core';

// The building blocks for a mnml.config.ts. One definition there drives the admin forms,
// the validation below, and the TypeScript types the readers return.

type Scalar = string | number | boolean | null;
/**
 * What a sibling field's value must look like: a value (equals), a list (any of), `{ not }`,
 * a comparison (`gt`, `gte`, `lt`, `lte`, numbers only) or `{ empty }` (no value, text or items).
 */
export type Condition =
  | Scalar
  | readonly Scalar[]
  | { not: Scalar | readonly Scalar[] }
  | { gt?: number; gte?: number; lt?: number; lte?: number; empty?: boolean };
/** Show a field only while its sibling fields (same entry, group, item or block) match; every key must. */
export type ShowIf = Record<string, Condition>;

type Base = {
  label: string;
  required?: boolean;
  help?: string;
  showIf?: ShowIf;
  /** `'half'`: sit beside the next `half` field when the form is wide enough (full width on narrow screens). Layout only. */
  width?: 'half';
  /** The value a new entry, array item or block starts with (a function is called when it's created). Never applied on read. */
  default?: unknown;
};

export type TextField = Base & { type: 'text' };
export type TextareaField = Base & { type: 'textarea' };
export type DateField = Base & { type: 'date' };
/** A moment in time, stored as a UTC ISO string (`2026-11-18T14:30:00.000Z`), so it sorts as a string. */
export type DatetimeField = Base & { type: 'datetime' };
export type UrlField = Base & { type: 'url' };
export type ImageField = Base & { type: 'image' };
export type BooleanField = Base & { type: 'boolean' };
export type NumberField = Base & { type: 'number'; min?: number; max?: number; step?: number };
/** One of a fixed list of values. `optionLabels` holds the labels the admin shows instead of the raw values. */
export type SelectField<O extends readonly string[] = readonly string[]> = Base & { type: 'select'; options: O; optionLabels?: Record<string, string> };
/** A select option: a value, or a value with the label the admin shows for it. */
export type SelectOption = string | { value: string; label: string };
type OptionValue<T> = T extends string ? T : T extends { value: infer V extends string } ? V : never;
/** Points at an entry of another collection; the value is that entry's slug. */
export type ReferenceField = Base & { type: 'reference'; collection: string; createNew?: boolean };
/** Points at several entries of another collection, in order; the value is their slugs. `required` means at least one. */
export type ReferencesField = Base & { type: 'references'; collection: string; createNew?: boolean } & Limits;
export type RichTextField = Base & { type: 'richtext' };
export type TagsField = Base & { type: 'tags' };
/** A repeatable group of fields. `itemLabel` names the field shown as each row's title in the admin. */
export type ArrayField<F extends Fields = Fields> = Base & { type: 'array'; fields: F; itemLabel?: keyof F & string } & Limits;
/** How many items a list field may have. `required` also means at least one. */
export type Limits = { min?: number; max?: number };

/** Fields stored together under one key, shown as a section of the form: `page.hero.headline`. */
export type GroupField<F extends Fields = Fields> = Base & { type: 'group'; fields: F };

/** One kind of section inside a `blocks` field. Build it with `block()`. */
export type Block<F extends Fields = Fields> = { label: string; fields: F; description?: string };
/**
 * A list where each item is one of several kinds of block, each with its own fields. Items are stored
 * as `{ kind: 'hero', …fields }`, so reading one narrows by `kind`. `itemLabel` names the field shown as a row's title; `addLabel` is the text of the add button (default: "Add" and the field's label, singular).
 */
export type BlocksField<B extends Record<string, Block> = Record<string, Block>> = Base & {
  type: 'blocks';
  blocks: B;
  itemLabel?: string;
  addLabel?: string;
} & Limits;

export type Field =
  | TextField
  | TextareaField
  | DateField
  | DatetimeField
  | UrlField
  | ImageField
  | BooleanField
  | NumberField
  | SelectField
  | ReferenceField
  | ReferencesField
  | RichTextField
  | TagsField
  | ArrayField
  | GroupField
  | BlocksField;
// An interface (not a Record alias) so Field and Fields can reference each other.
export interface Fields {
  [key: string]: Field;
}

/**
 * An uploaded image and its alt text (leave `alt` empty only for decorative images). `focalX` / `focalY`
 * are the point to keep in frame when the image is cropped, 0–1 from the left and top; both or neither.
 */
export type ImageValue = { url: string; alt: string; focalX?: number; focalY?: number };

/** The CSS `object-position` that keeps an image's focal point in frame: `"30% 40%"`, or `"50% 50%"` without one. */
export function focalPosition(image: ImageValue | null | undefined): string {
  const x = image?.focalX;
  const y = image?.focalY;
  if (typeof x !== 'number' || typeof y !== 'number') return '50% 50%';
  const pct = (n: number) => `${Math.round(Math.min(1, Math.max(0, n)) * 1000) / 10}%`;
  return `${pct(x)} ${pct(y)}`;
}

type ValueOf<F> = F extends TextField | TextareaField
  ? string
  : F extends DateField | DatetimeField | UrlField | ReferenceField
    ? string | null
    : F extends ImageField
      ? ImageValue | null
      : F extends BooleanField
        ? boolean
        : F extends NumberField
          ? number | null
          : F extends SelectField<infer O>
            ? O[number] | null
            : F extends RichTextField
              ? JSONContent
              : F extends TagsField | ReferencesField
                ? string[]
                : F extends ArrayField<infer S>
                  ? EntryOf<S>[]
                  : F extends GroupField<infer S>
                    ? EntryOf<S>
                    : F extends BlocksField<infer B>
                      ? { [K in keyof B & string]: { kind: K } & EntryOf<B[K]['fields']> }[keyof B & string][]
                      : never;

export type EntryOf<F extends Fields> = { [K in keyof F]: ValueOf<F[K]> };

type Opts = Omit<Base, 'label' | 'default'>;
/** Options for a field that can start with a value: `default` is the value, or a function that returns it. */
type WithDefault<V> = Opts & { default?: V | (() => V) };

/** One kind of section for `fields.blocks()`. `description` is a one-line hint shown in the picker. */
export const block = <F extends Fields>(label: string, fields: F, o: { description?: string } = {}): Block<F> => ({ label, fields, ...o });

export type SeoField = GroupField<{ title: TextField; description: TextareaField; image: ImageField }>;

export const fields = {
  text: (label: string, o: WithDefault<string> = {}): TextField => ({ type: 'text', label, ...o }),
  textarea: (label: string, o: WithDefault<string> = {}): TextareaField => ({ type: 'textarea', label, ...o }),
  date: (label: string, o: WithDefault<string> = {}): DateField => ({ type: 'date', label, ...o }),
  /** A date and time, stored in UTC; the admin shows it in the editor's time zone. A default is an ISO string (`() => new Date().toISOString()`). */
  datetime: (label: string, o: WithDefault<string> = {}): DatetimeField => ({ type: 'datetime', label, ...o }),
  url: (label: string, o: WithDefault<string> = {}): UrlField => ({ type: 'url', label, ...o }),
  image: (label: string, o: Opts = {}): ImageField => ({ type: 'image', label, ...o }),
  richtext: (label: string, o: Opts = {}): RichTextField => ({ type: 'richtext', label, ...o }),
  tags: (label: string, o: WithDefault<string[]> = {}): TagsField => ({ type: 'tags', label, ...o }),
  boolean: (label: string, o: WithDefault<boolean> = {}): BooleanField => ({ type: 'boolean', label, ...o }),
  number: (label: string, o: WithDefault<number> & { min?: number; max?: number; step?: number } = {}): NumberField => ({ type: 'number', label, ...o }),
  /**
   * One of `options`: values (`['news', 'guide']`) or values with labels (`[{ value: 'blog', label: 'Blog Post' }]`),
   * or a mix. The admin shows the labels; entries store the values.
   */
  select: <const O extends readonly SelectOption[]>(
    label: string,
    options: O,
    o: WithDefault<NoInfer<OptionValue<O[number]>>> = {},
  ): SelectField<readonly OptionValue<O[number]>[]> => {
    const values = options.map((x) => (typeof x === 'string' ? x : x.value));
    const repeated = values.find((v, i) => values.indexOf(v) !== i);
    if (repeated !== undefined) throw new Error(`fields.select('${label}'): the value '${repeated}' is listed twice.`);
    const optionLabels = Object.fromEntries(options.flatMap((x) => (typeof x === 'string' ? [] : [[x.value, x.label]])));
    return {
      type: 'select',
      label,
      options: values as unknown as readonly OptionValue<O[number]>[],
      ...(Object.keys(optionLabels).length ? { optionLabels } : {}),
      ...o,
    };
  },
  /** The slug of an entry in `collection` (a key of your config). Only published entries are offered. `createNew: false` hides "Create new" (a side panel that makes the entry without leaving the form). */
  reference: (label: string, collection: string, o: WithDefault<string> & { createNew?: boolean } = {}): ReferenceField => ({
    type: 'reference',
    label,
    collection,
    ...o,
  }),
  /** The slugs of entries in `collection`, in the editor's order. `min` / `max` limit how many; only published entries are offered. */
  references: (label: string, collection: string, o: WithDefault<string[]> & { min?: number; max?: number; createNew?: boolean } = {}): ReferencesField => ({
    type: 'references',
    label,
    collection,
    ...o,
  }),
  group: <F extends Fields>(label: string, fields: F, o: Opts = {}): GroupField<F> => ({ type: 'group', label, fields, ...o }),
  /** A ready-made search/social group; read it back with `seoMetadata()`. */
  seo: (label = 'SEO', o: Opts = {}): SeoField => ({
    type: 'group',
    label,
    fields: {
      title: fields.text('Title'),
      description: fields.textarea('Description', { help: 'Shown in search results and link previews. Around 160 characters.' }),
      image: fields.image('Share image'),
    },
    ...o,
  }),
  /** A list of sections, each one of the `blocks` (made with `block()`), keyed by the `kind` stored with it. */
  blocks: <const B extends Record<string, Block>>(
    label: string,
    blocks: B,
    o: Opts & Limits & { itemLabel?: string; addLabel?: string } = {},
  ): BlocksField<B> => {
    if (Object.keys(blocks).length === 0) throw new Error(`"${label}": blocks needs at least one block.`);
    for (const [k, b] of Object.entries(blocks)) {
      if ('kind' in b.fields) throw new Error(`"${label}": block "${k}" has a field named "kind", which is reserved.`);
    }
    return { type: 'blocks', label, blocks, ...o };
  },
  array: <F extends Fields>(label: string, fields: F, o: Opts & Limits & { itemLabel?: NoInfer<keyof F & string> } = {}): ArrayField<F> => ({
    type: 'array',
    label,
    fields,
    ...o,
  }),
};

/** Values worked out from an entry's fields on every read: `{ readingTime: (e) => … }`. Never stored or edited. */
type NoDerived = Record<never, never>;
// Method syntax makes the parameter bivariant, so a definition with specific fields still fits `Singleton | Collection`.
type Derive<F extends Fields, R> = { fn(entry: EntryOf<F>): R }['fn'];
type DerivedFns<F extends Fields, D> = { [K in keyof D]: Derive<F, D[K]> };

/**
 * One entry, e.g. site settings. `preview` is the public path to show next to the editor
 * (e.g. '/'); leave it out to turn the live preview off.
 */
export type Singleton<F extends Fields = Fields, D = NoDerived> = {
  kind: 'singleton';
  label: string;
  preview?: string;
  /**
   * Edits autosave as a draft and go live with Publish, like collection entries. Off by default:
   * a singleton's Save publishes straight away.
   */
  drafts?: boolean;
  fields: F;
  derived?: DerivedFns<F, D>;
};

/**
 * Many entries. Each is keyed by a slug made from `titleField` when it is created (then locked),
 * and served on the site at `basePath/<slug>`. `preview: true` shows that page next to the editor.
 */
export type Collection<F extends Fields = Fields, D = NoDerived> = {
  kind: 'collection';
  label: string;
  titleField: keyof F & string;
  basePath: string;
  preview?: boolean;
  /**
   * The admin list's filters: field names (in this order) or `false` for none. Left out, every field that can be
   * filtered gets one: `select`, `boolean`, `date`, `datetime`, `number` and `reference`. Status is always there.
   */
  filters?: readonly (keyof F & string)[] | false;
  /**
   * The fields the admin list shows as columns, in this order (the first is the link to the entry; Slug and Status
   * follow it). Left out: the title and the first `date` field. Every column sorts.
   */
  columns?: readonly (keyof F & string)[];
  /**
   * Which columns an editor may show or hide from the list's Columns menu (besides Slug and Status): field names, or
   * `false` for no Columns menu. Left out, every field that can be a column. The first column always shows.
   */
  columnChoices?: readonly (keyof F & string)[] | false;
  fields: F;
  derived?: DerivedFns<F, D>;
};

// What the builders accept: plain functions, so each return type is inferred into D.
type DerivedInput<F extends Fields, D> = { derived?: { [K in keyof D]: (entry: EntryOf<F>) => D[K] } };

function checkDerived(label: string, fields: Fields, derived: object | undefined) {
  for (const k of Object.keys(derived ?? {})) {
    if (k in fields) throw new Error(`"${label}": derived value "${k}" has the same name as a field.`);
  }
}

// A showIf naming a field that isn't a sibling would silently never match, so fail when the config loads.
function checkShowIf(label: string, fields: Fields) {
  for (const [k, f] of Object.entries(fields)) {
    for (const dep of Object.keys(f.showIf ?? {})) {
      if (dep === k) throw new Error(`"${label}": field "${k}" cannot depend on itself in showIf.`);
      if (!(dep in fields)) throw new Error(`"${label}": showIf on "${k}" refers to "${dep}", which is not a field next to it.`);
    }
    if (f.type === 'group' || f.type === 'array') checkShowIf(`${label} › ${k}`, f.fields);
    else if (f.type === 'blocks') for (const [bk, b] of Object.entries(f.blocks)) checkShowIf(`${label} › ${k} › ${bk}`, b.fields);
  }
}

// `filters` and `columns` naming a field the list can't use (or that doesn't exist) would silently show nothing, so fail when the config loads.
function checkListConfig(label: string, fields: Fields, option: 'filters' | 'columns' | 'columnChoices', names: readonly string[] | false | undefined) {
  if (!names) return;
  const allowed = option === 'filters' ? FILTER_TYPES : COLUMN_TYPES;
  const verb = option === 'filters' ? 'filters' : 'shows';
  for (const [i, k] of names.entries()) {
    if (!Object.hasOwn(fields, k)) throw new Error(`"${label}": ${option} names "${k}", which is not a field.`);
    if (!allowed.has(fields[k].type)) {
      throw new Error(`"${label}": ${option} names "${k}", a ${fields[k].type} field; the list ${verb} only ${[...allowed].join(', ')}.`);
    }
    if (names.indexOf(k) !== i) throw new Error(`"${label}": ${option} lists "${k}" twice.`);
  }
}

export const singleton = <F extends Fields, D = NoDerived>(s: Omit<Singleton<F, D>, 'kind' | 'derived'> & DerivedInput<F, D>): Singleton<F, D> => {
  checkDerived(s.label, s.fields, s.derived);
  checkShowIf(s.label, s.fields);
  return { kind: 'singleton', ...s };
};
export const collection = <F extends Fields, D = NoDerived>(
  c: Omit<Collection<F, D>, 'kind' | 'titleField' | 'derived' | 'filters' | 'columns' | 'columnChoices'> & {
    titleField: NoInfer<keyof F & string>;
    filters?: readonly NoInfer<keyof F & string>[] | false;
    columns?: readonly NoInfer<keyof F & string>[];
    columnChoices?: readonly NoInfer<keyof F & string>[] | false;
  } & DerivedInput<F, D>,
): Collection<F, D> => {
  checkDerived(c.label, c.fields, c.derived);
  checkShowIf(c.label, c.fields);
  checkListConfig(c.label, c.fields, 'filters', c.filters);
  checkListConfig(c.label, c.fields, 'columns', c.columns);
  checkListConfig(c.label, c.fields, 'columnChoices', c.columnChoices);
  return { kind: 'collection', ...c };
};

export type CmsConfig = Record<string, Singleton | Collection>;

/** Identity helper so mnml.config.ts gets checked and keeps its exact types. */
export const config = <C extends CmsConfig>(c: C) => c;

export type SingletonKey<C extends CmsConfig> = { [K in keyof C]: C[K] extends { kind: 'singleton' } ? K : never }[keyof C] & string;
export type CollectionKey<C extends CmsConfig> = { [K in keyof C]: C[K] extends { kind: 'collection' } ? K : never }[keyof C] & string;
type DerivedValues<T> = T extends { derived?: infer M }
  ? { [K in keyof NonNullable<M>]: NonNullable<M>[K] extends (...args: never[]) => infer R ? R : never }
  : NoDerived;
/** What the readers return: the fields plus the derived values. */
export type EntryFor<C extends CmsConfig, K extends keyof C> = EntryOf<C[K]['fields']> & DerivedValues<C[K]>;

/**
 * Wraps a derived function with how the admin shows it: `after` is the field it appears under
 * (default: the end of the form), `label` its name (default: the key, spaced out).
 *
 *   derived: { readingTime: derive((p) => readingTime(p.content), { after: 'content' }) }
 */
export function derive<E, R>(fn: (entry: E) => R, o: { label?: string; after?: string } = {}): (entry: E) => R {
  return Object.assign((entry: E) => fn(entry), o);
}

/** Adds the derived values to an entry. The functions see the stored fields, not each other. */
export function withDerived<E extends object>(def: Singleton | Collection, entry: E): E {
  if (!def.derived) return entry;
  const out: Record<string, unknown> = { ...(entry as Record<string, unknown>) };
  for (const [k, fn] of Object.entries(def.derived as Record<string, (e: unknown) => unknown>)) out[k] = fn(entry);
  return out as E;
}

/** The definition without its functions, safe to pass to Client Components. */
/**
 * The definition without functions, for the admin form in the browser: no `derived`, and function defaults
 * replaced by their value now (so an item added later in the form starts with the value from when it opened).
 */
export function plainDef<T extends Singleton | Collection>(def: T): Omit<T, 'derived'> {
  const rest = Object.fromEntries(Object.entries(def).filter(([k]) => k !== 'derived')) as Omit<T, 'derived'>;
  return { ...rest, fields: resolveDefaults(def.fields) };
}

/** `fields` with each function `default` called, in groups, arrays and blocks too. */
function resolveDefaults<F extends Fields>(fields: F): F {
  const out: Record<string, Field> = {};
  for (const [k, f] of Object.entries(fields)) {
    let g: Field = typeof f.default === 'function' ? { ...f, default: (f.default as () => unknown)() } : f;
    if (g.type === 'group' || g.type === 'array') g = { ...g, fields: resolveDefaults(g.fields) };
    else if (g.type === 'blocks')
      g = { ...g, blocks: Object.fromEntries(Object.entries(g.blocks).map(([kind, b]) => [kind, { ...b, fields: resolveDefaults(b.fields) }])) };
    out[k] = g;
  }
  return out as F;
}

/**
 * The values a new entry, array item or block starts with: each field's `default` (a function is called now), or
 * its empty value. Only used when something is created; reads fill in missing fields with `withDefaults` instead.
 */
export function initialValues<F extends Fields>(fields: F): EntryOf<F> {
  const out: Record<string, unknown> = {};
  for (const [k, f] of Object.entries(fields)) {
    if (f.type === 'group') out[k] = initialValues(f.fields);
    else if (f.default !== undefined) out[k] = typeof f.default === 'function' ? (f.default as () => unknown)() : structuredClone(f.default);
    else out[k] = emptyValue(f);
  }
  return out as EntryOf<F>;
}

/** The public path to preview an entry on, or null if preview is off for it. */
export function previewPath(def: Singleton | Collection, slug?: string): string | null {
  if (def.kind === 'singleton') return def.preview ?? null;
  return def.preview && slug ? `${def.basePath}/${slug}` : null;
}

export const emptyDoc: JSONContent = { type: 'doc', content: [{ type: 'paragraph' }] };

const isEmptyValue = (v: unknown) => v == null || v === '' || (Array.isArray(v) && v.length === 0);

function matches(value: unknown, c: Condition): boolean {
  const v = value ?? null;
  if (Array.isArray(c)) return c.includes(v as Scalar);
  if (c !== null && typeof c === 'object') {
    if ('not' in c) return !matches(value, c.not);
    const r = c as { gt?: number; gte?: number; lt?: number; lte?: number; empty?: boolean };
    if (r.empty !== undefined && isEmptyValue(value) !== r.empty) return false;
    const n = typeof value === 'number' ? value : undefined;
    return (
      (r.gt === undefined || (n !== undefined && n > r.gt)) &&
      (r.gte === undefined || (n !== undefined && n >= r.gte)) &&
      (r.lt === undefined || (n !== undefined && n < r.lt)) &&
      (r.lte === undefined || (n !== undefined && n <= r.lte))
    );
  }
  return v === c;
}

/** Whether `f` is shown, given the values of the fields next to it. */
export function isVisible(f: Field, siblings: unknown): boolean {
  if (!f.showIf) return true;
  const src = (siblings && typeof siblings === 'object' ? siblings : {}) as Record<string, unknown>;
  return Object.entries(f.showIf).every(([k, c]) => matches(src[k], c));
}

export function emptyValue(f: Field): unknown {
  switch (f.type) {
    case 'text':
    case 'textarea':
      return '';
    case 'date':
    case 'datetime':
    case 'url':
    case 'image':
    case 'number':
    case 'select':
    case 'reference':
      return null;
    case 'boolean':
      return false;
    case 'richtext':
      return emptyDoc;
    case 'tags':
    case 'references':
    case 'array':
    case 'blocks':
      return [];
    case 'group':
      return withDefaults(f.fields, {});
  }
}

/** Stored images used to be a bare URL string; read those as `{ url, alt: '' }`. */
const toImage = (v: unknown) => (typeof v === 'string' ? { url: v, alt: '' } : v);

const isBlockOf = (f: BlocksField, v: unknown): v is { kind: string } =>
  !!v && typeof v === 'object' && typeof (v as { kind?: unknown }).kind === 'string' && Object.hasOwn(f.blocks, (v as { kind: string }).kind);

// Fill in fields missing from stored data (e.g. a field added after the entry was saved).
export function withDefaults<F extends Fields>(fields: F, data: unknown): EntryOf<F> {
  const src = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [k, f] of Object.entries(fields)) {
    const v = src[k];
    if (v === undefined) out[k] = emptyValue(f);
    else if (f.type === 'array' && Array.isArray(v)) out[k] = v.map((item) => withDefaults(f.fields, item));
    // A block whose kind is no longer in the config is dropped.
    else if (f.type === 'blocks' && Array.isArray(v))
      out[k] = v.flatMap((item) => (isBlockOf(f, item) ? [{ kind: item.kind, ...withDefaults(f.blocks[item.kind].fields, item) }] : []));
    else if (f.type === 'group') out[k] = withDefaults(f.fields, v);
    else if (f.type === 'image') out[k] = toImage(v);
    else out[k] = v;
  }
  return out as EntryOf<F>;
}

const blankToNull = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? null : v);

const isSafeUrl = (v: string) => {
  try {
    return ['http:', 'https:', 'mailto:'].includes(new URL(v).protocol);
  } catch {
    return false;
  }
};

function fieldSchema(f: Field): z.ZodType {
  switch (f.type) {
    case 'text':
    case 'textarea':
      return f.required ? z.string().trim().min(1, 'Required') : z.string().trim();
    case 'date': {
      const s = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');
      return z.preprocess(blankToNull, f.required ? s : s.nullable());
    }
    case 'datetime': {
      const s = z
        .string()
        .refine((v) => normalizeDatetime(v) !== null, 'Use a date and time like 2026-11-18T14:30:00Z')
        .transform((v) => normalizeDatetime(v) as string);
      return z.preprocess(blankToNull, f.required ? s : s.nullable());
    }
    case 'url': {
      const s = z.string().trim().refine(isSafeUrl, 'Enter a full URL (https://… or mailto:…)');
      return z.preprocess(blankToNull, f.required ? s : s.nullable());
    }
    case 'image': {
      const focal = z
        .number()
        .min(0, 'Use a value from 0 to 1')
        .max(1, 'Use a value from 0 to 1')
        .transform((n) => Math.round(n * 1000) / 1000)
        .optional();
      const s = z
        .strictObject({
          url: z.string().refine((v) => v.startsWith('/') || v.startsWith('https://'), 'Invalid image'),
          alt: z.string().trim().max(300, 'Keep it under 300 characters'),
          focalX: focal,
          focalY: focal,
        })
        .refine((v) => (v.focalX === undefined) === (v.focalY === undefined), { message: 'A focal point needs both coordinates', path: ['focalX'] });
      return z.preprocess((v) => toImage(blankToNull(v)), f.required ? s : s.nullable());
    }
    case 'boolean':
      return z.boolean();
    case 'number': {
      let n = z.number();
      if (f.min !== undefined) n = n.min(f.min);
      if (f.max !== undefined) n = n.max(f.max);
      return z.preprocess(blankToNull, f.required ? n : n.nullable());
    }
    case 'select': {
      const s = z.enum(f.options as unknown as [string, ...string[]]);
      return z.preprocess(blankToNull, f.required ? s : s.nullable());
    }
    case 'reference': {
      const s = z.string().trim().max(100);
      return z.preprocess(blankToNull, f.required ? s : s.nullable());
    }
    case 'richtext':
      return z.looseObject({ type: z.literal('doc') });
    case 'tags': {
      const s = z.array(z.string().trim().min(1));
      return f.required ? s.min(1, 'Add at least one') : s;
    }
    case 'references': {
      // Trimmed, without blanks or repeats; then counted.
      return z
        .array(z.string().trim().max(100))
        .transform((v) => [...new Set(v.filter(Boolean))])
        .superRefine(countCheck(f, 'Pick', ['entry', 'entries']));
    }
    case 'array':
      return z.array(objectSchema(f.fields)).superRefine(countCheck(f, 'Add', ['item', 'items']));
    case 'group':
      return objectSchema(f.fields);
    case 'blocks': {
      const options = Object.entries(f.blocks).map(([kind, b]) => objectOf(b.fields, { kind: z.literal(kind) }));
      const item = z.discriminatedUnion('kind', options as unknown as [(typeof options)[number], ...(typeof options)[number][]]);
      return z.array(item).superRefine(countCheck(f, 'Add', ['item', 'items']));
    }
  }
}

/** Checks a list's length against `min` / `max` (and `required`, which means at least one), on the field itself. */
function countCheck(f: Base & Limits, verb: string, [one, many]: [string, string]) {
  const min = Math.max(f.min ?? 0, f.required ? 1 : 0);
  const max = f.max;
  const count = (n: number) => `${n} ${n === 1 ? one : many}`;
  return (v: unknown[], ctx: z.RefinementCtx) => {
    if (v.length < min) ctx.addIssue({ code: 'custom', message: `${verb} at least ${count(min)}` });
    if (max !== undefined && v.length > max) ctx.addIssue({ code: 'custom', message: `${verb} at most ${count(max)}` });
  };
}

/** The collections that reference fields (including inside groups and arrays) point at. */
export function referenceTargets(fields: Fields): string[] {
  const out = new Set<string>();
  for (const f of Object.values(fields)) {
    if (f.type === 'reference' || f.type === 'references') out.add(f.collection);
    else if (f.type === 'group' || f.type === 'array') for (const t of referenceTargets(f.fields)) out.add(t);
    else if (f.type === 'blocks') for (const b of Object.values(f.blocks)) for (const t of referenceTargets(b.fields)) out.add(t);
  }
  return [...out];
}

/**
 * Fields with a `showIf` are validated against their siblings: checked only while shown. A hidden one
 * keeps its stored value, unless that value is not valid for the field, which resets it.
 */
function objectOf(fields: Fields, extra: Record<string, z.core.$ZodType> = {}) {
  const conditional = Object.entries(fields).filter(([, f]) => f.showIf);
  const shape: Record<string, z.core.$ZodType> = { ...extra };
  for (const [k, f] of Object.entries(fields)) shape[k] = f.showIf ? z.unknown() : fieldSchema(f);
  const base = z.strictObject(shape);
  if (conditional.length === 0) return base;
  return base
    .superRefine((data, ctx) => {
      for (const [k, f] of conditional) {
        if (!isVisible(f, data)) continue;
        const r = fieldSchema(f).safeParse((data as Record<string, unknown>)[k]);
        if (!r.success) for (const issue of r.error.issues) ctx.addIssue({ code: 'custom', message: issue.message, path: [k, ...issue.path] });
      }
    })
    .transform((data) => {
      const out = data as Record<string, unknown>;
      for (const [k, f] of conditional) {
        const r = fieldSchema(f).safeParse(out[k]);
        out[k] = r.success ? r.data : emptyValue(f);
      }
      return out;
    });
}

export function objectSchema(fields: Fields) {
  return objectOf(fields);
}

/** The label a select shows for `value` (the value itself if it has none); null for no value. For showing it on the site. */
export function selectLabel(field: SelectField, value: string | null | undefined): string | null {
  if (value === null || value === undefined || value === '') return null;
  return field.optionLabels?.[value] ?? value;
}

export const slugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Lowercase letters, numbers and dashes only')
  .max(100)
  .refine((s) => s !== 'new' && s !== 'singleton', 'Reserved slug');

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
