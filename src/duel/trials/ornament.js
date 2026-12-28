// Single-stroke motifs on a 64-unit grid, mirrored in the field effects.
const marks={
 echo:'M15 42C10 34 11 24 19 17M46 12C56 20 58 31 54 41M21 50Q31 57 43 50M7 29Q7 16 19 9M38 9Q53 13 56 26M50 49Q41 59 29 58M23 40Q15 30 26 21T43 25L46 33M18 45Q33 49 38 38L41 32M21 31L31 25 40 32 30 38Z',
 weave:'M10 12C40 10 26 48 54 52M10 52C40 54 26 16 54 12M8 20C28 20 23 49 44 56M8 44C28 44 23 15 44 8M48 24L55 31 48 38M18 27L12 32 18 37',
 star:'M32 4L37 24 56 12 42 30 60 34 40 38 50 54 34 43 30 60 26 42 8 53 21 35 4 32 22 27 15 13 29 24Z M32 23L37 32 31 40 26 32Z',
 edge:'M5 42L17 40 26 49 25 61M8 55L46 17M17 40L35 14 59 5 50 29 26 49M37 13L50 26M44 46L54 41M41 52L50 58M9 28L20 22M14 8L24 16',
 tide:'M4 47Q12 39 20 47T36 47T52 47Q57 45 60 47M8 39Q16 32 24 39T40 39T56 39 M11 32C23 25 28 9 42 13C52 15 55 22 50 30Q45 19 38 27L32 34M18 30L27 19M14 53Q28 58 45 54',
 wing:'M32 54L23 36 6 28 4 11 26 22 32 34 38 22 60 11 58 28 41 36Z M7 21L23 29 28 36M57 21L41 29 36 36M9 37L21 42M55 37L43 42M26 9L32 15 38 9M32 15V24',
 lotus:'M32 53C16 40 27 14 32 6Q49 37 32 53M31 54C11 53 9 28 10 19Q20 22 24 29M33 54Q55 49 54 19Q45 22 40 29M12 41L3 36Q14 59 31 55Q52 58 61 36L52 42M32 40V24',
 arrow:'M57 20L37 6 39 18Q10 19 10 42Q11 55 27 58C18 45 24 31 39 31L37 43Z M21 35Q27 24 44 24M42 50L29 49M45 57L37 56',
 mute:'M14 14L50 50M9 27H4V37H14L26 49V33M26 22V13L21 18M34 18C44 24 46 30 42 35M42 9Q60 22 52 42M10 51L18 44M46 16L52 10M32 37V48',
 palm:'M28 54Q16 43 13 32L10 24Q10 18 16 22L21 29 17 12Q18 7 23 10L28 25 29 7Q32 3 35 8L36 25 41 12Q46 10 47 15L43 34 51 31Q56 30 56 36L45 52Q38 60 28 54ZM32 28L24 38 34 47 42 37Z',
 sprout:'M32 56Q32 36 41 26M33 39Q14 45 7 16Q33 14 33 39M36 34Q30 9 56 7Q57 31 36 34M17 25L30 36M37 33L48 17M15 53Q30 46 49 52',
 sun:'M4 42H60M8 49H56M18 56H46M14 40A18 18 0 0 1 50 40M21 40A11 11 0 0 1 43 40M32 6V15M13 12L19 20M50 12L44 20M5 26L11 29M59 26L53 29',
 link:'M22 18C9 14 5 23 5 32C5 46 18 50 27 40L40 24Q52 13 57 29C63 47 46 50 36 39L23 25M16 31L18 34M46 33L48 30M26 13L32 8 38 13M26 51L32 56 38 51',
 drop:'M32 5Q30 14 18 28A18 18 0 1 0 48 29Q38 15 32 5M21 37Q19 45 29 49M38 26V42M30 34H46M7 11V23M2 17H13M51 8V18M46 13H56',
 clock:'M9 31A23 23 0 1 0 16 15L8 22M9 10L8 22 21 20M32 16V33L43 40M32 49V46M15 33H19M45 33H49M32 5V9'
};
const path=(d,width=2.5,opacity=1)=>`<path d="${d}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" opacity="${opacity}"/>`;
export const glyph=r=>`<svg viewBox="0 0 64 64" aria-hidden="true">${path(marks[r.symbol],3.2)}</svg>`;
const spokes=Array.from({length:32},(_,i)=>`<path d="M0 -63V-${i%4?66:71}" transform="rotate(${i*11.25})"/>`).join('');
const stars=Array.from({length:17},(_,i)=>`<circle cx="${(i*137)%257-128}" cy="${(i*83)%119-59}" r="${.53+i%4*.35}" opacity=".72"/>`).join('');
export const pendant=r=>`<svg viewBox="-134 -76 268 152" aria-hidden="true">
 <g fill="currentColor">${stars}</g>
 <g fill="none" stroke="currentColor">
 <circle r="60" opacity=".56"/><circle r="48" opacity=".41" stroke-dasharray="3 4"/>
 <g opacity=".9">${spokes}</g>
 <ellipse rx="114" ry="34" opacity=".41" transform="rotate(-17)"/>
 <ellipse rx="99" ry="32" opacity=".22" transform="rotate(22)"/>
 </g>
 <g fill="currentColor"><path d="M0 -63 62 0 0 63 -62 0Z" opacity=".13"/>
 <path d="M80 -10 82 -2 89 0 82 2 80 10 78 2 70 0 78 -2Z M-94 15 -92 20 -87 22 -92 24 -94 29 -96 24 -101 22 -96 20Z"/>
 <circle r="2.6" cx="57" cy="-19"/></g>
 <g transform="scale(1.21) translate(-32 -32)">${path(marks[r.symbol],6,.18)}${path(marks[r.symbol],2.4)}</g>
</svg>`;
