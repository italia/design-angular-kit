import { ItFileUtils } from './file-utils';

describe('ItFileUtils', () => {
  describe('isFileAccepted', () => {
    const pdf = new File(['x'], 'Relazione.PDF', { type: 'application/pdf' });
    const png = new File(['x'], 'foto.png', { type: 'image/png' });
    const unknown = new File(['x'], 'dati.xyz');

    it.each(['*', '*/*', '', ' '])('should accept any file with "%s"', accept => {
      expect(ItFileUtils.isFileAccepted(pdf, accept)).toBe(true);
      expect(ItFileUtils.isFileAccepted(unknown, accept)).toBe(true);
    });

    it('should match the MIME types of the list', () => {
      expect(ItFileUtils.isFileAccepted(pdf, 'image/png, Application/PDF')).toBe(true);
      expect(ItFileUtils.isFileAccepted(png, 'application/pdf,image/jpeg')).toBe(false);
    });

    it('should match the MIME type wildcards', () => {
      expect(ItFileUtils.isFileAccepted(png, 'image/*')).toBe(true);
      expect(ItFileUtils.isFileAccepted(pdf, 'image/*')).toBe(false);
    });

    it('should match the file extensions', () => {
      expect(ItFileUtils.isFileAccepted(pdf, '.doc,.pdf')).toBe(true);
      expect(ItFileUtils.isFileAccepted(png, '.doc,.pdf')).toBe(false);
    });

    it('should refuse a file of unknown type unless its extension is listed', () => {
      expect(ItFileUtils.isFileAccepted(unknown, 'application/pdf')).toBe(false);
      expect(ItFileUtils.isFileAccepted(unknown, 'application/pdf,.xyz')).toBe(true);
    });
  });
});
