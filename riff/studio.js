// Browser-native product studio. Distances are in model units, with +Z facing the customer.
function createStudio(canvas) {
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true});
  if(!gl || !gl.getExtension('OES_standard_derivatives')) return null;
  const program=gl.createProgram();
  function shader(type,source) {
    const s=gl.createShader(type);
    gl.shaderSource(s,source);
    gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);
  }
  shader(gl.VERTEX_SHADER,`
    attribute vec3 position,normal,pigment,uv;
    attribute vec2 part;
    uniform vec3 angles;
    uniform vec4 gap;
    uniform int product;
    uniform vec2 lens;
    varying vec3 n,world,local,c,st;
    varying float material;
    mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    vec3 rotate(vec3 a){
      a.xz=turn(angles.x)*a.xz;
      a.yz=turn(angles.y)*a.yz;
      a.xy=turn(angles.z)*a.xy;
      return a;
    }
    void main(){
      c=pigment; material=part.x;st=uv; local=position;
      // Articulate parts around their own pivots before applying the camera orbit.
      vec3 p=position, dir=normal;
      float group=part.y;
      if(product==0){
        p.z+=dot(gap,step(vec4(.5,1.5,2.5,3.5),vec4(group))-.5);
      }else if(product==1){
        p.z-=gap.y*.45;
        if(group==1.) {
          mat2 dial=turn(gap.x);
          vec2 pivot=vec2(65.,0.);
          p.xz=pivot+dial*(p.xz-pivot);
          dir.xz=dial*dir.xz;
          p.y+=gap.w;
        }
        if(group==2.) p.z+=gap.y;
        if(group==3.) p.z+=gap.z;
      }else if(product==2 && group>0.){
        float side=sign(p.x);
        vec2 hinge=vec2(side*202.,0.);
        mat2 swivel=turn(-side*gap.x);
        if(group==2.) p.x-=side*gap.y;
        if(group==3.) p.x-=side*gap.z;
        p.xz=hinge+swivel*(p.xz-hinge);
        dir.xz=swivel*dir.xz;
        p.y-=gap.w;
      }else if(product==3 && group>0.){
        bool record=group==1.;
        vec2 pivot=record?vec2(-63.,0.):vec2(211.,-133.);
        mat2 spin=turn(record?gap.x:gap.z);
        p.xz=pivot+spin*(p.xz-pivot);
        dir.xz=spin*dir.xz;
        p.y+=record?gap.y:gap.w;
      }else if(product==4){
        p.z-=gap.w;
        if(group==1.) p.z+=gap.x;
        if(group==2.) p.z+=gap.y;
        if(group==3.) p.z+=gap.z;
      }else if(product==5){
        p.y+=gap.x*.43;
        if(group==1.){
          p.y-=gap.x;
          p.z+=gap.y;
        }else if(group>1.){
          float beat=.5+.5*cos(gap.z-(group-2.)*1.65);
          p.z+=gap.w*(16.+beat*66.);
        }
      }
      world=rotate(p);
      n=rotate(dir);
      float w=1.-world.z/2150.;
      gl_Position=vec4(world.xy*lens,-world.z*.001,w);
    }`);
  shader(gl.FRAGMENT_SHADER,`
    #extension GL_OES_standard_derivatives : enable
    precision highp float;
    varying vec3 n,world,local,c,st;
    varying float material;
    uniform vec3 tint;
    uniform sampler2D labels;
    float line(float v,float width){return 1.-smoothstep(width,width+.04,abs(v));}
    void main(){
      vec3 N=normalize(n);
      vec3 V=normalize(vec3(0.,0.,2150.)-world);
      if(dot(N,V)<0.) N=-N;
      vec3 R=reflect(-V,N);
      float k=material;
      vec3 color=c.r<0.?tint*(-c.r):c;
      float grain=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453)-.5;
      if(k==5. && length(vec2(abs(local.x)-151.,local.y+58.))<110.)discard;
      if(k==6.){
        float a=texture2D(labels,st.xy).a;
        if(a<.2)discard;
        gl_FragColor=vec4(tint.r<.4?vec3(.91):color,a);return;
      }
      float metal=step(.5,k)*step(k,2.5);
      float key=max(0.,dot(N,normalize(vec3(-.55,.8,.61))));
      float fill=max(0.,dot(N,normalize(vec3(.7,.15,.38))));
      float rim=pow(1.-max(0.,dot(V,N)),3.);
      float streak=line(R.x+.45,.095)+.6*line(R.x-.74,.04);
      float highlight=pow(max(0.,dot(R,normalize(vec3(-.72,.91,.8)))),18.);
      float ao=st.z;
      vec3 paint=color*(.49+.54*key+.22*fill+.12*N.y);
      paint+=vec3(.075*highlight+.16*rim+.04*line(R.y-.85,.07));
      vec3 chrome=color*(.56+.29*R.y+.20*cos(R.x*8.+.4)+.12*cos(R.x*17.));
      chrome+=vec3(.35*streak+.54*line(R.y-.62,.13)+.38*rim+.32*highlight);
      vec3 result=mix(paint,chrome,metal);
      if(k==2.)result*=.82+.18*cos(st.x*6.28318);
      if(k==3.){
        // Staggered grille perforations with a bevel and distance filtering.
        vec2 q=st.xy;
        float footprint=max(fwidth(q.x),fwidth(q.y));
        q.x+=.5*mod(floor(q.y),2.);
        vec2 d=fract(q)-.5;
        float r=length(d);
        float aa=clamp(footprint*.48,.025,.28);
        float hole=1.-smoothstep(.32-aa,.32+aa,r);
        float edge=1.-smoothstep(.0,.09+aa,abs(r-.355));
        // Fade both the bevel and hole into their average as the pitch approaches two pixels.
        float distant=smoothstep(.30,.62,footprint);
        result+=edge*(d.y*-.65+d.x*.22)*(1.-distant);
        hole=mix(hole,.322,distant);
        result=mix(result,vec3(.042,.038,.034),hole);
      }
      if(k==4.)result*=.88+.12*cos(st.x*1.65)*cos(st.y*2.1);
      gl_FragColor=vec4(result*ao+grain*.026,1.);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  let offset=0;
  for(const [name,size] of Object.entries({position:3,normal:3,pigment:3,uv:3,part:2})){
    const id=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,size,gl.FLOAT,false,56,offset);
    offset+=4*size;
  }
  const locations={};
  const uniform=name=>locations[name]??=gl.getUniformLocation(program,name);
  const atlas=document.createElement('canvas');
  atlas.width=atlas.height=1024;
  const ctx=atlas.getContext('2d');
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  const pi=Math.PI, tau=pi*2, {sin,cos}=Math;
  const ink=0x262522,rubber=0x393733,silver=0xe3e0d7,orange=0xff591e,black=0x101010;
  const rgb=c=>c<0?[c,0,0]:[c>>16,(c>>8)&255,c&255].map(x=>x/255);
  let vertices=[],layer=0,axis='z',row=0,volume=715;
  function map(x,y,z){
    if(axis==='y')return [x,z,-y];
    if(axis==='x')return [z,y,-x];
    if(axis==='back')return [-x,y,-z];
    return [x,y,z];
  }
  function surface(origin,color,mat){
    const paint=rgb(color);
    return (x,y,z,nx,ny,nz,u=x/4.6,v=y/4,ao=1)=>{
      const p=map(x,y,z),normal=map(nx,ny,nz);
      return [origin[0]+p[0],origin[1]+p[1],origin[2]+p[2],...normal,...paint,u,v,ao,mat,layer];
    };
  }
  function bridge(a,b){
    for(let j=1;j<a.length;j++)vertices.push(...a[j-1],...a[j],...b[j],...a[j-1],...b[j],...b[j-1]);
  }
  function box(x,y,z,w,h,d,r,color,mat=0,bevel=3){
    const point=surface([x,y,z],color,mat),b=Math.min(r,d/2,bevel);
    let prev;
    for(const side of [-1,1]){
      for(let i=0;i<=4;i++){
        const a=side*(side<0?4-i:i)*pi/8;
        const radius=r-b+b*cos(a),depth=side*(d/2-b)+b*sin(a);
        const ring=[];
        for(let k=0;k<4;k++){
          for(let j=0;j<=8;j++){
            const t=(k+j/8)*pi/2;
            ring.push(point((k===0||k===3?1:-1)*(w/2-r)+radius*cos(t),
              (k<2?1:-1)*(h/2-r)+radius*sin(t),depth,cos(t)*cos(a),sin(t)*cos(a),sin(a)));
          }
        }
        ring.push(ring[0]);
        if(prev)bridge(prev,ring);
        if(Math.abs(a)===pi/2)bridge(ring,ring.map(()=>point(0,0,depth,0,0,side)));
        prev=ring;
      }
    }
  }
  // Turn a radius/depth cross section into a solid of revolution.
  function lathe(x,y,z,profile,color,mat=0,segments=72){
    const point=surface([x,y,z],color,mat);
    for(let j=1;j<profile.length;j++){
      const [r0,z0]=profile[j-1],[r1,z1]=profile[j];
      const ring=([r,h,shade=1])=>Array.from({length:segments+1},(_,i)=>{
        const t=tau*i/segments;
        return point(r*cos(t),r*sin(t),h,(z1-z0)*cos(t),(z1-z0)*sin(t),r0-r1,
          mat===2?i*96/segments:r*cos(t)/4.6,r*sin(t)/4,shade);
      });
      bridge(ring(profile[j-1]),ring(profile[j]));
    }
  }
  function disk(x,y,z,r,d,color,mat=0){
    const b=Math.min(d*.24,r*.08,2);
    lathe(x,y,z,[[0,-d/2],[r-b,-d/2],[r,b-d/2],[r,d/2-b],[r-b,d/2],[0,d/2]],color,mat,mat===2?192:64);
  }
  function print(str,x,y,z,w,h,color,bold=false){
    const point=surface([x,y,z],color,6);
    ctx.font=bold?'900 102px Arial':'bold 72px monospace';
    ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle';
    const len=Math.min(1010,ctx.measureText(str).width+10);
    ctx.fillText(str,512,row+64,1000);
    const line=side=>[-1,1].map(i=>point(i*w/2,side*h/2,0,0,0,1,.5+i*len/2048,(row+64-side*63)/1024));
    bridge(line(-1),line(1));row+=128;
  }
  function dial(x,y,z,r){
    disk(x,y,z,r+4,6,ink);
    disk(x,y+15,z,r,28,silver,2);
    disk(x,y+29,z,r-1,3,silver,1);
    disk(x,y+31,z,r-5,1,0xc5c3ba);
    box(x,y+32,z+r*.6,3,r*.58,1,1,ink);
  }
  function screw(x,y,z){
    const side=axis==='back'?-1:1;
    disk(x,y,z,6,2,black);disk(x,y,z+side,4.7,2,silver,1);
    box(x,y,z+2.5*side,6,1.45,1,.6,ink);
  }
  function cone(x,y,z,r){
    const scaled=points=>points.map(([a,b,c])=>[a*r,b*(product===0?1:r),c]);
    disk(x,y,z-15,r,12,ink);
    lathe(x,y,z,scaled([[1,-.1],[1,0],[.95,.035],[.93,.035],[.91,0]]),silver,1);
    lathe(x,y,z,scaled([[.93,0,.5],[.89,.07],[.84,.093],[.8,.09],[.76,.06],[.73,0,.4]]),rubber);
    lathe(x,y,z,scaled([[.735,0,.54],[.33,-.16],[.26,-.15],[0,-.22]]),0x51504e,4);
    lathe(x,y,z,scaled([[.32,-.16,.6],[.29,-.08],[.23,-.04],[.14,-.02],[0,-.012]]),ink);
  }
  function arch(width,top,bottom,r,thick,depth){
    // Bent, padded rectangular strap with continuous highlights on each bend.
    const point=surface([0,0,0],rubber,4);
    let prev;
    function slice(x,y,a){
      const ring=[];
      for(let k=0;k<=32;k++){
        const t=tau*k/32, u=Math.sign(cos(t))*Math.pow(Math.abs(cos(t)),.42)*thick/2;
        ring.push(point(x+u*cos(a),y+u*sin(a),Math.sign(sin(t))*Math.pow(Math.abs(sin(t)),.42)*depth/2,
          cos(t)*cos(a),cos(t)*sin(a),sin(t),x+y,depth*sin(t)));
      }
      if(prev)bridge(prev,ring);prev=ring;
    }
    slice(width/2,bottom,0);
    for(let i=0;i<=40;i++){
      const a=i*pi/40;
      if(i===20)slice(width/2-r,top,a);
      slice((i<20?1:-1)*(width/2-r)+r*cos(a),top-r+r*sin(a),a);
    }
    slice(-width/2,bottom,pi);
  }
  function stereo(){
    box(0,-58,-18,600,294,174,55,-1,0,19);
    box(0,-58,62,598,291,15,54,0x26241f,0,5);
    box(0,-58,68,575,268,10,44,0x393731);
    arch(406,229,91,51,31,46);
    for(const side of [-1,1]){
      box(side*203,91,0,54,18,65,7,ink);
      box(side*204,-207,0,78,12,86,5,rubber);
      disk(side*203,92,33,6,2,silver,1);
      axis='x';disk(side*300,-57,-12,46,3,ink);
      disk(side*302,-57,-12,41,4,-.82);
      for(let i=-2;i<=2;i++)box(side*305,-57,-12+i*8,1.8,40-Math.abs(i)*11,3,.8,ink);
      axis='z';
    }
    axis='back';
    box(0,-58,-105,495,205,9,36,-.8);
    box(0,-56,-110,486,196,5,35,-.93);
    for(const x of [-216,216])for(const y of [-128,16])screw(x,y,-113);
    print('Riff',0,-35,-114,105,56,ink,true);
    print('S-01   /   STEREO   2 x 10 W',0,-76,-114,203,23,ink);
    box(0,-118,-116,191,40,10,18,ink);
    box(-47,-118,-122,48,18,4,8,silver,1);
    box(-47,-118,-125,43,13,3,6,black);
    box(-47,-118,-127,31,4,1,2,rubber);
    disk(28,-118,-123,13,6,silver,1);disk(28,-118,-127,8,3,black);
    disk(65,-118,-123,4,4,orange);
    for(let i=0;i<9;i++)for(const s of [-1,1])box(s*(123+i*9),-51,-113,4,94,3,2,ink);
    axis='y';dial(99,91,-8,35);
    box(-48,90,-8,174,42,7,14,black);
    for(let i=0;i<3;i++){
      box(-102+54*i,97,-8,47,33,13,9,i?rubber:orange);
      box(-102+54*i,104,-8,14,2,1,1,i?0xece9df:ink);
    }
    box(6,104,-8,2,14,1,1,0xece9df);
    axis='z';
    for(const s of [-1,1]){
      const x=151*s;
      layer=0;
      disk(x,-58,73,103,6,black);
      for(let j=0;j<9;j++)box(x+(j-4)*18,-58,77,11,158-Math.abs(j-4)*12,4,4,rubber);
      layer=1;
      disk(x,-58,74,72,13,ink);disk(x,-58,80,67,10,silver,1);
      for(let j=0;j<7;j++)disk(x,-58,86+j*3,48,2.7,0xca6837,1);
      disk(x,-58,96,35,24,rubber);
      layer=2;
      cone(x,-58,102,110);
      layer=4;
      lathe(x,-58,126,[[109,-9],[116,-9],[118,-6],[118,1],[116,4],[112,4],[110,2],[110,-8]],-.93);
      lathe(x,-58,126,[[112,1],[108,3],[90,5],[60,7],[0,8]],-1,3);
    }
    layer=3;
    box(0,-58,92,600,294,54,55,-1,5,11);
    for(const x of [-271,271])for(const y of [-165,49])screw(x,y,119);
    box(0,10,120,26,58,5,12,ink);
    for(let i=0;i<4;i++)disk(0,27-11*i,123,3,2,orange);
    print('Riff',0,-58,120,54,31,ink,true);
    print('S-01',0,-160,120,41,20,ink);
  }
  function mini(){
    volume=538;
    box(0,-13,0,270,340,130,64,-1,0,23);
    disk(0,-39,66,116,8,ink);
    layer=3;cone(0,-39,83,103);
    layer=2;disk(0,-39,98,112,9,-1,3);
    layer=0;
    print('Riff',-70,110,66,59,33,ink,true);
    disk(75,107,66,9,4,orange);axis='y';
    disk(65,158,0,23,5,ink);disk(65,166,0,10,17,silver,1);
    layer=1;dial(65,158,0,26);
  }
  function soundbar(){
    volume=910;
    box(0,0,0,780,159,160,48,-1,0,18);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*174;
      layer=0;disk(x,0,81,62,6,black);
      layer=2+i;cone(x,0,94,56);
    }
    layer=1;
    box(0,0,108,758,139,10,39,-.88,3);
    box(0,0,115,106,43,7,19,ink);
    print('Riff',0,0,120,56,32,0xfff7ee,true);
    layer=0;
    for(const x of [-287,287])box(x,-83,0,83,11,100,4,rubber);
    axis='y';dial(271,82,0,24);
  }
  function monitor(){
    volume=666;
    box(0,0,0,294,447,233,27,-1,0,13);
    box(0,0,117,276,428,7,19,-.86);
    for(const [y,r,part] of [[-68,113,1],[119,58,2]]){
      layer=0;disk(0,y,122,r,5,black);
      layer=3;disk(0,y,126,r*.58,10,ink);
      for(let i=0;i<5;i++)disk(0,y,132+i*3,r*.46,2.8,0xc46534,1);
      layer=part;cone(0,y,158,r);
    }
    layer=0;
    print('Riff',-87,164,122,55,35,ink,true);
    disk(88,163,123,7,4,orange);
    for(const x of [-110,110])for(const y of [-186,186])screw(x,y,121);
  }
  function headphones(){
    volume=680;
    arch(419,229,-85,205,32,79);
    arch(381,206,28,189,28,85);
    for(const side of [-1,1]){
      box(side*211,-11,0,45,125,62,16,silver,1);
      layer=1;
      axis='x';
      for(const [x,r,d,color] of [[135,111,58,rubber],[174,108,23,ink],[199,111,48,-1],[223,89,11,silver],[231,83,10,-1]]){
        layer=x===135?2:x===174?3:1;
        disk(x*side,-106,0,r,d,color,color===silver?1:0);
      }
      layer=2;disk(side*104,-106,0,64,6,black);
      layer=3;disk(side*159,-106,0,94,8,0xc77d43,1);
      disk(side*152,-106,0,83,7,ink,3);
      layer=1;
      for(let j=-2;j<=2;j++)box(side*237,-106,-j*13,7,72-Math.abs(j)*22,3,1,ink);
      layer=0;axis='z';
    }
    print('Riff',211,-13,32,34,20,ink,true);
  }
  function vinyl(){
    volume=812;
    box(0,-10,0,596,102,433,32,-1,0,12);
    box(0,-32,0,597,5,434,2,ink);
    for(const x of [-235,235])box(x,-70,0,65,30,308,10,ink);
    print('Riff',-226,5,218,74,38,ink,true);
    axis='y';
    disk(-63,48,0,202,19,silver,2);
    disk(-63,61,0,196,9,ink);
    layer=1;
    disk(-63,69,0,191,7,0x19191b);
    for(let j=0;j<24;j++)disk(-63,72.5+j*.05,0,190-j*5,.25,j%2?0x262624:0x353533);
    print('Riff',-63,76.5,-30,42,22,ink,true);
    box(-63,76.5,30,35,4,1,1,ink);
    disk(-63,74,0,59,4,orange);layer=0;disk(-63,84,0,5,19,silver,1);
    dial(219,42,133,29);disk(211,74,-133,39,65,ink);
    layer=2;disk(211,111,-133,26,10,silver,1);
    box(211,113,-39,12,207,13,6,silver,1);box(211,103,69,29,58,34,6,ink);
    box(211,90,96,26,21,14,4,orange);
  }
  let count,product;
  function build(index){
    product=index;
    ctx.clearRect(0,0,1024,1024);row=0;axis='z';layer=0;volume=715;
    [stereo,mini,headphones,vinyl,monitor,soundbar][index]();
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
    gl.generateMipmap(gl.TEXTURE_2D);
    count=vertices.length/14;
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
    vertices=[];
  }
  function draw(finish,yaw,pitch,roll,gaps=[0,0,0,0],scale=1){
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform3fv(uniform('tint'),rgb([0xefeada,0x48494a,0xf3de36][finish]));
    gl.uniform3f(uniform('angles'),yaw,pitch,roll);
    gl.uniform1i(uniform('product'),product);
    gl.uniform4fv(uniform('gap'),gaps);
    gl.uniform2f(uniform('lens'),2*scale/volume,2*scale/volume*canvas.width/canvas.height);
    gl.drawArrays(gl.TRIANGLES,0,count);
  }
  return {build,draw};
}
