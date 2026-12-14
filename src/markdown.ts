export const escapeHTML = (s: string) => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const inline = (s: string) => escapeHTML(s).replace(/`([^`\n]+)`/g,'<code>$1</code>').replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>');
export function markdown(s: string): string {
 let out='', list: 'ul'|'ol'|null=null;
 const close=()=>{if(list){out+=`</${list}>`;list=null}};
 for(const line of s.split('\n')){let m: RegExpMatchArray|null;
  if((m=line.match(/^#{1,3}\s+(.+)/))){close();out+=`<h3>${inline(m[1])}</h3>`}
  else if((m=line.match(/^\s*([-*]|\d+\.)\s+(.+)/))){const type=/\d/.test(m[1])?'ol':'ul';if(list!==type){close();list=type;out+=`<${type}>`}out+=`<li>${inline(m[2])}</li>`}
  else if((m=line.match(/^>\s?(.*)/))){close();out+=`<blockquote>${inline(m[1])}</blockquote>`}
  else if(line.trim()){close();out+=`<p>${inline(line)}</p>`}else close();
 }close();return out;
}
