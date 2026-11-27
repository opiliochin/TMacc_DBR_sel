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
ck('초기: 프로젝트 입력 전부 공란(η·여유 제외)',[...d.querySelectorAll('.in-col input')].every(i=>i.value===''||i.id==='eta'||i.id==='mar'));
ck('초기: 입력 대기 배너',$('banner').className.includes('b-wait')&&T('banner').includes('정격 rpm'));
// 단계적 입력 (실시간 계산)
set('n0',8000);set('pct',115);set('jval',0.17);set('p0',250);
ck('L₀ 없으면 대기',T('banner').includes('L₀'));
set('l0',10);
ck('가속시간 먼저 표시',T('banner').includes('0.080 s')&&T('banner').includes('보호 응답시간'));
set('tresp',0.5);set('von',800);
ck('저항 하한 미확인(황색)',$('banner').className.includes('b-wn')&&T('banner').includes('R ≤ 2.667'));
set('imax',400);set('bemf',504);
ck('기준 케이스 판정',$('banner').className.includes('b-ok')&&T('banner').includes('2.000 Ω ≤ R ≤ 2.667 Ω'));
ck('타일: 설계 에너지 126.0',T('tiles').includes('126.0')&&T('tiles').includes('100.8')&&T('tiles').includes('300'));
ck('DC-link 713 V 점검 문구',T('checks').includes('800 V > √2×504 = 713 V'));
ck('적용 J 안내',T('jnote').includes('0.17 kg·m²')&&T('n1note').includes('9200'));
// 단위
set('junit','GD2');set('jval',0.68);ck('GD² kgf·m² → 0.17 (÷4만)',T('jnote').includes('0.17 kg·m²'));
set('junit','J');set('jval',0.17);
// 오류 경로
set('pct',95);ck('과속 기준 오류',$('banner').className.includes('b-ng')&&T('banner').includes('100%'));set('pct',115);
set('n0','abc');ck('숫자 아님',T('banner').includes('숫자가 아닙니다'));set('n0',8000);
set('p0',5);ck('순동력 ≤0',T('banner').includes('순 가속 동력'));set('p0',250);
// Vmax·선정불가
set('vmax',900);ck('Vmax 기준 R_min 2.250',T('banner').includes('2.250 Ω ≤ R ≤ 2.667 Ω'));
set('imax',250);ck('선정 불가(적색)',$('banner').className.includes('b-ng')&&T('banner').includes('선정 불가'));
set('imax',400);set('vmax','');
// 허용 조건 점검
set('brkOK','no');ck('제동 불가 → 적색',$('banner').className.includes('b-ng')&&T('checks').includes('적용 불가'));set('brkOK','yes');
set('igen',250);ck('허용 전류 초과 → 적색',$('banner').className.includes('b-ng')&&T('checks').includes('300 A > 허용 250 A'));set('igen',350);
set('tgen',0.1);ck('허용 시간 초과',T('checks').includes('> 허용'));set('tgen',1);
set('cmech',9000);ck('기계 허용 속도 초과',T('checks').includes('> 기계적 허용 9000'));set('cmech','');
ck('복구 후 정상 녹색',$('banner').className.includes('b-ok'));
// 제동 불필요
set('tresp',0.05);ck('제동 불필요',T('banner').includes('제동 불필요'));set('tresp',0.5);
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
console.log('스크립트 오류:',errs.length?errs:'없음');console.log('PASS',pass,'FAIL',fail);process.exit(fail?1:0);
