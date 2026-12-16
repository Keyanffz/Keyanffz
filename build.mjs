import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { parseConfigYaml, fetchProfile, renderNamedCard, renderCard, fingerprint } from '../atelier/dist/index.js';
import { font } from '../atelier/dist/fonts/index.js';

const cfg = parseConfigYaml(readFileSync('atelier.yml', 'utf8'));
const profile = await fetchProfile(cfg.username, { noAvatar: true });
if (!profile.calendar?.length && !profile.stats.contributions) throw Error('Missing contribution calendar');

const repeat = (n, fn) => Array.from({length:n}, (_,i) => fn(i)).join('');
// Three tiles on an isometric classroom floor.
const classroom = `
  <path d="M552 98l115-56 115 56-115 56z" fill="#362268" stroke="#7853bc" stroke-width="2"/>
  ${repeat(7,i=>`<path d="M${566+i*14} ${91-i*7}l114 56 M${768-i*14} ${91-i*7}l-114 56" stroke="#563a95"/>`)}
${[[610,80,'#ff87b4'],[724,80,'#6ee7ff'],[667,107,'#ffda84']].map(([x,y,color],i)=>`
    <g transform="translate(${x} ${y})"><g class="float" style="animation-delay:-${i}s">
    <path d="M-26 0v-32l26-13 26 13v32L0 13z" fill="${color}"/>
    <path d="M-26-32L0-19V13L-26 0Z" fill="#25184c" opacity=".35"/>
    <path d="M26-32L0-19V13L26 0Z" fill="#25184c" opacity=".6"/>
    <path d="M-17-19v7m8-3v7" stroke="#fff5de" stroke-width="4"/></g></g>`).join('')}`;
const desktop = `
  <path fill="#9d83ea" d="M564 22h206v116H564z"/>
  <path fill="#30195b" d="M568 38h198v96H568z"/>
  ${repeat(3,i=>`<rect x="${572+i*10}" y="28" width="5" height="5" fill="#271343"/>`)}
  ${repeat(7,i=>`<rect x="568" y="${45+i*10}" width="198" height="10" fill="#ff83ab" opacity="${i/8}"/>`)}
  <circle cx="703" cy="81" r="21" fill="#ffe6a0"/>
  <path d="M568 98l42-30 57 40 24-11 26 7 49-29v59H568z" fill="#593377"/>
  <path d="M568 90l39 14 19-5 60 27 80-31v39H568z" fill="#140c31"/>
  <g class="float"><path d="M636 76l16 23-10-1-5 8z" fill="white" stroke="#1b1140" stroke-width="2"/>
  <path d="M655 75v-8h7v4h4v-4h7v8l-9 9z" fill="#ff72b4"/></g>`;
const voice = repeat(39,i=>{
  const height=8+Math.round(48*(1+Math.cos(i*.84))*Math.sin(i*Math.PI/38));
  return `<rect class="pulse" x="${552+i*6}" y="${80-height/2}" width="4" height="${height}" fill="${i%4?'#6ee7ff':'#ffcf82'}" style="animation-delay:-${i*.13}s"/>`;
});
const projects = [
  ['kelas3d','Kelas3D','Next.js / Three.js / Laravel','A virtual classroom where avatars respond','to laptop activity in real time.', classroom],
  ['shorekeeper-dekstop','Shorekeeper Pet','JavaScript / Windows / Hyprland','A 3D companion you can pet, drag around','or leave to stretch on your desktop.', desktop],
  ['voice-command','Voice Command','Python / Whisper / Sastrawi','Open apps and websites by speaking','Indonesian. Whisper runs locally.', voice],
];
const assets = {};
const blocks = [];
function add(id, label, svg, width='100%') {
  const path = 'atelier/'+id+'.svg';
  assets[path] = svg;
  return `<img src="./${path}" width="${width}" alt="${label}"/>`;
}
for (const section of cfg.sections) {
  if (section === 'repos') {
    for (const [id,title,tools,line1,line2,art] of projects) {
      const svg = await renderCard({
        w:840, h:160, title, fonts:['pixelify400','silkscreen400'],
        css:`text{${font('pixelify400',19)};fill:#dfd5ff}
          .title{${font('silkscreen400',22)};fill:#fff1cb}
          .tools{font-size:16px;fill:#ff92c3}
          @media(prefers-reduced-motion:no-preference){
            .float{animation:lift 3s steps(4) infinite}
            .pulse{transform-origin:center;animation:speak 1.4s steps(6) infinite}
          }
          @keyframes lift{50%{transform:translateY(-8px)}}
          @keyframes speak{50%{transform:scaleY(.28)}}`,
        body:`<rect width="840" height="160" fill="#160d33"/>
          <path d="M0 0h6v160H0z" fill="#6547ab"/>
          <text class="title" x="28" y="41">${title}</text>
          <text x="28" y="75">${line1}</text><text x="28" y="98">${line2}</text>
          <text class="tools" x="28" y="135">${tools}</text>
          <g shape-rendering="crispEdges">${art}</g>`
      });
      blocks.push(`<a href="https://github.com/${cfg.username}/${id}">${add(id,title+' — '+line1+' '+line2,svg)}</a>`);
    }
  } else {
    const labels = {header:cfg.name+' — '+cfg.tagline,stats:'GitHub stats',languages:'Top languages',stack:cfg.stack.join(', '),activity:'Contributions over the past year',footer:'Readme Atelier'};
    const row = [];
    for (const id of section==='stats'?['stats','languages']:[section]) {
      row.push(add(id,labels[id],await renderNamedCard(profile,cfg,id),section==='stats'?'49%':'100%'));
    }
    blocks.push(row.join('\n'));
  }
}
const {files,names} = fingerprint(assets);
const md = blocks.map(b=>'<p align="center">\n'+b+'\n</p>').join('\n\n');
mkdirSync('atelier',{recursive:true});
for(const [path,svg] of Object.entries(files)) writeFileSync(path,svg);
writeFileSync('README.md',md.replace(/atelier\/[\w-]+\.svg/g,path=>names[path])+'\n');
for(const f of readdirSync('atelier')) if(/\.[a-f0-9]{8}\.svg$/.test(f) && !files['atelier/'+f]) unlinkSync('atelier/'+f);
