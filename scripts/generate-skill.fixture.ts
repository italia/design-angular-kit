// Bindings that the library does not use today, but that Angular allows: see generate-skill.test.mjs
import { NgClass } from '@angular/common';
import { Component, Directive, EventEmitter, Input, input, model, NgModule, numberAttribute, Output, output, Pipe } from '@angular/core';

@Directive()
export abstract class FixtureBase {
  @Input({ alias: 'heading', required: true }) title!: string;
  @Output('closed') closedEvent = new EventEmitter<string>();
}

@Component({ selector: 'it-fixture', template: '' })
export class FixtureComponent extends FixtureBase {
  @Input({ required: false }) override title = 'none';
  readonly small = input(false, { alias: 'compact' });
  readonly note = input<string>('abc');
  readonly size = input(1, { transform: numberAttribute });
  readonly code = input.required<number>();
  readonly checked = model<boolean>();
  readonly saved = output<number>({ alias: 'stored' });

  /** Closes it */
  close(): void {}
  notDescribed(): void {}
}

@Pipe({ name: 'fixture' })
export class FixturePipe {
  transform(value: string): string {
    return value;
  }
}

@NgModule({ imports: [FixtureComponent, FixturePipe], exports: [FixtureComponent, FixturePipe] })
export class FixtureModule {}

@Directive({ selector: '[itFixtureClass]' })
export class FixtureClassDirective extends NgClass {
  @Input({ alias: 'itFixtureClass', transform: (value: number | string) => String(value) }) width = '';
}

@NgModule({ providers: [] })
export class FixtureEmptyModule {}
