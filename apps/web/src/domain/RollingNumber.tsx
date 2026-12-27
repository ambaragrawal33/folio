import { useEffect, useRef, useState } from 'react';
import './rolling-number.css';
// Direction affects animation only. Displayed financial values always arrive already calculated.
export function numericDirection(before: string, after: string) {
  const normalize = (s: string) => s.replace(/[^\d.\-]/g, '');
  const a = normalize(before),
    b = normalize(after);
  if (!/^-?\d+(?:\.\d+)?$/.test(a) || !/^-?\d+(?:\.\d+)?$/.test(b)) return 'none';
  const negativeA = a.startsWith('-'),
    negativeB = b.startsWith('-');
  if (negativeA !== negativeB) return negativeB ? 'down' : 'up';
  const [ai = '', af = ''] = a.replace('-', '').split('.'),
    [bi = '', bf = ''] = b.replace('-', '').split('.');
  const left = ai.replace(/^0+(?=\d)/, ''),
    right = bi.replace(/^0+(?=\d)/, '');
  const width = Math.max(af.length, bf.length);
  const compared =
    left.length !== right.length
      ? right.length > left.length
        ? 1
        : -1
      : left !== right
        ? right > left
          ? 1
          : -1
        : af.padEnd(width, '0') === bf.padEnd(width, '0')
          ? 0
          : bf.padEnd(width, '0') > af.padEnd(width, '0')
            ? 1
            : -1;
  return compared === 0 ? 'none' : compared > 0 !== negativeB ? 'up' : 'down';
}
export function RollingNumber({ value }: { value: string }) {
  const previous = useRef(value),
    [from, setFrom] = useState(value);
  useEffect(() => {
    setFrom(previous.current);
    previous.current = value;
  }, [value]);
  const direction = numericDirection(from, value),
    characters = [...value];
  const padding = value.length - from.length;
  return (
    <output className="rolling-number" aria-label={value} aria-live="off">
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="rolling-number-glyphs">
        {characters.map((char, index) => {
          const old = from[index - padding] ?? char;
          const moving = direction !== 'none' && /\d/.test(char) && /\d/.test(old) && old !== char;
          return (
            <span
              key={index + ':' + char + ':' + old}
              className={'rolling-glyph' + (moving ? ' rolling-' + direction : '')}
              data-old={old}
              data-new={char}
            />
          );
        })}
      </span>
    </output>
  );
}
