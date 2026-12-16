import { readFileSync, writeFileSync } from 'node:fs';
import { scrapeCalendar } from '../atelier/dist/github.js';

const days = (await scrapeCalendar('Keyanffz')).filter(day => day.date).slice(-364);
if (days.length !== 364 || !days.some(day => day.count)) throw Error('Incomplete public calendar');
const sum = list => list.reduce((n, day) => n + day.count, 0);
const repeat = (n, fn) => Array.from({length:n}, (_, i) => fn(i)).join('');
const weeks = Array.from({length:52}, (_, i) => sum(days.slice(i*7, i*7+7)));
const peak = Math.max(...weeks);
const buildings = weeks.map((count,i) => {
  const floors = Math.round(13 * Math.sqrt(count/peak));
  const h = 10 + floors * 6;
  const windows = repeat(floors, j => repeat(3,k => {
    const color = ['#ffba81','#ffe6ad','#8565c7','#473e91','#ff9992'][(i*7+j*13+k*k+j*k)%5];
    return `<path fill="${color}" d="M${3+k*5} ${4+j*6}h3v3h-3z"/>`;
  }));
  return `<g transform="translate(${i*20} ${132-h})"><rect width="19" height="${h}" fill="#181844"/><path d="M0 0h19v2H0z" fill="#796ab4"/>${windows}</g>`;
}).join('');
const train = repeat(4,i=>`<g transform="translate(${84*i} 0)">
  <path d="M0 0h76l6 8v10H0z" fill="#f8d4af"/><path d="M0 13h82v4H0z" fill="#f06163"/>
  ${repeat(6,j=>`<path d="M${4+j*12} 3h9v8h-9z" fill="#423a72"/><path d="M${5+j*12} 4h7v5h-7z" fill="${j%3?'#ffb96a':'#8162a3'}"/>`)}
  <path d="M6 18h10v3H6zM66 18h10v3H66z" fill="#090e29"/></g>`);
const city = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1040 168" width="1040" height="168" shape-rendering="crispEdges">
<title>52 weeks in Semarang. Taller buildings mean more contributions.</title>
<style>@media(prefers-reduced-motion:no-preference){
#train{animation:ride 21s linear -11s infinite}
@keyframes ride{from{transform:translateX(-336px)}to{transform:translateX(1040px)}}
.spark{animation:glint 3s steps(4) infinite alternate}
@keyframes glint{to{opacity:.2}}}</style>
<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#101e5c"/><stop offset=".45" stop-color="#5c54a8"/><stop offset=".77" stop-color="#fa8e91"/></linearGradient></defs>
<rect width="1040" height="168" fill="url(#sky)"/>
${repeat(72,i=>`<path class="spark" style="animation-delay:-${i%8*.6}s" fill="#fff4cd" d="M${(i*179)%1040} ${(i*i*7+i*3)%73}h2v2h-2z"/>`)}
<circle cx="208" cy="56" r="25" fill="#ffdfaa"/>
<path fill="#55448a" d="M0 83l98-12 68 11 81-20 87 26 132-31 92 24 146-48 138 49 106-32 92 31v59H0z"/>
${repeat(80,i=>`<rect x="${13*i}" y="${76+(i*17)%34}" width="14" height="60" fill="#302967"/>`)}
${buildings}
<path fill="#0c1031" d="M0 132h1040v36H0z"/>
${repeat(16,i=>`<path d="M${i*70} 88v51h3V88h-3l70 9v-1z" fill="#141439"/>`)}
<g transform="translate(0 111)"><g id="train">${train}<path fill="#fff9b3" d="M330 10h5v3h-5z"/></g></g>
<path d="M0 132h1040v3H0z" fill="#a983ba"/>
${repeat(26,i=>`<path fill="#282255" d="M${40*i} 145h36v20H${40*i}z"/>`)}
</svg>`;
writeFileSync('art/night.svg', city);
const file = 'README.md';
const intro = readFileSync(file,'utf8').split('<!-- activity -->')[0];
const summary = `**${sum(days)} contributions** over 52 weeks · **${sum(days.slice(-7))}** over 7 days`;
writeFileSync(file, intro + `<!-- activity -->\n${summary}\n\n![Animated commuter train passing a skyline of weekly contributions](art/night.svg)\n\n<sub>One building per week, oldest to newest. The busier the week, the taller the building.</sub>\n`);
