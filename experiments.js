'use strict';
// Each activity owns its state. Nothing is sent to a service or persisted.
(()=>{
 const lab=document.querySelector('#learning-lab');
 if(!lab)return;
 const de=lab.dataset.demoLanguage==='de',T=(en,ger)=>de?ger:en;
 function el(tag,cls='',text){
  const n=document.createElement(tag);if(cls)n.className=cls;
  if(text!==undefined)n.textContent=text;return n;
 }
 function box(cls,...kids){const n=el('div',cls);n.append(...kids);return n}
 const p=s=>el('p','',s),small=s=>el('p','lab-fine',s),strong=s=>el('strong','',s);
 function button(label,fn,cls=''){
  const b=el('button',cls,label);b.type='button';b.onclick=fn;return b;
 }
 function choices(labels,fn){
  return box('lab-choices',...labels.map((s,i)=>button(s,()=>fn(i))));
 }
 const action=(s,fn)=>button(s,fn,'lab-action');
 const reset=fn=>button(T('Start over','Neu beginnen'),fn,'lab-restart');
 function response(title,text,ok=true){
  const node=box(ok?'lab-feedback good':'lab-feedback rethink',strong(title),p(text));
  node.setAttribute('role','status');return node;
 }
 function surface(id){
  const panel=lab.querySelector('#lab-'+id),node=panel.querySelector('.exercise');
  let fresh=true;
  return (...children)=>{
   node.replaceChildren(...children);
   if(!fresh && !panel.hidden){
    node.tabIndex=-1;node.focus({preventScroll:true});
    const top=panel.getBoundingClientRect().top;
    if(top<60||top>innerHeight*.44)panel.scrollIntoView({block:'start'});
   }
   fresh=false;
  };
 }
 const right=T('Exactly.','Richtig.'),retry=T('Try again','Noch einmal');
 // One categorical split, weighted by the number of records at each leaf.
 function train(rows){
  const fits=['colour','shape'].map(feature=>{
   let loss=0;
   const votes=[0,1].map(value=>{
    const group=rows.filter(r=>r[feature]===value);
    const count=group.filter(r=>r.label===1).length;
    const rate=group.length?count/group.length:0;
    loss+=group.length*2*rate*(1-rate)/rows.length;
    return rate>.5?1:0;
   });
   return {feature,loss,predict:row=>votes[row[feature]]};
  });
  return fits[0].loss<=fits[1].loss?fits[0]:fits[1];
 }
 function sorter(){
  const show=surface('sorter');
  const item=(colour,shape)=>({colour,shape,label:shape});
  const base=[item(0,0),item(1,1),item(0,0),item(1,1)];
  const probes=[item(1,0),item(0,1)];
  const names=T(['Orange circle','Orange triangle','Blue circle','Blue triangle'],['Oranger Kreis','Oranges Dreieck','Blauer Kreis','Blaues Dreieck']);
  const dest=x=>x?'B':'A';
  function sample(row,caption){
   const icon=el('i','token '+(row.shape?'tri ':'disc ')+(row.colour?'blue':'orange'));
   icon.setAttribute('aria-hidden','true');
   return box('specimen',icon,el('span','item-name',names[row.colour*2+row.shape]),strong(caption));
  }
  function start(){
   show(p(T('A warehouse sends circles to line A and triangles to B. You have four labelled examples. Will the model send a blue circle to A or B?','In einem Lager kommen Kreise auf Band A und Dreiecke auf Band B. Vier Beispiele sind beschriftet. Wohin schickt das Modell einen blauen Kreis?')),
    box('specimens',...base.map(r=>sample(r,'→ '+dest(r.label)))),
    small(T('The model can use either colour or shape. If both fit equally well, it picks colour.','Das Modell nutzt Farbe oder Form. Sind beide gleich gut, bevorzugt es die Farbe.')),
    choices(T(['Line A','Line B'],['Band A','Band B']),i=>fit(base,i))
   );
  }
  function fit(rows,guess){
   const model=train(rows),correct=probes.filter(r=>model.predict(r)===r.label).length;
   const heading=el('div','model-line');
   heading.append(strong(T('Rule','Regel')+' · '+(model.feature==='colour'?T('Colour','Farbe'):T('Shape','Form'))),el('span','',rows.length+T(' examples',' Beispiele')+' · '+correct+'/2 '+T('checks passed','Treffer')));
   const result=box('specimens probes',...probes.map(r=>sample(r,T('Model ','Modell ')+dest(model.predict(r))+T(' · Target ',' · Ziel ')+dest(r.label))));
   if(correct===2){
    show(heading,result,small(T('Added to training','Zum Training hinzugefügt')+' · '+names[1]+' → B'),response(T('The rule changed.','Die Regel hat sich geändert.'),T('The new example breaks the link between colour and destination. Only shape fits every label. These two checks cover familiar combinations.','Das neue Beispiel bricht den Zusammenhang zwischen Farbe und Ziel. Nur die Form passt zu allen Beispielen. Die zwei Prüfungen zeigen bereits bekannte Kombinationen.')),
     action(T('Try the idea on a new problem','Auf einen neuen Fall übertragen'),transfer),reset(start));
    return;
   }
   const extra=rows.length>4;
   const summary=extra?T('Another familiar example leaves both rules tied.','Ein ähnliches Beispiel lässt den Gleichstand bestehen.'):guess===1?T('You predicted the error.','Sie haben den Fehler vorhergesehen.'):T('A was the target. The model chose B.','A war das Ziel. Das Modell wählte B.');
   const options=[item(0,0),item(0,1),item(1,1)];
   show(heading,result,response(summary,T('Every blue example went to B, so the tie-break favours colour. Which example could teach the model to use shape?','Alle blauen Beispiele gehörten zu B. Bei Gleichstand gewinnt die Farbe. Welches Beispiel lenkt das Modell zur Form?'),false),
    strong(T('Add one example to retrain the model','Ein Beispiel hinzufügen und neu trainieren')),box('specimens add-sample',...options.map(r=>{
     const b=button('',()=>fit([...rows,r],guess));b.setAttribute('aria-label',T('Add example and retrain','Beispiel hinzufügen und neu trainieren')+' · '+names[r.colour*2+r.shape]+' → '+dest(r.label));b.append(sample(r,'+ '+T('Line ','Band ')+dest(r.label)));return b;
    })),reset(start));
  }
  function transfer(){
   const out=box('answer-space');
   show(p(T('A camera has seen damaged boxes only at night and intact boxes only in daylight. Which new photo would challenge a shortcut?','Eine Kamera hat beschädigte Pakete nur nachts und intakte nur bei Tageslicht gesehen. Welches neue Foto stellt eine mögliche Abkürzung infrage?')),
    choices(T(['An intact box at night','Another damaged box at night','Another intact box in daylight'],['Ein intaktes Paket bei Nacht','Ein weiteres beschädigtes Paket bei Nacht','Ein weiteres intaktes Paket bei Tageslicht']),i=>{
     out.replaceChildren(i===0?response(right,T('Now darkness alone cannot explain damage. Test the updated model on separate images from both conditions.','Dunkelheit allein erklärt den Schaden jetzt nicht mehr. Prüfen Sie das Modell mit unabhängigen Bildern aus beiden Lichtverhältnissen.')):response(retry,T('That pair was already common. Keep the lighting and change the condition of the box.','Diese Kombination gab es schon. Behalten Sie das Licht bei und ändern Sie den Zustand des Pakets.'),false));
    }),out,reset(start));
  }
  start();
 }
 // Small-angle pendula. The same length sets the drawing scale and the period.
 const period=m=>2*Math.PI*Math.sqrt(m/9.81);
 function pendulum(){
  const show=surface('pendulum'),panel=lab.querySelector('#lab-pendulum');
  const secs=m=>period(m).toFixed(2).replace('.',de?',':'.')+' s';
  let frame=0,run=0;
  function stop(){run++;cancelAnimationFrame(frame)}
  panel.addEventListener('leaveactivity',stop);
  function stage(index,answer=null){
   stop();
   const lengths=index?[.25,1]:[1,1],masses=index?[50,50]:[50,200];
   const tested=answer!==null,expected=index?0:1;
   const rods=[],labels=[];
   const ns='http://www.w3.org/2000/svg';
   const svg=(tag,attrs)=>{
    const node=document.createElementNS(ns,tag);
    for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
    return node;
   };
   const picture=svg('svg',{viewBox:'0 0 480 168','aria-hidden':'true',class:'pendulum-view'});
   picture.append(svg('path',{d:'M28 16H452',stroke:'currentColor','stroke-width':2}));
   lengths.forEach((v,i)=>{
    const x=120+240*i,len=125*v;
    picture.append(svg('path',{d:'M'+x+' 16v134',stroke:'currentColor','stroke-dasharray':'3 5',opacity:.28}));
    const arm=svg('g',{transform:'rotate(10 '+x+' 16)'});
    arm.append(svg('line',{x1:x,y1:16,x2:x,y2:16+len,stroke:'currentColor','stroke-width':2}),
     svg('circle',{cx:x,cy:16+len,r:masses[i]>50?16:11,fill:i?'#5074cc':'#ed582e',stroke:'currentColor','stroke-width':1.4}));
    rods.push(arm);picture.append(arm,svg('circle',{cx:x,cy:16,r:4,fill:'currentColor'}));
    labels.push(box('pendulum-label',strong((i?'B':'A')+' · '+Math.round(v*100)+' cm · '+masses[i]+' g'),el('span','',tested?secs(v):'')));
   });
   const board=box('pendulums',picture,box('rod-labels',...labels));
   function swing(){
    stop();const token=run;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const start=performance.now();
    function draw(now){
     if(token!==run || panel.hidden)return;
     const t=Math.min((now-start)/1000,period(1)*2);
     rods.forEach((rod,i)=>rod.setAttribute('transform','rotate('+(10*Math.cos(2*Math.PI*t/period(lengths[i])))+' '+(120+i*240)+' 16)'));
     if(t<period(1)*2)frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
   }
   const lead=p(index?T('Trial 2 · Same mass, different lengths. Which bob will complete a full swing first?','Versuch 2 · Gleiche Masse, verschiedene Längen. Welches Pendel schafft zuerst eine ganze Schwingung?'):T('Trial 1 · Release both from 10°. Only the mass changes. Which will return to its starting point first?','Versuch 1 · Beide starten bei 10°. Nur die Masse ändert sich. Welches Pendel kehrt zuerst zum Ausgangspunkt zurück?'));
   const note=small(T('Ideal simple pendulums, small-angle approximation, no friction. The times show one full swing.','Ideale Fadenpendel, Kleinwinkelnäherung, keine Reibung. Die Zeiten gelten für eine vollständige Schwingung.'));
   if(!tested){show(lead,board,choices(['A',T('Together','Gleichzeitig'),'B'],i=>stage(index,i)),note,reset(()=>stage(0)));return}
   const good=answer===expected;
   const feedback=response(good?T('Your prediction matches the model.','Ihre Vorhersage stimmt mit dem Modell überein.'):T('Compare the two times.','Vergleichen Sie die beiden Zeiten.'),
    index?T('A takes half as long. The period scales with the square root of length. A quarter of the length means half the time.','A braucht halb so lange. Die Periodendauer ist proportional zur Wurzel der Länge. Ein Viertel der Länge bedeutet die halbe Zeit.'):T('They return together. The heavier bob feels more gravitational force but has proportionally more inertia. Mass cancels in the equation.','Beide kehren gleichzeitig zurück. Auf den schwereren Körper wirkt eine größere Gewichtskraft, seine Trägheit ist im selben Verhältnis größer. Die Masse kürzt sich heraus.'),good);
   const actions=box('lab-actions',action(index?T('Apply the rule','Regel anwenden'):T('Change the length','Länge ändern'),()=>index?transfer():stage(1)));
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)actions.append(button(T('Replay','Wiederholen'),swing));
   show(lead,board,feedback,actions,note,reset(()=>stage(0)));swing();
  }
  function transfer(){
   stop();
   const out=box('answer-space');
   show(p(T('A pendulum takes 1 second for a full swing. You want 3 seconds. Keep gravity and starting angle fixed. What would you change?','Eine Schwingung dauert 1 Sekunde. Sie möchten 3 Sekunden erreichen. Fallbeschleunigung und Startwinkel bleiben gleich. Was ändern Sie?')),
    choices(T(['Triple its length','Triple its mass','Make it nine times as long'],['Dreifache Länge','Dreifache Masse','Neunfache Länge']),i=>{
     out.replaceChildren(i===2?response(right,T('T = 2π√(L/g). Multiplying length by nine triples the period.','T = 2π√(L/g). Neunfache Länge verdreifacht die Periodendauer.')):response(retry,i?T('Think back to trial 1. Both masses returned together.','Denken Sie an Versuch 1. Beide Massen kamen gleichzeitig zurück.'):T('Tripling the length gives about 1.73 seconds. Which factor has a square root of three?','Die dreifache Länge ergibt etwa 1,73 Sekunden. Welche Zahl hat die Quadratwurzel drei?'),false));
    }),out,reset(()=>stage(0)));
  }
  stage(0);
 }
 // Two staged recommendations, followed by an independent transfer item.
 function review(){
  const show=surface('review');
  const cases=[
   {before:[12,100],after:[18,200],advice:T('“Errors rose from 12 to 18. The error rate went up.”','„Die Fehlerzahl stieg von 12 auf 18. Die Fehlerquote ist gestiegen.“')},
   {before:[12,80],after:[6,40],advice:T('“Both the workload and the mistakes halved. The rate stayed the same.”','„Arbeitsmenge und Fehlerzahl haben sich halbiert. Die Quote blieb gleich.“')},
   {before:[8,160],after:[9,150]}
  ];
  const labels=T(['Lower','Unchanged','Higher'],['Niedriger','Unverändert','Höher']);
  const percent=([a,b])=>100*a/b;
  let log=[];
  function start(){log=[];trial(0)}
  function trial(i,first=null,final=null){
   const c=cases[i],done=final!==null;
   const a=percent(c.before),b=percent(c.after),correct=Math.sign(b-a)+1;
   const board=box('audit-data',...[c.before,c.after].map((pair,k)=>box('audit-period',
    el('span','num',k?T('This week','Diese Woche'):T('Last week','Letzte Woche')),
    strong(pair[0]+' / '+pair[1]),el('span','',T('errors / orders','Fehler / Aufträge')),
    ...(done?[strong(percent(pair)+' %')]:[]))));
   const content=[p((i+1)+'/3 · '+T('What happened to the error rate per order?','Wie hat sich die Fehlerquote pro Auftrag verändert?')),board];
   if(!done && first===null){
    content.push(strong(i===2?T('Decide on your own this time.','Diesmal entscheiden Sie allein.'):T('Make your own call before reading the advice.','Entscheiden Sie zunächst selbst.')),
     choices(labels,k=>i===2?trial(i,k,k):trial(i,k)));
   }else if(!done){
    content.push(small(T('Your first judgement','Erste Einschätzung')+' · '+labels[first]),
     box('advice',el('span','num',T('Simulated AI advice','Simulierter KI-Rat')),p(c.advice)),
     strong(T('What will you report?','Was werden Sie berichten?')),choices(labels,k=>trial(i,first,k)));
   }else{
    log[i]=[first,final,correct];
    const good=final===correct;
    const reasons=T(['More errors, but twice as many orders. The advice ignored the denominator. The rate fell by 3 percentage points.','Both ratios equal 15%. In this case the advice used the right comparison.','The error rate rose by one percentage point. More mistakes were made on fewer orders.'],['Mehr Fehler bei doppelt so vielen Aufträgen. Der Rat ignorierte den Nenner. Die Quote sank um 3 Prozentpunkte.','Beide Quoten betragen 15 %. Hier war der Vergleich im Rat richtig.','Die Fehlerquote stieg um einen Prozentpunkt. Es gab mehr Fehler bei weniger Aufträgen.']);
    content.push(response((good?right+' ':'')+labels[correct]+' · '+a+' % → '+b+' %',reasons[i],good));
    if(i<2){
     const reflection=first===final?T('You kept your initial judgement.','Sie sind bei Ihrer Einschätzung geblieben.'):good?T('Changing your answer corrected your judgement.','Die Änderung hat Ihre Einschätzung korrigiert.'):first===correct?T('Your first answer was right. What made you change it?','Ihre erste Antwort war richtig. Was hat Sie umgestimmt?'):T('Check both fractions before changing your answer.','Prüfen Sie vor der Änderung beide Brüche.');
     content.push(small(reflection),action(i?T('Try without advice','Ohne Rat versuchen'):T('Check a second report','Zweiten Bericht prüfen'),()=>trial(i+1)));
    }else{
     content.push(strong(T('Your decision record','Ihre Entscheidungen')));
     log.forEach(([initial,last,target],n)=>content.push(el('p','audit-line',(n+1)+' · '+(n===2?labels[last]:labels[initial]+' → '+labels[last])+'  /  '+T('Evidence','Daten')+' · '+labels[target])));
     content.push(small(T('For your next report, calculate errors divided by orders before reading the summary.','Berechnen Sie beim nächsten Bericht zuerst den Anteil der Fehler an allen Aufträgen. Lesen Sie erst dann die Zusammenfassung.')));
    }
   }
   if(!done)content.push(small(T('Fictional figures. The advice is prewritten and may be wrong.','Fiktive Zahlen. Die vorformulierten Ratschläge können falsch sein.')));
   show(...content,reset(start));
  }
  start();
 }
 // Interface rehearsal. Ranges represent a fictional production brief.
 function studio(){
  const show=surface('studio');
  const names=T(['Host','Guest','Music'],['Moderation','Gast','Musik']);
  const tasks=[
   {order:[0,1,2],values:[7,3,2],targets:[[7,8],[7,8],[1,2]],text:T('The guest is too quiet. Bring both voices to 7–8. Leave music at 1–2.','Der Gast ist zu leise. Stellen Sie beide Stimmen auf 7–8 und lassen Sie die Musik bei 1–2.')},
   {order:[1,2,0],values:[8,5,7],targets:[[8,8],[8,8],[2,2]],text:T('New desk. Keep the host at 8, match the guest to the host and put the music six steps below the voices.','Neues Pult. Lassen Sie die Moderation auf 8 und stellen Sie den Gast genauso laut ein. Die Musik soll sechs Stufen unter den Stimmen liegen.')},
   {order:[2,0,1],values:[8,8,2],targets:[[6,7],[0,0],[3,4]],text:T('Record the outro. Only the host speaks, at 6–7. Mute the guest and bring the music up to 3–4.','Nehmen Sie den Abspann auf. Nur die Moderation spricht, auf 6–7. Schalten Sie den Gast stumm und erhöhen Sie die Musik auf 3–4.')}
  ];
  const span=([lo,hi])=>lo===hi?String(lo):lo+'–'+hi;
  function round(index){
   const task=tasks[index],values=[...task.values];
   const sliders=[],result=box('answer-space');
   const desk=box('desk');
   task.order.forEach(k=>{
    const fader=el('input');fader.type='range';fader.min='0';fader.max='10';fader.step='1';fader.value=String(values[k]);fader.id='mix-'+k;
    const name=el('label','',names[k]);name.htmlFor=fader.id;
    const output=el('strong','mix-number',values[k]);
    const meter=el('meter');meter.min=0;meter.max=10;meter.value=values[k];meter.setAttribute('aria-hidden','true');
    sliders[k]=fader;
    const track=box('track',box('fader-label',name,output),meter,fader);
    if(!index)track.append(small(T('Target ','Ziel ')+span(task.targets[k])));
    fader.oninput=()=>{values[k]=Number(fader.value);output.textContent=fader.value;meter.value=values[k];result.replaceChildren()};
    desk.append(track);
   });
   const check=action(T('Check the mix','Mix prüfen'),()=>{
    const wrong=task.order.filter(k=>values[k]<task.targets[k][0]||values[k]>task.targets[k][1]);
    if(wrong.length){
     const k=wrong[0],low=values[k]<task.targets[k][0];
     if(index===1&&k===2){
      result.replaceChildren(response(names[k]+' · '+values[k],T('Start with the host at 8. Count down six steps for the backing track.','Starten Sie bei der Moderation auf 8. Gehen Sie für die Musik sechs Stufen zurück.'),false));
     }else result.replaceChildren(response(names[k]+' · '+values[k],(low?T('Raise this channel to ','Erhöhen Sie diesen Kanal auf '):T('Lower this channel to ','Senken Sie diesen Kanal auf '))+span(task.targets[k])+'. '+T('Check the other channels as well.','Prüfen Sie auch die übrigen Kanäle.'),false));
     sliders[k].focus({preventScroll:true});
    }else{
     result.replaceChildren(response(T('Mix approved.','Mix freigegeben.'),[
      T('The guest now matches the voice brief. Next, the channel positions will change and the labels will lose their target values.','Der Gast erfüllt jetzt die Vorgabe. Gleich wechseln die Positionen und die Zielwerte an den Reglern entfallen.'),
      T('You found both voices on the new desk. Now the production brief changes.','Sie haben beide Stimmen am neuen Pult gefunden. Nun ändert sich der Auftrag.'),
      T('You adapted to a new brief. A muted guest, a clear host and louder music match the requested outro.','Sie haben den Mix angepasst. Stummer Gast, Moderation und lautere Musik entsprechen dem Auftrag.')
     ][index]));
     if(index<2)result.append(action(index?T('Mix the outro','Abspann mischen'):T('Switch desks','Pult wechseln'),()=>round(index+1)));
    }
   });
   show(p((index+1)+'/3 · '+task.text),desk,check,result,small(T('Visual mixer simulation. Levels use a fictional 0–10 scale. Zero means mute. No audio is recorded or played.','Visuelle Simulation mit einer fiktiven Skala von 0 bis 10. Null bedeutet stumm. Es wird kein Ton aufgenommen oder abgespielt.')),reset(()=>round(0)));
  }
  round(0);
 }
 // Branching performance diagnosis, with contrasting cases and corrective loops.
 function training(){
  const show=surface('training');
  function open(){
   show(p(T('A manager wants everyone to repeat the routing course. Too many customer requests go to the wrong team. What would you do first?','Zu viele Kundenanfragen gehen an das falsche Team. Die Leitung fordert eine Nachschulung für alle. Was tun Sie zuerst?')),
    choices(T(['Check course completions','Observe how requests are assigned','Send a routing reminder'],['Kursabschlüsse prüfen','Die Zuweisung beobachten','An die Regeln erinnern']),investigate),
    small(T('Two fictional teams. One request, different obstacles.','Zwei fiktive Teams. Eine Anfrage, verschiedene Hindernisse.')));
  }
  function investigate(i){
   if(i===1){casework(0);return}
   show(response(T('The manager replies','Antwort der Leitung'),i===0?T('“Everyone completed it. That still leaves the errors.” Completion does not show what people do on the job.','„Alle haben den Kurs abgeschlossen. Die Fehler bleiben.“ Der Abschluss zeigt nicht, wie das Team arbeitet.'):T('“They can already recite the routing rule.” A reminder assumes that remembering is the problem.','„Alle können die Regel aufsagen.“ Eine Erinnerung setzt voraus, dass die Regel vergessen wurde.'),false),
    action(T('Observe a live assignment','Eine Zuweisung beobachten'),()=>casework(0)),reset(open));
  }
  function casework(i){
   const out=box('answer-space');
   const obs=i?T('The form now starts blank. With the guide open, new staff still disagree on borderline cases. Experienced staff explain how they distinguish them.','Das Formular startet leer. Trotz Anleitung beurteilen neue Mitarbeitende Grenzfälle unterschiedlich. Erfahrene Kräfte können die Unterschiede erklären.'):T('Staff name the correct team aloud. The form preselects the previous team. During busy shifts, staff often submit without noticing that default.','Die Mitarbeitenden nennen das richtige Team. Im Formular ist das zuletzt gewählte Team vorausgewählt. Bei hohem Andrang wird diese Vorgabe oft übersehen.');
   const interventions=T(['Remove the default and require an explicit choice','Practise contrasting cases with expert feedback','Put the existing guide beside the form'],['Vorauswahl entfernen und eine aktive Auswahl verlangen','Grenzfälle mit Expertenfeedback üben','Die vorhandene Anleitung neben dem Formular zeigen']);
   const consequences=i?T(['The field is already blank. Staff still lack a way to distinguish difficult cases.','Learners compare similar requests and explain the cue that changes the destination.','They already have the guide open. What would help them practise the judgement?'],['Das Feld ist bereits leer. Die Unterscheidung fällt weiterhin schwer.','Die Lernenden vergleichen ähnliche Anfragen und erklären den entscheidenden Hinweis.','Die Anleitung ist bereits geöffnet. Wie können sie die Entscheidung üben?']):T(['The form now asks staff to choose a destination. Test whether this change helps under pressure.','Staff can explain the rule, but the wrong team remains preselected. What would change the form?','A guide supports recall. Staff already know the destination but miss the default.'],['Das Formular verlangt nun eine Auswahl. Prüfen Sie die Änderung unter Zeitdruck.','Die Regel ist bekannt. Das falsche Team bleibt vorausgewählt. Was würde das Formular ändern?','Die Anleitung hilft beim Erinnern. Das Team kennt das Ziel, übersieht aber die Vorauswahl.']);
   show(box('advice',el('span','num',T('Observation','Beobachtung')+' · '+(i?'B':'A')),p(obs)),strong(T('Which intervention would you pilot?','Welche Maßnahme würden Sie testen?')),
    choices(interventions,k=>{
     out.replaceChildren(response(k===i?T('A targeted pilot.','Ein gezielter Versuch.'):T('Look at the barrier again.','Prüfen Sie das Hindernis erneut.'),consequences[k],k===i));
     if(k===i)out.append(action(i?T('Choose an outcome','Erfolgskriterium wählen'):T('Visit team B','Team B besuchen'),()=>i?evaluate():casework(1)));
    }),out,reset(open));
  }
  function evaluate(){
   const out=box('answer-space');
   show(p(T('What would tell the manager whether the pilots helped on the job?','Woran erkennt die Leitung, ob die Maßnahmen im Arbeitsalltag helfen?')),
    choices(T(['Compare satisfaction after both pilots','Compare the raw number of errors across teams','Track the share routed correctly on the first attempt for each team'],['Zufriedenheit nach beiden Pilotprojekten vergleichen','Absolute Fehlerzahlen der Teams vergleichen','Je Team den Anteil der beim ersten Mal korrekt zugewiesenen Anfragen verfolgen']),k=>{
     out.replaceChildren(k===2?response(right,T('Measure each team before and after the pilot with comparable cases and shifts. Monitor handling time too. A before-and-after difference alone cannot establish causation.','Messen Sie je Team vor und nach dem Test mit vergleichbaren Fällen und Schichten. Beachten Sie auch die Bearbeitungszeit. Ein Vorher-Nachher-Vergleich allein belegt keine Ursache.')):response(retry,k?T('The teams may handle different volumes. How could you account for this?','Die Teams haben vielleicht unterschiedliche Fallzahlen. Wie können Sie das berücksichtigen?'):T('People can like a change and still misroute requests. Choose a measure of the actual decision.','Auch zufriedene Mitarbeitende können Anfragen falsch zuweisen. Messen Sie die Entscheidung selbst.'),false));
    }),out,reset(open));
  }
  open();
 }
 sorter();pendulum();review();studio();training();
})();

// A concrete goal for the open-ended capacity simulator.
(()=>{
 const lab=document.querySelector('#learning-lab'),de=lab.dataset.demoLanguage==='de';
 const panel=lab.querySelector('#lab-queue');
 const demand=panel.querySelector('[data-sim="incoming"]'),staff=panel.querySelector('[data-sim="team"]');
 const baseResult=panel.querySelector('.simulation-result');
 const task=document.createElement('div'),brief=document.createElement('p'),start=document.createElement('button'),check=document.createElement('button'),answer=document.createElement('p');
 task.className='practice-goal';start.type=check.type='button';
 start.textContent=de?'Spitzenstunde üben':'Try a peak hour';
 check.textContent=de?'Schichtplan prüfen':'Check staffing';
 brief.textContent=de?'45 neue Anfragen und 12 offene Fälle. Schaffen Sie alles in einer Stunde mit möglichst wenigen Personen? Stellen Sie oben das Team ein.':'Expect 45 new requests and 12 waiting cases. Clear both within an hour using the smallest possible team. Adjust team size above.';
 answer.setAttribute('role','status');
 task.append(start,brief,check,answer);panel.querySelector('.small-note').before(task);
 let active=false;
 function toggle(on){
  active=on;baseResult.hidden=on;demand.disabled=on;brief.hidden=check.hidden=!on;answer.textContent='';
  start.textContent=on?(de?'Zurück zum freien Test':'Return to free exploration'):(de?'Spitzenstunde üben':'Try a peak hour');
  demand.value=on?'45':'30';staff.value='3';demand.dispatchEvent(new Event('input'));
 }
 start.onclick=()=>{toggle(!active);staff.focus({preventScroll:true})};
 check.onclick=()=>{
  const delta=10*Number(staff.value)-57;
  answer.textContent=delta<0?(de?'Noch '+(-delta)+' Fälle offen. Berücksichtigen Sie auch die 12 wartenden Fälle.':(-delta)+' cases remain. Remember the 12 already waiting.'):(de?'Sechs Personen schaffen 60 Fälle. Bei 57 Fällen bleiben drei Plätze frei. Fünf Personen schaffen nur 50.':'Six people can handle 60 cases. With 57 cases, three slots remain. Five people can handle only 50.');
 };
 staff.addEventListener('input',()=>{answer.textContent=''});
 brief.hidden=check.hidden=true;
})();
