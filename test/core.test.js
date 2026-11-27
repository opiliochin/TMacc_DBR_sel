const fs=require('fs');
const h=fs.readFileSync(__dirname+'/../TMacc_DBR_sel.html','utf8');
const core=h.split('/* ===== CORE-BEGIN')[1].split('/* ===== CORE-END')[0].replace(/^[^\n]*\n/,'');
const m={}; new Function('m',core+';m.num=num;m.toJ=toJ;m.accel=accel;m.dbr=dbr;m.speedAt=speedAt;m.evaluate=evaluate;')(m);
let pass=0,fail=0;
const ck=(n,got,exp,tol)=>{const ok=typeof exp==='number'?Math.abs(got-exp)<=tol:got===exp;ok?pass++:fail++;console.log((ok?'PASS ':'FAIL ')+n+' got='+got+' exp='+exp);};
const thr=(n,fn,msg)=>{try{fn();fail++;console.log('FAIL '+n+' (no error)')}catch(e){const ok=e.message.includes(msg);ok?pass++:fail++;console.log((ok?'PASS ':'FAIL ')+n+' -> '+e.message)}};

// 2-3 기준 케이스
const a=m.accel({n0:8000,pct:115,J:0.17,P0:250,P1:null,L0:10,L1:null});
ck('t_acc',a.t,0.080,0.0005); ck('dKE',a.dKE,19.2,0.05);
ck('t_acc = dKE/Pnet(해석해)',a.t,a.dKE/240,1e-6);
const q={tresp:0.5,mode:'a',Von:800,bemf:504,eta:100,Imax:400,margin:25,interval:null};
const r=m.dbr(a,q);
ck('E',r.E,100.8,0.05); ck('Edesign',r.Edesign,126.0,0.05); ck('Ppeak',r.Ppeak,240,1e-9);
ck('Rmin',r.Rmin,2.0,1e-9); ck('Rmax',r.Rmax,2.6667,1e-3); ck('Iavg(요구 평균 DC 전류)',r.Iavg,300,1e-9);
ck('DC req',Math.round(r.dcReq),713,0); ck('DC ok',r.dcOk,true); ck('infeasible',r.infeasible,false);
// 단위 변환
ck('GD2->J',m.toJ(0.68,'GD2'),0.17,1e-12); ck('GD2 kgf·m²는 /4 만 적용(수치 동일)',m.toJ(0.68,'GD2'),0.17,1e-12); ck('J kgf·m·s²→kg·m²',m.toJ(0.1,'Jtech'),0.980665,1e-12);
// Vmax 입력 시 R_min은 Vmax 기준 (V_on=800, Vmax=900, Imax=400 → 2.25 Ω)
{const rv=m.dbr(a,{...q,Vmax:900});ck('Vmax→Rmin',rv.Rmin,2.25,1e-12);ck('Vmax>Von',rv.vmaxOk,true);ck('Vmax 없으면 Von 기준',r.Rmin,2.0,1e-12);
 ck('Vmax≤Von 불합',m.dbr(a,{...q,Vmax:800}).vmaxOk,false);
 ck('Vmax로 선정불가 전환(Imax=300→Rmin=3>Rmax)',m.dbr(a,{...q,Vmax:900,Imax:300}).infeasible,true);}
// 손실 0 → 가속 짧고 소산 에너지 큼 (안전 측) : md 입력 해석 기준 문구 검증
{const z=m.accel({n0:8000,pct:115,J:0.17,P0:250,P1:null,L0:0,L1:null});const rz=m.dbr(z,q);
 ck('L=0이면 t_acc 더 짧음',z.t<a.t,true);ck('L=0이면 E 더 큼',rz.E>r.E,true);}
// 방식 (b)
const rb=m.dbr(a,{...q,mode:'b'}); ck('(b) E=240*0.5(P순 정격=240)',rb.E,120,1e-9);
// t_resp<=t_acc
ck('제동불필요',m.dbr(a,{...q,tresp:0.05}).E,0,0); ck('noBrake',m.dbr(a,{...q,tresp:0.05}).noBrake,true);
// 효율/평균전력
const re=m.dbr(a,{...q,eta:90,interval:600}); ck('eta E_elec',re.Eelec,r.E*0.9,1e-9); ck('Pavg',re.Pavg,r.E*0.9/600,1e-9);
// 선정 불가 (Imax 매우 큼)
ck('선정불가',m.dbr(a,{...q,Imax:200}).infeasible,true);
// DC-link 부적합
ck('DC ng',m.dbr(a,{...q,bemf:600}).dcOk,false);
// 가변 동력 P0=250,P1=300 : 수치 vs 독립 적분(미세 구간)
const b=m.accel({n0:8000,pct:115,J:0.17,P0:250,P1:300,L0:10,L1:null});
const w0=2*Math.PI*8000/60,w1=w0*1.15;let t=0,N=200000,dw=(w1-w0)/N;for(let i=0;i<N;i++){const w=w0+(i+.5)*dw;const P=250+50*(w-w0)/(w1-w0);t+=0.17*w/((P-10)*1000)*dw}
ck('가변동력 t',b.t,t,1e-6);
// 손실 속도 의존 (L0=10,L1=20) : 독립 미세적분과 비교
{const c=m.accel({n0:8000,pct:115,J:0.17,P0:250,P1:300,L0:10,L1:20});
const w0=2*Math.PI*8000/60,w1=w0*1.15;let t=0,N=200000,dw=(w1-w0)/N;for(let i=0;i<N;i++){const w=w0+(i+.5)*dw,x=(w-w0)/(w1-w0);t+=0.17*w/(((250+50*x)-(10+10*x))*1000)*dw}
ck('손실 가변 t',c.t,t,1e-6); ck('net1=P1-L1',c.net1,280,1e-9); ck('net0=P0-L0',c.net0,240,1e-9);
ck('L1 공란=L0',m.accel({n0:8000,pct:115,J:0.17,P0:250,P1:null,L0:10,L1:null}).t,a.t,1e-12);}
// 오류 처리
thr('rpm<=0',()=>m.accel({n0:0,pct:115,J:1,P0:250,P1:null,L0:10,L1:null}),'정격 rpm');
thr('pct<=100',()=>m.accel({n0:8000,pct:100,J:1,P0:250,P1:null,L0:10,L1:null}),'100%');
thr('J<=0',()=>m.accel({n0:8000,pct:115,J:0,P0:250,P1:null,L0:10,L1:null}),'관성');
// 순 동력 ≤ 0 : 오류 대신 평형 속도 (P1=5,L=10 → 순동력이 선형으로 0이 되는 속도)
{const e1=m.accel({n0:8000,pct:115,J:1,P0:250,P1:5,L0:10,L1:null});
 ck('P1=5 → reach false',e1.reach,false,0);ck('P1=5 평형 속도',e1.nEq,8000+1200*(240/245),1e-6);
 const e2=m.accel({n0:8000,pct:115,J:1,P0:5,P1:null,L0:10,L1:null});
 ck('P0<L0 → 가속 없음',e2.noAccel,true,0);ck('평형 = 정격',e2.nEq,8000,0);
 ck('evaluate: reach false → r null',m.evaluate({n0:8000,pct:115,J:1,P0:5,P1:null,L0:10,L1:null},q).r,null,0);}
// ---- 외부 검토 반영 항목 ----
{const qa={...q,mode:'a'};
 // 초퍼 응답 지연 20 ms → 최대 속도 ≈ 9,475.7 rpm, 소산 에너지 감소
 const rd=m.dbr(a,{...qa,delay:0.02});
 ck('지연 20ms: nmax',rd.nmax,9475.7,0.2);ck('지연 20ms: E=240×(0.5−0.08016−0.02)',rd.E,240*(0.5-a.t-0.02),1e-6);
 // 정격 복귀 감속 포함: 설계 150.0 kJ (E 100.8+19.2=120 → ×1.25)
 const rdc=m.dbr(a,{...qa,decel:true});
 ck('감속 포함 E',rdc.E,120,0.05);ck('감속 포함 설계 에너지',rdc.Edesign,150,0.06);
 // 전력 여유 10% → Rmax 2.4242, 듀티 80% → 2.1333, 최소 저항 2.5 → Rmin 2.5, 공차 5%
 ck('Pmargin 10% → Rmax',m.dbr(a,{...qa,pmargin:10}).Rmax,800*800/(264*1000),1e-9);
 ck('Dmax 80% → Rmax',m.dbr(a,{...qa,Dmax:80}).Rmax,2.1333,1e-3);
 const rp=m.dbr(a,{...qa,Rpcs:2.5});ck('Rpcs 2.5 → Rmin',rp.Rmin,2.5,0);ck('Rpcs 기준 표기',rp.RminBasis,'PCS 최소 허용 저항');
 const rt=m.dbr(a,{...qa,tol:5});ck('공차5% 하한',rt.Rlo,2.0/0.95,1e-9);ck('공차5% 상한',rt.Rhi,2.6667/1.05,1e-3);
 // 선정 R 2.4 Ω → 순시 전류 333.3 A, 듀티 0.9
 const rs=m.dbr(a,{...qa,Rsel:2.4});ck('선정 R 전류',rs.sel.Ipk,800/2.4,1e-9);ck('선정 R 듀티',rs.sel.Dreq,240*2.4/640,1e-9);ck('범위 내',rs.sel.inRange,true,0);
 ck('선정 R 범위 이탈(1.5 Ω)',m.dbr(a,{...qa,Rsel:1.5}).sel.inRange,false,0);
 // 최대 제동토크: P순/ω (정격 240 kW → 286.5? ) 과속 속도 9,200 rpm 에서 249.1 N·m
 ck('필요 제동토크 (a)',rd.alt.a.Treq,240000/(rd.alt.a.nmax*2*Math.PI/60),1e-6);
 ck('토크 9,200rpm ≈ 249.1',m.dbr(a,qa).Treq,249.1,0.1);
 ck('토크 정격(b) = 240kW/ω = 286.5 (총출력 250kW 기준 298.4와 구분)',m.dbr(a,{...qa,mode:'b'}).Treq,286.5,0.1);
 // 보수 채택: (a)(b) 중 큰 설계 에너지 → (b) 150.0
 const rm=m.dbr(a,{...qa,mode:'max'});ck('max 채택 b',rm.picked,'b');ck('max 설계 에너지',rm.Edesign,150,0.01);
 ck('max: 전력=대(b)',rm.Ppeak,Math.max(rm.alt.a.Ppeak,rm.alt.b.Ppeak),1e-9);
 // 저항 Maker 점검 입력은 계산을 바꾸지 않음
 ck('speedAt(0)=정격',m.speedAt(a,0),8000,1e-9);ck('speedAt(t_acc)=과속 한계',m.speedAt(a,a.t),9200,1e-3);
 // 허용 전류 종류별 검증은 UI 레벨
}
thr('비숫자',()=>m.num('abc','x'),'숫자가 아닙니다'); thr('빈값',()=>m.num('','x'),'입력');
ck('선택 빈값',m.num('','x',true),null,0);
console.log('\nPASS',pass,'FAIL',fail); process.exit(fail?1:0);
