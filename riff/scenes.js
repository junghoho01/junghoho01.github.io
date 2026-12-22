// Four selectable moments per model. Motion is a pure function of scroll position.
const scenes=[
  ['#ff683c','Stereo pair','双声道',[
    ['Two channels, one case','随身立体声'],['Full circle','环绕一周'],['Behind the grille','面罩之下'],['Two drivers','双单元']
  ]],
  ['#ff9665','Portable speaker','便携音箱',[
    ['240 grams of sound','迷你音箱'],['Turn it up','旋动音量旋钮'],['Lift the grille','揭开网罩'],['45 mm driver','45 毫米单元']
  ]],
  ['#bcb8fb','Over-ear headphones','头戴式耳机',[
    ['Over your ears','环抱双耳'],['Swivel the cups','转动耳罩'],['Lift the pads','分离耳垫'],['Noise cancellation','主动降噪']
  ]],
  ['#f6b6c7','Belt-drive turntable','皮带驱动唱机',[
    ['Side A','黑胶唱机'],['Lift the vinyl','托起唱片'],['Drop the needle','落下唱针'],['In the groove','循槽播放']
  ]],
  ['#c4e096','Active monitor','有源监听音箱',[
    ['Inside the studio','监听音箱'],['High frequencies','高音单元'],['Low frequencies','低音单元'],['Copper coils','铜线音圈']
  ]],
  ['#90c6fb','Soundbar','四单元条形音箱',[
    ['Front row','条形音箱'],['Pan across','横向展开'],['Under the mesh','移开网罩'],['Four drivers','四单元联动']
  ]]
];

function pose(id,p){
  const a=ease(p,0,1/3),b=ease(p,1/3,2/3),c=ease(p,2/3,1);
  const wave=Math.sin(Math.PI*p),tau=Math.PI*2;
  // [yaw, pitch, roll, model-specific joint values, framing scale]
  switch(id){
    case 0:
      return [.34+tau*a+.04*b,.26+.82*b,.16-.14*wave,
        [170*c,169*ease(p,.54,.89),146*ease(p,.43,.78),123*b],1-.32*b-.11*c];
    case 1: {
      const lift=ease(p,.07,.27)-ease(p,.36,.53);
      return [-.42+.95*a-1.36*b-.22*c,.23+.55*a-.56*b,-.13+.32*a-.27*b,
        [tau*.87*a,208*b+48*c,107*c,44*lift],1.04-.23*a+.12*b-.06*c];
    }
    case 2:
      return [.72-1.03*a+.52*b-.33*c,.16-.24*a+.62*b+.41*c,-.17+.25*a-.09*b,
        [1.18*a+.33*b,100*b+54*c,73*c,12*a],.99-.16*b-.075*c];
    case 3: {
      const rise=ease(p,.01,.32)-ease(p,.35,.55);
      const arm=ease(p,.51,.67);
      return [.43-.93*a+.5*b+.27*c,.61-.25*a+1.12*b-.57*c,-.09+.19*a-.1*b,
        [-tau*(.53*a+.85*b+1.5*c),191*rise,.72*arm+.32*c,12*(ease(p,.44,.53)-ease(p,.6,.67))],
        .96-.15*rise+.06*b-.09*c];
    }
    case 4: {
      const pulse=Math.sin(10*Math.PI*p)*wave;
      return [-.41+1.21*a-1.76*b+.21*c,.19-.48*a+.6*b-.17*c,-.05+.19*a-.25*b,
        [164*b+74*c+13*pulse*b,136*a+46*c,97*c,90*b],.99-.2*a-.045*b];
    }
    case 5: {
      const reveal=ease(p,.41,.68);
      return [.24-.92*a+.76*b+.36*c,.31-.13*a+.18*c,.03+.82*a-.85*b,
        [266*reveal,123*ease(p,.32,.45)-80*reveal,6*tau*(p-.5),ease(p,.56,.72)],
        .97-.18*a+.18*b-.04*c];
    }
  }
}

// Each score sits behind the model and moves with the same scroll playhead.
function score(id){
  const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
  switch(id){
    case 0: case 1:
      return repeat(14,i=>'<circle r="'+(95+i*25)+'"/>');
    case 2:
      return repeat(11,i=>'<path transform="translate(0 '+(i*9-45)+')" d="M-470 0 Q-422 -230 -375 0 T-280 0 T-185 0 T-90 0 T5 0 T100 0 T195 0 T290 0 T385 0 T480 0"/>');
    case 3:
      return repeat(4,i=>repeat(6,j=>'<circle r="'+(184+i*68+j*6)+'"/>'))+'<path d="M-406 0H406M0 -406V406"/>';
    case 4:
      return repeat(48,i=>'<path stroke-width="9" d="M'+(i*18-423)+' -230v460"/>');
    case 5:
      return repeat(19,i=>'<ellipse rx="242" ry="250" transform="translate('+(i-9)*25+' 0)"/>');
  }
}
function updateScore(item,p){
  const {id,graphic}=item;
  const wave=Math.sin(Math.PI*p),angle=360*p;
  switch(id){
    case 0: case 1:
      graphic.setAttribute('transform','scale('+(.88+wave*.2+p*.12)+')');
      graphic.style.strokeDasharray=(20+p*240)+' 6';
      break;
    case 2:
      graphic.setAttribute('transform','translate('+(p*80-40)+' 0) scale(1 '+(1-.95*ease(p,.5,1))+')');
      break;
    case 3:
      graphic.setAttribute('transform','rotate('+angle+') scale('+(1-.15*wave)+')');
      break;
    case 4:
      for(let i=0;i<graphic.children.length;i++){
        const h=.12+.87*Math.abs(Math.sin(i*.13+p*9)*Math.cos(i*.33-p*24));
        graphic.children[i].setAttribute('transform','scale(1 '+h+')');
      }
      break;
    case 5:
      graphic.setAttribute('transform','rotate('+(48*Math.sin(Math.min(1,p*1.5)*Math.PI))+') scale(1 '+(.58+.43*wave)+')');
      break;
  }
}

// When turned by hand, the opened earcups and the diagonal of the deck
// can extend past the default camera framing. Ease out as the user drags.
function framing(id,p,angle){
  if(id!==2 && id!==3)return 1;
  const drag=ease(Math.abs(Math.sin(angle/2)),0,.35);
  return 1-(id===2?.22:.12)*ease(p,.29,.62)*drag;
}
