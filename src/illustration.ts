import { randomSequence } from './config';

export function moonlitIllustration() {
  const random = randomSequence(623);
  const stars = Array.from({ length: 117 }, () => `<circle cx="${(random() * 1000).toFixed(1)}" cy="${(random() * 398).toFixed(1)}" r="${(.32 + random() ** 3 * 1.1).toFixed(2)}" opacity="${(.12 + random() * .48).toFixed(2)}"/>`).join('');
  const grasses = Array.from({ length: 240 }, () => {
    const x = random() * 1000;
    const y = 495 + random() * 213;
    const length = (4 + random() ** 2 * 42) * (y / 700) ** 1.7;
    const bend = (random() - .5) * length;
    return `<path d="M${x} ${y}q${bend * .17} ${-length * .57} ${bend} ${-length}q${-bend * .65} ${length * .65} ${-bend + 2.6} ${length}z" fill="${random() > .4 ? '#3c584f' : '#547166'}" opacity="${.19 + random() * .44}"/>`;
  }).join('');
  return `<svg class="fallback-landscape" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="fallback-sky" x2="0" y2="1"><stop stop-color="#111b2d"/><stop offset=".62" stop-color="#4a596d"/><stop offset="1" stop-color="#233740"/></linearGradient>
      <linearGradient id="fallback-ground" x2="0" y2="1"><stop stop-color="#263f40"/><stop offset="1" stop-color="#0c1d23"/></linearGradient>
      <radialGradient id="fallback-mist"><stop stop-color="#92a3ad" stop-opacity=".27"/><stop offset="1" stop-color="#8493a1" stop-opacity="0"/></radialGradient>
      <clipPath id="fallback-moon"><circle cx="580" cy="144" r="22.5"/></clipPath>
    </defs>
    <rect width="1000" height="700" fill="url(#fallback-sky)"/>
    <g fill="#e8edeb">${stars}</g>
    <circle cx="580" cy="144" r="91" fill="url(#fallback-mist)"/>
    <circle cx="580" cy="144" r="22.5" fill="#d7d5cd"/>
    <image href="${import.meta.env.BASE_URL}art/moon.jpg" x="555" y="119" width="50" height="50" clip-path="url(#fallback-moon)"/>
    <path fill="#596b7b" d="M0 353Q63 311 120 319Q187 340 233 322Q300 281 353 307Q432 361 497 329Q549 304 611 320Q697 343 764 309Q807 277 865 303Q939 334 1000 300V700H0Z"/>
    <path fill="#3d5464" d="M0 400Q98 357 169 380Q243 407 324 353Q375 325 427 352Q492 385 551 373Q636 348 711 381Q776 409 837 362Q932 328 1000 380V700H0Z"/>
    <path fill="#2c4452" d="M0 428Q98 397 172 418Q237 438 327 410Q360 398 415 432Q485 453 546 438Q630 412 688 412Q746 412 814 432Q910 475 1000 429V700H0Z"/>
    <ellipse cx="528" cy="433" rx="490" ry="47" fill="url(#fallback-mist)"/>
    <path fill="url(#fallback-ground)" d="M0 486Q116 430 263 476Q371 508 480 499Q571 487 671 452Q795 417 1000 484V700H0Z"/>
    ${grasses}
  </svg>`;
}

export function bouquetIllustration() {
  const random = randomSequence(8574);
  const flower = (x: number, y: number, scale: number, rotation: number) => {
    const petal = (angle: number, inner: boolean) => {
      const speckles = Array.from({ length: 26 }, () => {
        const offset = (random() - .5) * 48;
        const depth = -24 - random() * 58;
        return `<ellipse cx="${offset.toFixed(2)}" cy="${depth.toFixed(2)}" rx="${(.5 + random() * 1.8).toFixed(2)}" ry="${(.95 + random() * 2).toFixed(2)}" opacity="${(.27 + random() * .49).toFixed(2)}"/>`;
      }).join('');
      return `<g transform="rotate(${angle}) scale(${inner ? '.93 .93' : '1 1.05'})">
        <use href="#tepal" fill="url(#rose-tepal)" stroke="#f8cfce" stroke-width=".75"/>
        <g clip-path="url(#tepal-clip)">
          <path d="M0 0C-10-54 12-100 0-144M0-8C-22-54-18-87-8-130M4-14C22-61 15-97 4-137M-7-18C-34-50-31-86-12-129M3-19C32-53 32-87 9-123" fill="none" stroke="#f1aab6" stroke-width=".9" opacity=".43"/>
          <g fill="#792343">${speckles}</g>
        </g>
      </g>`;
    };
    return `<g transform="translate(${x} ${y}) rotate(${rotation}) scale(${scale})">
      ${[2, 120, 238].map(a => petal(a + random() * 9, false)).join('')}
      ${[61, 180, 303].map(a => petal(a + random() * 9, true)).join('')}
      <ellipse rx="22" ry="17" fill="url(#throat)"/>
      ${[12, 71, 129, 190, 244, 310].map(a => `<g transform="rotate(${a})">
        <path d="M1 2Q-6-28 4-44" fill="none" stroke="#e6c784" stroke-width="2.1"/>
        <ellipse cx="4" cy="-44" rx="4.6" ry="11.1" transform="rotate(58 4 -44)" fill="#8f452f"/>
        <path d="M-2-44q6-5 11-4" fill="none" stroke="#d58756" opacity=".64"/>
      </g>`).join('')}
      <path d="M0 3Q10-6 13-30" fill="none" stroke="#d9cc8a" stroke-width="2.9"/>
      <path d="M8-30Q9-37 14-32Q19-35 19-30Q17-25 11-27Z" fill="#d8c17e"/>
    </g>`;
  };
  const leaves = [
    [263,601,-60,.8],[280,625,62,1.04],[253,544,-62,1.13],[307,584,50,1.04],
    [236,466,-40,.82],[308,489,67,.89],[227,400,-58,.72],[332,433,61,.91],
    [267,382,48,.78],[357,335,45,.84],[175,331,-42,.77],[358,536,75,.79],
    [280,508,-31,.65],[408,281,35,.76],[165,294,-64,.74],
  ];
  return `<svg class="fallback-bouquet" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 550 730">
    <defs>
      <path id="tepal" d="M0 6C-14-2-24-24-34-45C-45-70-36-92-26-109C-19-122-9-133 0-145C10-132 23-122 31-106C43-86 42-65 34-45C24-25 16-2 0 6Z"/>
      <clipPath id="tepal-clip"><use href="#tepal"/></clipPath>
      <radialGradient id="rose-tepal" gradientTransform="matrix(.54 0 0 1 .23 0)" cx=".5" cy=".64" r=".71">
        <stop stop-color="#bd477a"/><stop offset=".4" stop-color="#d9719e"/>
        <stop offset=".69" stop-color="#eab0c3"/><stop offset=".88" stop-color="#f9d9d3"/><stop offset="1" stop-color="#fff3dc"/>
      </radialGradient>
      <radialGradient id="throat"><stop stop-color="#66583e"/><stop offset=".43" stop-color="#aca06b"/><stop offset="1" stop-color="#bb8561" stop-opacity="0"/></radialGradient>
      <linearGradient id="leaf-tone"><stop stop-color="#26382c"/><stop offset=".47" stop-color="#566e4c"/><stop offset=".51" stop-color="#839363"/><stop offset="1" stop-color="#3e5540"/></linearGradient>
      <linearGradient id="bud-tone" x2=".3" y2="1"><stop stop-color="#e9b7b8"/><stop offset=".45" stop-color="#a18070"/><stop offset="1" stop-color="#45563a"/></linearGradient>
      <g id="engraved-leaf">
        <path d="M0 0C-13-24-31-50-22-86C-16-110-4-119 6-137C11-113 32-97 29-68C26-39 8-15 0 0Z" fill="url(#leaf-tone)" stroke="#94a078" stroke-opacity=".44"/>
        <path d="M0 0Q17-63 6-137M8-37Q-7-66-21-78M12-51Q24-75 29-82M12-70Q0-87-11-108M12-87Q20-98 21-102" fill="none" stroke="#b0b489" stroke-width=".8" opacity=".67"/>
      </g>
      <g id="engraved-bud">
        <path d="M0 0C-21-17-29-55-6-90C1-94 10-80 14-71C28-40 18-14 0 0Z" fill="url(#bud-tone)" stroke="#d5ae96" stroke-opacity=".78"/>
        <path d="M0-2Q17-45-5-89M0-4Q-17-50-6-89" fill="none" stroke="#e4baa4" stroke-opacity=".61"/>
      </g>
      <linearGradient id="stem-tone" x2="0" y2="1"><stop stop-color="#a4a57a"/><stop offset=".7" stop-color="#6e8560"/><stop offset="1" stop-color="#333d30"/></linearGradient>
    </defs>
    <g fill="none" stroke="url(#stem-tone)" stroke-linecap="round">
      <path stroke-width="7" d="M269 696C251 529 269 383 267 241M286 689C272 535 197 458 169 351M298 685C305 577 385 496 387 424"/>
      <path stroke-width="4.8" d="M265 671C242 497 163 367 142 230M294 679C314 482 379 398 401 257M276 668C254 599 207 568 198 510"/>
    </g>
    ${leaves.map(([x,y,r,s]) => `<use href="#engraved-leaf" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"/>`).join('')}
    <use href="#engraved-bud" transform="translate(142 230) rotate(-24) scale(.95)"/>
    <use href="#engraved-bud" transform="translate(401 257) rotate(28) scale(.83)"/>
    <use href="#engraved-bud" transform="translate(198 510) rotate(-34) scale(.68)"/>
    ${flower(266, 229, 1.13, -13)}
    ${flower(166, 350, .84, -27)}
    ${flower(387, 424, .93, 18)}
  </svg>`;
}
