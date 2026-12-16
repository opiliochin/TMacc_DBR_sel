const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(__dirname+'/../TMacc_DBR_sel.html','utf8');
const dom=new JSDOM(html,{url:'http://localhost/',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
  w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:()=>()=>{},set:()=>true});
  w.confirm=()=>true;w.prompt=(m,dv)=>dv||'테스트제목';w.print=()=>{w.__printed=true;};}});
const w=dom.window,d=w.document,$=id=>d.getElementById(id);
const errs=[];w.addEventListener('error',e=>errs.push(e.message));
let pass=0,fail=0;const ck=(n,c)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n)};
const T=id=>$(id).textContent.replace(/\s+/g,' ');
const set=(id,v)=>{$(id).value=v;$(id).dispatchEvent(new w.Event('input',{bubbles:true}));};
// 초기
ck('초기: 프로젝트 입력 전부 공란(η·여유 제외)',[...d.querySelectorAll('.in-col input')].every(i=>i.value===''||i.id==='eta'||i.id==='mar'||i.id==='pmar'));
ck('초기: 입력 대기 배너',$('banner').className.includes('b-wait')&&T('banner').includes('정격 rpm'));
// 단계적 입력 (실시간 계산)
set('n0',8000);set('pct',115);set('jval',0.17);set('p0',250);
ck('L₀ 없으면 대기',T('banner').includes('L₀'));
set('l0',10);
ck('가속시간 먼저 표시',T('banner').includes('0.080 s')&&T('banner').includes('보호 응답시간'));
set('mode','a');set('tresp',0.5);set('von',800);
ck('저항 하한 미확인(황색)',$('banner').className.includes('b-wn')&&T('banner').includes('R ≤ 2.667'));
set('imax',400);set('bemf',504);
ck('기준 케이스 판정',$('banner').className.includes('b-pre')&&T('banner').includes('1차 사이징 적합')&&T('banner').includes('2.000 Ω ≤ R ≤ 2.667 Ω'));
ck('타일: 설계 에너지 126.0',T('tiles').includes('126.0')&&T('tiles').includes('100.8')&&T('tiles').includes('300'));
ck('DC-link 713 V 점검 문구',T('checks').includes('800 V > √2×504 = 713 V'));
ck('적용 J 안내',T('jnote').includes('0.17 kg·m²')&&T('n1note').includes('9200'));
// 단위
set('junit','GD2');set('jval',0.68);ck('GD² kgf·m² → 0.17 (÷4만)',T('jnote').includes('0.17 kg·m²'));
set('junit','J');set('jval',0.17);
// 오류 경로
set('pct',95);ck('과속 기준 오류',$('banner').className.includes('b-ng')&&T('banner').includes('100%'));set('pct',115);
set('n0','abc');ck('숫자 아님',T('banner').includes('숫자가 아닙니다'));set('n0',8000);
set('p0',5);ck('순동력 ≤0 → 가속 없음 안내(오류 아님)',$('banner').className.includes('b-wn')&&T('banner').includes('가속하지 않음'));set('p0',250);
// Vmax·선정불가
set('vmax',900);ck('Vmax 기준 R_min 2.250',T('banner').includes('2.250 Ω ≤ R ≤ 2.667 Ω'));
set('imax',250);ck('선정 불가(적색)',$('banner').className.includes('b-ng')&&T('banner').includes('선정 불가'));
set('imax',400);set('vmax','');
// 허용 조건 점검
set('brkOK','no');ck('제동 불가 → 적색',$('banner').className.includes('b-ng')&&T('checks').includes('적용 불가'));set('brkOK','yes');
set('igen',250);ck('전류 종류 미확인 → 경고(▲)',T('checks').includes('종류')&&!T('checks').includes('> 허용(DC-link)'));set('igtype','ac');ck('AC 상전류 → 직접 비교 불가 경고',T('checks').includes('직접 비교 불가'));set('igtype','dc');ck('DC 전류 초과 → 적색',$('banner').className.includes('b-ng')&&T('checks').includes('300 A > 허용(DC-link) 250 A'));set('igen',350);
set('tgen',0.1);ck('허용 시간 초과',T('checks').includes('> 허용'));set('tgen',1);
set('cmech',9000);ck('기계 허용 속도 초과',T('checks').includes('> 기계적 허용 9000'));set('cmech','');
ck('복구 후 1차 적합(파랑, 최종 적합 아님)',$('banner').className.includes('b-pre')&&!T('banner').includes('최종'));
// 제동 불필요
set('tresp',0.05);ck('소산 에너지 0 → 한정 문구',$('banner').className.includes('b-wn')&&T('banner').includes('0 kJ (설정 시나리오 한정)'));set('tresp',0.5);
// 부품·항목 합산
['jwheel','jshaft','jrotor','jamb'].forEach((i,k)=>set(i,[0.1,0.03,0.03,0.01][k]));
ck('부품 합산 J',T('jnote').includes('0.17 kg·m²')&&T('jnote').includes('항목 합산'));
['lw0','la0','lf0','lb0'].forEach((i,k)=>set(i,[4,2,3,1][k]));ck('손실 항목 합산',T('lnote').includes('L₀ = 10 kW (항목 합산)'));
// 합계 칸 자동 표시
ck('합계 칸에 합산 J 표시(읽기전용)',$('jval').value==='0.17'&&$('jval').readOnly);
ck('손실 L₀ 칸에 합 10 표시',$('l0').value==='10'&&$('l0').readOnly);
set('jwheel','');set('jshaft','');set('jrotor','');set('jamb','');
ck('부품 모두 비우면 직접 입력 복원(편집 가능)',!$('jval').readOnly&&$('jval').value==='0.17');
set('jwheel',0.1);ck('다시 부품 입력→합산',$('jval').readOnly&&$('jval').value==='0.1');
set('jwheel','');
// 사용값 표
ck('사용 입력값 표(공란 대체 표시)',T('used').includes('공란 → P₀')&&T('used').includes('공란 → L₀')||T('used').includes('공란 → L₀'));
// 케이스
$('cNew').click();ck('새 케이스 비움',$('n0').value===''&&$('eta').value==='100'&&T('banner').includes('입력 대기'));
$('ref').click();ck('예시 입력 → 기준 판정',T('banner').includes('2.000 Ω ≤ R ≤ 2.667 Ω')&&T('curCase').includes('예시'));
$('cSave').click();set('jval',0.3);$('cNew').click();
$('caseList').value=Object.keys(JSON.parse(w.localStorage.getItem('tmacc_dbr_cases')))[0];$('cLoad').click();
ck('저장·복원',$('jval').value==='0.17'&&T('banner').includes('2.000 Ω'));
$('prn').click();ck('인쇄 호출·제목',w.__printed===true&&T('ptTitle').includes('예시'));
// ---- 점검 항목 클릭 이동 ----
{$('ref').click();set('mode','a');set('imax',400);
 const li=[...d.querySelectorAll('#checks li[data-t]')].find(x=>x.dataset.t==='dly');
 ck('점검 항목에 이동 대상 부여',!!li&&d.querySelectorAll('#checks li[data-t]').length>3);
 d.querySelector('#checks li[data-t="rpcs"]')&&0;
 $('dly').closest('details').open=false;
 w.HTMLElement.prototype.scrollIntoView=function(){w.__scrolled=this.id;};
 li.click();
 ck('클릭 → 접힌 상세 펼침·해당 입력칸으로 스크롤',$('dly').closest('details').open&&w.__scrolled==='dly');
 ck('지연 단위 ms',$('dly').nextElementSibling.textContent==='ms');}
// ---- 외부 검토 반영 ----
$('ref').click();
ck('기본 방식=보수 채택 / 예시는 (a)',$('mode').value==='a');
set('mode','max');ck('보수 채택: 설계 에너지 150.0, 채택 (b)',T('tiles').includes('150.0')&&T('banner').includes('(b) 즉시 제동'));
ck('방식 비교표 표시',T('cmp').includes('(a) 상승 후 제동')&&T('cmp').includes('126.0')&&T('cmp').includes('150.0'));
ck('손실 민감도 표',T('cmp').includes('손실 0'));
set('mode','a');set('dly',20);ck('응답 지연 20 ms → 최대 속도 9476 rpm',T('tiles').includes('9476')||T('tiles').includes('9475'));
set('cmech',9300);ck('최대 속도 9476 > 허용 9300 → 불합격',T('checks').includes('최대 도달 속도')&&$('banner').className.includes('b-ng'));set('cmech','');set('dly','');
ck('지연 미입력 경고',T('checks').includes('초퍼 응답 지연 미반영'));
set('decel','yes');ck('감속 포함 → 설계 150.0',T('tiles').includes('150.0'));set('decel','no');
set('pmar',10);ck('전력 여유 10% → R ≤ 2.424',T('banner').includes('2.424'));set('pmar',0);
set('dmax',80);ck('듀티 80% → R ≤ 2.133',T('banner').includes('2.133'));set('dmax','');
set('rpcs',2.5);ck('R_PCS,min 2.5 → 2.500 Ω ≤ R',T('banner').includes('2.500 Ω ≤ R ≤ 2.667'));set('rpcs','');
set('tol',5);ck('공차 ±5% 범위',T('banner').includes('2.105 Ω ≤ R ≤ 2.540 Ω'));set('tol','');
set('rsel',2.4);ck('선정 R 점검(전류 333 A·듀티 90%)',T('checks').includes('333 A')&&T('checks').includes('90.0 %'));
set('rsel',1.5);ck('선정 R 범위 이탈 → 적색',$('banner').className.includes('b-ng')&&T('checks').includes('이탈'));set('rsel','');
set('er',100);ck('저항 단발 에너지 100 kJ < 설계 126 kJ → 적색',$('banner').className.includes('b-ng'));set('er',200);ck('저항 에너지 OK',T('checks').includes('≤ 저항 단발 허용 200.0 kJ'));set('er','');
set('ppul',300);set('tpul',0.1);ck('펄스 지속시간 초과 → 적색',T('checks').includes('펄스 조건 초과'));set('ppul','');set('tpul','');
set('intv',100);set('pcont',1);ck('평균 전력 ≤ 연속 정격',T('checks').includes('연속 정격'));set('tcool',200);ck('냉각시간 부족',T('checks').includes('냉각시간'));set('intv','');set('pcont','');set('tcool','');
set('tqmax',200);ck('토크 허용 초과 → 적색',T('checks').includes('필요 제동토크 249')&&$('banner').className.includes('b-ng'));set('tqmax','');
set('p1',5);ck('P₁=5 → 과속 한계 미도달(평형 속도)',T('banner').includes('평형 속도 9176')&&T('banner').includes('도달하지 않음'));set('p1','');
set('p1',250);set('p1','');ck('P₁ 공란 경고',T('checks').includes('P₁ 공란'));
ck('저장/복원 대상 id 신규 항목 포함',(()=>{set('rsel',2.4);$('cSave').click();set('rsel','');const k=Object.keys(JSON.parse(w.localStorage.getItem('tmacc_dbr_cases')));$('caseList').value=k[k.length-1];$('cLoad').click();return $('rsel').value==='2.4';})());
console.log('스크립트 오류:',errs.length?errs:'없음');console.log('PASS',pass,'FAIL',fail);process.exit(fail?1:0);
