# Spike Fase 0: Signal Forms nei form control

**Raccomandazione: variante A ora, variante B nella prossima major.**

- **A (CVA + signal interni)** funziona con Signal Forms, Reactive Forms e `ngModel`, e conserva i validator aggiunti dal componente. Passa tutti i test su ogni minor provata, da Angular 22.0.0 a 22.3.4.
- **B (`FormValueControl` / `FormCheckboxControl`)** è più semplice e funziona con tutte e quattro le API, ma **solo da Angular 22.3.0**. Con le minor precedenti i validator forniti da direttive, compreso `required` con `ngModel`, vengono ignorati senza errori. La libreria oggi dichiara peer `^22.0.0`.
- **Il componente attuale non è compatibile con `[formField]`**: `it-input type="number"` e `type="email"` generano un `TypeError`.

Lo spike non tocca i componenti esistenti e non è esportato da `public_api.ts`.

## 1. Versione e contratti reali

Versione installata: `@angular/core` e `@angular/forms` **22.3.3**. Firme lette in `node_modules/@angular/forms/types/signals.d.ts` e `_structure-chunk.d.ts`.

```ts
interface FormValueControl<TValue> extends FormUiControl<TValue> {
  readonly value: ModelSignal<TValue>;      // unico obbligatorio
  readonly checked?: undefined;
}
interface FormCheckboxControl extends FormUiControl<boolean> {
  readonly checked: ModelSignal<boolean>;   // unico obbligatorio
  readonly value?: undefined;
}
interface FormUiControl<TValue> {           // tutto opzionale
  // InputSignal<T> | InputSignalWithTransform<T, unknown>
  errors: readonly ValidationError.WithOptionalFieldTree[];
  disabledReasons: readonly WithOptionalFieldTree<DisabledReason>[];
  disabled, readonly, hidden, invalid, pending, touched, dirty, required: boolean;
  name: string;
  min, max: NonNullable<TValue> | undefined;
  minLength, maxLength: number | undefined;
  pattern: readonly RegExp[];
  // non sono input
  touch: OutputRef<void>;
  focus(options?: FocusOptions): void;
  reset(): void;
}
interface ValidationError { readonly kind: string; readonly message?: string }
interface DisabledReason { readonly fieldTree: ReadonlyFieldTree<unknown>; readonly message?: string }
declare const FORM_FIELD: InjectionToken<FormField<unknown>>;
class FormField<T> {
  readonly field: InputSignal<Field<T>>;    // alias: formField
  readonly state: Signal<FieldState<T>>;
  readonly errors: Signal<ValidationError.WithFieldTree[]>;
  /* element, injector, focus(), reset(), registerAsBinding() */
}
// @angular/forms/signals/compat
compatForm, SignalFormControl, extractValue, CompatValidationError, NG_STATUS_CLASSES
```

(Le firme di `FormUiControl` sono abbreviate: nei `.d.ts` ogni proprietà è `readonly nome?: InputSignal<…> | InputSignalWithTransform<…, unknown>`.)

Punti da ricordare:

- **Solo `value` e `checked` sono `model()`.** `touched` è un input e il blur si comunica con l'output `touch`. Un `touched = model()` compila, ma il campo non diventa mai touched (testato).
- **Non esiste `valid`** nel contratto: si ricava da `!invalid && !pending && !disabled`.
- **Le transform devono accettare `unknown`.** `inputToBoolean` non compila nel contratto; `booleanAttribute` sì.
- **`min` e `max` hanno il tipo del valore.** `InputSignal` è invariante, quindi con `TValue = string | number` un `input<number>()` non compila.
- **Reactive Forms e `ngModel` agganciano i custom control senza CVA.** Passano `touched`, `dirty`, `invalid`, `pending`, `disabled`, `required` ed `errors`. Non passano `min`, `max`, `minLength`, `maxLength`, `pattern`, `readonly` e `name`.

## 2. Matrice (Angular 22.3.3)

Ogni cella vale per checkbox e input, in zoneless e con Zone.js, salvo dove indicato. Host OnPush, nessuna chiamata a `detectChanges()`, controllo `checkNoChanges` esaustivo.

Legenda: ✅ funziona; ⚠️ funziona in parte o va gestito; ❌ non funziona.

| Verifica | A `[formField]` | A `[formControl]` | A `formControlName` | A `ngModel` | B `[formField]` | B `[formControl]` | B `formControlName` | B `ngModel` |
|---|---|---|---|---|---|---|---|---|
| 1. Modello → componente | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 2. Componente → modello | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 3. Disabled dal form | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 4. Touched e dirty | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 5. Errori del form e `validationMode` | ⚠️ (a) | ✅ | ✅ | ✅ | ⚠️ (a) | ✅ | ✅ | ✅ (c) |
| 6. Validator del componente (solo input) | ✅ | ✅ | ✅ | ✅ | ❌ (b) | ✅ (c) | ✅ (c) | ✅ (c) |
| 7. `reset`, `markAllAsTouched`, `setValue` | ✅ | ✅ (d) | ✅ (d) | ✅ (d) | ✅ | ✅ | ✅ | ✅ |
| 8. Console pulita, niente `ExpressionChanged…` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

- **(a)** I quattro valori espliciti di `validationMode` funzionano. Manca il passaggio automatico a `true`: Signal Forms non fornisce un `ControlContainer` né un `FormGroup` da rilevare.
- **(b)** Con un `FormUiControl`, `[formField]` ignora `NG_VALIDATORS`. Le regole vanno nello schema.
- **(c)** Solo da Angular 22.3.0. Vedi sezione 3.
- **(d)** Un'eccezione: `setErrors(…, { emitEvent: false })` non aggiorna la vista in A, perché non emette eventi e non c'è un'API pubblica per accorgersene. In B funziona.

### Componente attuale, misurato con gli stessi test

| Verifica | `[formField]` | `[formControl]` | `formControlName` | `ngModel` |
|---|---|---|---|---|
| 1, 2, 3 | ✅ | ✅ | ✅ | ✅ |
| 4. Touched, checkbox | ❌ (e) | ❌ (e) | ❌ (e) | ❌ (e) |
| 4. Touched, input | ✅ | ✅ | ✅ | ✅ |
| 4. Dirty | ❌ (f) | ✅ | ✅ | ✅ |
| 5. Errori e `validationMode` | ❌ (g) | ✅ | ✅ | ✅ |
| 6. Validator del componente (solo input) | ❌ (h) | ✅ | ✅ | ✅ |
| 7. `markAllAsTouched` | ❌ (g) | ✅ | ✅ | ✅ |
| 7. `reset`, `setValue` | ✅ | ✅ | ✅ | ✅ |
| 8. Console pulita | ✅ (i) | ✅ | ✅ | ✅ |

- **(e)** Il blur arriva solo al `FormControl` interno: `it-checkbox` non segna mai touched il control dell'applicazione. **È un bug presente oggi**, anche senza Signal Forms.
- **(f)** Il campo è dirty già all'avvio: `control.enable()` emette `valueChanges`, che è registrato come `onChange`.
- **(g)** `hasError()` non esiste sull'`NgControl` di compatibilità: `TypeError` quando si mostra il messaggio.
- **(h)** `addValidators()` non esiste sullo stesso oggetto: `TypeError` all'avvio con `type="number"`, `email`, `tel`, `url`.
- **(i)** Solo se non viene mostrato un errore e non ci sono validator del componente.

## 3. Compatibilità con le minor di Angular 22

Stessi 882 test dello spike, eseguiti in copie isolate del repository con i pacchetti `@angular/*` della versione indicata.

| Angular | A | B |
|---|---|---|
| 22.0.0, 22.0.8, 22.1.8 | ✅ | ❌ validator da direttiva ignorati; ❌ `updateOn: 'blur'` ignorato |
| 22.2.7 | ✅ | ❌ validator da direttiva ignorati |
| 22.3.0, 22.3.3, 22.3.4 | ✅ | ✅ |

"Validator da direttiva" comprende `required` e ogni direttiva `NG_VALIDATORS` con `ngModel`, più la host directive della sezione 4. Il form risulta **valido** con dati non validi e non compare alcun errore. I `Validators` passati a `new FormControl()` funzionano su tutte le versioni.

## 4. Validator del componente e `validationMode`

### Validator aggiunti dal componente

Oggi `it-input` chiama `addValidators()` sul control del genitore e non li rimuove più: restano attivi anche dopo la distruzione del componente (testato).

Lo spike li sposta in una **host directive** che fornisce `NG_VALIDATORS` (`shared/type-validators.directive.ts`). Angular li applica e li rimuove da solo.

| Soluzione | A | B |
|---|---|---|
| Host directive con `NG_VALIDATORS` | Tutte e quattro le API | Reactive e `ngModel`, da 22.3.0 |
| Regola nello schema (`min(path, 3)`) | ✅, il vincolo arriva anche all'attributo nativo | ✅, idem |
| `Validators.min(3)` dell'applicazione | ✅ errore, ma il componente non riceve il valore 3 | idem |
| `transformedValue` con errori di parse | non serve | ⚠️ segnala solo ciò che digita l'utente, non i valori scritti dal modello |
| `SignalFormControl` / `compatForm` | ✅ | ✅ |

`NG_VALIDATORS` non può stare sul componente se questo inietta `NgControl`: dipendenza circolare (NG0200, testato).

Per B con Signal Forms servono funzioni di schema equivalenti a `ItValidators` (email, telefono, URL, codice fiscale, IBAN…). Oggi non esistono.

### `validationMode`

| | Reactive Forms e `ngModel` | Signal Forms |
|---|---|---|
| `true`, `'only-valid'`, `'only-invalid'` | Uguale a oggi | Uguale a oggi |
| `false` fuori da un form | Non mostra nulla | Non mostra nulla |
| `false` dentro un `FormGroup` o `<form>` | Diventa `true`, come oggi | **Resta `false`**: va impostato a mano |

I messaggi usano prima `ValidationError.message`, poi le chiavi i18n esistenti, e seguono il cambio di lingua. Le due API usano nomi diversi: `minLength` / `minlength`, `email` / `invalidEmail`. La mappa è in `shared/validation.ts`.

## 5. Conflitti di naming e di tipo

| Conflitto | Cosa succede | Soluzione proposta |
|---|---|---|
| `readonly: boolean \| 'plaintext'` | In B non rispetta il contratto. In A `[formField]` scrive `false` e **cancella `'plaintext'` senza errori** di compilazione | Nuovo input booleano `plaintext`, deprecare `readonly="plaintext"` |
| `[min]`, `[disabled]`, `readonly`… insieme a `[formField]` | In B errore di compilazione NG8022. In A compila | Con Signal Forms questi valori vanno nello schema |
| `min` / `max` tipizzati `number` | Errore AOT su un campo stringa, in A e in B | `input<string \| number>()` e conversione interna |
| `inputToBoolean` | Non accetta `unknown`, né l'attributo nudo (`<it-… plaintext>`) con `strictTemplates` | `booleanAttribute` |
| `checked` di `it-checkbox` | In B diventa il `model()` del valore. In A è solo il valore iniziale quando non c'è un form, mentre oggi scrive anche nel control | Decisione dei maintainer |
| `minDate` / `maxDate` | Restano separati: il `min` di Signal Forms per le date usa `Date`, `it-input` usa stringhe | Da valutare con B |

Altre differenze di comportamento:

- **`required` sulla checkbox**: in Signal Forms rifiuta `false`; `Validators.required` lo accetta (serve `requiredTrue`).
- **`null` in B**: `FormControl.reset()` scrive `null` in `checked`, che è tipizzato `boolean`. La vista è corretta, il tipo no, e il compilatore non lo segnala.

## 6. Righe di codice e complessità

Righe senza commenti e righe vuote.

| | Attuale | A | B |
|---|---|---|---|
| Classe base | 130 | 91 | 28 |
| Checkbox (TS) | 35 | 29 | 29 |
| Input (TS) | 139 | 52 | 55 |
| Codice condiviso (messaggi, DOM, validator) | incluso sopra | 139 | 139 |
| **Totale TS** | **304** | **311** | **251** |
| Template | 149 | 140 (condivisi con B) | 140 |
| `ngDoCheck` / `detectChanges` | sì | no | no |
| Stato duplicato | `FormControl` completo | valore, disabled, touched | nessuno |
| Sottoscrizioni manuali | 1, mai chiusa | 1, chiusa alla distruzione | 0 |

Su due soli controlli A **non** riduce le righe. Il vantaggio è che la parte comune si scrive una volta: i due controlli scendono da 174 a 81 righe (84 in B). A e B condividono template, messaggi, sincronizzazione del DOM e validator, quindi quel lavoro non va perso passando da A a B.

## 7. Raccomandazione

**A ora, B nella major successiva.**

1. **B adesso farebbe passare dati non validi.** Su 22.0–22.2, che il peer attuale consente, `required` con `ngModel` non viene applicato (sezione 3). Alzare il peer a `^22.3.0` risolve, ma è una scelta da major.
2. **A è l'unica che conserva i validator del componente con tutte le API** (riga 6 della matrice).
3. **A abilita `[formField]`**, che oggi dà `TypeError` con `it-input` numerico, email, telefono e URL, e corregge il touched della checkbox.
4. **B resta l'obiettivo**: meno codice, nessuno stato duplicato, reattiva anche dove A non lo è (nota d). Ma rompe `readonly="plaintext"` e richiede di spostare le regole negli schema.

Percorso proposto:

1. **Ora:** A su checkbox e input, poi sugli altri 9 controlli. Aggiungere `plaintext` e deprecare `readonly="plaintext"`.
2. **Prima della major:** pubblicare le funzioni di schema equivalenti a `ItValidators`.
3. **Major:** peer `@angular/*` almeno `22.3.0`, passaggio a B, rimozione degli input deprecati.

Attenzione: anche A cambia l'API TypeScript di chi accede all'istanza del componente. Gli input diventano signal (`cmp.label()` invece di `cmp.label`) e `isInvalid`, `isValid`, `hasError()` e `getError()` non esistono nel prototipo. I template non cambiano.

## 8. Rischi aperti

**Non verificati**

- **SSR**: il valore è scritto in `afterRenderEffect`, che non gira sul server. L'HTML iniziale dovrebbe quindi contenere campi vuoti fino all'idratazione.
- **Composizione IME**: `DefaultValueAccessor` attende la fine della composizione, i prototipi no.
- **Validator asincroni** (`pending`).
- **Gli altri 9 controlli**: `transfer`, `autocomplete`, `select` e `password-input` sono i più lontani dai due provati.
- **Peso del bundle**: A importa `@angular/forms/signals` anche per chi non usa Signal Forms.

**Verificati e da gestire**

- Dopo un testo numerico incompleto (`-`), `reset(null)` non svuota il campo: per il modello il valore era già `null`. Vale per A e B.
- `@angular/forms` manca dalle `peerDependencies` della libreria, che però lo importa.

**Bug dei componenti attuali, indipendenti dalla migrazione**

- `it-checkbox` non segna touched il control al blur.
- `it-input` ignora `min` e `max` uguali a 0 (`this.min ? … : null`), quindi anche il minimo di `percentage`.
- I validator di `it-input` restano sul control dopo la distruzione del componente.

## 9. Domande per i maintainer

1. Il passaggio degli input a signal è accettabile in una minor, o anche A deve attendere una major?
2. Con Signal Forms `validationMode` deve restare `false`, o attivarsi da solo quando c'è `[formField]`?
3. Si può alzare il peer ad Angular `^22.3.0` nella prossima major?
4. `readonly="plaintext"`: va bene il nuovo input `plaintext`? Per quanto tenere la vecchia forma?
5. `checked` su `it-checkbox` deve continuare a scrivere il valore iniziale nel control?
6. I bug della sezione 8 vanno corretti subito o insieme alla migrazione?

## 10. Come ripetere le verifiche

```bash
npx ng test design-angular-kit --no-watch --include='**/spike/**/*.spec.ts'

# I test girano in JIT: i tipi dei template si controllano a parte
npx ngc -p projects/design-angular-kit/src/lib/spike/signal-forms/tsconfig.aot.json
# Atteso: tre errori NG8022
npx ngc -p projects/design-angular-kit/src/lib/spike/signal-forms/tsconfig.aot-forbidden.json
```

| Verifica | Esito |
|---|---|
| Test dello spike | 882 passati, di cui 44 "expected fail" |
| Test preesistenti | 244 passati |
| `npm run build:lib` | ok, nessun file dello spike in `dist` |
| `npm run lint` | 0 errori; nessun avviso dallo spike |
| Chromium, build AOT senza Zone.js, tastiera reale | A e B con `[formField]`, `[formControl]` e `ngModel`: nessun errore in console. Prova manuale, non inclusa nel branch |

I 44 "expected fail" sono i limiti ❌ e ⚠️ delle tabelle, elencati in `testing/known-limits.ts`. Usano `it.fails`: se una versione futura di Angular li risolve, il test diventa rosso e lo segnala.
