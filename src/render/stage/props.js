// Scenery, food, equipment, cats and the arrest. Functions return SVG markup.
import { ink, thin } from './draw.js';
import { FIST } from './parts.js';

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const STRIPES = Array.from({ length: 8 }, (_, i) => { const x = -10 + i * 196, y = 566 - i * 4.8; return `M${x} ${y}L${x + 94} ${y - 2.3}V${y + 29.7}L${x} ${y + 32}Z`; }).join('');
export const BACKGROUND = `  <g transform="translate(290 -81) scale(1.17)">
  <g>
    <rect x="-3000" y="-3000" width="8000" height="3440" fill="#a9dcea"/><rect x="-3000" y="500" width="8000" height="3000" fill="#86868a"/>
    <circle cx="700" cy="90" r="46" fill="#fff0a0" class="ink"/>
    <path d="M-10 320C130 230 270 290 420 240S720 190 910 250S1280 200 1460 270V480H-10Z" fill="#d9b978" class="ink"/>
    <path d="M1290 380L1310 190M1420 380L1400 190M1300 310L1410 230M1412 310L1302 230" class="thin" style="stroke-width:8"/>
    <path d="M1290 196V120H1420V196Z" fill="#b98b52" class="ink"/><path d="M1310 166V134H1400V166Z" fill="#33301f" class="ink"/><path d="M1268 124L1355 66L1444 124Z" fill="#7b8f45" class="ink"/>
    <path d="M300 390L420 220L580 390Z" fill="#94a558" class="ink"/><path d="M420 220L580 390H490Z" fill="#6f8040" class="ink"/><path d="M392 390L420 276L454 390Z" fill="#2f3a1e" class="ink"/>
    <path d="M940 390L1040 250L1180 390Z" fill="#94a558" class="ink"/><path d="M1040 250L1180 390H1104Z" fill="#6f8040" class="ink"/>
    <path d="M-10 356L180 368L500 374L960 372L1460 350V480H-10Z" fill="#f1edcb" class="ink"/><path d="M-10 440H1460V480H-10Z" fill="#cfcaa0"/>
    <path class="thin" d="M165 368V476M354 372V476M528 374V476M720 374V476M914 373V476M1112 366V476M1300 358V476M40 404h50M240 412h60M990 410l30 14l-12 20M1180 400h56M410 406l16 18l-20 18M760 420h44"/>
    <path d="M-10 477H1460V910H-10Z" fill="#86868a" class="ink"/><path d="M-10 620Q360 570 720 630T1460 610V910H-10Z" fill="#74747a"/>
  </g>
  <g id="jeep"><g>
    <path d="M48 398V364H150L176 398" fill="none" class="ink" style="stroke-width:7"/><path d="M152 366L174 398H156Z" fill="#d8f0f2" class="ink"/>
    <path d="M30 396L26 330" class="ink"/><circle cx="104" cy="384" r="13" fill="#e0a36c" class="ink"/><path d="M90 380q14 -20 28 0Z" fill="#4e7a3c" class="ink"/><path d="M88 402q16 -14 34 0V418H88Z" fill="#6f8040" class="ink"/>
    <path d="M14 402H252V452H14Z" fill="#7b8f45" class="ink"/><path d="M14 434H252V452H14Z" fill="#5c6e31"/><path d="M176 402V452M120 404V450" class="thin"/>
    <path d="M222 402H254V446H222Z" fill="#94a558" class="ink"/><path class="thin" d="M232 412v24M240 412v24M247 412v24"/><circle cx="16" cy="416" r="18" fill="#2a2a28" class="ink"/><circle cx="16" cy="416" r="7" fill="#c9c9bd"/>
    <path d="M140 420l5 9l10 1l-7 7l2 10l-10 -5l-10 5l2 -10l-7 -7l10 -1Z" fill="#fff"/>
    <circle cx="66" cy="456" r="24" fill="#2a2a28" class="ink"/><circle cx="206" cy="456" r="24" fill="#2a2a28" class="ink"/><circle cx="66" cy="456" r="10" fill="#c9c9bd" class="ink"/><circle cx="206" cy="456" r="10" fill="#c9c9bd" class="ink"/>
  </g></g>
  <g><path d="M-10 566L1460 530V562L-10 598Z" fill="#fff" class="ink"/><path d="${STRIPES}" fill="#cf2a1e"/></g>
  </g>

  <g id="kitchen">
    <path d="M-3000 -3000H300V910H-3000Z" fill="#7f8f96" class="ink"/>
    <path class="thin" style="stroke:#5f6d73;stroke-width:4" d="M12 -3000V900M286 -3000V900"/>
    <path d="M18 170H282V700H18Z" fill="#3b3630" class="ink"/>
    <path d="M18 300H282V316H18Z" fill="#8a5f36" class="ink"/>
    <path d="M30 300V262H74V300Z" fill="#b9c0c0" class="ink"/><path d="M26 262H78V252H26Z" fill="#d5dada" class="ink"/><path d="M228 300V270H268V300Z" fill="#cf4a2e" class="ink"/><path d="M234 276H262V292H234Z" fill="#fffbd0"/>
    <path d="M8 116H292V172H8Z" fill="#4d5a3a" class="ink"/><text x="150" y="156" text-anchor="middle" direction="rtl" font-family="Rubik, Arial" font-weight="900" font-size="36" fill="#fffbd0">מטבח</text>
    <g id="cook" clip-path="url(#hatch)"></g>
  </g>
`;

// One steel tray of food, drawn at its own origin. The food group slides down as the stock drops.
export function trayArt(i) {
  const x = 0, w = 258; let o = ink(`M${x + 8} 752H${x + w - 8}L${x + w} 910H${x}Z`, '#59595d'), p = '';
  if (i === 0) for (let r = 0; r < 5; r += 1) for (let k = 0; k < 8; k += 1) { const a = x + 22 + k * 30 + (r % 2) * 10 + rnd() * 8, b = 756 + r * 31 - Math.sin(k / 7 * Math.PI) * 22; p += `<circle cx="${Math.min(a, x + w - 18)}" cy="${b}" r="20" fill="${['#a85f28', '#c4762f', '#8a4a20', '#e0942f'][Math.floor(rnd() * 4)]}" class="ink" style="stroke-width:3"/>${thin(`M${a - 8} ${b - 6}l6 5l-2 6m10 -2l4 4`)}`; }
  if (i === 1) { p = ink(`M${x + 14} 900V770Q${x + w / 2} 716 ${x + w - 14} 770V900Z`, '#e0a91e'); for (let k = 0; k < 70; k += 1) { const u = rnd(), a = x + 34 + u * (w - 68), b = 742 + rnd() * 150 + Math.abs(u - .5) * 30; p += `<path transform="translate(${a} ${b}) rotate(${rnd() * 130 - 65})" d="M-7 -34H7V34H-7Z" fill="${['#ffe14a', '#ffd21f', '#fff08a'][k % 3]}" class="ink" style="stroke-width:3"/>`; } }
  if (i === 2) { p = ink(`M${x + 14} 900V772Q${x + w / 2} 700 ${x + w - 14} 772V900Z`, '#2f7d22'); for (let k = 0; k < 75; k += 1) { const u = rnd(), a = x + 32 + u * (w - 64), b = 748 + rnd() * 146 + Math.abs(u - .5) * 34, red = k % 5 < 2; p += `<path transform="translate(${a} ${b}) rotate(${rnd() * 90})" d="${red ? 'M-12 -10L11 -12L13 10L-10 12Z' : 'M-15 0Q0 -17 16 0Q0 13 -15 0Z'}" fill="${red ? '#d8301f' : ['#4f9a35', '#1f5f18', '#6fb548'][k % 3]}" class="ink" style="stroke-width:2.5"/>`; } }
  if (i === 3) p = ink(`M${x + 14} 900V774Q${x + 60} 744 ${x + 110} 752Q${x + 128} 724 ${x + 146} 750Q${x + 210} 742 ${x + w - 14} 774V900Z`, '#f0dca0') + `<path d="M${x + 50} 800Q${x + 130} 762 ${x + 206} 800Q${x + 200} 850 ${x + 130} 852Q${x + 58} 850 ${x + 50} 800Z" fill="#d9b95f" class="ink" style="stroke-width:3"/><path d="M${x + 78} 806Q${x + 130} 782 ${x + 180} 808Q${x + 150} 832 ${x + 96} 828Z" fill="#8fae2c"/>` + thin(`M${x + 34} 784q40 -24 80 -20M${x + 160} 770q40 2 66 20M${x + 36} 866q90 24 180 0`) + [[112, 806], [136, 814], [152, 800]].map((q) => `<circle cx="${x + q[0]}" cy="${q[1]}" r="9" fill="#e8c27a" class="ink" style="stroke-width:3"/>`).join('');
  return `<clipPath id="tray${i}"><rect x="0" y="690" width="${w}" height="220"/></clipPath>${o}<g clip-path="url(#tray${i})"><g data-food="${i}">${p}</g></g>`;
}

// The pita pile; the top one hides while the player holds it.
export const PITA_PILE = [0, 1, 2, 3, 4, 5].map((k) => `<g data-pile="${k}" transform="translate(${1590 + (k % 2) * 8} ${-k * 23})">${ink('M0 868Q-2 836 88 834Q184 836 186 868Q178 900 92 900Q8 900 0 868Z', '#eec27c')}<path d="M12 880Q92 900 174 874Q160 896 92 896Q26 896 12 880Z" fill="#cf9a50"/>${thin('M60 850q16 -5 30 0')}</g>`).join('');

export const POST = ink('M1592 -3000H5000V710H1592Z', '#a87c4c') + thin('M1592 110H5000M1592 226H5000M1592 462H5000M1592 580H5000M1700 -10V110M1850 110V226M1660 226V300M1790 462V580M1650 580V700', 'stroke:#6d4c29;stroke-width:4') + thin('M1612 60h30M1880 170h40M1620 420h24M1900 440h30M1610 540h20', 'stroke:#8a6238')
  + ink('M1606 336H1956V360H1606Z', '#6f8040') + ink('M1636 360L1636 396L1666 360ZM1926 360L1926 396L1896 360Z', '#5c6e31')
  + `<g data-action="tape"><g id="tapeBox">
    ${ink('M1668 146V112Q1668 92 1690 92H1872Q1894 92 1894 112V146H1874V120Q1874 112 1864 112H1698Q1688 112 1688 120V146Z', '#3d4a2c')}
    ${ink('M1618 146H1944L1950 336H1612Z', '#8c9a52')}${ink('M1618 146H1944L1945 172H1617Z', '#a8b56c')}<path d="M1920 172L1945 172L1950 336H1900Z" fill="#6f8040"/>
    ${thin('M1904 112L1938 20', 'stroke-width:6')}<circle cx="1939" cy="18" r="7" fill="#d5dada" class="ink"/>
    ${[1670, 1892].map((x) => `<g data-speaker="${x}"><circle cx="${x}" cy="262" r="50" fill="#3a3a38" class="ink"/><circle cx="${x}" cy="262" r="35" fill="#59595d" class="ink" style="stroke-width:3"/><circle cx="${x}" cy="262" r="14" fill="#2a2a28" class="ink"/>${thin(`M${x - 24} 246l48 32M${x - 24} 278l48 -32`, 'stroke:#2a2a28')}</g>`).join('')}
    ${ink('M1726 206H1836V274H1726Z', '#fffbd0')}${ink('M1736 222H1826V262H1736Z', '#2a2a28')}
    ${[1760, 1802].map((x) => `<g data-reel="${x}"><circle cx="${x}" cy="242" r="13" fill="#fff" class="ink" style="stroke-width:3"/>${thin(`M${x} 229V255M${x - 11} 235L${x + 11} 249M${x - 11} 249L${x + 11} 235`)}</g>`).join('')}
    ${[0, 1, 2, 3, 4].map((k) => ink(`M${1728 + k * 22} 288h18v22h-18Z`, k === 0 ? '#cf2a1e' : '#d5dada', 'style="stroke-width:3"')).join('')}
    ${[0, 1, 2, 3, 4].map((k) => `<circle data-led="${k}" cx="${1741 + k * 20}" cy="188" r="6" class="ink" style="stroke-width:2.5"/>`).join('')}
    
  </g></g>
  <g data-action="radio"><g id="radioBox">
    <path d="M1916 494C1924 440 1944 420 1930 372" fill="none" stroke="#14140f" stroke-width="7" stroke-linecap="round"/>
    ${ink('M1776 494H1944V700H1776Z', '#6f8040')}${ink('M1776 494H1944V528H1776Z', '#8c9a52')}<path d="M1920 528H1944V700H1920Z" fill="#4f5d2a"/>
    ${ink('M1790 538H1864V572H1790Z', '#1f2a1a')}<text id="freq" x="1827" y="563" text-anchor="middle" direction="ltr" font-family="Barlow Condensed, Rubik, Arial" font-weight="700" font-size="24" fill="#b6f06a">46.75</text>
    ${[[1892, 554, 18], [1806, 602, 15], [1850, 602, 15]].map(([x, y, n]) => `<circle cx="${x}" cy="${y}" r="${n}" fill="#2a2a28" class="ink"/><path d="M${x} ${y}L${x + n * .5} ${y - n * .7}" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`).join('')}
    <circle id="radioLamp" cx="1896" cy="602" r="9" class="ink"/>${thin('M1792 636H1908M1792 650H1908M1792 664H1908M1792 678H1908', 'stroke-width:5')}
    ${ink('M1800 502L1876 500V522L1800 524Z', '#fffbd0')}<text id="radioSign" x="1838" y="518" text-anchor="middle" direction="rtl" font-family="Rubik, Arial" font-weight="900" font-size="17">קשר</text>
  </g><path d="M1776 660C1750 690 1740 650 1758 640C1730 640 1728 610 1752 606" fill="none" stroke="#14140f" stroke-width="7"/><g id="handset">${ink('M1736 466Q1762 452 1786 468L1782 496Q1770 504 1770 520V580Q1772 592 1786 600L1782 630Q1756 640 1734 624L1738 596Q1746 588 1746 574V522Q1746 506 1734 496Z', '#3a3a38')}${thin('M1746 472l26 4M1746 620l26 -4', 'stroke:#8a8a86')}</g></g>`
  + ink('M1640 394H1708V412H1640Z', '#b9c0c0');
// Origin of the spatula = its hook on the wall.
export const SPATULA = `${ink('M-9 0Q0 -10 9 0L8 128H-8Z', '#a5602c')}<circle cx="0" cy="10" r="4" fill="#14140f"/>${ink('M-5 126H5L7 172H-7Z', '#b9c0c0')}${ink('M-34 172Q0 162 34 172L40 256Q0 266 -40 256Z', '#d5dada')}${['M-20 186H-11L-13 240H-23Z', 'M-4 186H4V240H-4Z', 'M11 186H20L23 240H13Z'].map((d) => ink(d, '#59595d', 'style="stroke-width:3"')).join('')}`;
// Laid over the tape player and the radio during service shifts, where they don't work.
const STEAM = (x, y) => [0, 1, 2].map((k) => `<g data-smoke="${k}" data-x="${x}" data-y="${y}"><path d="M-14 10Q-30 8 -24 -6Q-22 -22 -6 -18Q4 -30 16 -18Q30 -14 24 0Q22 14 6 10Q-4 18 -14 10Z" fill="#59595d" class="ink" style="stroke-width:3"/></g>`).join('');
export const BROKEN_TAPE = `${thin('M1740 208L1764 234L1750 246L1786 274M1764 234L1800 224L1834 238M1640 226L1672 258L1660 276L1694 304', 'stroke-width:4')}
  ${ink('M1752 262C1740 300 1776 306 1764 340C1752 372 1800 380 1788 410L1796 412C1810 380 1764 372 1774 342C1786 306 1752 300 1762 264Z', '#6a421d', 'style="stroke-width:2.5"')}
  ${ink('M1800 262C1816 296 1786 310 1802 346C1812 372 1786 384 1800 400L1808 396C1796 384 1822 372 1812 344C1796 310 1826 296 1810 262Z', '#6a421d', 'style="stroke-width:2.5"')}
  ${thin('M1892 262L1908 236L1888 222L1912 200L1894 184L1916 166', 'stroke:#d5dada;stroke-width:7')}<circle cx="1918" cy="162" r="9" fill="#cf2a1e" class="ink"/>
  ${ink('M1846 150L1936 182L1928 204L1838 172Z', '#d8d0b4')}${thin('M1860 160l-5 14M1880 168l-5 14M1900 175l-5 14M1918 181l-4 13', 'stroke:#a59c7c')}${STEAM(1700, 130)}`;
export const BROKEN_RADIO = `${ink('M1790 538H1864V572H1790Z', '#14140f')}${thin('M1794 542L1822 556L1814 562L1846 570M1822 556L1858 544', 'stroke:#d5dada;stroke-width:3')}
  ${thin('M1880 500L1904 530L1892 544L1922 578M1784 612L1812 634L1806 652L1836 676', 'stroke-width:4')}
  ${ink('M1846 600L1940 636L1932 660L1838 624Z', '#d8d0b4')}${thin('M1862 610l-6 15M1884 619l-6 15M1906 627l-6 15M1924 634l-5 14', 'stroke:#a59c7c')}
  ${thin('M1908 498C1916 476 1900 466 1912 448M1922 496C1936 480 1924 470 1938 456', 'stroke:#cf2a1e;stroke-width:5')}<circle cx="1912" cy="446" r="5" fill="#ffd83a" class="ink"/><circle cx="1939" cy="454" r="5" fill="#ffd83a" class="ink"/>${STEAM(1850, 470)}`;
export const HOOK = { x: 1674, y: 408 };

export function catArt(kind) {
  const big = kind === 'big', F = big ? '#33343f' : '#ee9436', D = big ? '#1f2028' : '#b85c17', L = big ? '#555765' : '#ffe6bd', eye = big ? '#ffd83a' : '#f6ffd9';
  const stripes = big ? '' : `<path d="M-62 -60l26 8l-24 8ZM-60 -34l26 4l-24 8ZM62 -60l-26 8l24 8ZM60 -34l-26 4l24 8Z" fill="${D}"/>`;
  const head = big ? 'M-92 -150C-112 -136 -100 -126 -108 -114C-96 -112 -96 -102 -84 -98C-50 -78 50 -78 84 -98C96 -102 96 -112 108 -114C100 -126 112 -136 92 -150C86 -200 46 -212 0 -212C-46 -212 -86 -200 -92 -150Z' : 'M-74 -150C-80 -106 -40 -90 0 -90C40 -90 80 -106 74 -150C72 -188 40 -198 0 -198C-40 -198 -72 -188 -74 -150Z';
  const ear = 'style="stroke-width:2.5"';
  return `<g data-cat="${kind}" visibility="hidden">
    <g data-c="spikes">${ink('M-70 -10L-112 -24L-86 -44L-124 -70L-88 -84L-116 -126L-74 -122L-88 -172L-46 -150L-36 -196L0 -160L36 -196L46 -150L88 -172L74 -122L116 -126L88 -84L124 -70L86 -44L112 -24L70 -10Z', F)}</g>
    <g data-c="tail">${ink('M46 -10C104 0 136 -56 108 -100C96 -118 74 -106 84 -86C98 -56 74 -38 44 -42Z', F)}${ink('M108 -100C96 -118 74 -106 84 -86L92 -76L114 -84Z', big ? '#fff' : D)}</g>
    ${ink('M-58 0C-88 -44 -52 -112 0 -114C52 -112 88 -44 58 0Z', F)}<path d="M30 -106C80 -84 80 -30 58 0H34C56 -30 56 -76 30 -106Z" fill="${D}"/>${stripes}${ink('M-34 0C-46 -40 -24 -74 0 -74C26 -74 46 -40 34 0Z', L, 'style="stroke-width:3"')}
    ${big ? ink('M-50 -92Q0 -66 50 -92L48 -76Q0 -50 -48 -76Z', '#cf2a1e') + [-30, -10, 12, 32].map((x) => ink(`M${x - 7} -74L${x} -58L${x + 7} -74Z`, '#d5dada', ear)).join('') : ''}
    <g data-c="head">
      ${ink(big ? 'M-84 -170L-98 -242L-38 -206Z' : 'M-68 -166L-80 -226L-28 -194Z', F)}${ink(big ? 'M-78 -184L-86 -222L-54 -204Z' : 'M-64 -180L-70 -208L-44 -194Z', '#f29a9a', ear)}
      ${ink(big ? 'M84 -170L100 -242L40 -206Z' : 'M68 -166L82 -222L66 -210L60 -222L50 -206L28 -194Z', F)}${ink(big ? 'M78 -184L88 -222L56 -204Z' : 'M64 -180L64 -196L46 -194Z', '#f29a9a', ear)}
      ${ink(head, F)}<path d="M36 -192C70 -176 74 -120 40 -96L${big ? '84 -98C112 -130 96 -190 60 -206' : '62 -108C86 -140 72 -182 50 -194'}Z" fill="${D}"/>
      ${big ? '' : `<path d="M-12 -197L-6 -172L0 -190L6 -172L12 -197ZM-73 -146l22 4l-20 8ZM73 -146l-22 4l20 8Z" fill="${D}"/>`}
      <g data-c="jaw">${ink('M-28 -112Q0 -100 28 -112Q26 -74 0 -72Q-26 -74 -28 -112Z', '#5a0f12')}${ink('M-14 -84Q0 -96 14 -84Q8 -74 0 -74Q-8 -74 -14 -84Z', '#e8606a', ear)}</g>
      ${ink('M0 -128C-40 -136 -52 -98 -18 -96Q-4 -96 0 -106Q4 -96 18 -96C52 -98 40 -136 0 -128Z', L)}${big ? ink('M-20 -97L-14 -78L-7 -98ZM20 -97L14 -78L7 -98Z', '#fffbe6', 'style="stroke-width:3"') : ink('M8 -98L13 -84L19 -97Z', '#fffbe6', ear)}
      ${ink('M-11 -138Q0 -144 11 -138L0 -124Z', '#f27e8c')}${thin('M-40 -116L-92 -126M-40 -108L-92 -104M40 -116L92 -126M40 -108L92 -104', 'stroke:' + (big ? '#e8e8df' : '#14140f'))}
      <ellipse cx="${big ? -36 : -28}" cy="-158" rx="${big ? 23 : 21}" ry="${big ? 19 : 26}" fill="${eye}" class="ink"/><ellipse cx="${big ? 36 : 26}" cy="-160" rx="${big ? 23 : 25}" ry="${big ? 19 : 31}" fill="${eye}" class="ink"/>
      <ellipse data-c="pupil" cx="${big ? -32 : -18}" cy="-156" rx="${big ? 4.5 : 8}" ry="${big ? 15 : 10}" fill="#14140f"/><ellipse data-c="pupil" cx="${big ? 32 : 14}" cy="-158" rx="${big ? 4.5 : 8}" ry="${big ? 15 : 10}" fill="#14140f"/>
      ${big ? ink('M-68 -186L-10 -166L-14 -156L-66 -172Z', D) + ink('M68 -188L10 -168L14 -158L66 -174Z', D) + '<path d="M50 -200L64 -134M46 -186l18 -5M50 -166l18 -5M54 -148l16 -4" stroke="#f29a9a" stroke-width="5" stroke-linecap="round"/>' : ''}
      <g data-c="bite"><circle cx="-12" cy="-92" r="14" fill="#c4762f" class="ink"/></g>
    </g>
    ${[-30, 30].map((x) => `<g data-c="paw">${ink(`M${x - 22} 4Q${x - 24} -22 ${x} -22Q${x + 24} -22 ${x + 22} 4Q${x} 12 ${x - 22} 4Z`, L)}${thin(`M${x - 7} 4v-11M${x + 7} 4v-11`)}</g>`).join('')}
  </g>`;
}

const mine = (d) => ink(d, '#eab07c'), myFist = FIST.replaceAll('class="skin ink"', 'class="ink" fill="#eab07c"');
const ring = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><ellipse rx="54" ry="20" fill="none" stroke="#14140f" stroke-width="24"/><ellipse rx="54" ry="20" fill="none" stroke="#d5dada" stroke-width="15"/></g>`;
const LINKS = [[916, 816, 22], [959, 828, 8], [1002, 828, -8], [1045, 816, -22]];
export const CUFFED = mine('M640 960L806 730L902 786L800 960Z') + '<path d="M868 766L902 786L800 960H744Z" fill="#c98f5c"/>' + mine('M1320 960L1154 730L1058 786L1160 960Z') + '<path d="M1188 776L1154 730L1250 862L1320 960H1270Z" fill="#c98f5c"/>'
  + `<g transform="translate(866 700) rotate(26) scale(1.65)">${myFist}</g><g transform="translate(1094 700) rotate(-26) scale(-1.65 1.65)">${myFist}</g>` + ring(838, 790, 32) + ring(1122, 790, -32)
  + LINKS.map(([x, y, a]) => `<g transform="rotate(${a} ${x} ${y})" fill="none"><ellipse cx="${x}" cy="${y}" rx="27" ry="12" stroke="#14140f" stroke-width="16"/><ellipse cx="${x}" cy="${y}" rx="27" ry="12" stroke="#d5dada" stroke-width="8"/></g>`).join('');
export const SHOUT = ink('M640 40Q640 8 676 8H1200Q1236 8 1236 40V96Q1236 128 1200 128H1010L980 168L944 128H676Q640 128 640 96Z', '#fff') + '<text x="938" y="90" text-anchor="middle" direction="rtl" font-family="Rubik, Arial" font-weight="900" font-size="58" fill="#cf2a1e">אתם באים איתנו!</text>';
export const BARS = Array.from({ length: 23 }, (_, n) => n - 6).map((k) => `<path d="M${40 + k * 180} -1500H${84 + k * 180}V2500H${40 + k * 180}Z" fill="#59595d" class="ink"/><path d="M${50 + k * 180} -1500V2500" stroke="#a3a3a6" stroke-width="9"/>`).join('') + ink('M-3000 120H5000V170H-3000Z', '#6d6d72') + ink('M-3000 730H5000V780H-3000Z', '#6d6d72') + `<g transform="rotate(-4 980 450)">${ink('M610 330H1350V560H610Z', '#ffd83a')}<text x="980" y="492" text-anchor="middle" direction="rtl" font-family="Rubik, Arial" font-weight="900" font-size="150" fill="#14140f">לכלא!</text></g>`;

// One flying piece of each food.
export const PIECES = [
  (k) => `<circle r="16" fill="${k % 2 ? '#a85f28' : '#c4762f'}" class="ink"/>`,
  (k) => ink('M-6 -28H6V28H-6Z', k % 2 ? '#ffe14a' : '#ffd21f'),
  (k) => ink('M-12 -10L11 -12L13 10L-10 12Z', k % 2 ? '#d8301f' : '#4f9a35'),
  () => ink('M-18 2Q-10 -18 4 -12Q22 -12 18 4Q10 18 -4 12Q-18 14 -18 2Z', '#f0dca0'),
];

export const WAVES = [0, 1, 2, 3, 4, 5, 6].map((k) => `<g data-note="${k}" opacity="0" pointer-events="none">${k % 2 ? ink('M-16 16Q-30 10 -28 22Q-18 32 -8 18V-18L22 -26V8Q8 4 10 16Q20 26 30 12V-44L-16 -32Z', ['#ffd83a', '#cf2a1e', '#2456b8'][k % 3]) : ink('M-4 16Q-20 10 -18 24Q-6 34 6 18V-20Q22 -16 20 -2Q32 -26 6 -42H-4Z', ['#ffd83a', '#4f9a35', '#e07b1e'][k % 3])}</g>`).join('') + '<circle data-wave="1" cx="1930" cy="372" r="20" fill="none" stroke="#cf2a1e" stroke-width="7" opacity="0" pointer-events="none"/>'.repeat(3);
