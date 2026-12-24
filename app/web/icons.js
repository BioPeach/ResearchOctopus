const icons={
 home:'M3 11 12 3l9 8v9H3Z M9 20v-7h6v7',
 map:'M9 3h6v5H9zM2 16h6v5H2zM16 16h6v5h-6zM12 8v4m-7 4v-4h14v4',
 log:'M5 3h15v18H5q-2 0-2-2V5q0-2 2-2M8 3v18M11 8h6m-6 4h4',
 paper:'M5 2h9l5 5v15H5ZM14 2v6h5M9 12h6m-6 4h6',
 cal:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M7 14h3m4 0h3M7 17h3',
 prize:'M6 3h12v6a6 6 0 0 1-12 0ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7M12 15v5m-5 1h10',
 ai:'M10 4Q9 12 2 13q7 1 8 9 1-8 8-9-7-1-8-9M19 2v6m-3-3h6',
 book:'M2 5q5-2 10 1 5-3 10-1v15q-5-2-10 0-5-2-10 0ZM12 6v14',
 old:'M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v6l3 2',
 check:'M4 12l5 5L20 6',
 plus:'M12 4v16M4 12h16',
 clock:'M12 3a9 9 0 1 0 .01 0M12 7v6l4 2',
 pin:'M8 3h8l-1 7 4 4v1H5v-1l4-4ZM12 15v7',
 sun:'M12 7a5 5 0 1 0 .01 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 moon:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z',
 chart:'M4 3v17h17M8 16v-6m5 6V5m5 11v-4',
 idea:'M9 18h6m-5 3h4M8 15C-4 0 28 0 16 15ZM12 15v-4',
 branch:'M6 8v8m3 2q9 0 9-10M6 2a3 3 0 1 0 .01 0M18 2a3 3 0 1 0 .01 0M6 16a3 3 0 1 0 .01 0',
 edit:'m4 16 12-12 4 4L8 20l-5 1ZM14 6l4 4',
 forward:'M5 12h14m-6-6 6 6-6 6',
 play:'m7 4 12 8-12 8Z'
};
const icon=k=>icons[k]?'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="'+icons[k]+'"/></svg>':'';
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const btn=(cmd,title,cl='',ic='',on)=>'<button type="button" class="'+cl+'" data-cmd="'+cmd+'"'+(on===undefined?'':' aria-pressed="'+!!on+'"')+'>'+icon(ic)+esc(title)+'</button>';
