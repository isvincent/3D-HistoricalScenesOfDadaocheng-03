/* Tone.js 聲音系統：環境音、年代音樂、音效全部即時合成，沒有外部音檔。
   旋律為本專案自撰的短樂句，用來表現年代氣氛，不是歷史錄音。 */
import * as Tone from 'tone';
import {S} from './state.js';
import {camera} from './engine.js';
import {eraOf} from '../data/eras.js';

export const A={ready:false,on:false,volume:.7,music:false,rate:1,amb:{},ambText:'',level:-60};
let master,meter,sfxBus,musBus,filt,syn={},loop=null,step=0,lastBeat=0;

async function init(){
  await Tone.start();
  meter=new Tone.Meter({smoothing:.85});
  master=new Tone.Gain(0);
  const lim=new Tone.Limiter(-2);master.connect(lim);lim.toDestination();master.connect(meter);
  const rev=new Tone.Reverb({decay:1.8,wet:.22});rev.connect(master);
  sfxBus=new Tone.Gain(.9).connect(rev);
  filt=new Tone.Filter(9000,'lowpass');musBus=new Tone.Gain(.5);filt.connect(musBus);musBus.connect(rev);
  /* 環境層 */
  const layer=(noise,type,f,q)=>{const n=new Tone.Noise(noise).start(),fl=new Tone.Filter({type,frequency:f,Q:q}),g=new Tone.Gain(0);n.chain(fl,g,master);const l=new Tone.LFO({frequency:.07+Math.random()*.1,min:f*.75,max:f*1.25}).start();l.connect(fl.frequency);return g;};
  A.amb={river:layer('brown','lowpass',480,.4),market:layer('pink','bandpass',820,.7),rain:layer('white','highpass',2600,.3),wind:layer('pink','lowpass',260,.5),fire:layer('brown','bandpass',180,1)};
  /* 音源 */
  syn.bell=new Tone.MetalSynth({envelope:{attack:.001,decay:1.6,release:.4},harmonicity:5.1,modulationIndex:14,resonance:2600,octaves:1.1,volume:-20}).connect(sfxBus);
  syn.big=new Tone.FMSynth({harmonicity:1.41,modulationIndex:9,envelope:{attack:.002,decay:4.2,sustain:0,release:1.5},modulationEnvelope:{attack:.002,decay:1.4,sustain:.1,release:1},volume:-9}).connect(sfxBus);
  syn.drum=new Tone.MembraneSynth({pitchDecay:.04,octaves:4,envelope:{attack:.001,decay:.42,sustain:0},volume:-4}).connect(sfxBus);
  syn.thud=new Tone.MembraneSynth({pitchDecay:.02,octaves:2.4,envelope:{attack:.001,decay:.14,sustain:0},volume:-12}).connect(sfxBus);
  syn.noise=new Tone.NoiseSynth({noise:{type:'white'},envelope:{attack:.005,decay:.3,sustain:0},volume:-18});
  syn.nf=new Tone.Filter(1800,'bandpass').connect(sfxBus);syn.noise.connect(syn.nf);
  syn.horn=new Tone.PolySynth(Tone.Synth,{oscillator:{type:'sawtooth6'},envelope:{attack:.02,decay:.1,sustain:.7,release:.12},volume:-20}).connect(sfxBus);
  syn.whis=new Tone.PolySynth(Tone.Synth,{oscillator:{type:'triangle'},envelope:{attack:.09,decay:.1,sustain:.9,release:.4},volume:-16}).connect(sfxBus);
  syn.ui=new Tone.Synth({oscillator:{type:'triangle'},envelope:{attack:.002,decay:.09,sustain:0,release:.05},volume:-20}).connect(sfxBus);
  syn.pluck=new Tone.PolySynth(Tone.FMSynth,{harmonicity:3.01,modulationIndex:5,envelope:{attack:.002,decay:.55,sustain:.02,release:.5},modulationEnvelope:{attack:.001,decay:.12,sustain:0,release:.1},volume:-10}).connect(filt);
  syn.flute=new Tone.Synth({oscillator:{type:'sine'},envelope:{attack:.09,decay:.2,sustain:.6,release:.35},volume:-15}).connect(filt);
  syn.reed=new Tone.PolySynth(Tone.Synth,{oscillator:{type:'fatsawtooth',count:2,spread:14},envelope:{attack:.03,decay:.2,sustain:.5,release:.2},volume:-21}).connect(filt);
  syn.ep=new Tone.PolySynth(Tone.FMSynth,{harmonicity:2,modulationIndex:1.6,envelope:{attack:.01,decay:1.4,sustain:.15,release:1.1},volume:-15}).connect(filt);
  syn.bass=new Tone.Synth({oscillator:{type:'triangle'},envelope:{attack:.01,decay:.35,sustain:.1,release:.15},volume:-11}).connect(filt);
  syn.hat=new Tone.NoiseSynth({noise:{type:'white'},envelope:{attack:.001,decay:.04,sustain:0},volume:-30}).connect(filt);
  A.ready=true;
}
export async function enableSound(on=true){
  if(on&&!A.ready){try{await init();}catch(e){return false;}}
  A.on=on;if(A.ready)master.gain.rampTo(on?A.volume:0,.3);
  if(on)Tone.getTransport().start();
  window.dispatchEvent(new Event('soundchange'));return true;
}
export function setVolume(v){A.volume=v;if(A.ready&&A.on)master.gain.rampTo(v,.1);}

/* ---------- 音效 ---------- */
const N=()=>Tone.now()+.01;
const FX={
  click(){syn.ui.triggerAttackRelease('A5',.04,N());},
  talk(){['D5','F5','A5'].forEach((n,i)=>syn.ui.triggerAttackRelease(n,.05,N()+i*.07));},
  good(){['C5','E5','G5','C6'].forEach((n,i)=>syn.pluck.triggerAttackRelease(n,.2,N()+i*.09));},
  bad(){syn.horn.triggerAttackRelease(['A3','Bb3'],.18,N());},
  thud(v=.5){if(Tone.now()-lastBeat<.04)return;lastBeat=Tone.now();syn.thud.triggerAttackRelease(90+Math.random()*50,.1,N(),v);},
  bell(){const t=N();syn.bell.triggerAttackRelease('C6',.3,t,.6);syn.bell.triggerAttackRelease('C6',.3,t+.22,.45);},
  temple(){syn.big.triggerAttackRelease('C3',3,N(),.9);},
  beep(){syn.horn.triggerAttackRelease(['G5'],.09,N());syn.horn.triggerAttackRelease(['G5'],.09,N()+.16);},
  horn(){syn.horn.triggerAttackRelease(['F4','A4'],.32,N());},
  horn2(){syn.horn.triggerAttackRelease(['C3','E3'],.6,N());},
  moo(){syn.horn.triggerAttackRelease(['A2'],.7,N(),.7);},
  ship(){syn.horn.triggerAttackRelease(['A1','E2'],1.6,N(),.9);},
  whistle(){const t=N();syn.whis.triggerAttackRelease(['D5','F5','A5'],.28,t);syn.whis.triggerAttackRelease(['D5','F5','A5'],1.1,t+.42);},
  steam(){syn.nf.frequency.setValueAtTime(3200,N());syn.noise.triggerAttackRelease(.3,N(),.6);},
  drum(v=.9,p=100){syn.drum.triggerAttackRelease(p,.2,N(),v);},
  gong(){syn.bell.triggerAttackRelease('G4',1,N(),.9);},
  wood(){syn.thud.triggerAttackRelease(420,.05,N(),.7);},
  boom(v=.8){syn.drum.triggerAttackRelease(48,.5,N(),v);syn.nf.frequency.setValueAtTime(900,N());syn.noise.triggerAttackRelease(.35,N()+.02,v*.8);},
  stitch(){syn.hat.triggerAttackRelease(.02,N());}
};
export function sfx(name,...a){if(A.on&&A.ready&&FX[name])try{FX[name](...a);}catch(e){/* 同一時間點觸發過密時忽略 */}}

/* ---------- 年代音樂（五聲、圓舞曲、廣播、電視、Lo-fi） ---------- */
const SONG=[
 {name:'月琴小調（示意）',bpm:76,cut:5200,f(i,t){const m=['D4','A3','C4','D4','F4','D4','C4','A3','G3','A3','C4','D4','C4','A3','G3','F3'];if(i%2===0||i%8===5)syn.pluck.triggerAttackRelease(m[(i>>1)%16],.3,t,.5+(i%4===0?.3:0));if(i%32===16)syn.flute.triggerAttackRelease('A4',1.1,t,.5);if(i%32===24)syn.flute.triggerAttackRelease('G4',.8,t,.45);}},
 {name:'茶行算盤調（示意）',bpm:88,cut:5600,f(i,t){const m=['G4','A4','C5','A4','G4','E4','D4','E4','G4','E4','D4','C4','D4','E4','G4','D4'];if(i%2===0)syn.pluck.triggerAttackRelease(m[(i>>1)%16],.25,t,.6);if(i%4===2)syn.hat.triggerAttackRelease(.02,t,.5);if(i%16===0)syn.bass.triggerAttackRelease('C3',.4,t);}},
 {name:'永樂町圓舞曲（示意）',bpm:132,cut:2600,f(i,t){const b=i%12,bar=Math.floor(i/12)%8,ch=[['F3','A3','C4'],['F3','A3','C4'],['D3','F3','A3'],['D3','F3','A3'],['G3','Bb3','D4'],['C3','E3','Bb3'],['F3','A3','C4'],['C3','E3','Bb3']][bar],mel=['C5','F5','A5','A5','G5','F5','D5','F5','A5','G5','F5','D5','Bb4','D5','G5','G5','E5','C5','F5','A5','C6','Bb5','G5','E5'];if(b===0)syn.bass.triggerAttackRelease(ch[0].replace('3','2'),.3,t);if(b===4||b===8)syn.pluck.triggerAttackRelease(ch.slice(1),.12,t,.35);if(b%4===0)syn.reed.triggerAttackRelease(mel[bar*3+b/4],b===0?.36:.26,t,.7);}},
 {name:'廣播輕音樂（示意）',bpm:104,cut:3200,f(i,t){const bar=Math.floor(i/16)%4,r=['A2','F2','G2','E2'][bar],ch=[['A3','C4','E4'],['F3','A3','C4'],['G3','B3','D4'],['E3','G#3','B3']][bar],m=['E5','D5','C5','E5','A5','G5','E5','C5','D5','E5','F5','D5','B4','C5','D5','E5'];if(i%8===0||i%16===6)syn.bass.triggerAttackRelease(r,.25,t);if([4,7,12,15].includes(i%16))syn.pluck.triggerAttackRelease(ch,.1,t,.35);if(i%4===0)syn.reed.triggerAttackRelease(m[(i>>2)%16],.34,t,.6);if(i%2)syn.hat.triggerAttackRelease(.02,t,.5);}},
 {name:'電視開播曲（示意）',bpm:112,cut:4600,f(i,t){const bar=Math.floor(i/16)%4,ch=[['C4','E4','G4'],['A3','C4','E4'],['F3','A3','C4'],['G3','B3','D4']][bar];if(i%4===0)syn.ep.triggerAttackRelease(ch,.2,t,.5);const m=['G5',0,'E5','G5','C6',0,'B5','A5','G5',0,'E5','D5','E5','G5',0,0];const n=m[i%16];if(n&&bar%2===0)syn.ui.triggerAttackRelease(n,.14,t,.8);if(i%8===0)syn.bass.triggerAttackRelease(ch[0].slice(0,-1)+'2',.3,t);}},
 {name:'老屋 Lo-fi（示意）',bpm:74,cut:3000,f(i,t){const bar=Math.floor(i/16)%4,ch=[['D3','F3','A3','C4','E4'],['G3','B3','D4','F4'],['C3','E3','G3','B3','D4'],['A3','C4','E4','G4']][bar];if(i%16===0||i%16===10)syn.ep.triggerAttackRelease(ch,1,t,.5);if(i%8===0)syn.drum.triggerAttackRelease(54,.1,t,.45);if(i%8===4)syn.hat.triggerAttackRelease(.08,t,1);else if(i%2===0)syn.hat.triggerAttackRelease(.02,t,.5);const m=['A4','C5','D5','E5','G5'];if((i*7+bar*3)%11===0)syn.pluck.triggerAttackRelease(m[(i+bar)%5],.3,t+.02,.4);}}
];
export const songName=()=>SONG[eraOf(S.year)].name;
export async function toggleMusic(on){
  if(on===undefined)on=!A.music;
  if(on)await enableSound(true);
  A.music=on&&A.ready;
  if(!A.ready)return;
  if(on&&!loop){step=0;loop=new Tone.Loop(t=>{if(!A.music)return;const s=SONG[eraOf(S.year)];Tone.getTransport().bpm.value=s.bpm*A.rate;filt.frequency.value=s.cut;try{s.f(step++,t);}catch(e){/* 略過過密音符 */}},'16n').start(0);}
}
/* ---------- 環境混音 ---------- */
let acc=0;
export function updateAudio(dt,x){
  if(!A.ready)return;
  A.level=A.on?meter.getValue():-60;if(Array.isArray(A.level))A.level=A.level[0];if(!isFinite(A.level))A.level=-60;
  acc+=dt;if(acc<.35)return;acc=0;
  const duck=S.speech||S.replaying?.25:1,near=x<-18?1:x<-8?.6:.22,high=Math.min(1,Math.max(0,(camera.position.y-6)/60)),fest=S.festival,q=S.night>.85;
  const m={river:.5*near+.06,market:(fest==='ny'?.34:fest==='parade'?.28:q?.05:.14)*(1-high*.55),rain:S.atmo.weather==='rain'?.22:0,wind:.05+high*.22,fire:0};
  for(const k in m)A.amb[k].gain.rampTo(m[k],.5);
  if(A.on)master.gain.rampTo(A.volume*duck,.3);
  const p=[];if(fest==='parade')p.push('迎城隍鑼鼓');if(fest==='ny')p.push('年貨大街人聲');if(fest==='fire')p.push('河岸煙火');
  if(m.rain)p.push('雨聲');p.push(near>.5?'河水聲明顯':'遠處河水聲');if(m.market>.1&&fest!=='ny')p.push('市集低語');if(q)p.push('夜晚較安靜');if(A.music)p.push(songName());
  A.ambText=p.join('、');
}
