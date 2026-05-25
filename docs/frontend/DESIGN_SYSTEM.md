# Frontend — Design System & Semantic Components

> Proposal. Analysis + architecture only; no app code changed.
>
> Last updated: 2026-05-25 · Status: proposal (nothing implemented)
>
> ✅ **DECISION (2026-05-25): Shopify Restyle** — chosen over NativeWind specifically to
> avoid re-entering the babel/Metro build fragility that bit this project. Sections that
> compare engines are kept for context; the implementation path is Restyle.

---

## Table of contents

1. [TL;DR + recommendation](#1-tldr--recommendation)
2. [Why a design system here (current pain)](#2-why-a-design-system-here-current-pain)
3. [Token layer](#3-token-layer)
4. [Semantic component vocabulary](#4-semantic-component-vocabulary)
5. [Engine comparison](#5-engine-comparison)
6. [Theming & dark mode](#6-theming--dark-mode)
7. [Folder structure](#7-folder-structure)
8. [Migration path](#8-migration-path)
9. [Setup steps](#9-setup-steps)
10. [Effort, risks & anti-patterns](#10-effort-risks--anti-patterns)

---

## 1. TL;DR + recommendation

**Recommended engine: Shopify Restyle** (confidence 72 — defensible, real gap exists).

The owner's global default is NativeWind (`className` over inline style, §8 of global CLAUDE.md). That preference is real and should be honored in greenfield work. However, this project carries a documented **build fragility history**: a pnpm symlink layout that broke Metro, and a `babel-preset-expo` major-version mismatch that caused a Hermes redbox. NativeWind v4 requires adding a babel plugin (`nativewind/babel`), changing the `jsxImportSource` in `babel-preset-expo`, adding a Metro wrapper (`withNativeWind`), and introducing a `global.css` — it re-enters exactly that fragile area.

Restyle adds **zero babel config, zero native code, zero Metro config**. It is pure TypeScript: install one package, define a `createTheme(...)` object, wrap the app in `<ThemeProvider>`. It delivers the same design-system goals (semantic colors, spacing scale, text variants, component variants, dark mode) with a typed API that is arguably richer in type-safety than NativeWind's string-based class system.

**If you accept the build risk and want NativeWind's `className` ergonomics globally**: go NativeWind — the setup steps in §9 include the exact files and version pins. Pin carefully and verify Metro on first boot.

**If you want zero build risk**: Restyle is the lower-risk path to the same end state.

A **zero-dep tokens module** (`src/design-system/tokens.ts`) is also listed as a valid starting point — it solves the magic-number problem with no new dependencies, and acts as a migration ratchet whether you later adopt NativeWind or Restyle.

---

## 2. Why a design system here (current pain)

The current codebase has no shared theme or token layer. Every file hardcodes raw literals:

| Pain | Location (file:line) | Value |
|---|---|---|
| Brand blue hardcoded | `RecipeDetailScreen.tsx:89` | `'#007aff'` |
| Identical grey used for placeholder bg in two files | `RecipeImage.tsx:17,24` | `'#f0f0f0'` |
| Identical grey used for search field bg | `RecipeListModal.tsx:128` | `'#f0f0f0'` |
| Muted text — three spellings | `RecipeListModal.tsx:69,141` `RecipeDetailScreen.tsx:104` `IngredientList.tsx:29` | `'#999'`, `'#666'`, `'#444'` |
| Card border | `RecipeListModal.tsx:147` | `'#eee'` |
| Badge border | `RecipeBadge.tsx:20` | `'#e5e5e5'` — different from `'#eee'` above |
| Top padding magic number | `RecipeListModal.tsx:104`, `RecipeDetailScreen.tsx:81` | `60` — duplicated, not a safe-area calculation |
| Inconsistent type scale | `IngredientList.tsx:27` → `13pt` header vs `RecipeDetailScreen.tsx:98` → `14pt` prep label | The "Ingredients:" header is *smaller* than the "Prep:" label it lives below |
| Font sizes with no named scale | `RecipeListModal.tsx:119,128,141` | `24`, `15`, `15` |
| Font sizes scattered | `RecipeDetailScreen.tsx:89,99,108` | `17`, `16`, `12` |
| `RecipeBadge` dead code | `RecipeBadge.tsx:1` | Imported nowhere; has its own inline border color that deviates from `'#eee'` |
| No dark mode | All files | Hard white backgrounds throughout |

**Consequence:** changing the brand colour, adjusting the type scale, or adding dark mode requires hunting through every `StyleSheet` in the codebase. There is no single source of truth.

---

## 3. Token layer

The token schema below is intentionally **engine-agnostic** — shown twice: as a NativeWind `tailwind.config.js` theme extension and as a plain typed object (usable with Restyle or standalone).

### 3a. Semantic colour + scale schema

```
bg             — page/screen background
surface        — card, sheet, modal surface
surfaceAlt     — muted/alternate surface (search fields, placeholders)
border         — dividers, card outlines
textPrimary    — high-contrast body text
textSecondary  — secondary labels, metadata
textMuted      — hints, placeholders, empty states
accent         — brand interactive colour (links, buttons, tinted icons)
danger         — error text, destructive states
placeholder    — image / skeleton loading background
```

### 3b. As a NativeWind `tailwind.config.js` theme extension

```js
// tailwind.config.js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.tsx', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        bg:            { DEFAULT: '#ffffff', dark: '#0f0f0f' },
        surface:       { DEFAULT: '#ffffff', dark: '#1c1c1e' },
        surfaceAlt:    { DEFAULT: '#f0f0f0', dark: '#2c2c2e' },
        border:        { DEFAULT: '#eeeeee', dark: '#38383a' },
        textPrimary:   { DEFAULT: '#111111', dark: '#f2f2f7' },
        textSecondary: { DEFAULT: '#666666', dark: '#aeaeb2' },
        textMuted:     { DEFAULT: '#999999', dark: '#636366' },
        accent:        { DEFAULT: '#007aff', dark: '#0a84ff' },
        danger:        { DEFAULT: '#cc0000', dark: '#ff453a' },
        placeholder:   { DEFAULT: '#f0f0f0', dark: '#2c2c2e' },
      },
      spacing: {
        // 4-pt base, named steps
        '1': 4,  '2': 8,  '3': 12, '4': 16,
        '5': 20, '6': 24, '7': 32, '8': 40,
      },
      borderRadius: {
        sm: 8, md: 12, lg: 20, pill: 9999,
      },
      fontSize: {
        display:  [26, { lineHeight: '32px', fontWeight: '700' }],
        title:    [22, { lineHeight: '28px', fontWeight: '700' }],
        heading:  [17, { lineHeight: '24px', fontWeight: '600' }],
        body:     [15, { lineHeight: '22px', fontWeight: '400' }],
        caption:  [13, { lineHeight: '18px', fontWeight: '400' }],
        label:    [12, { lineHeight: '16px', fontWeight: '600' }],
      },
    },
  },
  plugins: [],
};
```

### 3c. As a plain typed Restyle/zero-dep theme object

```ts
// src/design-system/tokens.ts
export const palette = {
  white:      '#ffffff',
  black:      '#111111',
  grey50:     '#f0f0f0',
  grey100:    '#eeeeee',
  grey300:    '#cccccc',
  grey500:    '#999999',
  grey600:    '#666666',
  blue400:    '#007aff',
  blue500:    '#0a84ff',
  red500:     '#cc0000',
  red600:     '#ff453a',
  // dark palette
  dark0:      '#0f0f0f',
  dark1:      '#1c1c1e',
  dark2:      '#2c2c2e',
  dark3:      '#38383a',
  darkGrey3:  '#636366',
  darkGrey4:  '#aeaeb2',
  darkWhite:  '#f2f2f7',
} as const;

export const theme = {
  colors: {
    bg:            palette.white,
    surface:       palette.white,
    surfaceAlt:    palette.grey50,
    border:        palette.grey100,
    textPrimary:   palette.black,
    textSecondary: palette.grey600,
    textMuted:     palette.grey500,
    accent:        palette.blue400,
    danger:        palette.red500,
    placeholder:   palette.grey50,
  },
  spacing: {
    '1': 4, '2': 8, '3': 12, '4': 16,
    '5': 20, '6': 24, '7': 32, '8': 40,
  } as const,
  radii: { sm: 8, md: 12, lg: 20, pill: 9999 } as const,
  textVariants: {
    display:  { fontSize: 26, lineHeight: 32, fontWeight: '700' as const },
    title:    { fontSize: 22, lineHeight: 28, fontWeight: '700' as const },
    heading:  { fontSize: 17, lineHeight: 24, fontWeight: '600' as const },
    body:     { fontSize: 15, lineHeight: 22, fontWeight: '400' as const },
    caption:  { fontSize: 13, lineHeight: 18, fontWeight: '400' as const },
    label:    { fontSize: 12, lineHeight: 16, fontWeight: '600' as const },
  },
  shadows: {
    card: {
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05, shadowRadius: 3, elevation: 1,
    },
  },
} as const;

export type Theme = typeof theme;

export const darkTheme: Theme = {
  ...theme,
  colors: {
    bg:            palette.dark0,
    surface:       palette.dark1,
    surfaceAlt:    palette.dark2,
    border:        palette.dark3,
    textPrimary:   palette.darkWhite,
    textSecondary: palette.darkGrey4,
    textMuted:     palette.darkGrey3,
    accent:        palette.blue500,
    danger:        palette.red600,
    placeholder:   palette.dark2,
  },
};
```

---

## 4. Semantic component vocabulary

### Component map

| Component | Replaces (current code) | Key props / variants |
|---|---|---|
| **Screen** | `<View style={styles.container}>` with `paddingTop:60` | `edges`, wraps `SafeAreaView`; eliminates hardcoded `60` |
| **Box** / **VStack** / **HStack** | ad-hoc `<View>` with layout styles | spacing, padding, background from tokens |
| **Spacer** | `marginBottom: 10` scattered inline | `size` from spacing scale |
| **Heading** | `fontSize:22/24/26, fontWeight:'700'` | `variant`: display, title, heading |
| **Body** | `fontSize:13/14/15` | `variant`: body, caption, label; `color`: textPrimary/Secondary/Muted |
| **Card** | `styles.card` in RecipeListModal | `variant`: elevated (shadow), outlined (border); no internal layout |
| **Tag/Badge** | future `RecipeBadge` usage | `label`, `color` |
| **Button** | Back button in RecipeDetailScreen | `variant`: primary, ghost, icon; `onPress`, `accessibilityLabel` |
| **SearchField** | `<TextInput style={styles.search}>` | `value`, `onChangeText`, uses `surfaceAlt` bg and `textMuted` placeholder |
| **RecipeCard** | `<TouchableOpacity style={styles.card}>` + inline body | `recipe: Recipe`, `onPress` |
| **IngredientRow** | `<Text style={styles.line}>` in IngredientList | `ingredient: Ingredient`; name left, quantity right |
| **RecipeImage** | `RecipeImage.tsx` | `uri`, `height`; initials placeholder (§5.3 of ARCHITECTURE doc) |
| **EmptyState** | inline `<Text style={styles.empty}>` | `message`, optional `icon` |
| **Skeleton** | bare `<ActivityIndicator>` | `variant`: card, detail; Animated pulse, no deps (§5.2 of ARCHITECTURE doc) |

### Before/after snippet — recipe card

**Before** (RecipeListModal.tsx:80–94, condensed):

```tsx
<TouchableOpacity
  key={recipe.id}
  style={styles.card}          // marginH:16, borderRadius:12, border:'#eee', shadow magic
  activeOpacity={0.7}
  onPress={() => setSelectedId(recipe.id)}
>
  <RecipeImage uri={recipe.image} height={160} />
  <View style={styles.cardBody}>             // padding:14
    <Text style={styles.title}>{recipe.title}</Text>   // fontSize:17, weight:600
    <Text style={styles.prepTime}>Prep: {recipe.prep_time} min</Text>  // fontSize:13, #666
    <IngredientList ingredients={recipe.ingredients} />
  </View>
</TouchableOpacity>
```

**After** (using the design system):

```tsx
// With Restyle primitives
<RecipeCard recipe={recipe} onPress={() => setSelectedId(recipe.id)} />

// RecipeCard internals (src/design-system/components/RecipeCard.tsx)
export function RecipeCard({ recipe, onPress }: RecipeCardProps) {
  return (
    <Card variant="elevated" marginHorizontal="4" marginVertical="2" onPress={onPress}>
      <RecipeImage uri={recipe.image} height={160} />
      <Box padding="3">
        <Heading variant="heading">{recipe.title}</Heading>
        <Body variant="caption" color="textSecondary" marginTop="1">
          Prep: {recipe.prep_time} min
        </Body>
        <IngredientList ingredients={recipe.ingredients} />
      </Box>
    </Card>
  );
}
```

### Before/after snippet — Ingredients header type inconsistency

**Before** (IngredientList.tsx:27 vs RecipeDetailScreen.tsx:119):

```ts
// IngredientList.tsx:27 — "Ingredients:" header
header: { fontSize: 13, fontWeight: '600' }   // 13pt — SMALLER than sibling below

// RecipeDetailScreen.tsx:119 — "Prep:" label above it
prepTime: { fontSize: 14, color: '#666' }     // 14pt — incoherent scale
```

**After** (both resolved by the named text scale):

```tsx
<Heading variant="heading">Ingredients</Heading>   {/* 17pt/600 — visually dominant */}
<Body variant="caption" color="textSecondary">Prep: {recipe.prep_time} min</Body>  {/* 13pt */}
```

---

## 5. Engine comparison

| Dimension | NativeWind v4 | Shopify Restyle | Tamagui | Zero-dep tokens |
|---|---|---|---|---|
| **Type safety** | Strings (`className`); no TS for individual tokens | Full TS: tokens, props, variants all typed | Full TS + compiler | Manual — as tight as you write it |
| **Build config risk** | **High** — babel plugin + Metro wrapper + `jsxImportSource`; re-enters this project's known fragile area | **None** — pure JS/TS, no babel, no Metro changes | High — own compiler | **None** |
| **Dark mode** | `dark:` class prefix; `colorScheme.set()` | Swap `<ThemeProvider theme={darkTheme}>` | Built-in theme switching | Manual context |
| **Variants** | Conditional class strings (manual) | `createVariant` — typed, co-located with theme | Full variant system | Manual |
| **Perf** | Build-time class extraction; optimal at runtime | StyleSheet.create under the hood; good | Compiler-optimized; best in class | StyleSheet.create; same as hand-rolling |
| **Learning curve** | Low for web devs; friction with RN-specific props | Low for TS devs; one mental model (`Box` props) | High; full framework buy-in | Zero |
| **Fit at this app size (4 screens)** | Good if env is stable | **Best fit** — right-sized for 4 screens | Over-engineering | Fine as a start; won't scale past ~10 files |
| **Owner's global default** | **Yes (§8 CLAUDE.md)** | No, but aligns with intent | No | No |

**Verdict:** Restyle wins on risk-adjusted fit at this size. NativeWind wins if the global `className` convention matters more than build stability. Both deliver the same end state; only the authoring syntax differs. Tamagui and Gluestack are flagged here: correct engineering choices at scale, but they bring a full framework buy-in (compiler, provider, codegen, CLI) that is over-engineering for a 4-screen app.

---

## 6. Theming & dark mode

**With Restyle:** define `theme` and `darkTheme` in `tokens.ts` (§3c above). Wrap `App.tsx` in `<ThemeProvider>`. Toggle via `useColorScheme()` from React Native — no additional deps.

```tsx
// App.tsx
import { useColorScheme } from 'react-native';
import { ThemeProvider } from '@shopify/restyle';
import { theme, darkTheme } from './src/design-system/tokens';

export default function App() {
  const scheme = useColorScheme();
  return (
    <ThemeProvider theme={scheme === 'dark' ? darkTheme : theme}>
      <Screen>
        <RecipeListModal />
      </Screen>
    </ThemeProvider>
  );
}
```

**With NativeWind:** set `userInterfaceStyle: "automatic"` in `app.json`; use `dark:` prefix on every class that changes. The `colorScheme.set()` API enables manual override.

Both approaches require no native code changes and work with Expo Go / Expo managed workflow.

---

## 7. Folder structure

Feature-slice aligned (see ARCHITECTURE_AND_IMPROVEMENTS §5.5). The design system is a shared layer imported by features, never the reverse.

```
frontend/
  src/
    design-system/
      tokens.ts               ← palette + semantic colors + spacing + text variants + shadows
      theme.ts                ← createTheme() export (Restyle) or re-export of tokens (NativeWind)
      primitives/
        Box.tsx               ← createBox<Theme>()
        Text.tsx              ← createText<Theme>()
        Screen.tsx            ← SafeAreaView wrapper, eliminates paddingTop:60
        Card.tsx              ← elevated / outlined variants
        Button.tsx            ← primary / ghost / icon variants
        SearchField.tsx
        Spacer.tsx
      components/
        RecipeCard.tsx         ← domain: uses primitives + RecipeImage
        IngredientRow.tsx      ← domain: name left / quantity right
        RecipeImage.tsx        ← image + initials placeholder
        EmptyState.tsx
        Skeleton.tsx           ← Animated pulse; card + detail variants
      index.ts                 ← barrel: export everything consumers need

    features/
      recipes/
        api/          ← fetchRecipes, fetchRecipe (+ zod schemas per §5.4)
        components/   ← RecipeListModal, RecipeDetailScreen (consume design-system)
        screens/      ← if/when expo-router is adopted
        types/        ← Recipe, Ingredient (source of truth once zod lands)
```

Rule: `features/` may import from `design-system/`; `design-system/` imports nothing from `features/`.

---

## 8. Migration path

Incremental — no big-bang rewrite. Each step is independently shippable.

### Step 1 — Tokens only (effort S, zero risk)

Create `src/design-system/tokens.ts` with the schema from §3c. Do not change any component. In `RecipeListModal`, `RecipeDetailScreen`, `RecipeImage`, and `IngredientList`, replace hardcoded literals with token imports:

```ts
import { theme as t } from '../design-system/tokens';
// before: color: '#999'
// after:  color: t.colors.textMuted
```

This is a pure find-replace. Visual output is identical. It installs the ratchet: no new literal can be added without a reviewer asking "why not a token?".

### Step 2 — Choose engine, add primitives (effort S–M)

Install Restyle (or NativeWind — follow §9). Create `Box`, `Text`, `Screen`, `Card`. Replace `App.tsx`'s `SafeAreaView` with `<Screen>` and `<ThemeProvider>`. Run `tsc --noEmit`. Boot Metro, verify the list screen is pixel-identical.

### Step 3 — Refactor detail screen (effort S, aligns with ARCHITECTURE §5.2)

The detail screen is the stated redesign target. Replace its ad-hoc `StyleSheet` with semantic components implementing the §5.2 spec (hero image, overlaid back button, body card overlap, named type scale). This screen becomes the reference implementation.

```
Before: RecipeDetailScreen ~120 lines, 10 StyleSheet entries, 6 raw hex values
After:  ~60 lines, 0 inline StyleSheet, 0 hex literals
```

### Step 4 — Ratchet remaining screens (effort M)

Apply the same pattern to `RecipeListModal` and `RecipeImage`. Extract `RecipeCard`, `IngredientRow`, `EmptyState`. Retire `RecipeBadge` (dead code) or integrate it as `RecipeImage` small variant.

### Step 5 — Skeleton + dark mode (effort S each)

Add `Skeleton` component (Animated pulse, no deps — per §5.2). Wire `useColorScheme` to `ThemeProvider`. Verify both modes on simulator.

**Invariant at every step:** `tsc --noEmit` passes; Metro boots without error; visual output on iOS sim is pixel-identical to the step before (or intentionally improved per the redesign spec).

---

## 9. Setup steps

### Option A — Shopify Restyle (recommended, zero build risk)

```bash
# From frontend/
npm install @shopify/restyle
# No babel changes. No metro changes. No tailwind config.
```

Then:

1. Create `src/design-system/tokens.ts` with `createTheme(...)` (§3c).
2. Export `type Theme = typeof theme`.
3. In `App.tsx`: `import { ThemeProvider } from '@shopify/restyle'` + wrap root.
4. Create primitives: `const Box = createBox<Theme>()`, `const Text = createText<Theme>()`.
5. Run `npx tsc --noEmit` — should be clean.
6. Run `npx expo start --ios` — Metro should resolve without changes.

Current SDK 54 / RN 0.81 compatibility: Restyle v2.4.x (the latest) has no native deps and works with any RN version. No pinning concerns.

### Option B — NativeWind v4 (owner's global default — follow with care given build history)

**Install** (use npm, not pnpm, to avoid the symlink issue documented in ARCHITECTURE §2):

```bash
cd frontend
npm install nativewind@^4.0.0
npm install --save-dev tailwindcss@^3.4.0
npx tailwindcss init
```

**Pin `babel-preset-expo` explicitly** (this is the crash that cost the most time — do not skip):

```bash
npm install --save-dev babel-preset-expo@~54.0.10
```

Verify `package.json` shows `"babel-preset-expo": "~54.0.10"` in `devDependencies`.

**`babel.config.js`** (replace the existing content):

```js
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
  };
};
```

**`tailwind.config.js`** (replace generated stub with the token schema from §3b):

```js
const { theme: tokenTheme } = require('./src/design-system/tokens-tw');
// ... paste §3b content, updating content paths
```

**`metro.config.js`** (create this file — currently absent):

```js
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);
module.exports = withNativeWind(config, { input: './global.css' });
```

**`global.css`** (create at `frontend/global.css`):

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

Import it at the top of `App.tsx`: `import './global.css';`

**Verification gate** — do this before writing any `className`:

```bash
npx tsc --noEmit                       # must be clean
npx expo start --ios --clear           # --clear resets Metro cache
```

If Metro throws `Unable to resolve` or Hermes shows a redbox: check that `babel-preset-expo` is pinned to `~54.0.10`, that `nativewind` and `tailwindcss` versions are compatible (NativeWind v4 requires Tailwind CSS v3.x, not v4), and that `package-lock.json` is committed (not `pnpm-lock.yaml`).

---

## 10. Effort, risks & anti-patterns

### Effort summary

| Step | Effort | Risk |
|---|---|---|
| Tokens only (Step 1) | S < 1h | Zero — find-replace |
| Engine install + primitives (Step 2) | S | Low (Restyle) / Medium (NativeWind — build risk) |
| Detail screen refactor (Step 3) | S | Low |
| Remaining screens (Step 4) | M | Low once primitives exist |
| Skeleton + dark mode (Step 5) | S each | Low |

### Risks

- **NativeWind + babel history:** the metro/babel area is the highest-risk part of this codebase. If adopting NativeWind, run `--clear` on first Metro boot and confirm no Hermes crash before writing a single `className`. If a redbox appears, check `babel-preset-expo` pin first.
- **Token drift:** the value of Step 1 is the ratchet. Once tokens exist, enforce them in code review. A single `'#eee'` slipping back in is how systems decay.
- **`key={idx}` in IngredientList** (IngredientList.tsx:11): not a design-system issue, but worth fixing alongside Step 4 since `IngredientRow` extraction is the natural moment.

### Anti-patterns to avoid

1. **No big-bang rewrite.** Step 1 (tokens) is independently valuable and completely safe. Do not defer it waiting for the engine decision.
2. **Do not adopt Tamagui or Gluestack** for this app. Both are excellent at scale; both bring a compiler, a full provider tree, and a learning curve that exceeds the payoff for 4 screens. When the app grows past ~15 screens and the team has time to invest, revisit.
3. **Do not let `paddingTop: 60` survive Step 2.** It is not a safe-area calculation; it is a magic number that will break on iPad and future device sizes. `<Screen>` using `react-native-safe-area-context` (already in `package.json`) is the right fix.
4. **Do not run `pnpm install` when adding NativeWind** — see ARCHITECTURE §2 for why this breaks Metro. Use `npm install` for all dep changes on this project until the pnpm `.npmrc` decision (§5.1) is resolved and committed.
5. **Do not add dark mode as the first step.** Tokens → primitives → one refactored screen → dark mode. Adding it to a codebase still full of raw hex values achieves nothing.
