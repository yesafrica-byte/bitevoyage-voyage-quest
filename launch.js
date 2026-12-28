(async function(){const C=window.VQ_CONFIG;if(!C.postUrl||!/^https:\/\/(www\.)?bitevoyage\.com\//.test(C.postUrl)||navigator.onLine===false){location.replace('index.html');return}
const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),2200);
try{const res=await fetch('health.txt?t='+Date.now(),{cache:'no-store',signal:ctrl.signal});if(!res.ok)throw Error('offline');const text=await res.text();if(!text.startsWith('ok'))throw Error('offline');const url=new URL(C.postUrl);url.hash=C.anchor;location.replace(url.href)}catch{location.replace('index.html')}finally{clearTimeout(timer)}
})();
