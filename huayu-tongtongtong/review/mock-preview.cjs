// Manual, network-isolated browser for the exact application UI. In-memory
// fixture only: no provider calls, Supabase, real credentials or student data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),origin='https://review-ui.test',backend='review-fixture.supabase.co';
const mode=process.argv.find(a=>['desktop','tablet','mobile'].includes(a))||'desktop';
const smoke=process.argv.includes('--smoke');
const viewport={desktop:{width:1440,height:900},tablet:{width:820,height:1180},mobile:{width:390,height:844}}[mode];
const id=n=>'f9000000-0000-4000-8000-'+String(n).padStart(12,'0');
const [teacher,cls,material,deckId,studyId,examId,student,studyLink,examLink,deckShare,examWork]=Array.from({length:11},(_,i)=>id(i+1));
const token='a'.repeat(64),studyToken='b'.repeat(64),examToken='c'.repeat(64),deckToken='d'.repeat(64);
const source='【詞彙】\n今天、明天、圖書館、一起去。這些是要練習的詞彙。\n\n---\n\n【篇章】\n星期六早上，我和朋友一起去圖書館讀書。下午我們討論週末的計畫，明天再去公園。';
const title='審查用假教材｜週末計畫';
const common={title,source,sourceChecked:true,tbcl:'3',level:'A2',method:'構式型',minutes:50,goals:['能說明週末安排'],goal:'1. 能說明週末安排',tbclConfirmed:true,tbclExtras:[],materialLibraryId:material,slides:[],study:[],exam:[]};
const slides=[{title:'詞彙呈現',studentTitle:'週末計畫',questions:[{prompt:'你要去哪裡？',answer:'圖書館'}],lines:[{zh:'我想去圖書館。'}],vocab:[{w:'圖書館'}],lessonTiming:{phase:'詞彙・呈現',phaseId:'ppp-lex',stage:'P1',groupLabel:'休閒',groupKey:'leisure'}},{title:'詞彙練習',studentTitle:'說說明天的安排',studentTask:'請描述明天的安排。',questions:[{prompt:'明天要去哪裡？',answer:'公園'}],lines:[],vocab:[],lessonTiming:{phase:'詞彙・練習',phaseId:'ppp-lex',stage:'P2',groupLabel:'休閒',groupKey:'leisure'}}];
const study=[{prompt:'你週末要去哪裡？',stimulus:'周六和朋友一起讀書。',hint:'請用「想要」回答。',example:'我想去圖書館。',options:[],media:{enabled:false}}];
const exam=[{type:'reading',prompt:'小青在哪裡？',stimulus:'小青正在圖書館看書。',options:['圖書館','商場'],answer:0,reason:'小青正在圖書館看書。'}];
const docs=new Map([[deckId,{...common,title:title+'・簡報',snapshotKind:'slides',slides}],[studyId,{...common,title:title+'・自學',snapshotKind:'study',study}],[examId,{...common,title:title+'・評量',snapshotKind:'exam',exam,examPaper:'lesson',examBand:'A'}]]);
const drafts=new Map();let seq=50,examCursor=0,examDone=false;
const roster=[{seat:'1',code:'h000000000000001',label:'假座號 1',enabled:true}],classes=[{id:cls,label:'假資料班級'}];
const homeItems=[{classId:cls,classLabel:classes[0].label,seat:'1',link:studyLink,unit:studyId,materialId:material,materialTitle:title,title:'假資料自學',kind:'study',progress:'not_started',attempts:0,completedAttempts:0,order:'2026-12-01'},{classId:cls,classLabel:classes[0].label,seat:'1',link:examLink,unit:examId,materialId:material,materialTitle:title,title:'假資料評量',kind:'exam',progress:'not_started',attempts:0,completedAttempts:0,order:'2026-12-01'}];
const pub=JSON.parse(fs.readFileSync(path.join(root,'data/guest-b1/lesson.json'),'utf8'));
function catalogue(){return [...docs].map(([id,d])=>({id,groupKey:material,scope:d.snapshotKind,title:d.title,level:d.level,slides:d.slides.length,study:d.study.length,exam:d.exam.length,changed:'2026-12-27T00:00:00Z'})).concat([...drafts.values()].map(d=>({id:d.id,groupKey:material,scope:'draft',title:d.snapshot.controls.title,step:d.snapshot.step,revision:d.revision,slides:d.snapshot.unit.slides.length,study:d.snapshot.unit.study.length,exam:d.snapshot.unit.exam.length,changed:'2026-12-28T00:00:00Z'})));}
function teacherRPC(op,q){
 switch(op){
  case 'token':return {access_token:'mock-only',user:{id:teacher}};
  case 'dashboard':return {allowed:true,units:[...docs].map(([id,d])=>({id,title:d.title,level:d.level})),learners:roster.map(r=>({...r,id:student,class_id:cls})),links:[],work:[],classPublishReady:true};
  case 'history':return {classes,assignments:[],work:[]};
  case 'library_archive':return {items:[],ids:[]};
  case 'material_library':return q.p_action==='read'?{title,source}:{items:[{id:material,title}]};
  case 'material_packages':return [];
  case 'material_readiness':return catalogue();
  case 'snapshot_list':return [...docs].filter(([_,d])=>d.snapshotKind!=='slides').map(([id,d])=>({id,kind:d.snapshotKind}));
  case 'deck_snapshot_list':return [{id:deckId,kind:'slides',request:id(100)}];
  case 'reload':return docs.get(q.p_unit)||null;
  case 'prep_drafts':
   if(q.p_action==='list')return {items:catalogue().filter(x=>x.scope==='draft')};
   if(q.p_action==='read')return drafts.get(q.p_id)||null;
   if(q.p_action==='save'){
    const key=q.p_id||id(++seq),old=drafts.get(key);
    if(old&&old.revision!==q.p_revision)throw Error('假草稿版本不同');
    const next={id:key,revision:(old?.revision||0)+1,snapshot:structuredClone(q.p_data)};drafts.set(key,next);return {id:key,revision:next.revision};
   }
   if(q.p_action==='discard'&&drafts.has(q.p_id)){drafts.delete(q.p_id);return {id:q.p_id};}
   break;
  case 'deck_snapshot':
  case 'snapshot':{const k=op==='deck_snapshot'?'slides':q.p_kind,key=id(++seq);docs.set(key,{...q.p_data,snapshotKind:k});return {id:key,kind:k};}
  case 'course_register_material':return {unit:q.p_unit,material:q.p_material};
  case 'fixed_roster':return {rows:roster,unmapped:[]};
  case 'seat_roster_by_class':return {rows:roster};
  case 'class_links':return {links:[]};
  case 'class_seat_manage':return {ok:true,enabled:true,token,rows:roster.map(x=>({...x,eligible:true,bound:false}))};
  case 'deck_share_manage':return q.p_action==='list'?{ok:true,shares:[]}:{ok:true,id:deckShare,token:deckToken};
  case 'rate_status':return {teacher:0,teacher_limit:500,site:0,site_limit:3000};
  case 'slide_image_storage_status':return {ok:true,bucket:'huayu-slide-scenes',maxImageBytes:1048576};
  default:break;
 }return undefined;
}
function learnerRPC(q){
 if(q.action==='login'&&q.token===token&&String(Number(q.seat))==='1')return {ok:true,session:'mock-only-session',expires_at:Date.now()+3600000,classId:cls,classLabel:classes[0].label,seat:'1',student};
 if(q.action==='logout')return {ok:true};
 if(q.action!=='rpc'||q.session!=='mock-only-session')return undefined;
 const d=q.data||{};
 switch(q.rpc){
  case 'course_home':return {items:homeItems.map(x=>x.kind==='exam'&&examDone?{...x,progress:'done',attempts:1,completedAttempts:1}:x)};
  case 'class_seat_decks':return {items:[{id:deckShare,title:'假資料共享簡報'}]};
  case 'class_seat_deck':return {id:deckShare,token:deckToken};
  case 'classroom_question':return {ok:true,title:'假資料共享簡報',slides};
  case 'course_open':return {id:d.p_link,token:d.p_link===examLink?examToken:studyToken};
  case 'open':return d.p_token===examToken?{kind:'exam',title:'假資料評量',level:'A2',items:exam.map(({answer,reason,...x})=>x)}:{kind:'study',title:'假資料自學',items:study};
  case 'attempts':return {ok:true,current:d.p_token===examToken&&d.p_action==='start'?{id:examWork,number:1,done:examDone}:null,attempts:[]};
  case 'exam_forward':if(d.p_action==='commit')examCursor=1;if(d.p_action==='submit'&&examCursor===1)examDone=true;return {ok:true,work_id:examWork,next_index:examCursor,total:1,ready:examCursor===1,done:examDone,score:examDone?1:0,notes:examDone?[{type:'reading',selected:'圖書館',correct:'圖書館',selectedIndex:0,correctIndex:0,answered:true,review:{prompt:exam[0].prompt,stimulus:exam[0].stimulus,options:exam[0].options,reason:exam[0].reason}}]:[]};
  case 'item_review':return {ok:true,work_id:examWork,items:[]};
  case 'activity_media_asset':return {ok:true,assets:[]};
  case 'study_progress':return {ok:true,items:[]};
  default:return undefined;
 }
}
const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS,GET'};
const ext={'.html':'text/html;charset=utf-8','.js':'application/javascript','.cjs':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.m4a':'audio/mp4','.woff2':'font/woff2'};
(async()=>{const browser=await chromium.launch({headless:smoke,executablePath:process.env.HUAYU_TEST_CHROMIUM||process.env.CHROMIUM||undefined,args:['--no-sandbox']});try{
 const context=await browser.newContext({viewport,ignoreHTTPSErrors:false,serviceWorkers:'block'});
 await context.route('**/*',async r=>{
  const req=r.request(),u=new URL(req.url());
  if(u.origin===origin&&req.method()==='GET'){
   const name=u.pathname==='/'?'launch.html':decodeURIComponent(u.pathname.slice(1));
   const f=path.resolve(root,name);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()||!ext[path.extname(f)])return r.fulfill({status:404});
   return r.fulfill({path:f,contentType:ext[path.extname(f)]});
  }
  if(u.hostname!==backend)return r.abort();
  if(req.method()==='OPTIONS')return r.fulfill({status:204,headers});
  if(req.method()!=='POST')return r.fulfill({status:404,headers,json:{error:'假資料未提供此媒體'}});
  const op=u.pathname.split('/').pop().replace('huayu_launch_',''),q=req.postDataJSON()||{};
  try{const j=op==='huayu-class-seat'?learnerRPC(q):teacherRPC(op,q);if(j===undefined)return r.fulfill({status:501,headers,json:{error:'審查假資料不實作此後台功能；請參閱 REVIEW.md 或在隔離測試後台驗證。'}});return r.fulfill({headers,json:j});}
  catch(e){return r.fulfill({status:409,headers,json:{message:e.message}});}
 });
 const t=await context.newPage();await t.goto(origin+'/launch.html');await t.locator('#who').fill('review@example.test');await t.locator('#pass').fill('mock');await t.locator('#form button').click();await t.locator('#prep-steps').waitFor();await t.locator('#prep-material-library').click();await t.locator('[data-material-copy]').waitFor();
 const studentPage=await context.newPage();await studentPage.goto(origin+'/launch.html#class-seat='+token);await studentPage.locator('#class-seat-input').fill('1');await studentPage.getByRole('button',{name:'進入我的課程'}).click();await studentPage.locator('#student-course-home').waitFor();
 const guest=await context.newPage();await guest.goto(origin+'/launch.html#guest-demo');await guest.locator('#public-b1-deck').waitFor();
 console.log('三個分頁已開啟：教師假資料教材庫、學生座號入口、完整版公開示範。僅記憶體資料，關閉後重設。尺寸 '+mode+' '+viewport.width+'×'+viewport.height+'。');
 if(smoke){await t.locator('[data-material-copy]').click();await t.locator('#material-copy-dialog').getByRole('button',{name:'建立副本並編輯'}).click();await t.waitForFunction(()=>!!durablePrep?.id);assert.equal(drafts.size,1);await studentPage.locator('[data-course-link="'+examLink+'"]').click();await studentPage.locator('#begin').click();await studentPage.getByRole('heading',{name:'小青在哪裡？'}).waitFor();await studentPage.locator('[name=choice][value="0"]').check();await studentPage.locator('#go').click({timeout:8000}).catch(async e=>{console.log(await studentPage.locator('#note').textContent());throw e});await studentPage.locator('#exam-submit').click();await studentPage.locator('#exam-view-result').click();assert(examDone);await studentPage.locator('.exam-answer-receipt').waitFor();const receipt=await studentPage.locator('.exam-answer-receipt').innerText();assert(receipt.includes(exam[0].prompt)&&receipt.includes(exam[0].stimulus)&&receipt.includes(exam[0].options[1]));await guest.locator('#public-b1-deck').click();await guest.locator('#classroom-presenter').waitFor();console.log('PASS mock smoke: teacher copy, student exam submit, public classroom; '+mode);}
 else {await guest.bringToFront();await new Promise(resolve=>browser.on('disconnected',resolve));}
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
