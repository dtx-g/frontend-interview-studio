<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue';
import type { Chat, Message } from './types';
import { markdown } from './markdown';
const storageKey='interview-studio-v2';
function loadChats(): Chat[] { try { const data=JSON.parse(localStorage.getItem(storageKey)||'[]'); return Array.isArray(data)?data.filter((c: Chat)=>c && typeof c.id==='string' && typeof c.title==='string' && Array.isArray(c.messages)):[]; } catch{return []} }
const chats=ref<Chat[]>(loadChats());
const active=ref<string|null>(null), input=ref(''), mode=ref('连接中'), modeHint=ref('正在连接'), isBusy=ref(false), copied=ref(false), menuOpen=ref(false);
const scrollArea=ref<HTMLElement|null>(null); let controller:AbortController|null=null;
const current=computed(()=>chats.value.find(c=>c.id===active.value));
const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify(chats.value))}catch{modeHint.value='浏览器存储空间不足'}};
async function scroll(){await nextTick();if(scrollArea.value)scrollArea.value.scrollTop=scrollArea.value.scrollHeight}
function switchChat(id:string|null){controller?.abort();active.value=id;menuOpen.value=false;scroll()}
function deleteChat(id:string){if(active.value===id){controller?.abort();active.value=null}chats.value=chats.value.filter(c=>c.id!==id);save()}
async function copy(text:string){try{await navigator.clipboard.writeText(text);copied.value=true;setTimeout(()=>copied.value=false,1600)}catch{copied.value=false}}
async function respond(chat:Chat){
 if(controller)return;const request=new AbortController();controller=request;isBusy.value=true;
 chat.messages.push({role:'assistant',content:''}); const index=chat.messages.length-1; await scroll();
 try {
  const messages=chat.messages.slice(0,-1).filter(m=>m.content).slice(-30);while(messages[0]?.role==='assistant')messages.shift();
  const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages}),signal:request.signal});
  if(!response.ok)throw Error(await response.text()||'请求失败'); if(!response.body)throw Error('浏览器不支持流式响应');
  const reader=response.body.getReader(), decoder=new TextDecoder();while(true){const {done,value}=await reader.read();if(done)break;chat.messages[index].content+=decoder.decode(value,{stream:true});if(active.value===chat.id)await scroll()}chat.messages[index].content+=decoder.decode();
  if(!chat.messages[index].content)throw Error('没有收到回答，请重试');
 }catch(e){const error=e as Error;if(error.name==='AbortError')chat.messages[index].content=chat.messages[index].content?chat.messages[index].content+'\n\n> 已停止生成。':'已停止生成。';else chat.messages[index].content=`暂时无法获取回答：${error.message}。请检查服务配置后重试。`}
 finally{controller=null;isBusy.value=false;save()}
}
function send(value:string){const text=value.trim();if(!text||controller)return;let chat=current.value;if(!chat){chats.value.unshift({id:crypto.randomUUID(),title:text.slice(0,22),messages:[]});chat=chats.value[0];active.value=chat.id}chat.messages.push({role:'user',content:text});input.value='';save();void respond(chat)}
function retry(chat:Chat){if(isBusy.value)return;chat.messages.pop();save();void respond(chat)}
function keydown(e:KeyboardEvent){if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send(input.value)}}
onMounted(async()=>{try{const r=await fetch('/api/status');if(!r.ok)throw Error();const data=await r.json();mode.value=data.mode==='demo'?'演示模式':'模型已连接';modeHint.value=data.mode==='demo'?'预设内容，非 AI 生成':'AI 模型'}catch{mode.value='连接失败';modeHint.value='请检查服务'}});
const prompts=[{icon:'⌘',color:'purple',title:'前端技术面试',desc:'练习 Vue3、浏览器和工程化',prompt:'帮我练习一道 Vue3 面试题'},{icon:'◇',color:'orange',title:'梳理项目亮点',desc:'把你的项目经历讲得更清楚',prompt:'帮我梳理在线考试系统的项目亮点'},{icon:'⌁',color:'green',title:'TypeScript 练习',desc:'从类型基础到实际应用',prompt:'给我出一道 TypeScript 类型题'}];
</script>
<template>
<div class="app">
 <aside class="sidebar" :class="{'mobile-open':menuOpen}">
  <button class="close-menu" aria-label="关闭菜单" @click="menuOpen=false">×</button><div class="brand"><div class="brand-icon">✳</div><div><strong>面试练习室</strong><small>FRONTEND STUDIO</small></div></div>
  <button class="new" @click="switchChat(null)"><span>＋</span> 新建练习 <kbd>↗</kbd></button>
  <div class="side-label">最近的练习 <span>{{ chats.length }}</span></div>
  <div class="history"><div v-for="chat in chats" :key="chat.id" class="history-item" :class="{active:active===chat.id}"><button class="history-select" @click="switchChat(chat.id)"><span>▤</span><span class="title">{{ chat.title }}</span></button><button class="delete" aria-label="删除会话" title="删除会话" @click="deleteChat(chat.id)">×</button></div></div>
  <div class="side-bottom"><div class="mini-icon">✦</div><div><b>每次练习，进步一点</b><p>你的前端面试准备空间</p></div></div>
 </aside>
 <main class="main"><header><button class="mobile-brand" @click="menuOpen=!menuOpen">☰ &nbsp;面试练习室</button><div class="breadcrumb">工作空间 <span>/</span> <strong>面试练习</strong></div><div class="header-right"><span class="status"><i></i>{{ mode }}</span><span class="avatar">前</span></div></header>
 <section class="workspace"><div v-if="!current?.messages.length" class="welcome"><div class="eyebrow"><span>✦</span> 你的前端面试练习伙伴</div><h1>把经历讲清楚，<br><em>把机会握在手里。</em></h1><p class="intro">从技术知识到项目表达，随时开始一场练习。<br>不用准备好，现在就可以出发。</p><div class="suggest-title">从一个话题开始 <span>↘</span></div><div class="suggestions"><button v-for="p in prompts" :key="p.title" @click="send(p.prompt)"><span class="card-icon" :class="p.color">{{ p.icon }}</span><strong>{{ p.title }}</strong><small>{{ p.desc }}</small><b>↗</b></button></div></div>
 <div v-else ref="scrollArea" class="messages" aria-live="polite"><div v-for="(message,i) in current.messages" :key="i" class="message" :class="message.role"><div class="icon">{{ message.role==='user'?'我':'✳' }}</div><div class="bubble"><template v-if="message.role==='user'">{{ message.content }}</template><template v-else><div v-html="markdown(message.content||'正在思考…')"></div><div v-if="message.content" class="message-actions"><button @click="copy(message.content)">{{ copied?'已复制':'复制回答' }}</button><button v-if="i===current.messages.length-1&&!isBusy" @click="retry(current)">重新回答</button></div></template></div></div></div>
 <div class="compose-wrap"><form class="composer" @submit.prevent="send(input)"><textarea v-model="input" rows="2" maxlength="6000" :disabled="isBusy" placeholder="输入问题，或聊聊你做过的项目…" aria-label="输入问题" @keydown="keydown"></textarea><div class="composer-bottom"><span><span class="spark">✳</span> 面试练习助手 <span class="divider">/</span> {{ modeHint }}</span><button v-if="!isBusy" class="send" type="submit" aria-label="发送消息">↑</button><button v-else class="send stop" type="button" aria-label="停止生成" @click="controller?.abort()">■</button></div></form><p class="disclaimer">内容仅供学习参考，请结合实际项目经验判断。 <span>Enter 发送 · Shift + Enter 换行</span></p></div>
 </section></main></div>
</template>
