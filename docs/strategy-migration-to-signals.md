# Strategia di migrazione ai signal

> **Stato:** bozza da discutere con i maintainer.
> **Ambito:** libreria `design-angular-kit` (`projects/design-angular-kit/`).

## Obiettivo

Portare design-angular-kit ai signal di Angular in due fasi:

1. **Supporto a Signal Forms**: i form control del kit si possono usare con `[formField]`. Non cambia l'API pubblica.
2. **Migrazione totale ai signal**: `input()`, `model()` e `output()` al posto di `@Input()` e `@Output()`, e form control basati su `FormValueControl` / `FormCheckboxControl` al posto di `ControlValueAccessor`.

Tutte le modifiche che rompono il codice degli utenti vanno in **una sola major**.

## Vincoli

- **Versioni supportate:** il kit mantiene solo le ultime due major. La versione del kit segue la major di Angular: kit 22 per Angular 22, kit 23 per Angular 23.
- **Signal Forms** (`@angular/forms/signals`) è stabile da Angular 22.0.
- **Il limite di Angular 22.3.0.** Un control senza `ControlValueAccessor` (variante B, vedi sotto) riceve correttamente i validator che arrivano da direttive solo da Angular 22.3.0. Esempi di questi validator sono `required` con `ngModel` o `formControlName`, e le direttive `NG_VALIDATORS`. Era un bug, corretto in [angular/angular#70723](https://github.com/angular/angular/pull/70723) e non portato su 22.2.x. Prima della 22.3.0 il form risulta **valido con dati non validi, senza avvisi**.
- La libreria dichiara oggi i peer `^22.0.0`, e `@angular/forms` manca dalle `peerDependencies`.

## Stato attuale

- Nessuna API a signal: circa 346 `@Input()`, 47 `@Output()` e un solo `signal()`.
- `ItAbstractFormComponent`, la base degli 11 form control:
  - implementa `ControlValueAccessor` e tiene un `FormControl` interno che duplica lo stato dell'`NgControl` esterno;
  - sincronizza i due control in `ngDoCheck()` chiamando `detectChanges()` a ogni ciclo, con `ChangeDetectionStrategy.Eager`;
  - aggiunge validator al control del genitore (`addValidators`, per esempio `min` e `max` in `it-input`);
  - gestisce la visualizzazione di valido/invalido con `validationMode`, che diventa `true` da solo dentro un `FormGroup`.
- Con Angular 22 il kit si può già usare con Signal Forms, perché `[formField]` supporta i componenti con `ControlValueAccessor`. Resta un'eccezione nota, elencata tra i bug.

## Come fanno altre librerie

| Libreria                     | Componenti                                                                                          | Form control                                                                              |
| ---------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Angular Material             | quasi tutto ancora `@Input()`                                                                       | `ControlValueAccessor`, più `inject(FORM_FIELD)` per lo stato di errore con `[formField]` |
| `@angular/aria`              | solo `input()`, `model()`, `computed()`; la logica sta in classi "pattern" che ricevono solo signal | nessuna `ControlValueAccessor`: il valore è un `model()`                                  |
| Optimus UI (fork di PrimeNG) | ibrido: classi base a signal, componenti ancora `@Input()`                                          | `ControlValueAccessor` con stato interno a signal e input con i nomi di `FormUiControl`   |

## Strategia

### Fase 1: Signal Forms nel kit 22.x

Non rompe il codice degli utenti e funziona da Angular 22.0. Usa la **variante A**: una `ControlValueAccessor` che fa solo da adattatore, con lo stato interno a signal.

**Patch (subito)**

- Aggiungere `@angular/forms` alle `peerDependencies`.
- Correggere i bug trovati durante lo spike:
  - `it-input` numerico o email va in `TypeError` con `[formField]`. È la priorità, perché l'utente lo può incontrare già oggi;
  - `it-checkbox` non segna il control come touched al blur;
  - `it-input` ignora `min` e `max` uguali a `0`;
  - i validator aggiunti da `it-input` restano sul control dopo la distruzione del componente.
- Per ogni correzione, un test di regressione.

**Minor**

- Riscrivere `ItAbstractFormComponent` con lo stato interno a signal, **senza cambiare l'API pubblica**. Gli `@Input()` restano, ma con setter e getter che scrivono e leggono un signal:

  ```ts
  private readonly _label = signal<string | undefined>(undefined);
  @Input() set label(v: string | undefined) { this._label.set(v); }
  get label() { return this._label(); }
  ```

- Eliminare il `FormControl` interno, `ngDoCheck()` e `detectChanges()`, e passare da `Eager` a `OnPush`.
- `writeValue()` scrive nel signal del valore. `setDisabledState()` scrive in un signal e il disabled finale è un `computed()` che lo combina con l'input `disabled`.
- Usare `inject(FORM_FIELD, { optional: true, self: true })` per lo stato di errore con `[formField]`, come fa Angular Material.
- Aggiungere un input `plaintext` e deprecare `readonly="plaintext"`, con un avviso in dev mode. Con `[formField]`, oggi `readonly` viene sovrascritto senza avvisi.
- Definire come si comporta `validationMode` con Signal Forms (vedi le decisioni aperte).
- Annunciare nelle note di rilascio i cambiamenti del kit 23.

### Fase 2: migrazione totale nel kit 23

Rompe il codice degli utenti. Esce con Angular 23 e i peer `^23`, così il limite della 22.3.0 non conta più.

- `input()`, `model()` e `output()` al posto di `@Input()` e `@Output()`, lanciando cartella per cartella gli schematic ufficiali (`@angular/core:signal-input-migration`, `output-migration`, `signal-queries-migration`) e poi ripulendo a mano.
- I setter con logica diventano `computed()`, oppure `linkedSignal()` se lo stato deve poter essere modificato dal componente. Gli `ngOnChanges` diventano `computed()`.
- Gli input che il kit modifica internamente diventano `model()` o `linkedSignal()`. Lo spike ne ha trovati 13, per esempio `validationMode`, `min`/`max` di `it-input`, `active` del sort e gli input di `error-page`.
- I form control passano alla **variante B**: `FormValueControl` / `FormCheckboxControl`, senza `ControlValueAccessor`. La CVA va rimossa solo se la matrice di test dello spike passa su Angular 23 con `[formField]`, `[formControl]`, `formControlName` e `ngModel`.
- I validator che oggi il kit aggiunge da solo vanno nello schema del form o nei `Validators` dell'applicazione. Eventualmente si fornisce una direttiva di compatibilità.
- `UPDATE_GUIDE.md` con tutti i cambiamenti; possibilmente una migration `ng update`.

### Cosa cambia per gli utenti nel kit 23

| Uso                                                                             | Cosa cambia                                                                                                  |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Binding nel template (`[label]="x"`, `label="..."`)                             | niente                                                                                                       |
| Lettura da codice, `ViewChild` o template reference con `exportAs` (24 nel kit) | `cmp.label` diventa `cmp.label()`. Nel codice poco tipizzato `if (cmp.disabled)` è sempre vero, senza errori |
| Scrittura da codice (`cmp.label = 'x'`, `componentRef.instance.x = ...`)        | non compila: va usato il binding, `setInput()` o un `model()`                                                |
| Test che assegnano proprietà ai componenti                                      | vanno usati `fixture.componentRef.setInput()` o un host component                                            |
| Sottoclassi dei componenti del kit                                              | non si può fare override di un input a signal                                                                |
| Validator che il kit aggiungeva da solo                                         | vanno dichiarati dall'applicazione                                                                           |

Per limitare i danni: nomi, alias e tipi degli input restano gli stessi, niente `input.required` nella stessa release e metodi pubblici per le azioni (`toggle()`, `open()`).

## Regole di implementazione

- Lo stato derivato si esprime con `computed()`; lo stato derivato ma modificabile con `linkedSignal()`.
- Niente `effect()` per sincronizzare stato. Le scritture sul DOM vanno in `afterRenderEffect()` e le letture che non devono creare dipendenze in `untracked()`.
- Tutti i componenti `OnPush`.
- Gli input dei form control usano i nomi esatti di `FormUiControl`: `disabled`, `readonly`, `required`, `invalid`, `errors`, `touched`, `min`, `max`, `minLength`, `maxLength` (con la L maiuscola), `pattern`, `name`.
- Per i messaggi di errore si usa `ValidationError.message`, con fallback alle chiavi i18n esistenti (`it.errors.required-field`, `it.errors.invalid-field`).

## Esito dello spike (fase 0)

Prototipi di `it-checkbox` e `it-input` in due varianti. Il report completo è in [SPIKE-SIGNAL-FORM.md](SPIKE-SIGNAL-FORM.md).

- **Variante A** funziona con `[formField]`, `[formControl]`, `formControlName` e `ngModel`, e conserva i validator aggiunti dal componente. Testata da Angular 22.0.0 a 22.3.4.
- **Variante B** è affidabile solo da Angular 22.3.0. Con `[formField]` il componente non può aggiungere validator.
- `validationMode` non si attiva da solo con Signal Forms, perché non c'è un `FormGroup` da rilevare.
- Non sono ancora verificati: SSR, composizione IME, validator asincroni e gli altri 9 form control.

## Decisioni aperte

1. Confermare che tutte le modifiche che rompono l'API vanno nel kit 23.
2. Con Signal Forms, `validationMode` deve attivarsi da solo quando c'è `[formField]`, come succede con il `FormGroup`?
3. Nel kit 23, togliere del tutto la `ControlValueAccessor` o tenerla per un'altra major?
4. Fornire una direttiva di compatibilità per i validator che oggi il kit aggiunge da solo?
5. Scrivere una migration `ng update` per gli accessi da codice alle proprietà dei componenti?

## Riferimenti

- [Signal Forms: custom controls](https://angular.dev/guide/forms/signals/custom-controls)
- [`FormValueControl`](https://angular.dev/api/forms/signals/FormValueControl)
- [`FormField`](https://angular.dev/api/forms/signals/FormField)
- [angular/angular#70723](https://github.com/angular/angular/pull/70723): validator da direttiva nei control senza `ControlValueAccessor`
- [angular/components](https://github.com/angular/components): Angular Material e `@angular/aria`
- [openng-org/optimus-ui](https://github.com/openng-org/optimus-ui)
