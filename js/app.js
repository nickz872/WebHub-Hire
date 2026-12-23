import { createUniverse } from './universe.js';

const routes = new Set(['home','find-work','hire-talent']);
const readRoute = () => {
  const route = location.hash.slice(1);
  return routes.has(route) ? route : 'home';
};
const main = document.querySelector('main');
const universe = createUniverse(document.querySelector('#universe-transition'));
let current = readRoute(), busy = false, queued = null;
const titles = {'home':'Potential has no prerequisites.','find-work':'Find work','hire-talent':'Hire talent'};
function show(route, focus = false) {
  current=route;
  document.querySelectorAll('.view').forEach(el => {el.hidden=el.id!==route;});
  document.querySelectorAll('nav [data-route]').forEach(el => {
    if (el.dataset.route===route) el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
  });
  document.title = 'WebHub Hire — '+titles[route];
  if (focus) {window.scrollTo(0,0);main.focus({preventScroll:true});}
}
show(current);
async function navigate(route,origin) {
  if (busy) {queued={route,origin};return;}
  if (route===current) return;
  busy=true;
  main.setAttribute('aria-busy','true');
  try {await universe.play({reverse:route==='home',commit:()=>show(route,true),origin});}
  finally {
    busy=false;main.removeAttribute('aria-busy');
    if (queued) {const next=queued;queued=null;navigate(next.route,next.origin);}
  }
}
document.addEventListener('click',e=>{
  const link=e.target.closest('a[data-route]');
  if (!link || e.button!==0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const route=link.dataset.route;
  if (route!==readRoute()) history.pushState(null,'','#'+route);
  const rect = link.getBoundingClientRect();
  navigate(route,{x:rect.x+rect.width/2,y:rect.y+rect.height/2});
});
window.addEventListener('popstate',()=>navigate(readRoute()));
window.addEventListener('hashchange',()=>{if (readRoute()!==current && !busy) navigate(readRoute());});
document.querySelector('.skip-link').addEventListener('click',e=>{
  e.preventDefault();main.focus();main.scrollIntoView({block:'start'});
});
