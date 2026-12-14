import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), 'dist');
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
const key = process.env.AI_API_KEY;
const base = (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
const model = process.env.AI_MODEL || 'gpt-4o-mini';
const system = '你是一位资深前端面试官和耐心的教练。请用简体中文回答，结合 Vue3、TypeScript、浏览器与工程化。先给简洁结论，再给要点或示例。用户描述项目时，帮助提炼可验证的亮点，不要编造经历、数据或结果。';
const demo = (text) => {
 if (/项目|简历|亮点/.test(text)) return '## 项目亮点怎么讲\n\n可以用 **背景 → 难点 → 你的行动 → 结果** 来组织。\n\n1. 先交代系统和用户场景。\n2. 说明具体遇到的问题，例如断网后如何保存答题数据。\n3. 描述你负责的方案：本地缓存、恢复补传与校验。\n4. 用真实数据或测试结果说明效果；没有数据时，说明验证方式。\n\n**面试追问：** 如果重复补传，如何避免答案被重复处理？\n\n> 这是预设演示内容。配置服务端模型后可以获得针对输入的真实回答。';
 if (/typescript|\bts\b|类型/i.test(text)) return '## TypeScript：从边界开始\n\nTypeScript 在开发时帮助发现类型不匹配，但不会自动校验运行时接口数据。\n\n- 为接口响应和组件参数定义类型。\n- 使用联合类型表达状态，用类型收窄处理不同分支。\n- 对外部输入进行运行时校验，避免只依赖类型断言。\n\n**练习：** 你会如何定义考试的待考、进行中和已交卷状态？\n\n> 这是预设演示内容。配置模型后可继续追问。';
 return '## 来练一道前端面试题\n\n**问题：** Vue3 中 `computed` 和 `watch` 有什么区别？\n\n- `computed` 适合从已有状态派生新值，结果会根据依赖缓存。\n- `watch` 适合在数据变化时执行副作用，例如请求接口或同步本地存储。\n- 描述时最好结合你在动态表单中的实际使用场景。\n\n**继续练习：** 字段 A 变化后要重新请求字段 B 的选项，你会怎么处理请求竞争？\n\n> 当前是预设演示模式，回答并非由模型生成。';
};
function validate(body) {
 if (!body || !Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 30) return false;
 return body.messages.every(m => m && ['user','assistant'].includes(m.role) && typeof m.content === 'string' && m.content.length > 0 && m.content.length <= 6000) && body.messages.at(-1).role === 'user';
}
async function readJSON(req) { let s=''; for await (const c of req) { s += c; if (s.length > 100000) throw new Error('请求过大'); } return JSON.parse(s); }
const server = http.createServer(async (req,res) => {
 try {
  if (req.method === 'GET' && req.url === '/api/status') { res.writeHead(200, {'Content-Type':'application/json','Cache-Control':'no-store'}); return res.end(JSON.stringify({mode:key?'model':'demo'})); }
  if (req.method === 'POST' && req.url === '/api/chat') {
   let body; try { body=await readJSON(req); } catch { res.writeHead(400); return res.end('请求格式错误或内容过大'); }
   if (!validate(body)) { res.writeHead(400); return res.end('消息格式不正确'); }
   if (!key) {
    res.writeHead(200, {'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    const answer=demo(body.messages.at(-1).content); for (let i=0;i<answer.length;i+=3) { if (res.destroyed) break; res.write(answer.slice(i,i+3)); await new Promise(r=>setTimeout(r,18)); } return res.end();
   }
   const controller = new AbortController(); req.on('aborted',()=>controller.abort()); res.on('close',()=>{if(!res.writableEnded) controller.abort();});
   let upstream; try { upstream = await fetch(`${base}/chat/completions`, {method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${key}`}, body:JSON.stringify({model,stream:true,messages:[{role:'system',content:system},...body.messages]}),signal:controller.signal}); } catch { res.writeHead(502); return res.end('模型服务连接失败，请检查服务端配置。'); }
   if (!upstream.ok || !upstream.body) { res.writeHead(502); return res.end(`模型服务返回错误（HTTP ${upstream.status}），请检查服务端配置。`); }
   res.writeHead(200, {'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
   const decoder=new TextDecoder(); let buffer='';
   for await (const chunk of upstream.body) { buffer+=decoder.decode(chunk,{stream:true}); const lines=buffer.split(/\r?\n/); buffer=lines.pop(); for(const line of lines) { if (!line.startsWith('data:')) continue; const data=line.slice(5).trim(); if (!data || data==='[DONE]') continue; try { const delta=JSON.parse(data).choices?.[0]?.delta?.content; if (typeof delta==='string') res.write(delta); } catch {} } }
   return res.end();
  }
  if (req.method === 'GET') { const files={'/':'index.html','/app.js':'app.js','/style.css':'style.css'}; let name=files[req.url]; if (req.url?.startsWith('/assets/') && /^\/assets\/[a-zA-Z0-9._-]+$/.test(req.url)) name=req.url.slice(1); if(!name) {res.writeHead(404); return res.end('Not found');} const data=await readFile(join(root,name)); res.writeHead(200, {'Content-Type':({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'})[extname(name)],'X-Content-Type-Options':'nosniff'}); return res.end(data); }
  res.writeHead(405); res.end();
 } catch (e) { console.error(e); if (!res.headersSent) res.writeHead(500); res.end('服务暂时不可用'); }
});
server.listen(port,host,()=>console.log(`面试练习室: http://${host}:${port} (${key?'真实模型':'演示模式'})`));
