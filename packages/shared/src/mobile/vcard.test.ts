import { describe, expect, it } from 'vitest';
import { parseVCards } from './vcard.js';

// T007 (feature 011, research R6): contact card files as Android phones, iCloud and vCard 4.0 write them.
const qp = (text: string) => [...new TextEncoder().encode(text)].map((b) => `=${b.toString(16).toUpperCase().padStart(2, '0')}`).join('');

describe('parseVCards', () => {
  it('reads vCard 2.1 with quoted-printable UTF-8 names and bare types', () => {
    const file = [
      'BEGIN:VCARD',
      'VERSION:2.1',
      `N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:;${qp('علي')};;;`,
      `FN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:${qp('علي')}`,
      'TEL;CELL:+971501234567',
      'TEL;HOME;VOICE:+97141234567',
      'END:VCARD',
    ].join('\r\n');
    expect(parseVCards(file)).toEqual([
      {
        name: 'علي',
        phones: [
          { value: '+971501234567', types: ['cell'] },
          { value: '+97141234567', types: ['home', 'voice'] },
        ],
      },
    ]);
  });

  it('joins quoted-printable soft line breaks and folded lines', () => {
    const name = qp('Zoë Ångström-Lee');
    const file = [
      'BEGIN:VCARD',
      'VERSION:2.1',
      `FN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:${name.slice(0, 20)}=`,
      `${name.slice(20)}`,
      'TEL;TYPE=CELL:+97150',
      ' 7654321',
      'END:VCARD',
    ].join('\n');
    expect(parseVCards(file)).toEqual([{ name: 'Zoë Ångström-Lee', phones: [{ value: '+971507654321', types: ['cell'] }] }]);
  });

  it('decodes quoted-printable in other character sets', () => {
    const file = ['BEGIN:VCARD', 'VERSION:2.1', 'FN;CHARSET=WINDOWS-1252;ENCODING=QUOTED-PRINTABLE:Ren=E9e', 'TEL:0501234567', 'END:VCARD'].join('\r\n');
    expect(parseVCards(file)[0]?.name).toBe('Renée');
  });

  it('reads vCard 3.0 from iCloud with grouped properties, type lists and escapes', () => {
    const file = [
      '\uFEFFBEGIN:VCARD',
      'VERSION:3.0',
      'N:Khan;Sara;;;',
      'FN:Sara Khan\\, Sales',
      'item1.TEL;type=CELL;type=VOICE;type=pref:+971 50 111 2233',
      'TEL;TYPE=cell,voice:+971 50 111 2233',
      'EMAIL;type=INTERNET:sara@example.com',
      'END:VCARD',
      'BEGIN:VCARD',
      'VERSION:3.0',
      'N:Patel;Ravi;Kumar;Dr.;',
      'TEL;TYPE=WORK:(04) 123 4567',
      'END:VCARD',
    ].join('\r\n');
    expect(parseVCards(file)).toEqual([
      { name: 'Sara Khan, Sales', phones: [{ value: '+971 50 111 2233', types: ['cell', 'voice', 'pref'] }] },
      { name: 'Dr. Ravi Kumar Patel', phones: [{ value: '(04) 123 4567', types: ['work'] }] },
    ]);
  });

  it('reads vCard 4.0 tel URIs', () => {
    const file = ['BEGIN:VCARD', 'VERSION:4.0', 'FN:Mei Lin', 'TEL;VALUE=uri;TYPE="cell,text":tel:+971-50-999-0000;ext=12', 'END:VCARD'].join('\n');
    expect(parseVCards(file)).toEqual([{ name: 'Mei Lin', phones: [{ value: '+971-50-999-0000', types: ['cell', 'text'] }] }]);
  });

  it('skips cards without numbers and keeps a card cut off at the end of the file', () => {
    const file = ['BEGIN:VCARD', 'VERSION:3.0', 'FN:No Phone', 'END:VCARD', 'BEGIN:VCARD', 'VERSION:3.0', 'FN:Cut Off', 'TEL:+971501112222'].join('\n');
    expect(parseVCards(file)).toEqual([{ name: 'Cut Off', phones: [{ value: '+971501112222', types: [] }] }]);
  });

  it('gives a null name when a card has none', () => {
    expect(parseVCards('BEGIN:VCARD\nVERSION:3.0\nTEL:+971501112222\nEND:VCARD')).toEqual([{ name: null, phones: [{ value: '+971501112222', types: [] }] }]);
  });

  it('applies the limits: 10 numbers per person, 1,000 people, names of 120 characters', () => {
    const tels = Array.from({ length: 12 }, (_, i) => `TEL:+9715011100${String(i).padStart(2, '0')}`);
    const one = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${'x'.repeat(200)}`, ...tels, 'END:VCARD'].join('\n');
    const [person] = parseVCards(one);
    expect(person?.phones).toHaveLength(10);
    expect(person?.name).toHaveLength(120);

    const many = Array.from({ length: 1005 }, (_, i) => `BEGIN:VCARD\nVERSION:3.0\nFN:P${i}\nTEL:+97150${String(1000000 + i)}\nEND:VCARD`).join('\n');
    expect(parseVCards(many)).toHaveLength(1000);
  });

  it('ignores lines that are not properties', () => {
    expect(parseVCards('hello\n\nBEGIN:VCARD\nnot a property\nFN:A\nTEL:+971501112222\nEND:VCARD\ntrailing')).toHaveLength(1);
  });
});
