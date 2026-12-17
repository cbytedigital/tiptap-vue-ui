# @cbytedigital/tiptap-vue-ui

Een complete werkbalk (toolbar) voor de [Tiptap 3](https://tiptap.dev)-editor in Vue 3. Je krijgt een volwaardige teksteditor met één component, zonder Tailwind of design system: alleen [reka-ui](https://reka-ui.com) en gewone CSS die je met variabelen aanpast.

## Belangrijkste functies

- **Eén component**: `<RichTextEditor v-model="html" />` geeft een editor met werkbalk.
- **Tekstopmaak**: vet, cursief, onderstreept, doorgehaald, code, sub- en superscript.
- **Stijlen**: koppen, lettertype, lettergrootte, tekstkleur, achtergrondkleur en uitlijning.
- **Lijsten**: opsommingen en genummerde lijsten met stijlen (•, ◦, ▪, 1., a., A., i., I.).
- **Links**: invoegen, bewerken en verwijderen via een pop-up en een zwevend menu.
- **Afbeeldingen**: uploaden naar je eigen server, of standaard als data-URL opslaan.
- **Tabellen**: invoegen via een raster, rijen en kolommen beheren, cellen samenvoegen en celkleur instellen.
- **Instelbare werkbalk**: kies welke knoppen je toont en voeg je eigen knoppen toe.
- **Licht en donker thema**, toegankelijk via het toetsenbord.
- **Werkt naast andere CSS**: de stijlen staan in een eigen CSS-laag, met een optionele isolatielaag voor o.a. Bootstrap.

## Installatie

**Vereisten**

- Node.js 20.19 of hoger en npm
- Een Vue 3.5-project (bijvoorbeeld met Vite)

**Stappen**

1. Installeer de package en de peer dependencies (pakketten die je app zelf levert en deelt met de editor):

   ```bash
   npm install @cbytedigital/tiptap-vue-ui @tiptap/core @tiptap/pm @tiptap/vue-3 @tiptap/starter-kit @floating-ui/dom vue
   ```

   De Tiptap-extensies voor de werkbalk (tabellen, afbeeldingen, lijsten, enz.) worden automatisch meegeïnstalleerd.

2. Importeer de stijlen één keer, bijvoorbeeld in `main.ts`:

   ```ts
   import '@cbytedigital/tiptap-vue-ui/style.css'
   // Alleen nodig als je app globale element-CSS heeft, zoals Bootstrap:
   import '@cbytedigital/tiptap-vue-ui/isolation.css'
   ```

## Snelle start

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { RichTextEditor } from '@cbytedigital/tiptap-vue-ui'
import '@cbytedigital/tiptap-vue-ui/style.css'

const html = ref('<p>Hallo wereld!</p>')
</script>

<template>
  <RichTextEditor v-model="html" label="Beschrijving" />
</template>
```

`html` bevat altijd de actuele inhoud als HTML-string. Opgeslagen HTML laadt ongewijzigd terug, inclusief witruimte.

## Gebruik

### Werkbalk aanpassen

Geef een lijst met namen mee om alleen die knoppen te tonen. Volgorde en groepering volgen de standaardindeling. Een lege lijst verbergt de werkbalk.

```vue
<RichTextEditor v-model="html" :toolbar="['undo', 'redo', 'bold', 'italic', 'link']" />
```

Beschikbare namen: `undo`, `redo`, `heading`, `bulletList`, `orderedList`, `blockquote`, `codeBlock`, `bold`, `italic`, `underline`, `strike`, `code`, `subscript`, `superscript`, `link`, `fontFamily`, `fontSize`, `color`, `backgroundColor`, `alignLeft`, `alignCenter`, `alignRight`, `alignJustify`, `horizontalRule`, `hardBreak`, `image`, `table`.

Wil je zelf de groepen bepalen? Geef dan een lijst van groepen. Daarin passen ook eigen knoppen:

```ts
import type { ToolbarEntry, ToolbarItem } from '@cbytedigital/tiptap-vue-ui'

const insertVariable: ToolbarItem = {
  name: 'insertVariable',
  component: InsertVariableButton,
  props: { variables },
  extensions: [Variable], // wordt alleen geladen als de knop in de werkbalk staat
  isAvailable: (editor) => !!editor.schema.nodes.variable, // optioneel
}

const toolbar: ToolbarEntry[][] = [['undo', 'redo'], ['bold', 'italic', 'link'], [insertVariable]]
```

Goed om te weten:

- Elke knop laadt zelf de extensies die hij nodig heeft. Laat je een knop weg, dan verdwijnt ook die opmaak (inclusief sneltoetsen).
- De werkbalk wordt één keer gelezen. Wijzig je hem later, geef de editor dan een nieuwe `:key`.

### Afbeeldingen uploaden

Standaard slaat de editor afbeeldingen op als data-URL in de HTML. Upload ze liever naar je eigen server:

```vue
<RichTextEditor v-model="html" :upload-image="(file) => api.upload(file)" />
```

De functie krijgt een `File` en geeft een Promise met de URL terug. Bestanden die geen afbeelding zijn, worden geweigerd.

### HTML uit e-mails en andere editors

De editor laadt ook HTML die hij niet zelf maakte, zoals de body van een e-mailtemplate:

- **Tabellen** houden hun HTML-attributen: `style`, `class`, `width`, `border`, `cellpadding`, `cellspacing`, `bgcolor`, `align` en `role` op de tabel, `style` en `class` op rijen, en `style`, `class`, `width`, `height`, `bgcolor` en `valign` op cellen. Versleep je een kolom, dan krijgen de cellen die breedte als `width`.
- **Een cel met één gewone alinea** wordt opgeslagen als `<td>tekst</td>`, net als in CKEditor.
- **Opmaak van de bron** telt niet mee: inspringing en regeleinden tussen tags en commentaar worden genegeerd. Een spatie of `&nbsp;` in de tekst blijft staan, net als alles in `<pre>`.

`style` en `class` op alinea's, koppen en lijsten verdwijnen nog wel.

### Eigen extensies

Voeg Tiptap-extensies toe via `extensions`. Een extensie met dezelfde naam als een ingebouwde vervangt die.

```vue
<RichTextEditor v-model="html" :extensions="[MyExtension]" />
```

Gebruik je een eigen `Link`-extensie? Zet dan `openOnClick: false`, zodat een klik in een link die niet opent.

### Eigen knoppen bouwen

Een *action* is één handeling in de editor, zoals "maak vet". Gebruik hem direct of reactief in een component:

```ts
import { markAction, useEditorAction } from '@cbytedigital/tiptap-vue-ui'

markAction('bold').run(editor) // direct

const { isVisible, canRun, isActive, run } = useEditorAction(() => markAction('bold')) // reactief
```

Maak een eigen action met `defineAction` en een knop met `TtvToolbarButton`. Zie [`playground/ClearFormattingButton.vue`](playground/ClearFormattingButton.vue) voor een compleet voorbeeld. Plaats de knop in de `toolbar`-indeling of na de werkbalk met de slot `toolbar-end`.

Alle losse componenten (`MarkButton`, `LinkPopover`, `TablePopover`, enz.) zijn ook apart te importeren als je een eigen editor bouwt. `getToolbarExtensions(resolveToolbar(spec))` geeft dan de bijbehorende extensies.

### Uiterlijk aanpassen

1. **Variabelen**: overschrijf de `--ttv-*` CSS-variabelen op `.ttv-root` (en `.ttv-portal` voor menu's).
2. **Klassen per onderdeel**: `:ui="{ root: '…', toolbar: '…', content: '…' }"`.
3. **Eigen basiscomponenten**: `:components="{ Button: MyButton, Separator: MySeparator }"`.

Gebruik je Tailwind 4? Zet de editor-laag tussen `base` en `utilities`, zodat utility-klassen blijven winnen:

```css
@layer theme, base, ttv, components, utilities;
```

## Demo

![De editor met de volledige werkbalk en opgemaakte tekst](docs/images/demo-1.png)
*De editor met de standaardwerkbalk in het lichte thema.*

![Een tabel met het tabelmenu boven de tabel en de pop-up voor celeigenschappen](docs/images/demo-2.png)
*Tabellen bewerken: rijen, kolommen, samenvoegen en celkleur.*

![Het lijstmenu met de keuze uit nummeringsstijlen](docs/images/demo-3.png)
*Lijststijlen kiezen vanuit één lijstknop.*

![De editor in het donkere thema](docs/images/demo-4.png)
*Het donkere thema via `color-scheme="dark"`.*

Probeer de demo zelf:

```bash
npm install
npm run dev   # opent de playground op http://localhost:5173
```

## Configuratie

Props van `RichTextEditor`:

| Prop | Type | Standaard | Beschrijving |
| --- | --- | --- | --- |
| `v-model` | `string` | `''` | De inhoud als HTML. |
| `toolbar` | `ToolbarSpec` | `DEFAULT_TOOLBAR` | Welke knoppen de werkbalk toont, en in welke groepen. |
| `extensions` | `AnyExtension[]` | `[]` | Extra of vervangende Tiptap-extensies. |
| `editable` | `boolean` | `true` | Of de gebruiker de tekst kan bewerken. |
| `color-scheme` | `'light' \| 'dark'` | `'light'` | Licht of donker thema. |
| `label` | `string` | `'Rich text editor'` | Toegankelijke naam van het tekstveld (voor schermlezers). |
| `upload-image` | `(file: File) => Promise<string>` | data-URL | Uploadt een afbeelding en geeft de URL terug. |
| `ui` | `{ root?, toolbar?, content? }` | — | Extra CSS-klassen per onderdeel. |
| `components` | `Partial<TtvComponents>` | ingebouwd | Vervangt basiscomponenten zoals `Button` en `Separator`. |

Slots: `toolbar` (vervangt de hele werkbalk) en `toolbar-end` (extra inhoud achteraan). Beide krijgen `editor` mee.

## Bijdragen en licentie

Bijdragen zijn welkom. Open een issue of pull request en draai vooraf de controles:

```bash
npm test
npm run typecheck
npm run build
```

Ontwerpkeuzes staan in [`docs/adr`](docs/adr) en de woordenlijst in [`GLOSSARY.md`](GLOSSARY.md).

Uitgebracht onder de [MIT-licentie](package.json).
