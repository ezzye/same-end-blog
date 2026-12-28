// Optional analytics for public pages only. Keep the production host, page and action lists explicit.
(()=>{
'use strict';
const site={
  "host": "www.sameend.com",
  "prefix": "se_public",
  "pages": {
    "/": "Same End | Home",
    "/rooms/": "Same End | Listed rooms",
    "/about.html": "About Same End"
  },
  "actions": [
    "open_app",
    "browse_rooms",
    "view_plans",
    "open_guide",
    "read_journal"
  ],
  "id": "G-PMHRPGWGXZ"
};
// These are public labels. A raw query string, document title, fragment, or referrer never becomes an event field.
const sources=['site_setup','matchday','clipboard','unsignedmedia','sameend','journal','sunofriend','recorder','streamit2me','radio','brc','apps','newsletter','facebook','instagram','linkedin','google','bing','youtube','soundcloud','whatsapp','reddit','x','bluesky','mastodon','github','qr'];
const media=['qa','text','social','organic','email','referral','video','qr','share','print','post','profile'];
const campaigns=['site_check','social_sharing','launch','public','website','guide','demo','radio','android','newsletter','friends','family','beta','profile'];
const rules={utm_source:sources,utm_medium:media,utm_campaign:campaigns};
const referrers=['www.google.com','www.google.co.uk','google.com','google.co.uk','www.bing.com','duckduckgo.com','www.linkedin.com','linkedin.com','lnkd.in','www.facebook.com','m.facebook.com','l.facebook.com','www.instagram.com','l.instagram.com','www.youtube.com','youtube.com','youtu.be','soundcloud.com','github.com','www.reddit.com','t.co','x.com','bsky.app','unsignedmedia.co.uk','www.sameend.com','blog.sameend.com','sunofriend.com','simplemediarecorder.com','streamit2.me','brc.streamit2.me','apps.streamit2.me'];
function pageFields(path,referrer,campaign){
  if(!Object.hasOwn(site.pages,path))return null;
  const base='https://'+site.host;
  const link=new URL(path,base);
  if(!campaign||typeof campaign!=='object')return null;
  for(const key of Object.keys(rules)){
    const v=campaign[key];
    if(v!==undefined&&rules[key].includes(v))link.searchParams.set(key,v);
  }
  const source=referrers.includes(referrer)&&referrer!==site.host?'https://'+referrer+'/':'';
  return {page_location:link.href,page_title:site.pages[path],page_referrer:source};
}
// Calls are queued only after a positive choice. No automatic interaction measurement.
function analytics(id,prefix) {
  const disabled='ga-disable-'+id;
  const lifetime=180*86400;
  const names=[prefix+'_ga',prefix+'_ga_'+id.slice(2)];
  let loaded=false, page;
  window[disabled]=true;
  function tag(){window.dataLayer.push(arguments)}
  function eraseCookies() {
    if(page||!window[disabled])return;
    try {
      const present=document.cookie.split(';').map(item=>item.split('=')[0].trim());
      for(const name of names)if(present.includes(name))
        document.cookie=name+'=; Max-Age=0; Path=/; Secure; SameSite=Lax';
    } catch {}
  }
  function off() {
    window[disabled]=true;
    page=undefined;
    eraseCookies();
    // A tag already in flight can finish a write after the visitor withdraws.
    if(loaded)for(const delay of [100,800,2500])setTimeout(eraseCookies,delay);
  }
  function send(event) {
    if(page&&!window[disabled])tag('event',event,{...page,send_to:id});
  }
  function visit(fields) {
    page=fields;
    window[disabled]=false;
    if(!loaded){
      loaded=true;
      window.dataLayer=window.dataLayer||[];
      window.gtag=tag;
      tag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
      tag('consent','update',{analytics_storage:'granted'});
      const limits={...fields,send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,
        cookie_domain:'none',cookie_prefix:prefix,cookie_expires:lifetime,cookie_update:false,cookie_flags:'SameSite=Lax;Secure'};
      tag('set',{...limits});
      tag('js',new Date());
      tag('config',id,limits);
      const script=document.createElement('script');
      script.async=true;
      script.dataset.siteMeasure='';
      script.referrerPolicy='no-referrer';
      script.src='https://www.googletagmanager.com/gtag/js?id='+id;
      document.head.append(script);
    } else tag('set',{...fields});
    send('page_view');
  }
  return {visit,send,off};
}
if(location.origin!=='https://blog.sameend.com'||location.pathname!=='/site-measure/frame.html'||location.search||location.hash||window.parent===window)return;
const parentOrigin='https://www.sameend.com',client=analytics(site.id,site.prefix);
let running=false;
window.addEventListener('message',e=>{
  if(e.source!==window.parent||e.origin!==parentOrigin||!e.data||typeof e.data!=='object')return;
  const {op,path,ref,campaign,name}=e.data;
  if(op==='forget'){
    running=false;client.off();window.parent.postMessage('se-forgot',parentOrigin);
  }else if(op==='start'&&!running&&typeof path==='string'){
    const fields=pageFields(path,ref,campaign);
    if(fields){running=true;client.visit(fields)}
  }else if(running&&op==='action'&&site.actions.includes(name)){
    client.send(name);
    // Acknowledge local processing, without waiting for Google or receiving a destination.
    const reply=e.ports?.[0];
    if(reply){reply.postMessage('handled');reply.close()}
  }
});
window.parent.postMessage('se-ready',parentOrigin);

})();
