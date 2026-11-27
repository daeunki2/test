import {korean} from './ko.js';

const storageKey = 'taekwang-language';
let language = localStorage.getItem(storageKey) === 'ko' ? 'ko' : 'en';
const exact = text => Object.hasOwn(korean,text) ? korean[text] : text;
const patterns = [
  [/^([\w-]+) automatically issued after delivery$/, (_,id)=>id+' 배송 완료 후 인보이스 자동 발행'],
  [/^(.+) workspace \/ (.+)$/, (_,role,page)=>exact(role)+' 워크스페이스 / '+exact(page)],
  [/^(\d+) units selected$/, (_,qty)=>qty+'개 선택됨'],
  [/^Pick quantity for (.+) line (\d+)$/, (_,sku,line)=>sku+'의 '+line+'번째 품목 피킹 수량'],
  [/^([\w-]+) quantity$/, (_,sku)=>sku+' 수량'],
  [/^([\w-]+) short by (\d+)$/, (_,sku,qty)=>sku+' '+qty+'개 부족'],
  [/^([\w-]+): (\d+) units exceeds the ([\d,]+)-unit review threshold\.$/, (_,sku,qty,max)=>sku+'의 수량 '+qty+'개가 검토 기준 '+max+'개를 초과합니다.'],
  [/^([\w-]+): (.+) differs by more than (\d+)% from the (.+) reference price\.$/, (_,sku,price,percent,reference)=>sku+' 단가 '+price+'가 기준 단가 '+reference+'와 '+percent+'% 넘게 차이 납니다.'],
  [/^([\w-]+) exceeds the available inventory\. Reduce the pick quantity\.$/, (_,sku)=>sku+' 가용 재고를 초과했습니다. 피킹 수량을 줄이세요.'],
  [/^([\w-]+) submitted for approval$/, (_,id)=>id+' 주문을 승인 요청했습니다.'],
  [/^([\w-]+) created · picked stock reserved$/, (_,id)=>id+' 생성 · 선택 재고 예약 완료'],
  [/^([\w-]+) (issued|is overdue|delivered|dispatched|delay cleared|collected by simulated Carrier|POD unavailable from the simulated carrier|is delivered and has no POD\.)$/, (_,id,action)=>id+' · '+({
    issued:'발행 완료','is overdue':'연체',delivered:'배송 완료',dispatched:'출고 완료','delay cleared':'지연 해제','collected by simulated Carrier':'모의 Carrier로 증빙 수집','POD unavailable from the simulated carrier':'모의 운송사에서 배송 증빙을 받을 수 없습니다.','is delivered and has no POD.':'배송 완료 및 증빙 미수집'
  })[action]],
  [/^([\w-]+) (pickup scheduled|delayed) · (.+)$/, (_,id,action,rest)=>id+' · '+(action==='delayed'?'배송 지연':exact('Pickup scheduled'))+' · '+rest],
  [/^Rule-based suggestion · Receipt reference matches (.+)\. Review before allocating\.$/, (_,ids)=>'규칙 기반 제안 · 입금 참조번호가 '+ids+'와 일치합니다. 배정 전에 확인하세요.'],
  [/^An unallocated receipt references (.+) for this customer\.$/, (_,id)=>'이 고객의 미배정 입금이 '+id+'을(를) 참조합니다.'],
  [/^Finance allocated receipt (.+) to (.+)$/, (_,receipt,invoice)=>'재무팀이 입금 '+receipt+'을(를) '+invoice+'에 배정했습니다.'],
  [/^Order receipt queued for (.+)$/, (_,name)=>name+' 고객의 주문 접수 알림 대기'],
  [/^Simulated email queued · ([\w, ]+) · (.+)$/, (_,roles,message)=>'모의 이메일 대기 · '+roles.split(', ').map(exact).join(', ')+' · '+translate(message)],
  [/^(Order total|Receipt|Refund|Unallocated|Outstanding|Due) (.+)$/, (_,label,detail)=>exact(label)+' '+detail],
  [/^(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4}), (\d{2}:\d{2})$/, (_,day,month,year,time)=>year+'년 '+('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').indexOf(month)+1)+'월 '+day+'일 '+time],
  [/^(\d+) days$/, (_,count)=>count+'일']
];
export function translate(text) {
  const raw = text.trim();
  if (!raw) return text;
  let translated = exact(raw);
  if (translated === raw) {
    for (const [pattern,replace] of patterns) {
      if (pattern.test(raw)) { translated = raw.replace(pattern,replace); break; }
    }
  }
  if (translated === raw && raw.includes('. ')) {
    const phrases = raw.match(/[\s\S]+?(?:\.\s+|$)/g) || [];
    if (phrases.length>1) translated=phrases.map(phrase=>translate(phrase)).join('');
  }
  if (translated === raw && raw.includes(' · ')) {
    const [first,...rest] = raw.split(' · ');
    const preserveSuffix = ['Order rejected','Order cancelled','Operations request','Operations requested clarification','Delivery delayed','Order requires correction','Human review','Anomaly cleared','Sales resubmitted order'].includes(first);
    translated = [translate(first),...(preserveSuffix?rest:rest.map(translate))].join(' · ');
  }
  return text.slice(0,text.indexOf(raw))+translated+text.slice(text.indexOf(raw)+raw.length);
}
const textSources = new WeakMap();
const attributeSources = new WeakMap();
const attributes = ['aria-label','placeholder','title'];

function applyLanguage() {
  observer.disconnect();
  document.documentElement.lang = language;
  for (const button of document.querySelectorAll('[data-language-toggle]')) {
    button.textContent = language === 'en' ? '한국어' : 'English';
    button.setAttribute('aria-label', language === 'en' ? 'Switch language to Korean' : '영어로 전환');
  }
  const walker = document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const parent = node.parentElement;
    if (!parent || parent.closest('script, style, pre, textarea, [data-language-toggle], [data-user-content]')) continue;
    const last = textSources.get(node);
    const source = last?.output === node.data ? last.source : node.data;
    if(parent.tagName==='OPTION'&&!parent.hasAttribute('value')) parent.value=source.trim();
    const output = language==='ko' ? translate(source) : source;
    if(output!==node.data) node.data=output;
    textSources.set(node,{source,output});
  }
  for (const element of document.querySelectorAll('[aria-label], [placeholder], [title]')) {
    if (element.hasAttribute('data-language-toggle')) continue;
    const records = attributeSources.get(element) || {};
    for (const attribute of attributes) {
      const value = element.getAttribute(attribute);
      if(value===null) continue;
      const last=records[attribute];
      const source=last?.output===value?last.source:value;
      const output=language==='ko'?translate(source):source;
      if(output!==value) element.setAttribute(attribute,output);
      records[attribute]={source,output};
    }
    attributeSources.set(element,records);
  }
  observer.observe(document.body,{childList:true,subtree:true,characterData:true});
}

const observer = new MutationObserver(applyLanguage);
export function initLanguage() {
  document.addEventListener('click',event=>{
    if (!event.target.closest('[data-language-toggle]')) return;
    language=language==='en'?'ko':'en';
    localStorage.setItem(storageKey,language);
    applyLanguage();
  });
  applyLanguage();
}
