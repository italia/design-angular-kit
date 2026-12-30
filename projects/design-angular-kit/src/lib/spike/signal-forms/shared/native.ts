import { afterRenderEffect, ElementRef, numberAttribute, Signal } from '@angular/core';

export type InputValue = string | number | null | undefined;

let instances = 0;
export const uniqueId = (name: string): string => `spike-${name}-${instances++}`;

/** Same parsing as `NumberValueAccessor` / `DefaultValueAccessor` */
export function readNativeValue(element: HTMLInputElement): string | number | null {
  if (element.type !== 'number') {
    return element.value;
  }
  return element.value === '' ? null : parseFloat(element.value);
}

/**
 * Writes the value to the native input, only when it differs from what the user typed: while typing
 * `1e5` a number input reports '' and an unconditional write would erase the text.
 */
export function syncNativeValue(element: Signal<ElementRef<HTMLInputElement> | undefined>, value: Signal<InputValue>): void {
  afterRenderEffect({
    write: () => {
      const input = element()?.nativeElement;
      const next = value() ?? '';
      if (input && String(readNativeValue(input) ?? '') !== String(next)) {
        input.value = String(next);
      }
    },
  });
}

export function syncNativeChecked(element: Signal<ElementRef<HTMLInputElement> | undefined>, checked: Signal<unknown>): void {
  afterRenderEffect({
    write: () => {
      const input = element()?.nativeElement;
      const next = !!checked();
      if (input) {
        input.checked = next;
      }
    },
  });
}

/** Same arithmetic as `ItInputComponent.incrementNumber` */
export function incrementValue(
  current: InputValue,
  step: number | 'any' | undefined,
  decrease: boolean,
  min?: number,
  max?: number
): number {
  const delta = step === 'any' ? 1 : (step ?? 1);
  const start = Number(current);
  let value = (isNaN(start) ? 0 : start) + (decrease ? -delta : delta);
  value = Math.round(value * 1e12) / 1e12; // prevent js decimal error
  if (min !== undefined && value < min) {
    return min;
  }
  return max !== undefined && value > max ? max : value;
}

export const toOptionalNumber = (value: unknown): number | undefined => {
  const parsed = numberAttribute(value);
  return isNaN(parsed) ? undefined : parsed;
};
