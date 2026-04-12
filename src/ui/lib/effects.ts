/**
 * effects.ts — Subliminal Relay
 *
 * Translates raw Figma effect data into CSS / React Emotion style objects.
 * Runs in the UI layer — not in the Figma sandbox.
 *
 * Translation rules:
 *   DROP_SHADOW  → box-shadow (+ filter: drop-shadow() as secondary output)
 *   INNER_SHADOW → box-shadow with "inset" keyword
 *   LAYER_BLUR   → filter: blur()
 *   BACKGROUND_BLUR → backdrop-filter: blur()
 *
 * Limitations:
 *   - Blend modes on shadow effects cannot be expressed in CSS box-shadow.
 *     The raw blend mode is preserved in $effects for downstream tooling.
 *   - CSS drop-shadow() filter does not support spread or inset — only
 *     DROP_SHADOW (not INNER_SHADOW) is emitted as a filter alternative.
 *   - Multiple effects of the same CSS property type are comma-separated
 *     (valid for box-shadow; space-separated for filter/backdrop-filter).
 */

import {
  EffectStyleFile,
  EffectStyleToken,
  EffectStyleTokenCollection,
  EffectTokenValue,
  RawBlurEffect,
  RawDropShadowEffect,
  RawEffect,
  RawInnerShadowEffect,
  RawRGBA,
} from '../../types';

// ─── Color helpers ────────────────────────────────────────────────────────────

/**
 * Converts Figma 0–1 float RGBA channels to a CSS rgba() string.
 * Alpha is rounded to 2 decimal places to avoid floating-point noise
 * (e.g. Figma may store 0.10000000149011612 for 10% opacity).
 */
function rgbaToCSS(c: RawRGBA): string {
  const r = Math.round(c.r * 255);
  const g = Math.round(c.g * 255);
  const b = Math.round(c.b * 255);
  const a = Math.round(c.a * 100) / 100;
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

// ─── Effect translators ───────────────────────────────────────────────────────

/**
 * Translates a DROP_SHADOW or INNER_SHADOW to a CSS box-shadow value string.
 * INNER_SHADOW gets the "inset" keyword prepended.
 */
function shadowToBoxShadow(e: RawDropShadowEffect | RawInnerShadowEffect): string {
  const inset = e.type === 'INNER_SHADOW' ? 'inset ' : '';
  return `${inset}${e.offset.x}px ${e.offset.y}px ${e.radius}px ${e.spread}px ${rgbaToCSS(e.color)}`;
}

/**
 * Translates a DROP_SHADOW to a CSS drop-shadow() filter function string.
 * Note: drop-shadow() does NOT support spread radius or inset — this is
 * an approximation useful for non-rectangular elements (e.g. SVGs, PNGs).
 * Only emitted as an alternative when no INNER_SHADOW effects are present.
 */
function dropShadowToFilter(e: RawDropShadowEffect): string {
  return `drop-shadow(${e.offset.x}px ${e.offset.y}px ${e.radius}px ${rgbaToCSS(e.color)})`;
}

/**
 * Translates a LAYER_BLUR or BACKGROUND_BLUR into its CSS property/value pair.
 */
function blurToCSS(e: RawBlurEffect): { property: 'filter' | 'backdropFilter'; value: string } {
  if (e.type === 'BACKGROUND_BLUR') {
    return { property: 'backdropFilter', value: `blur(${e.radius}px)` };
  }
  return { property: 'filter', value: `blur(${e.radius}px)` };
}

// ─── Main translation ─────────────────────────────────────────────────────────

/**
 * Translates an array of raw Figma effects into a CSS/Emotion EffectTokenValue.
 * All visible effects on the style are combined into the appropriate CSS properties.
 */
export function translateEffects(rawEffects: RawEffect[]): EffectTokenValue {
  const shadowParts: string[] = [];
  const filterParts: string[] = [];
  const backdropParts: string[] = [];
  let hasInnerShadow = false;

  for (const e of rawEffects) {
    if (e.type === 'DROP_SHADOW' || e.type === 'INNER_SHADOW') {
      shadowParts.push(shadowToBoxShadow(e));
      if (e.type === 'INNER_SHADOW') hasInnerShadow = true;
    } else if (e.type === 'LAYER_BLUR') {
      const { value } = blurToCSS(e);
      filterParts.push(value);
    } else if (e.type === 'BACKGROUND_BLUR') {
      const { value } = blurToCSS(e);
      backdropParts.push(value);
    }
  }

  // Add filter: drop-shadow() as an alternative only when there are drop
  // shadows and no inner shadows (inner shadows can't be expressed as filters)
  if (!hasInnerShadow) {
    for (const e of rawEffects) {
      if (e.type === 'DROP_SHADOW') {
        filterParts.push(dropShadowToFilter(e));
      }
    }
  }

  const css: Record<string, string> = {};
  const cssRawParts: string[] = [];

  if (shadowParts.length > 0) {
    css['boxShadow'] = shadowParts.join(', ');
    cssRawParts.push(`box-shadow: ${css['boxShadow']};`);
  }
  if (filterParts.length > 0) {
    css['filter'] = filterParts.join(' ');
    cssRawParts.push(`filter: ${css['filter']};`);
  }
  if (backdropParts.length > 0) {
    css['backdropFilter'] = backdropParts.join(' ');
    cssRawParts.push(`backdrop-filter: ${css['backdropFilter']};`);
    // Webkit prefix for Safari
    css['WebkitBackdropFilter'] = css['backdropFilter'];
    cssRawParts.push(`-webkit-backdrop-filter: ${css['backdropFilter']};`);
  }

  return {
    css,
    cssRaw: cssRawParts.join('\n'),
    // Emotion uses the same camelCase JS style object shape
    emotion: { ...css },
  };
}

// ─── Tree resolution ──────────────────────────────────────────────────────────

/**
 * Walks the EffectStyleTokenCollection tree, fills in the $value field
 * on each leaf EffectStyleToken by running translateEffects() on its $effects.
 */
export function resolveEffectTokens(
  collection: EffectStyleTokenCollection,
): EffectStyleTokenCollection {
  const out: EffectStyleTokenCollection = {};
  for (const [key, node] of Object.entries(collection)) {
    if ('$type' in node && node.$type === 'effect') {
      const leaf = node as EffectStyleToken;
      out[key] = {
        ...leaf,
        $value: translateEffects(leaf.$effects),
      };
    } else {
      out[key] = resolveEffectTokens(node as EffectStyleTokenCollection);
    }
  }
  return out;
}

/**
 * Serializes an EffectStyleFile to a formatted JSON string, with all
 * $value fields populated from the raw $effects data.
 */
export function buildEffectStylesJSON(file: EffectStyleFile): string {
  const resolved = resolveEffectTokens(file.tokens);
  return JSON.stringify(resolved, null, 2);
}
