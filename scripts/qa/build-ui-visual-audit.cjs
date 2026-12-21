/* eslint-disable @typescript-eslint/no-require-imports -- Local screenshot artifact builder. */
const fs = require('node:fs');
const sharp = require('sharp');
const path = require('node:path');
const argv = process.argv.slice(2);
const option = (name, fallback) => { const i = argv.indexOf(name); return i < 0 ? fallback : argv[i + 1]; };
const before = option('--before');
const after = option('--after');
const output = path.resolve(option('--output', 'docs/qa/evidence/ui-visual-audit'));
if (!before || !after) throw new Error('Pass --before and --after screenshot directories');
const projects = ['desktop1440-light', 'desktop1440-dark', 'mobile390-light', 'mobile390-dark'];
async function main() {
const entries = [];
const assets = {};
async function scan(phase, source) {
  for (const project of projects) {
    const dir = path.join(source, project);
    if (!fs.existsSync(dir)) throw new Error(`Missing project ${dir}`);
    for (const file of fs.readdirSync(dir).filter(file => file.endsWith('.json'))) {
      const value = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
      if (!value.id || !value.route || !value.state || !Array.isArray(value.images)) throw new Error(`Invalid manifest ${file}`);
      const target = path.join(output, phase, project);
      fs.mkdirSync(target, { recursive: true });
      if (path.resolve(dir,file) !== path.resolve(target,file)) fs.copyFileSync(path.join(dir, file), path.join(target, file));
      for (const image of value.images) {
        if (path.basename(image.file) !== image.file || !image.file.endsWith('.png')) throw new Error('Unexpected screenshot path');
        const sourceFile = path.join(dir, image.file);
        const key = `${phase}/${project}/${image.file}`;
        if (path.resolve(sourceFile) !== path.resolve(target,image.file)) fs.copyFileSync(sourceFile, path.join(target, image.file));
        const preview = await sharp(sourceFile).webp({ quality: 84, effort: 3 }).toBuffer();
        assets[key] = `data:image/webp;base64,${preview.toString('base64')}`;
      }
      entries.push({ ...value, phase });
    }
  }
}
fs.mkdirSync(output, { recursive: true });
await scan('before', path.resolve(before));
await scan('after', path.resolve(after));
const routeFiles = [];
function pages(directory) {
  for (const file of fs.readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, file.name);
    if (file.isDirectory()) pages(full);
    else if (file.name === 'page.tsx') routeFiles.push(path.relative('src/app', full));
  }
}
pages('src/app');
const routes = routeFiles.map(file => `/${file.split(path.sep).slice(0, -1).filter(segment => !segment.startsWith('(')).join('/')}`);
const current = entries.filter(entry => entry.phase === 'after');
const caseKey = entry => [entry.id,entry.project,entry.state,entry.metrics.viewport.width,entry.metrics.viewport.height].join('|');
const beforeKeys = new Set(entries.filter(entry=>entry.phase==='before').map(caseKey));
const afterKeys = new Set(current.map(caseKey));
const unpaired = [...beforeKeys].filter(key=>!afterKeys.has(key)).concat([...afterKeys].filter(key=>!beforeKeys.has(key)));
if (argv.includes('--require-paired') && unpaired.length) throw new Error(`Missing matched before/after cases: ${unpaired.join(', ')}`);
const missing = routes.filter(route => {
  const pattern = new RegExp(`^${route.replace(/\[[^\]]+\]/g, '[^/]+')}$`);
  return !projects.every(project => current.some(entry => entry.project === project && entry.state === 'default' && pattern.test(entry.route)));
});
if (missing.length) throw new Error(`Routes missing in one or more projects: ${missing.join(', ')}`);
const failedMetrics = current.flatMap(entry => {
  const m = entry.metrics;
  return [m.documentOverflow > 2, m.clipped?.length > 0, m.verticalOverflow?.length > 0, m.oversizedIcons?.length > 0, m.navLabelSpread > 1, entry.textFrames?.some(frame=>frame.layout.collisions.length || frame.layout.controlClips?.length)].some(Boolean) ? [`${entry.project}/${entry.id}/${entry.state}`] : [];
});
if (failedMetrics.length) throw new Error(`Unresolved layout metrics: ${failedMetrics.join(', ')}`);
const summary = {
  routeCount: routes.length,
  roleViewCount: new Set(current.filter(entry => entry.state === 'default').map(entry => entry.id)).size,
  beforeCases: entries.filter(entry => entry.phase === 'before').length,
  afterCases: current.length,
  beforeImages: entries.filter(entry => entry.phase === 'before').reduce((sum, entry) => sum + entry.images.length, 0),
  afterImages: current.reduce((sum, entry) => sum + entry.images.length, 0),
  routes, projects, failedMetrics, unpaired,
  widths: [...new Set(current.map(entry=>entry.metrics.viewport.width))].sort((a,b)=>a-b),
  textFrames: current.reduce((sum,entry)=>sum+(entry.textFrames?.length ?? 0),0),
  textOverlapsAfter: current.reduce((sum,entry)=>sum+(entry.textFrames?.reduce((count,frame)=>count+frame.layout.collisions.length,0) ?? 0),0),
  limitation: 'Synthetic localhost browser rendering, including a labeled offline map. No production data, real GPS, server writes or live Windy verification. Native Ant color contrast exceptions remain documented separately.',
};
const manifest = { summary, entries };
fs.writeFileSync(path.join(output, 'manifest.json'), JSON.stringify(manifest, null, 2));
const html = `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>VietFlood — Kiểm tra UI từng màn hình</title>
<style>*{box-sizing:border-box}body{margin:0;font:14px/1.5 system-ui,sans-serif;background:#f5f5f5;color:#222}header{padding:24px;background:#fff;border-bottom:1px solid #ddd}h1{font-size:24px;margin:0 0 8px}p{margin:8px 0}nav{position:sticky;top:0;z-index:2;display:flex;gap:12px;flex-wrap:wrap;background:#fff;padding:16px 24px;border-bottom:1px solid #ddd}label{display:grid;gap:4px}button,select{font:inherit;min-height:32px;border:1px solid #d9d9d9;border-radius:6px;background:#fff;padding:4px 10px;color:inherit;cursor:pointer}button:hover{border-color:#1677ff;color:#1677ff}button:focus-visible,select:focus-visible{outline:3px solid #91caff;outline-offset:2px}main{padding:24px;display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:20px}.card{min-width:0;background:#fff;border:1px solid #ddd;border-radius:8px;padding:16px}.card h2{font-size:17px;margin:0;overflow-wrap:anywhere}.meta{font-size:12px;color:#595959;margin-bottom:12px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:8px}.shot{display:block;padding:0;overflow:hidden;height:280px;width:100%;border-radius:4px;text-align:left}.shot img{display:block;width:100%;height:100%;object-fit:cover;object-position:top}.caption{font-size:12px;margin:6px 0;color:#595959}.empty{font-size:12px;background:#fafafa;padding:12px}.tools{display:flex;gap:8px;align-items:center;margin-top:12px}.tools select{min-width:0;max-width:100%}footer{padding:16px 24px}dialog{margin:auto;width:min(1500px,96vw);max-height:96vh;overflow:auto;border:0;border-radius:12px;padding:16px}dialog::backdrop{background:#000a}dialog .toolbar{display:flex;gap:12px;flex-wrap:wrap;position:sticky;top:0;background:#fff;padding-bottom:12px}#large{max-width:100%;height:auto;display:block;margin:auto}#large.natural{max-width:none;margin:0}#empty{padding:32px;color:#777}@media(max-width:480px){main{padding:12px;grid-template-columns:1fr}header{padding:16px}nav{padding:12px;position:static}.shot{height:240px}.pair{gap:4px}}
</style><header><h1>VietFlood — Kiểm tra UI từng màn hình</h1><p id="counts"></p><p>Trái: trước sửa · Phải: sau sửa. Bấm ảnh để xem đầy đủ, chọn các đoạn cuộn và bật kích thước gốc.</p><p>Dữ liệu kiểm thử tổng hợp, không phải production. Bản đồ Windy là fixture ngoại tuyến có nhãn. Gallery dùng ảnh WebP tối ưu; PNG gốc nằm trong thư mục ảnh và bản ZIP. text200 là stress test tăng cỡ chữ 2×, không phải chứng nhận browser zoom.</p></header>
<nav><label>Màn hình<select id="route"></select></label><label>Thiết bị / theme<select id="project"></select></label><label>Vai trò<select id="role"></select></label><label>Độ rộng<select id="width"></select></label><label>Trạng thái<select id="state"></select></label><label>Tìm tên / vai trò<input id="query" style="font:inherit;border:1px solid #ddd;border-radius:6px;padding:4px 8px;min-height:32px"></label><span id="shown" aria-live="polite"></span></nav><main id="grid"></main><footer id="pagination"></footer>
<dialog id="viewer"><div class="toolbar"><strong id="imageTitle"></strong><select id="segment" aria-label="Chọn đoạn ảnh"></select><button id="zoom">Kích thước gốc</button><button id="close">Đóng ×</button></div><img id="large" alt="Ảnh chụp UI thực tế"></dialog>
<script>
const data=${JSON.stringify(manifest).replace(/</g, '\\u003c')};
const assets=${JSON.stringify(assets)};
const $=id=>document.getElementById(id),el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const roleOf=e=>e.id.match(/-(admin|relief|citizen)$/)?.[1]??(['map','source','help','report-detail'].includes(e.id)?'citizen':'guest');
const summaries=new Map;for(const e of data.entries){const key=[e.id,e.project,e.state,e.metrics.viewport.width,e.metrics.viewport.height].join('|');if(!summaries.has(key))summaries.set(key,{});summaries.get(key)[e.phase]=e;}
const all=[...summaries.values()].sort((a,b)=>(a.after??a.before).route.localeCompare((b.after??b.before).route));let offset=0;
$('counts').textContent=data.summary.routeCount+' route · '+data.summary.roleViewCount+' biến thể vai trò · '+data.summary.afterCases+' trường hợp sau sửa · '+data.summary.beforeImages+' ảnh trước / '+data.summary.afterImages+' ảnh sau';
function options(id,values,def){for(const value of ['all',...values]){const o=el('option',value==='all'?'Tất cả':value);o.value=value;$(id).append(o)}$(id).value=def??'all';}
options('route',[...new Set(all.map(x=>(x.after??x.before).route))]);options('project',data.summary.projects);options('width',data.summary.widths.map(String));options('role',['guest','citizen','relief','admin']);options('state',[...new Set(all.map(x=>(x.after??x.before).state))].sort(),'default');
let active;
function open(entry){active=entry;$('imageTitle').textContent=entry.id+' — '+entry.project+' — '+entry.phase;$('segment').replaceChildren();entry.images.forEach((img,i)=>{const o=el('option',img.state);o.value=i;$('segment').append(o)});showImage();$('viewer').showModal();}
function showImage(){const item=active.images[Number($('segment').value)||0];$('large').src=assets[active.phase+'/'+active.project+'/'+item.file];$('large').classList.remove('natural');}
$('segment').onchange=showImage;$('zoom').onclick=()=>$('large').classList.toggle('natural');$('close').onclick=()=>$('viewer').close();
function render(){let filtered=all.filter(pair=>{const x=pair.after??pair.before;return ($('width').value==='all'||String(x.metrics.viewport.width)===$('width').value)&&($('role').value==='all'||roleOf(x)===$('role').value)&&['route','project','state'].every(k=>$(k).value==='all'||x[k]===$(k).value)&&[x.id,x.route,x.project,x.state].join(' ').toLocaleLowerCase('vi').includes($('query').value.toLocaleLowerCase('vi'))});$('grid').replaceChildren();$('shown').textContent=filtered.length+' trường hợp';for(const pair of filtered.slice(offset,offset+24)){const entry=pair.after??pair.before,card=el('section',undefined,'card');card.append(el('h2',entry.id),el('div',entry.route+' · '+roleOf(entry)+' · '+entry.project+' · '+entry.metrics.viewport.width+'×'+entry.metrics.viewport.height+' · '+entry.state,'meta'));const images=el('div',undefined,'pair');for(const phase of ['before','after']){const wrap=el('div');wrap.append(el('div',phase==='before'?'TRƯỚC':'SAU','caption'));const x=pair[phase];if(x){const button=el('button',undefined,'shot');button.setAttribute('aria-label','Mở ảnh '+phase+' '+entry.id);const img=el('img');img.src=assets[phase+'/'+x.project+'/'+x.images[0].file];img.alt=x.id;img.loading='lazy';button.append(img);button.onclick=()=>open(x);wrap.append(button,el('div',x.images.length+' ảnh / đoạn cuộn','caption'))}else wrap.append(el('div','Không có ảnh đối chiếu cùng kích thước','empty'));images.append(wrap)}card.append(images);$('grid').append(card)}$('pagination').replaceChildren();if(offset){const b=el('button','← Trang trước');b.onclick=()=>{offset=Math.max(0,offset-24);render();window.scrollTo(0,0)};$('pagination').append(b)}if(offset+24<filtered.length){const b=el('button','Trang sau →');b.onclick=()=>{offset+=24;render();window.scrollTo(0,0)};$('pagination').append(b)}}
for(const id of ['route','project','role','width','state','query'])$(id).oninput=()=>{offset=0;render()};render();
</script></html>`;
fs.writeFileSync(path.join(output, 'gallery.html'), html);
console.log(JSON.stringify({ output, ...summary, htmlBytes: Buffer.byteLength(html) }, null, 2));
}
main().catch(error => { console.error(error); process.exitCode = 1; });