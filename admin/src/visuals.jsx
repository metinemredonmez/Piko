const paths = {
  near: 'M12 22s8-7.6 8-13a8 8 0 0 0-16 0c0 5.4 8 13 8 13Z M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  list: 'M3 6l2 2 4-5M12 6h9M3 13l2 2 4-5M12 13h9M3 20l2 2 4-5M12 20h9',
  bell: 'M6 9a6 6 0 0 1 12 0c0 5 1 6 3 8H3c2-2 3-3 3-8ZM10 21q2 2 4 0M12 2v1',
  search: 'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  check: 'M4 13l5 5L20 6',
  filter:
    'M3 7h10m4 0h4M3 17h4m4 0h10M17 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M11 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  close: 'M5 5l14 14M19 5 5 19',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  leaf: 'M3 20C3 7 9 4 21 3c0 14-5 19-18 17ZM4 20 16 9',
  coffee:
    'M3 9h14v6a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6ZM17 10h2a3 3 0 0 1 0 6h-2M7 2q-2 2 0 4m5-4q-2 2 0 4',
  milk: 'M5 8l4-5h7l3 5v13H5ZM5 8h14M14 8l2-5M14 8v13M8 13h3m-3 3h3',
  oil: 'M10 3h4v5l3 4v9H7v-9l3-4ZM9 3h6M8 13h8M8 18h8',
  pasta: 'M4 9h16l-2 12H6ZM6 9 4 3m5 6-1-7m4 7 1-7m3 7 3-6M9 14h6m-5 3h4',
  yogurt: 'M3 8h18v3H3ZM5 11l2 10h10l2-10M13 8l6-6M10 15h4',
  eggs: 'M5 21c-8-3-1-18 3-18 2 0 4 3 5 6M21 16a5 5 0 1 1-10 0c0-3 3-8 5-8s5 5 5 8Z',
  banana: 'M17 3h4c-1 3 1 6-1 11S9 23 3 18v-2c6 1 16-6 14-13ZM5 18c7 1 14-5 14-10',
  berry:
    'M12 8c8-4 10 1 7 7-5 10-9 9-14 0-3-6-1-11 7-7Zm0 0L8 2m4 6V2m0 6 5-6M8 12h.1m4 1h.1m4-1h.1M12 17h.1',
  jar: 'M6 3h12v4H6ZM7 7l-2 3v9q0 2 2 2h10q2 0 2-2v-9l-2-3M5 11h14M5 17h14',
  soap: 'M8 7V3h6v4l5 4v10H5V11ZM8 7h6M9 11h3M15 16h.1',
  bag: 'M4 7h16l1 14H3ZM8 10V6a4 4 0 0 1 8 0v4',
};
import React from 'react';
export function Pack({ p }) {
  const t = ['berry', 'coffee', 'jar'].includes(p.icon)
    ? 1
    : ['eggs', 'pasta', 'banana'].includes(p.icon)
      ? 3
      : ['soap', 'milk'].includes(p.icon)
        ? 2
        : 0;
  return (
    <span className={'pack c' + t}>
      <svg
        viewBox="0 0 24 24"
        strokeWidth="1.6"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={paths[p.icon] || paths.bag} />
      </svg>
    </span>
  );
}
export function Logo() {
  return (
    <div className="logo">
      <svg viewBox="0 0 40 40">
        <rect width="40" height="40" rx="13" fill="#103C32" />
        <path
          d="M12 31V19C12 7 30 7 30 18C30 27 20 29 15 24"
          stroke="#D5F684"
          fill="none"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <path d="M18 9 Q17 3 11 5Q11 10 18 9" fill="#FFF" />
      </svg>
      piko
    </div>
  );
}
export function MapSketch() {
  return (
    <svg aria-label="Şubelerin temsili yerleşimi" viewBox="0 0 380 184">
      <defs>
        <pattern
          id="urban"
          width="53"
          height="45"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-18)"
        >
          <rect width="49" height="42" rx="5" fill="#e1e5d9" />
          <rect x="5" y="4" width="18" height="34" rx="3" fill="#ecefe5" />
          <rect x="26" y="5" width="18" height="15" rx="3" fill="#ecefe5" />
        </pattern>
      </defs>
      <rect width="380" height="184" fill="#faf9f2" />
      <rect width="380" height="184" fill="url(#urban)" />
      <path d="M0 0H82L94 36L0 66M291 134L374 85L380 184H315" fill="#c0dfab" />
      <path
        d="M-5 98C62 128 56 99 101 116S148 179 209 144S272 91 309 105S382 137 400 110"
        fill="none"
        stroke="#add9e7"
        strokeWidth="19"
      />
      <path
        d="M0 15L137 87L380 14M35 184L133 87L230 0M154 0L199 90L232 184M283 0L308 98L382 159M5 168L248 77L354 184"
        fill="none"
        stroke="#fff"
        strokeWidth="6"
      />
      <circle cx="200" cy="92" r="67" fill="#58936c18" stroke="#70a687" strokeDasharray="5 4" />
      <circle cx="200" cy="92" r="7" fill="#3684ed" stroke="#fff" strokeWidth="3" />
      <g fontWeight="700" fontSize="10" textAnchor="middle">
        {[
          [212, 79],
          [277, 57],
          [153, 46],
          [57, 80],
        ].map(([x, y], i) => (
          <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
            <path
              d="M0 3Q-22 -19 -8 -28A15 15 0 0 1 12 -8L0 3Z"
              fill="#103C32"
              stroke="#fff"
              strokeWidth="1.5"
            />
            <text x="1" y="-13" fill="#D5F684" fontSize="12">
              {i + 1}
            </text>
          </g>
        ))}
      </g>
      <rect x="8" y="158" width="99" height="19" fill="white" rx="6" />
      <text x="17" y="171" fontSize="10" fill="#41594a">
        Temsili yerleşim
      </text>
    </svg>
  );
}
