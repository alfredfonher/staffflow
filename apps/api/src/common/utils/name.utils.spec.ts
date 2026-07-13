import { normalizeName } from './name.utils';

describe('normalizeName', () => {
  it('normalizes names to accent-free Title Case', () => {
    expect(normalizeName('MSc. MARÍA   ELENA Hernández-Rodríguez')).toBe(
      'Maria Elena Hernandez Rodriguez',
    );
  });

  it('removes multiple academic titles before casing', () => {
    expect(normalizeName('Dra. Ing. JOSÉ de la CRUZ')).toBe('Jose De La Cruz');
  });

  it('treats punctuation as word separators', () => {
    expect(normalizeName('NUÑEZ,PÉREZ;GARCÍA')).toBe('Nunez Perez Garcia');
  });

  it('collapses whitespace and trims outer spaces', () => {
    expect(normalizeName('   ana\t\n  lucía   ')).toBe('Ana Lucia');
  });

  it('returns an empty string for nullish or empty input', () => {
    expect(normalizeName(undefined)).toBe('');
    expect(normalizeName(null)).toBe('');
    expect(normalizeName('')).toBe('');
  });
});
