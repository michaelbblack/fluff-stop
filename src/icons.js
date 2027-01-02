// Hand-drawn 48x48 icons. Scents and flowers differ by silhouette as well as colour.
const S = (b, v = 48) => `<svg viewBox="0 0 ${v} ${v}" aria-hidden="true">${b}</svg>`;
const O = 'stroke="#4a2c22" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
const petal = (n, r, w, l, f, c = 24, ex = O) =>
  Array.from(
    { length: n },
    (_, i) =>
      `<ellipse cx="${c}" cy="${c - r}" rx="${w}" ry="${l}" fill="${f}" ${ex} transform="rotate(${(i * 360) / n} ${c} ${c})"/>`,
  ).join('');
// a ring of steam on its way up
const puff = (y, rx, ry) =>
  [
    ['#4a2c22', 8],
    ['#ffffff', 3.8],
  ]
    .map(([c, w]) => `<ellipse cx="24" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="${c}" stroke-width="${w}"/>`)
    .join('');
const crown = (f, c2, kind) => {
  const pts = [
    [9, 27],
    [14, 34],
    [24, 37],
    [34, 34],
    [39, 27],
    [34, 19],
    [24, 16],
    [14, 19],
  ];
  return S(
    `<ellipse cx="24" cy="26.5" rx="15" ry="9.5" fill="none" stroke="#5c9a4a" stroke-width="5"/>` +
      pts
        .map(([x, y], i) =>
          kind === 'daisy'
            ? `<g transform="translate(${x} ${y})">${petal(6, 3.4, 2.2, 3, f, 0, 'stroke="#b98d62" stroke-width=".9"')}<circle r="2.4" fill="${c2}"/></g>`
            : kind === 'poppy'
              ? `<g transform="translate(${x} ${y})"><circle r="5.6" fill="${f}" stroke="#8f2512" stroke-width="1.4"/><circle r="2" fill="#4a2c22"/></g>`
              : `<g transform="translate(${x} ${y})"><circle r="5.8" fill="${f}" stroke="#a52c5f" stroke-width="1.4"/><path d="M-3 0a3 3 0 0 1 6 0a2 2 0 0 1-4 0" fill="none" stroke="#fff" stroke-width="1.4"/></g>`,
        )
        .join(''),
  );
};
const HEART = 'M24 41C10 31 5 24 5 17a9.5 9.5 0 0 1 19-3 9.5 9.5 0 0 1 19 3c0 7-5 14-19 24Z';
/** Hearts in a row, n of them full. of: how many places there are. */
export const heartRow = (n, of = 3) =>
  `<svg class="hrow" viewBox="0 0 ${of * 44 + 4} 48" aria-label="${n} of 3 hearts">${[...Array(of).keys()]
    .map(
      k =>
        `<path transform="translate(${k * 44})" d="${HEART}" ${k < n ? `fill="#ff5f78" ${O}` : 'fill="rgba(74,44,34,.10)" stroke="#4a2c22" stroke-width="2.4" stroke-dasharray="5 4" opacity=".55"'}/>`,
    )
    .join('')}</svg>`;
// the nap pile's three hearts: its own kind, a sheep, a capybara
const NAP_HEARTS = [
  `<path d="M-8 21c-6-3.500-9.500-7-9.500-11 0-6 7-7 9.500-2.500 2.500-4.500 9.500-3.500 9.500 2.500 0 4-3.500 7.500-9.500 11Z" fill="#ff4f73" ${O}/>`,
  `<path d="M24 21c-3 0-3-2.500-4.500-3.500-3-1-3.500-3.500-3.500-5.500-1-3 1-5.500 4-5.500 1.500-2 3 0 4 1.500 1-1.500 2.500-3.500 4-1.500 3 0 5 2.500 4 5.500 0 2-.500 4.500-3.500 5.500-1.500 1-1.500 3.500-4.500 3.500Z" fill="#7f93ff" stroke="#2f2f7a" stroke-width="2.600"/>`,
  `<path d="M56 22c-6-4-9.500-7-9.500-11 0-5 5-6.500 7.500-3.500-.500-3 1-5 2.500-7 3 2.500 3.500 4.500 2.500 7 3-2.500 7 0 7 4s-4 7-10 10.500Z" fill="#ff9a2e" ${O}/>`,
];
/** Which hearts somebody has, side by side. kinds: 1 its own kind + 2 a sheep + 4 a capybara. */
export const heartsOf = kinds => {
  const has = [0, 1, 2].filter(k => (kinds >> k) & 1);
  return `<svg class="hrow" viewBox="0 0 ${has.length * 25 + 2} 25">${has.map((k, n) => `<g transform="translate(${13.5 + n * 25 - (k * 32 - 8)} 1)">${NAP_HEARTS[k]}</g>`).join('')}</svg>`;
};
export const ICON = {
  lavender: S(
    `<path d="M24 44V22" ${O} stroke="#4f8a4a" fill="none"/><path d="M24 40c-6 0-9-4-10-8 6 0 9 3 10 8Zm0-4c5 0 8-3 9-7-6 0-8 3-9 7Z" fill="#7dbb66" ${O}/>` +
      [
        [24, 7, 4.5],
        [18.5, 13, 4.5],
        [29.5, 13, 4.5],
        [24, 16, 5],
        [17.5, 21, 4.8],
        [30.5, 21, 4.8],
        [24, 25, 5],
      ]
        .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#a678f0" stroke="#5a35a8" stroke-width="2"/>`)
        .join(''),
  ),
  mint: S(
    `<path d="M24 44c0-9 0-15 0-22" ${O} fill="none"/><path d="M24 26C10 27 5 18 6 9c10-1 18 5 18 17Z" fill="#5fe0a8" ${O}/><path d="M24 30c13 0 18-8 18-17-10-1-18 5-18 17Z" fill="#3fcf92" ${O}/><path d="M11 13c5 3 9 7 12 12M37 17c-5 3-9 7-12 12" stroke="#1b8a60" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  ),
  yuzu: S(
    `<circle cx="24" cy="26" r="17.5" fill="#ffb81c" ${O}/><circle cx="24" cy="26" r="13.4" fill="#fffbe0"/>` +
      Array.from(
        { length: 6 },
        (_, i) =>
          `<path d="M24 23.6 L18.9 15.6 Q24 12.4 29.1 15.6Z" fill="#ff9d0a" stroke="#ff9d0a" stroke-width="1.4" stroke-linejoin="round" transform="rotate(${i * 60} 24 26)"/>`,
      ).join('') +
      `<path d="M25 9c1-6 8-8 14-6-1 6-8 9-14 6Z" fill="#5fc06a" ${O}/>`,
  ),
  water: S(
    `<path d="M24 5c8 10 14 17 14 25a14 14 0 0 1-28 0c0-8 6-15 14-25Z" fill="#5fcfd8" ${O}/><path d="M16.5 30a7.5 7.5 0 0 0 6 7.4" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  ),
  towel: S(
    `<rect x="7" y="13" width="34" height="24" rx="8" fill="#fff8ec" ${O}/><path d="M7 21c0-5 3-8 8-8h2v24h-2c-5 0-8-3-8-8Z" fill="#fff" ${O}/><path d="M12 25a3 3 0 1 1 3 3" ${O} fill="none"/><path d="M27 14v22M33 14v22" stroke="#ff7a6b" stroke-width="4"/>`,
  ),
  peony: crown('#ff7fb0', '#fff', 'peony'),
  daisy: crown('#fff', '#ffc62e', 'daisy'),
  poppy: crown('#ff6a3d', '#4a2c22', 'poppy'),
  sun: S(
    `<g stroke="#4a2c22" stroke-width="2.2" stroke-linejoin="round">${Array.from({ length: 8 }, (_, i) => `<path d="M24 2.5l4.200 8h-8.400Z" fill="#ff9a4d" transform="rotate(${i * 45} 24 24)"/>`).join('')}<circle cx="24" cy="24" r="11.5" fill="#ffd23f"/></g><path d="M19 23q1.500-2 3 0M26 23q1.500-2 3 0M21 27.500q3 2.500 6 0" stroke="#4a2c22" stroke-width="1.900" fill="none" stroke-linecap="round"/>`,
  ),
  camera: S(
    `<path d="M17 13l3-5h8l3 5" fill="#8a5232" ${O}/><rect x="5" y="13" width="38" height="26" rx="6" fill="#c98a5a" ${O}/><circle cx="24" cy="26" r="9" fill="#fff8ec" ${O}/><circle cx="24" cy="26" r="4.6" fill="#4fc9c4" ${O}/><circle cx="37" cy="19" r="2" fill="#ffd23f"/>`,
  ),
  heart: S(
    `<path d="M24 41C10 31 5 24 5 17a9.5 9.5 0 0 1 19-3 9.5 9.5 0 0 1 19 3c0 7-5 14-19 24Z" fill="#ff7a8a" ${O}/><path d="M12 17a4 4 0 0 1 4-4" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  ),
  star: S(
    `<path d="M24 4.5l5.8 12 13.2 1.8-9.7 9.1 2.4 13.1L24 34.2 12.300 40.500l2.400-13.100L5 18.300l13.200-1.800Z" fill="var(--sf,#ffc845)" ${O}/>`,
  ),
  lantern: S(
    `<path d="M24 3v5" ${O}/><rect x="16" y="7" width="16" height="5" rx="2" fill="#8a5232" ${O}/><path d="M13 12h22c5 7 5 18 0 25H13c-5-7-5-18 0-25Z" fill="var(--sf,#ffbe5c)" ${O}/><path d="M11 20h26M11 29h26" stroke="#d9772e" stroke-width="2"/><rect x="16" y="37" width="16" height="4" rx="2" fill="#8a5232" ${O}/><path d="M24 41v5" ${O}/>`,
  ),
  check: S(
    `<path d="M9 25l10 10 20-22" fill="none" stroke="#4f9a55" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  sparkle: S(`<path d="M24 4c2 12 6 17 20 20-14 3-18 8-20 20-2-12-6-17-20-20C18 21 22 16 24 4Z" fill="#ffd95e" ${O}/>`),
  // the nap pile: a bunny and its one square, the three hearts, no gap on any of the four sides
  napfetch: S(
    `<rect x="4" y="25" width="19" height="19" rx="4" fill="#ff7fae" ${O}/><path d="M8 29h11v11H8Z" fill="none" stroke="#fff8ec" stroke-width="1.800" stroke-dasharray="3 2.500"/><path d="M29 22c-4-9-3-17 0-18 4 0 5 8 5 14 1-6 3-13 7-13 3 2 2 11-2 18Z" fill="#fff" ${O}/><path d="M24 33c0-8 5-13 11-13s10 5 10 12-4 12-10 12-11-4-11-11Z" fill="#fff" ${O}/><path d="M30 32q2 2 4 0M38 32q2 2 4 0" fill="none" stroke="#4a2c22" stroke-width="2.200" stroke-linecap="round"/>`,
  ),
  // wider than the others: each heart over whoever gives it
  naphearts: `<svg viewBox="-24 0 96 48" style="width:200%;margin-left:-50%">${NAP_HEARTS.join('')}<path d="M-14 33c-3-5-2-9 0-9 3 0 4 4 4 8M-2 33c3-5 2-9 0-9-3 0-4 4-4 8" fill="#fff" ${O}/><circle cx="-8" cy="38" r="9" fill="#fff" ${O}/><path d="M-14 38q2 2 4 0M-6 38q2 2 4 0" fill="none" stroke="#4a2c22" stroke-width="2" stroke-linecap="round"/><path d="M24 27c3-2 6 0 6.500 2.500 4 .500 5 4 3.500 6.500 2 3 .500 6.500-3 7-1.500 3.500-5 4.500-7 3-2 1.500-5.500.500-7-3-3.500-.500-5-4-3-7-1.500-2.500-.500-6 3.500-6.500C18 27 21 25 24 27Z" fill="#fffdf7" ${O}/><ellipse cx="24" cy="38" rx="6.500" ry="6" fill="#5b4048"/><path d="M19 37q2 2 4 0M25 37q2 2 4 0" fill="none" stroke="#fff6e2" stroke-width="2" stroke-linecap="round"/><circle cx="48.500" cy="30" r="3.500" fill="#a5673a" ${O}/><circle cx="63.500" cy="30" r="3.500" fill="#a5673a" ${O}/><rect x="45" y="28.500" width="22" height="18.500" rx="8" fill="#a5673a" ${O}/><path d="M50 36q2 2 4 0M58 36q2 2 4 0" fill="none" stroke="#4a2c22" stroke-width="2" stroke-linecap="round"/><rect x="51" y="39.500" width="10" height="6" rx="3" fill="#7a4526"/></svg>`,
  // four full sides, empty corners; and in the corner of the quilt, where the edge does for two of them
  napgap: `<svg viewBox="-28 0 104 48" style="width:217%;margin-left:-58.5%"><g ${O}><rect x="-9" y="2" width="14" height="14" rx="3" fill="#6f8df0"/><rect x="-25" y="17.500" width="14" height="14" rx="3" fill="#ffb81f"/><rect x="7" y="17.500" width="14" height="14" rx="3" fill="#c8743a"/><rect x="-9" y="33" width="14" height="14" rx="3" fill="#6f8df0"/><rect x="-9" y="17.500" width="14" height="14" rx="3" fill="#fff"/></g><path d="M-6 25q2 2 3.500 0M-1.500 25q2 2 3.500 0" fill="none" stroke="#4a2c22" stroke-width="1.900" stroke-linecap="round"/><path d="M38 46V9h34" fill="none" stroke="#8f3a5f" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><path d="M38 44V9h32" fill="none" stroke="#ffd6aa" stroke-width="1.800" stroke-dasharray="3 3.500"/><g ${O}><rect x="43" y="14" width="14" height="14" rx="3" fill="#fff"/><rect x="59" y="14" width="14" height="14" rx="3" fill="#ffb81f"/><rect x="43" y="30" width="14" height="14" rx="3" fill="#6f8df0"/></g><path d="M46 21.500q2 2 3.500 0M50.500 21.500q2 2 3.500 0" fill="none" stroke="#4a2c22" stroke-width="1.900" stroke-linecap="round"/></svg>`,
  two: S(
    `<circle cx="16" cy="17" r="8" fill="#ff8f6b" ${O}/><circle cx="33" cy="17" r="8" fill="#4fc3ff" ${O}/><path d="M4 41c0-8 5-13 12-13s8 3 8.500 5c1-3 4-5 8.500-5 7 0 12 5 12 13Z" fill="#fff8ec" ${O}/>`,
  ),
  flit: S(
    `<path d="M23 24C10 2 2 10 6 20c2 5 8 6 12 5-8 4-9 14-3 16 5 1 8-8 9-15 1 7 4 16 9 15 6-2 5-12-3-16 4 1 10 0 12-5 4-10-4-18-19 4Z" fill="#ffc62e" ${O}/><path d="M24 17v19" stroke="#6b3f1d" stroke-width="5" stroke-linecap="round"/>`,
  ),
  shy: S(
    `<circle cx="24" cy="25" r="17" fill="#ffd9c2" ${O}/><circle cx="13" cy="30" r="4" fill="#ff9fae"/><circle cx="35" cy="30" r="4" fill="#ff9fae"/><path d="M16 23q3 3 6 0M27 23q3 3 6 0" stroke="#4a2c22" stroke-width="2.800" fill="none" stroke-linecap="round"/><path d="M22 32q2-2 4 0" stroke="#4a2c22" stroke-width="2.600" fill="none" stroke-linecap="round"/>`,
  ),
  paw: S(
    `<g fill="#ff9d5c" ${O}><ellipse cx="9" cy="23" rx="4.500" ry="5.500"/><ellipse cx="18.500" cy="13" rx="5" ry="6"/><ellipse cx="29.500" cy="13" rx="5" ry="6"/><ellipse cx="39" cy="23" rx="4.500" ry="5.500"/><path d="M24 22c7 0 13 7 13 13s-6 7-13 6c-7 1-13 0-13-6s6-13 13-13Z"/></g>`,
  ),
  bump: S(
    `<path d="M33 23c7-1 9-7 6-14" fill="none" stroke="#5a3a4a" stroke-width="5" stroke-linecap="round"/><path d="M24 22c9-3 17 3 17 11 0 7-6 10-12 9-2 0-3-1-5-1s-3 1-5 1c-6 1-12-2-12-9 0-8 8-14 17-11Z" fill="#8a6472" ${O}/><path d="M12 23c8 4 16 4 24 0" fill="none" stroke="#3fae6e" stroke-width="4" stroke-linecap="round"/><path d="M24 33v6" fill="none" ${O}/><path d="M6 20c1-3 3-5 5-6M4 11c2-3 5-5 8-6" fill="none" ${O}/>`,
  ),
  zzz: S(
    `<path d="M8 22h13L8 38h14" fill="none" stroke="#4a2c22" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/><path d="M8 22h13L8 38h14" fill="none" stroke="#8f9bff" stroke-width="4.500" stroke-linejoin="round" stroke-linecap="round"/><path d="M28 8h11L28 21h12" fill="none" stroke="#4a2c22" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/><path d="M28 8h11L28 21h12" fill="none" stroke="#c5ccff" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`,
  ),
  kettle: S(
    `<path d="M15 15c0-11 18-11 18 0" ${O} fill="none"/><path d="M10 40c-4-9-2-24 14-24s18 15 14 24Z" fill="#ef7f5f" ${O}/><path d="M37 24l8-5-3 12-4 3Z" fill="#ef7f5f" ${O}/><path d="M18 15h12l-2-4h-8Z" fill="#8a5232" ${O}/><path d="M15 33c-1-5 0-9 4-11" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  ),
  foam: S(
    `<g fill="#fffdf7" ${O}><circle cx="13" cy="30" r="8.5"/><circle cx="35" cy="30" r="8.5"/><circle cx="24" cy="20" r="10"/><circle cx="24" cy="34" r="8.500"/></g><circle cx="20" cy="17" r="2.500" fill="#b9ecf2"/><circle cx="37" cy="7" r="3.500" fill="#d8f6f8" stroke="#4a2c22" stroke-width="2"/>`,
  ),
  leaf: S(
    `<path d="M24 44V26" ${O}/><path d="M24 4l4 9 6-3-1 9 9-2-4 8 4 4-11 2-7 5-7-5-11-2 4-4-4-8 9 2-1-9 6 3Z" fill="#f2893c" ${O}/><path d="M24 30V14M24 26l-8-6M24 26l8-6" stroke="#a8481e" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  ),
  dryer: S(
    `<rect x="5" y="27" width="38" height="13" rx="5" fill="#7ad0cf" ${O}/><path d="M12 33.500h24" stroke="#2c7f86" stroke-width="3.500" stroke-dasharray="3 4" stroke-linecap="round"/><path d="M14 22c-4-5 4-7 0-13M24 22c-4-5 4-7 0-13M34 22c-4-5 4-7 0-13" fill="none" stroke="#ff8a5c" stroke-width="4" stroke-linecap="round"/>`,
  ),
  poof: S(
    `<path d="M24 5l4 6 7-4 1 7 8-1-2 7 6 4-6 4 2 7-8-1-1 7-7-4-4 6-4-6-7 4-1-7-8 1 2-7-6-4 6-4-2-7 8 1 1-7 7 4Z" fill="#fff3df" ${O}/><path d="M17 22q2-3 4 0M27 22q2-3 4 0M20 28q4 3.500 8 0" stroke="#4a2c22" stroke-width="2.200" fill="none" stroke-linecap="round"/>`,
  ),
  brush: S(
    `<rect x="8" y="9" width="32" height="15" rx="7" fill="#ffb55c" ${O}/><path d="M13 26v10M19 26v12M25 26v12M31 26v12M36 26v10" stroke="#4a2c22" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="16.500" r="2.500" fill="#8a5232"/>`,
  ),
  snow: S(
    `<g stroke="#4a2c22" stroke-width="7" stroke-linecap="round">${[0, 60, 120].map(a => `<path d="M24 6v36M24 13l-5-4M24 13l5-4M24 35l-5 4M24 35l5 4" transform="rotate(${a} 24 24)"/>`).join('')}</g><g stroke="#9fe4f7" stroke-width="3.400" stroke-linecap="round" fill="none">${[0, 60, 120].map(a => `<path d="M24 6v36M24 13l-5-4M24 13l5-4M24 35l-5 4M24 35l5 4" transform="rotate(${a} 24 24)"/>`).join('')}</g>`,
  ),
  log: S(
    `<path d="M24 3c2 7 9 9 9 17a9 9 0 0 1-18 0c0-4 2-5 3-9 2 1 3 3 3 5 2-4 3-8 3-13Z" fill="#ff9a3d" ${O}/><path d="M24 15c1 3 4 4 4 7a4 4 0 0 1-8 0c0-3 3-4 4-7Z" fill="#ffe08a"/><rect x="5" y="31" width="38" height="12" rx="6" fill="#a9653f" ${O}/><circle cx="37" cy="37" r="6" fill="#f0c48e" ${O}/><circle cx="37" cy="37" r="2" fill="#a9653f"/>`,
  ),
  wilt: S(
    `<path d="M20 44c0-14 2-24 14-24" stroke="#4a2c22" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M20 44c0-14 2-24 14-24" stroke="#7a9a4a" stroke-width="3.500" fill="none" stroke-linecap="round"/><g transform="translate(36 25) rotate(25)">${petal(6, 5, 4, 5.5, '#d9a0ae', 0)}<circle r="4" fill="#b98a4a" ${O}/></g><path d="M9 6c3 4 5 6 5 9a5 5 0 0 1-10 0c0-3 2-5 5-9Z" fill="#5fcfd8" ${O}/>`,
  ),
  tram: S(
    `<path d="M17 3h14M24 3v6" ${O} fill="none"/><rect x="9" y="9" width="30" height="30" rx="8" fill="#ff8f6b" ${O}/><rect x="14" y="15" width="20" height="11" rx="3" fill="#c9f1f5" ${O}/><circle cx="16.500" cy="32.500" r="2.600" fill="#ffe27a" ${O}/><circle cx="31.500" cy="32.500" r="2.600" fill="#ffe27a" ${O}/><path d="M13 44h22" ${O}/>`,
  ),
  belt: S(
    `<rect x="4" y="26" width="40" height="13" rx="6.500" fill="#6b7a8f" ${O}/><circle cx="11.500" cy="32.500" r="2.600" fill="#dfe8ee"/><circle cx="24" cy="32.500" r="2.600" fill="#dfe8ee"/><circle cx="36.500" cy="32.500" r="2.600" fill="#dfe8ee"/><rect x="8" y="12" width="14" height="13" rx="4" fill="#ffd23f" ${O}/><path d="M28 18h12M35 12.500l6 5.500-6 5.500" fill="none" stroke="#4a2c22" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  roll: S(
    `<circle cx="17" cy="31" r="12.5" fill="#fff" ${O}/><circle cx="35" cy="32" r="8.5" fill="#e9f4ff" ${O}/><circle cx="25" cy="14" r="9.5" fill="#f6fbff" ${O}/><path d="M11 27q3-5 8-5M21 11q2-2 4-2" stroke="#bcd8f0" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
  ),
  ribbon: S(
    `<path d="M4 34C12 8 20 44 28 20S42 12 45 16" fill="none" stroke="#4a2c22" stroke-width="10" stroke-linecap="round"/><path d="M4 34C12 8 20 44 28 20S42 12 45 16" fill="none" stroke="#ff7a8a" stroke-width="5.400" stroke-linecap="round"/><path d="M4 13C16 12 32 30 44 36" fill="none" stroke="#4a2c22" stroke-width="10" stroke-linecap="round"/><path d="M4 13C16 12 32 30 44 36" fill="none" stroke="#ffcf4a" stroke-width="5.400" stroke-linecap="round"/>`,
  ),
  // one for each garden's own plan (plans/)
  fullhouse: S(
    `<g transform="translate(-0.5 0) scale(0.5)" fill="#ff9d5c" stroke="#4a2c22" stroke-width="3.4" stroke-linejoin="round"><ellipse cx="9" cy="23" rx="4.5" ry="5.5"/><ellipse cx="18.5" cy="13" rx="5" ry="6"/><ellipse cx="29.5" cy="13" rx="5" ry="6"/><ellipse cx="39" cy="23" rx="4.5" ry="5.5"/><path d="M24 22c7 0 13 7 13 13s-6 7-13 6c-7 1-13 0-13-6s6-13 13-13Z"/></g><g transform="translate(24.5 0) scale(0.5)" fill="#ff9d5c" stroke="#4a2c22" stroke-width="3.4" stroke-linejoin="round"><ellipse cx="9" cy="23" rx="4.5" ry="5.5"/><ellipse cx="18.5" cy="13" rx="5" ry="6"/><ellipse cx="29.5" cy="13" rx="5" ry="6"/><ellipse cx="39" cy="23" rx="4.5" ry="5.5"/><path d="M24 22c7 0 13 7 13 13s-6 7-13 6c-7 1-13 0-13-6s6-13 13-13Z"/></g><g transform="translate(-0.5 24) scale(0.5)" fill="#ff9d5c" stroke="#4a2c22" stroke-width="3.4" stroke-linejoin="round"><ellipse cx="9" cy="23" rx="4.5" ry="5.5"/><ellipse cx="18.5" cy="13" rx="5" ry="6"/><ellipse cx="29.5" cy="13" rx="5" ry="6"/><ellipse cx="39" cy="23" rx="4.5" ry="5.5"/><path d="M24 22c7 0 13 7 13 13s-6 7-13 6c-7 1-13 0-13-6s6-13 13-13Z"/></g><g transform="translate(24.5 24) scale(0.5)" fill="#ff9d5c" stroke="#4a2c22" stroke-width="3.4" stroke-linejoin="round"><ellipse cx="9" cy="23" rx="4.5" ry="5.5"/><ellipse cx="18.5" cy="13" rx="5" ry="6"/><ellipse cx="29.5" cy="13" rx="5" ry="6"/><ellipse cx="39" cy="23" rx="4.5" ry="5.5"/><path d="M24 22c7 0 13 7 13 13s-6 7-13 6c-7 1-13 0-13-6s6-13 13-13Z"/></g>`,
  ),
  garland: S(
    `<path d="M5 11q19 22 38 0M5 26q19 22 38 0" fill="none" stroke="#5c9a4a" stroke-width="4" stroke-linecap="round"/><g ${O}><circle cx="8" cy="14" r="5" fill="#ff7fb0"/><circle cx="24" cy="21.500" r="5" fill="#fff"/><circle cx="40" cy="14" r="5" fill="#ff6a3d"/><circle cx="8" cy="29" r="5" fill="#ff6a3d"/><circle cx="24" cy="36.500" r="5" fill="#ff7fb0"/><circle cx="40" cy="29" r="5" fill="#fff"/></g>`,
  ),
  sunlight: S(
    `<g ${O}><path d="M24 4v6M7 11l5 5M41 11l-5 5" stroke-width="3.400"/><path d="M11 28a13 13 0 0 1 26 0Z" fill="#ffc62e"/><path d="M3 28h42" stroke-width="3.400"/><path d="M10 35h28M16 42h16" stroke="#ff9a4d" stroke-width="4"/></g>`,
  ),
  tide: S(
    `<path d="M24 4l5.500 11.500 12.500 1.500-9.300 8.600 2.500 12.400L24 32l-11.200 6 2.500-12.400L6 17l12.500-1.500Z" fill="#ff8a68" ${O}/><circle cx="20.500" cy="19.500" r="1.700" fill="#4a2c22"/><circle cx="27.500" cy="19.500" r="1.700" fill="#4a2c22"/><path d="M3 41c4-4 8-4 12 0s8 4 12 0 8-4 18 0" fill="none" stroke="#4a2c22" stroke-width="8" stroke-linecap="round"/><path d="M3 41c4-4 8-4 12 0s8 4 12 0 8-4 18 0" fill="none" stroke="#4fc4d2" stroke-width="4" stroke-linecap="round"/>`,
  ),
  dig: S(
    `<g ${O}><path d="M31 5l12 12-4 4-4-4L23 29l-4-4 12-12-4-4Z" fill="#c98a5c"/><path d="M14 20l14 14c-4 8-12 10-22 8-2-10 0-18 8-22Z" fill="#ff8a68"/></g>`,
  ),
  toes: S(
    `<path d="M15 15C12 2 19 2 20 13h8C29 2 36 2 33 15c3 3 4 7 2 11-2 3-5 4-5 4 5 3 7 8 6 15H12c-1-7 1-12 6-15 0 0-3-1-5-4-2-4-1-8 2-11Z" fill="#fff3df" ${O}/><circle cx="19" cy="21" r="1.900" fill="#4a2c22"/><circle cx="29" cy="21" r="1.900" fill="#4a2c22"/><path d="M2 38c4-4 8-4 11 0s7 4 11 0 7-4 11 0 7 4 11 0V46H2Z" fill="#3fc0cf" fill-opacity=".82"/><path d="M2 38c4-4 8-4 11 0s7 4 11 0 7-4 11 0 7 4 11 0" fill="none" stroke="#1d5f74" stroke-width="3.2" stroke-linecap="round"/>`,
  ),
  tummy: S(
    `<path d="M15 15C12 2 19 2 20 13h8C29 2 36 2 33 15c3 3 4 7 2 11-2 3-5 4-5 4 5 3 7 8 6 15H12c-1-7 1-12 6-15 0 0-3-1-5-4-2-4-1-8 2-11Z" fill="#fff3df" ${O}/><circle cx="19" cy="21" r="1.900" fill="#4a2c22"/><circle cx="29" cy="21" r="1.900" fill="#4a2c22"/><path d="M2 31c4-4 8-4 11 0s7 4 11 0 7-4 11 0 7 4 11 0V46H2Z" fill="#3fc0cf" fill-opacity=".82"/><path d="M2 31c4-4 8-4 11 0s7 4 11 0 7-4 11 0 7 4 11 0" fill="none" stroke="#1d5f74" stroke-width="3.2" stroke-linecap="round"/>`,
  ),
  chin: S(
    `<path d="M15 15C12 2 19 2 20 13h8C29 2 36 2 33 15c3 3 4 7 2 11-2 3-5 4-5 4 5 3 7 8 6 15H12c-1-7 1-12 6-15 0 0-3-1-5-4-2-4-1-8 2-11Z" fill="#fff3df" ${O}/><circle cx="19" cy="21" r="1.900" fill="#4a2c22"/><circle cx="29" cy="21" r="1.900" fill="#4a2c22"/><path d="M2 25c4-4 8-4 11 0s7 4 11 0 7-4 11 0 7 4 11 0V46H2Z" fill="#3fc0cf" fill-opacity=".82"/><path d="M2 25c4-4 8-4 11 0s7 4 11 0 7-4 11 0 7 4 11 0" fill="none" stroke="#1d5f74" stroke-width="3.2" stroke-linecap="round"/>`,
  ),
  steam: S(
    `<g ${O}><path d="M24 5c8 7 8 15 0 21-8-6-8-14 0-21Z" fill="#ffd0e0"/><path d="M8 12c9 1 14 6 16 14C14 28 8 22 8 12ZM40 12c-9 1-14 6-16 14 10 2 16-4 16-14Z" fill="#ff9dbf"/><path d="M12 31q4 5 0 11M24 31q4 5 0 11M36 31q4 5 0 11" fill="none" stroke="#4fb5b0" stroke-width="4"/></g>`,
  ),
  rings: S(
    `${puff(28.5, 17, 5.6)}${puff(17.5, 12, 4.2)}${puff(8, 7, 2.8)}<path d="M4 41c4-3 8-3 12 0s8 3 12 0 8-3 16 0" fill="none" stroke="#4a2c22" stroke-width="7.600" stroke-linecap="round"/><path d="M4 41c4-3 8-3 12 0s8 3 12 0 8-3 16 0" fill="none" stroke="#5fd0de" stroke-width="3.600" stroke-linecap="round"/>`,
  ),
  postcards: S(
    `<g ${O}><rect x="11" y="6" width="32" height="23" rx="3" fill="#ffd9c2" transform="rotate(7 27 17)"/><rect x="4" y="15" width="35" height="26" rx="3" fill="#fffdf4"/><rect x="28" y="19" width="7.500" height="9" rx="1" fill="#ff7a6b"/><path d="M9 34h14M9 29h9"/></g><circle cx="14" cy="22" r="3.500" fill="#4fc9c4" stroke="#4a2c22" stroke-width="2"/>`,
  ),
  ticket: S(
    `<g transform="rotate(-14 24 24)" ${O}><path d="M4 13h40v7.500a4 4 0 0 0 0 8V36H4v-7.500a4 4 0 0 0 0-8Z" fill="#ffe08a"/><path d="M33 14v21" stroke-dasharray="1.500 4.500" stroke-width="2.600"/><g fill="#ff7a6b" stroke="none"><ellipse cx="18.500" cy="28" rx="5" ry="4"/><circle cx="12" cy="23" r="2.200"/><circle cx="16.300" cy="19.500" r="2.300"/><circle cx="21" cy="19.500" r="2.300"/><circle cx="25" cy="23" r="2.200"/></g></g>`,
  ),
  trail: S(
    `<path d="M7 41C2 22 24 34 24 22S40 18 41 8" fill="none" stroke="#4a2c22" stroke-width="2.800" stroke-dasharray="1 5.500" stroke-linecap="round"/><g ${O} fill="#ffe27a"><circle cx="8" cy="39" r="5.500"/><circle cx="23.500" cy="25" r="5.500"/><circle cx="40" cy="9" r="5.500"/></g>`,
  ),
  glowbelt: S(
    `<path d="M24 1.500l3 7.500 8-1.500-4.500 6.500 5 6-8-.500L24 27l-3.500-7.500-8 .500 5-6L13 7.500 21 9Z" fill="#ffe27a" ${O}/><rect x="4" y="30" width="40" height="13" rx="6.500" fill="#6b7a8f" ${O}/><circle cx="11.500" cy="36.500" r="2.600" fill="#7ff3ff"/><circle cx="24" cy="36.500" r="2.600" fill="#7ff3ff"/><circle cx="36.500" cy="36.500" r="2.600" fill="#7ff3ff"/>`,
  ),
  scarf: S(
    `<g ${O}><path d="M27 24l9 15.500-9.500 4.500-6-18Z" fill="#ffe9b0"/><path d="M23.500 33.500l8.500-3.700 2.600 4.700-9.200 4.300Z" fill="#23689c" stroke-width="1.800"/><path d="M5 14c8 5.500 30 5.500 38 0 2.500 6 1 11-3 13.500-8 4-24 4-32 0C4 25 2.500 20 5 14Z" fill="#ffe9b0"/><path d="M10.500 16.700l5.500 1.200-1 12-5.500-1.700ZM21 18.300h6v12h-6ZM32 17.900l5.500-1.200 1 11.500-5.500 1.700Z" fill="#23689c" stroke-width="1.800"/></g>`,
  ),
  mark: S(
    `<path d="M15 17c-5-4 3-7-1-12M24 15c-5-4 3-7-1-12M33 17c-5-4 3-7-1-12" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/><ellipse cx="10" cy="26" rx="4" ry="5" fill="currentColor"/><ellipse cx="19" cy="22.500" rx="4" ry="5" fill="currentColor"/><ellipse cx="29" cy="22.500" rx="4" ry="5" fill="currentColor"/><ellipse cx="38" cy="26" rx="4" ry="5" fill="currentColor"/><path d="M24 29c7 0 13 6 13 11s-6 5-13 4c-7 1-13 1-13-4s6-11 13-11Z" fill="currentColor"/>`,
  ),
};
