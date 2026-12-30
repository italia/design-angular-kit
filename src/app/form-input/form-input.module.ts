import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';

import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, FormRoot } from '@angular/forms/signals';
import { ItButtonDirective } from 'projects/design-angular-kit/src/lib/components/core/button/button.directive';
import { ItInputComponent } from 'projects/design-angular-kit/src/lib/components/form/input/input.component';
import { SharedModule } from '../shared/shared.module';
import { FormInputCalendarExampleComponent } from './form-input-calendar/form-input-calendar.component';
import { FormInputExampleComponent } from './form-input-example/form-input-example.component';
import { FormInputExamplesComponent } from './form-input-examples/form-input-examples.component';
import { FormInputIconExampleComponent } from './form-input-icon/form-input-icon.component';
import { FormInputIndexComponent } from './form-input-index/form-input-index.component';
import { FormInputNumberExampleComponent } from './form-input-number/form-input-number.component';
import { FormInputRoutingModule } from './form-input-routing.module';
import { ModelDrivenValidationExampleComponent } from './model-driven-validation-example/model-driven-validation-example.component';
import { SignalFormExampleComponent } from './signal-form-example/signal-form-example.component';
import { TemplateDrivenValidationExampleComponent } from './template-driven-validation-example/template-driven-validation-example.component';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    SharedModule,
    FormInputRoutingModule,
    ReactiveFormsModule,
    FormField,
    FormRoot,
    ItButtonDirective,
    ItInputComponent,
  ],
  declarations: [
    FormInputExampleComponent,
    FormInputIconExampleComponent,
    FormInputExamplesComponent,
    FormInputIndexComponent,
    TemplateDrivenValidationExampleComponent,
    ModelDrivenValidationExampleComponent,
    FormInputNumberExampleComponent,
    FormInputCalendarExampleComponent,
    SignalFormExampleComponent,
  ],
})
export class FormInputModule {}
