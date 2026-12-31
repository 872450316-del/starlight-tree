function bindExports(app) {
  const get = id=>app.el(id);
  const copy=get('copy-link'), preview=get('preview-letter'), video=get('save-video');
  const file=get('save-html'), link=get('manual-link'), status=get('export-status');
  const ready=get('movie-ready'), stop=get('stop-movie');
  const dialog=app.dialog;
  const inputs=Array.from(dialog.querySelectorAll('.inputs input,.inputs textarea,.inputs button'));
  const local=SnowLetter.localOnly();
  let revision=0, address='', fileURL='', active;
  if (location.protocol==='file:') dialog.querySelector('.another-tree').href=location.href;
  const localPreview=document.createElement('button');
  localPreview.type='button';
  localPreview.className='link-button';
  localPreview.textContent='预览网页';
  preview.after(localPreview);
  const fallback=()=>local ? '本机制作，保存后把文件发给朋友。' :
    app.photo ? '有照片时请保存网页，移除照片后可复制链接。' : '作品较长，请保存网页，或缩短祝福。';
  function resetURLs(){
    if (fileURL) URL.revokeObjectURL(fileURL);
    if (ready.href) URL.revokeObjectURL(ready.href);
    fileURL='';
    ready.removeAttribute('href');
    ready.hidden=link.hidden=true;
    link.value='';
    preview.removeAttribute('href');
  }
  function refresh(){
    ++revision;
    resetURLs();
    address='';
    const data=TreeLetter.capture(app);
    if(!app.photoPending)address=SnowLetter.link(data);
    copy.hidden=!address;
    video.hidden=!canMakeMovie() || !!data.p;
    if(address)preview.href=address;
    preview.hidden=!address;
    localPreview.hidden=!!address;
    localPreview.disabled=app.photoPending;
    file.className=!address && video.hidden ? 'action' : 'link-button';
    video.className=address ? 'link-button' : 'action';
    status.textContent=app.photoPending ? '正在准备照片…' : address ?
      '发给朋友的是网址，点开就能看上色、成树和祝福。' : fallback();
  }
  function lock(on){
    app.saving=on;
    app.updateGiftOptions();
    for(const el of inputs)el.disabled=on;
    copy.disabled=video.disabled=on;
    preview.hidden=on || !address;
    localPreview.disabled=on || app.photoPending;
  }
  function save(blob,name){
    const a=document.createElement('a');
    const url=URL.createObjectURL(blob);
    a.href=url;
    a.download=name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  async function getFile(record){
    const template=window.GiftTemplate;
    const marker='<script type="application/json" id="tree-data">null</script>';
    if(!template?.includes(marker)) throw Error('请完整解压项目，检查生成的礼物模板。');
    const json=JSON.stringify(record).replace(/[<>&\u2028\u2029]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
    return new Blob([template.replace(marker,()=>marker.replace('null',()=>json))],{type:'text/html;charset=utf-8'});
  }
  copy.onclick=async()=>{
    if (!address || app.photoPending || app.saving) return;
    const url=address, ticket=revision;
    try {
      await navigator.clipboard.writeText(url);
      if(ticket===revision)status.textContent='已复制，把完整链接粘贴给朋友即可。';
    }catch{
      if(ticket!==revision)return;
      link.hidden=false; link.value=url; link.focus(); link.select(); link.setSelectionRange(0,url.length);
      status.textContent='请复制已选中的完整网址，粘贴给朋友。';
    }
  };
  link.onclick=()=>link.select();
  async function giftAction(kind,event){
    if(kind==='preview' && address && !app.photoPending && !app.saving)return;
    if(event)event.preventDefault();
    if(app.saving || app.photoPending)return;
    const data=TreeLetter.capture(app), ticket=revision;
    const filename='送给'+(data.n[0]||'你').replace(/[\\/:*?"<>|]/g,'')+'的圣诞树';
    const tile=kind==='preview' ? window.open('about:blank','_blank') : null;
    if(tile)tile.opener=null;
    lock(true);
    try {
      if(kind==='movie'){
        active=new AbortController();
        stop.hidden=false;
        ready.hidden=true;
        status.textContent='正在准备音乐和画面…';
        const blob=await makeMovie(data,active.signal,n=>{
          status.textContent='正在生成视频 '+n+'%，请停留在此页面。';
        });
        if(ticket!==revision)return;
        if(ready.href)URL.revokeObjectURL(ready.href);
        ready.href=URL.createObjectURL(blob);
        ready.download=filename+'.mp4';
        ready.hidden=false;
        status.textContent='视频已生成，点击下载后发给朋友。';
        ready.focus();
      }else{
        if(kind==='preview' && !tile)throw Error('浏览器拦住了新窗口，请保存网页后打开。');
        const blob=await getFile(data);
        if(ticket!==revision){if(tile)tile.close();return;}
        if(kind==='file'){
          save(blob,filename+'.html');
          status.textContent='把下载的 HTML 文件发给朋友，用浏览器打开。';
        }else{
          if(fileURL)URL.revokeObjectURL(fileURL);
          fileURL=URL.createObjectURL(blob);
          tile.location.replace(fileURL);
          status.textContent='这是文件预览，请保存网页后发送文件。';
        }
      }
    }catch(e){
      if(tile&&!tile.closed)tile.close();
      if(ticket===revision)status.textContent=active?.signal.aborted ? '视频生成已取消。' :
        kind==='movie' ? '这次录制没有成功，请保持页面可见后再试，或保存网页。' :
          e.message||'请稍后再试。';
    }finally{
      active=null;
      stop.hidden=true;
      lock(false);
    }
  }
  preview.onclick=localPreview.onclick=e=>giftAction('preview',e);
  file.onclick=()=>giftAction('file');
  video.onclick=()=>giftAction('movie');
  stop.onclick=()=>active?.abort();
  dialog.addEventListener('close',()=>{
    revision++; active?.abort(); resetURLs();
  });
  return refresh;
}
