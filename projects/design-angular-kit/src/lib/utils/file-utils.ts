import { Observable } from 'rxjs';

export class ItFileUtils {
  /**
   * Check if a file matches the value of an <a href="https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/accept">accept</a> attribute
   * @param file the file
   * @param accept MIME types (wildcards included, example 'image/*') and file extensions (example '.pdf') separated by comma
   */
  public static isFileAccepted(file: File, accept: string): boolean {
    const specifiers = accept
      .split(',')
      .map(specifier => specifier.trim().toLowerCase())
      .filter(Boolean);
    if (!specifiers.length) {
      return true;
    }

    const name = file.name.toLowerCase();
    const type = file.type.toLowerCase();

    return specifiers.some(specifier => {
      if (specifier === '*' || specifier === '*/*') {
        return true;
      }
      if (specifier.startsWith('.')) {
        return name.endsWith(specifier);
      }
      if (specifier.endsWith('/*')) {
        return type.startsWith(specifier.slice(0, -1));
      }
      return type === specifier;
    });
  }

  /**
   * Return the file size string
   * @param file the file
   * @param decimals decimal to show
   */
  public static getFileSizeString(file: File, decimals = 2): string {
    const bytes = file.size;
    if (!+bytes) {
      return '0 Bytes';
    }

    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];

    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
  }

  /**
   * Convert a file to base64 string
   * @param file the base64 string
   */
  public static fileToBase64(file: File): Observable<string> {
    const reader = new FileReader();
    reader.readAsDataURL(file);

    return new Observable<string>(observer => {
      reader.onload = e => {
        const target = e.target;
        if (!target?.result || target.result instanceof ArrayBuffer) {
          return observer.error('Error on parse');
        }
        observer.next(target.result);
        observer.complete();
      };
      reader.onerror = error => {
        observer.error(error);
      };
    });
  }

  /**
   * Convert base64 to Blob
   * @param base64 the base64 string
   * @param mimeType the <a href="https://developer.mozilla.org/en-US/docs/Web/HTTP/Basics_of_HTTP/MIME_types/Common_types">MIME type</a> (example 'application/pdf')
   */
  public static base64ToBlob(base64: string, mimeType: string): Blob {
    const byteString = window.atob(base64);
    const arrayBuffer = new ArrayBuffer(byteString.length);
    const int8Array = new Uint8Array(arrayBuffer);
    for (let i = 0; i < byteString.length; i++) {
      int8Array[i] = byteString.charCodeAt(i);
    }
    return new Blob([int8Array], { type: mimeType });
  }

  /**
   * Convert base64 to File
   * @param base64 the base64 string
   * @param mimeType the <a href="https://developer.mozilla.org/en-US/docs/Web/HTTP/Basics_of_HTTP/MIME_types/Common_types">MIME type</a> (example 'application/pdf')
   * @param filename the file name
   */
  public static base64ToFile(base64: string, mimeType: string, filename: string): File {
    const fileBlob = ItFileUtils.base64ToBlob(base64, mimeType);
    return new File([fileBlob], filename, { type: mimeType });
  }

  /**
   * Extract the MIME type from base64 string
   * @param base64 the base64 string
   */
  public static getMimeTypeFromBase64(base64: string): string | undefined {
    const mime = base64.match(/data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+).*,.*/);
    return mime?.length ? mime[1] : undefined;
  }
}
