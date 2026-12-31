import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  inject,
  Input,
  Output,
  ViewChild,
} from '@angular/core';
import { ItAbstractComponent } from '../../../abstracts/abstract.component';
import { ItFileUtils } from '../../../utils/file-utils';
import { ProgressDonut } from 'bootstrap-italia';
import { ItIconComponent } from '../../utils/icon/icon.component';
import { NgOptimizedImage } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { IT_ASSET_BASE_PATH } from '../../../interfaces/design-angular-kit-config';
import { ItButtonDirective } from '../../core/button/button.directive';

@Component({
  selector: 'it-upload-drag-drop',
  templateUrl: './upload-drag-drop.component.html',
  exportAs: 'itUploadDragDrop',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ItIconComponent, TranslateModule, NgOptimizedImage, ItButtonDirective],
})
export class ItUploadDragDropComponent extends ItAbstractComponent implements AfterViewInit {
  /**
   * The accepted file types to upload: MIME types, wildcards and file extensions separated by comma <br>
   * Possible values: <a href="https://developer.mozilla.org/en-US/docs/Web/HTTP/Basics_of_HTTP/MIME_types/Common_types">MIME Types</a>, `image/*`, `.pdf`
   * @example application/pdf,image/*,.docx
   * @default *
   */
  @Input() accept: string = '*';

  /**
   * Fired when file start to upload
   */
  @Output() fileStartUpload = new EventEmitter<File>();

  /**
   * Fired when the uploaded file is removed (e.g. via the "Clear" button or by calling `reset()`)
   */
  @Output() fileRemoved = new EventEmitter<void>();

  protected isDragover: boolean = false;
  protected isLoading: boolean = false;
  protected isSuccess: boolean = false;

  protected donut?: ProgressDonut;

  @ViewChild('donutElement') private donutElement?: ElementRef<HTMLDivElement>;

  protected filename?: string;
  protected extension?: string;
  protected fileSize?: string;
  protected uploadedFile?: File;

  /**
   * The bootstrap-italia asset folder path
   * @default ./bootstrap-italia
   */
  protected assetBasePath: string;

  constructor() {
    super();
    this.assetBasePath = inject(IT_ASSET_BASE_PATH);
  }

  override ngAfterViewInit(): void {
    super.ngAfterViewInit();
    if (this.donutElement) {
      this.donut = ProgressDonut.getOrCreateInstance(this.donutElement.nativeElement);
    }
  }

  // Dragover listener
  @HostListener('dragover', ['$event'])
  public onDragOver(evt: DragEvent): void {
    evt.preventDefault();
    evt.stopPropagation();
    this.isDragover = !this.isLoading;
  }

  // Dragleave listener
  @HostListener('dragleave', ['$event'])
  public onDragLeave(evt: DragEvent): void {
    evt.preventDefault();
    evt.stopPropagation();
    this.isDragover = false;
  }

  // Drop leave listener
  @HostListener('drop', ['$event'])
  public onDrop(evt: DragEvent): void {
    evt.preventDefault();
    evt.stopPropagation();

    this.isDragover = false;
    const files = evt.dataTransfer?.files;
    if (this.isLoading || !files?.length) {
      return;
    }
    this.start(files[0]);
  }

  /**
   * On load file from input
   * @param event
   */
  onLoadFile(event: Event): void {
    const files = (event.target as HTMLInputElement)?.files;
    if (!files?.length) {
      return;
    }
    this.start(files[0]);
  }

  /**
   * Start the upload file
   * @param file
   */
  public start(file: File): void {
    if (!ItFileUtils.isFileAccepted(file, this.accept)) {
      return;
    }

    this.reset();
    this.isLoading = true;

    // A leading dot (example '.env') is part of the name, not the start of the extension
    const extensionIndex = file.name.lastIndexOf('.');
    const hasExtension = extensionIndex > 0;
    this.filename = hasExtension ? file.name.slice(0, extensionIndex) : file.name;
    this.extension = hasExtension ? file.name.slice(extensionIndex + 1).toUpperCase() : undefined;
    this.fileSize = ItFileUtils.getFileSizeString(file);
    this.uploadedFile = file;

    this.fileStartUpload.emit(file);
  }

  /**
   * Percentage of upload
   * @param value the percentage [0 - 100]
   */
  public progress(value: number) {
    if (!this.isLoading) {
      return;
    }

    if (value >= 100) {
      this.success();
    } else {
      this.donut?.set((value < 0 ? 0 : value) / 100);
    }
  }

  /**
   * Upload success
   */
  public success(): void {
    this.isLoading = false;
    this.isSuccess = true;
    this._changeDetectorRef.detectChanges();
  }

  /**
   * View the uploaded file in a new browser tab
   */
  public viewFile(): void {
    if (!this.uploadedFile) {
      return;
    }
    const fileURL = URL.createObjectURL(this.uploadedFile);
    window.open(fileURL, '_blank');
  }

  /**
   * Reset file uploader
   */
  public reset(): void {
    this.isLoading = false;
    this.isSuccess = false;
    this.filename = this.extension = this.fileSize = this.uploadedFile = undefined;
    this.donut?.set(0);
    this._changeDetectorRef.detectChanges();

    this.fileRemoved.emit();
  }
}
