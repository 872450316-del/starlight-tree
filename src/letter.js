// One compact record for the link, the file and the movie.
const SnowLetter = (() => {
  const colors = 'amber blue rose lilac jade iris apricot silver dragon'.split(' ');
  const stars = 'gold silver rose aqua'.split(' ');
  const fallback = '愿这个冬夜，有一束光专为你亮起。';
  const check = ok => { if (!ok) throw Error('这份圣诞树链接不完整，请让朋友重新复制分享链接。'); };
  const bytesToText = bytes => {
    let raw = '';
    for (let i=0; i<bytes.length; i+=8192) raw += String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(raw).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
  };
  function encode(record) {
    // The order of each paint drop is significant, including repeated colours.
    const paint=record.d.map(([id,y,side])=>{
      const i=colors.indexOf(id);
      check(i>=0 && Math.abs(side)<=1 && y>=0 && y<=1);
      const v=(i*10001+Math.round(y*10000))*2001+1000+Math.round(side*1000);
      return v.toString(36).padStart(6,'0');
    }).join('');
    const [to,wish,from]=record.n;
    const values=[stars.indexOf(record.t),Math.round(record.a*1e5),paint,to,wish===fallback?'':wish,from];
    if(record.o.length || record.g==='constellation') values.push(record.o,record.g==='constellation'?1:0);
    while(values[values.length-1]==='' && values.length>3) values.pop();
    return 's'+bytesToText(new TextEncoder().encode(JSON.stringify(values)))+'X';
  }
  function decode(token) {
    check(typeof token==='string' && token.length<=2000 && /^s[A-Za-z0-9_-]+X$/.test(token));
    const chars=atob(token.slice(1,-1).replace(/-/g,'+').replace(/_/g,'/'));
    const raw=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(chars,c=>c.charCodeAt(0))));
    check(Array.isArray(raw) && raw.length>=3 && raw.length<=8);
    const [star,a,paint,to='',wish='',from='',o=[],mode=0]=raw;
    check(Number.isInteger(star) && !!stars[star] && Number.isInteger(a) && Math.abs(a)<630000);
    check(typeof paint==='string' && /^[a-z0-9]*$/.test(paint) && paint.length%6===0);
    check([to,wish,from].every((s,i)=>typeof s==='string'&&s.length<=[48,360,48][i]));
    check(Array.isArray(o) && (mode===0 || mode===1));
    const d=[];
    for(let i=0;i<paint.length;i+=6){
      const v=parseInt(paint.slice(i,i+6),36), row=Math.floor(v/2001);
      const id=colors[Math.floor(row/10001)];
      check(!!id);
      d.push([id,(row%10001)/10000,(v%2001-1000)/1000]);
    }
    return {v:6,t:stars[star],a:a/100000,n:[to,wish||fallback,from],d,o,g:mode?'constellation':'meteor',p:''};
  }
  function localOnly() {
    const host = location.hostname.toLowerCase();
    return !/^https?:$/.test(location.protocol) || !host.includes('.') ||
      /(^|\.)(localhost|local|internal|test|invalid)$/.test(host) ||
      /^(?:0|10|127|169\.254|192\.168|172\.(?:1[6-9]|2\d|3[01]))\./.test(host);
  }
  function link(record) {
    if (record.p || localOnly()) return '';
    const link = new URL('./gift/',location.href);
    // 祝福只放在 URL 片段内，普通网页请求不会把它发给静态托管服务器。
    link.hash = 't=' + encode(record);
    return link.href.length<=1900 ? link.href : '';
  }
  function read() {
    const data=document.getElementById('tree-data').textContent.trim();
    if(data!=='null')return JSON.parse(data);
    const value = new URLSearchParams(location.hash.slice(1)).get('t')
      ?? new URLSearchParams(location.search).get('t');
    if (value === null && !location.search && !location.hash) return exampleTree();
    return decode(value);
  }
  return {link, read, encode, decode, localOnly};
})();
