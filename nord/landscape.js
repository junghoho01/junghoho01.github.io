// A pair of adjacent photographs share one camera. Coordinates start at the top left.
function landscape(canvas, loaded) {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    preserveDrawingBuffer: false,
  });
  if (!gl) return null;
  const program = gl.createProgram();
  function shader(type, source) {
    const item = gl.createShader(type);
    gl.shaderSource(item, source);
    gl.compileShader(item);
    if (!gl.getShaderParameter(item, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(item));
    gl.attachShader(program, item);
  }
  shader(
    gl.VERTEX_SHADER,
    `
attribute vec2 vertex;
varying vec2 uv;
void main(){gl_Position=vec4(vertex,0.,1.);uv=vec2(vertex.x,-vertex.y)*.5+.5;}
`,
  );
  shader(
    gl.FRAGMENT_SHADER,
    `
precision highp float;
varying vec2 uv;
uniform sampler2D a,b,lettering;
uniform float ratio,scene,progress,dissolve,clock,night;
uniform vec2 mouse;
float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float mist(vec2 p){return .58*noise(p)+.28*noise(p*2.17)+.14*noise(p*5.2);}
vec3 aurora(vec2 p,float t){
 float x=p.x*4.+mouse.x*.6;
 float base=.39+mouse.y*.105+.065*sin(x*1.7+t*.38)+.06*sin(x*3.6-t*.27)+.07*sin(x+t*.4);
 float h=base-p.y;
 float glow=exp(-abs(h)*14.);
 float curtain=pow(noise(vec2(75.*(p.x+.36*h)+mouse.x*4.+t*1.8,1.+t*.14)),2.);
 float flux=.48+.52*noise(vec2(x*2.+t*.49,0.));
 vec3 color=mix(vec3(.06,1.,.7),vec3(.44,.24,.94),smoothstep(.01,.22,h));
 return color*flux*(.53*glow+(.29+.62*curtain)*smoothstep(-.015,.04,h)*exp(-max(h,0.)*8.));
}
vec3 picture(sampler2D tex,float id,float u){
 float aspect=id<.5?1.495:id<1.5?1.65:id<2.5?.667:1.5;
 vec2 crop=min(vec2(1.),vec2(ratio/aspect,aspect/ratio));
 vec2 focal=vec2(id==1.?.77:.5,id==2.?.42:.5);
 float z=1.025+u*(id==0.?.30:.19);
 vec2 p=(uv-.5)*crop/z+.5+(focal-.5)*(1.-crop)+mouse*.009;
 float t=clock;
 vec2 q=p;
 if(id==0.&&p.y>.57){
 float m=smoothstep(.57,.75,p.y)*smoothstep(.34,.76,p.x);
 q.y+=m*(.0025*sin(416.*p.y+8.*p.x+t*2.)+.0035*(noise(p*vec2(45,174)-vec2(0,t*1.3))-.5));
 }
 if(id==2.){
 float river=smoothstep(.39,.52,p.y)*(1.-smoothstep(.06,.19,abs(p.x-.49)));
 q.y+=river*.0018*sin(302.*p.y-t*5.+noise(p*120.)*6.);
 }
 vec3 col=texture2D(tex,q).rgb;
 if(id==0.){
 float sky=(1.-smoothstep(.39,.56,p.y)*(1.-smoothstep(.38,.75,col.b)))*(1.-smoothstep(.52,.557,p.y));
 sky*=smoothstep(.35,.60,col.r+.08);
 float horizon=smoothstep(.02,.57,p.y);
 vec3 day=col*mix(vec3(.26,.38,.45),vec3(.88,.84,.78),horizon);
 vec3 sun=vec3(1.,.58,.21)*.68*exp(-distance(p*vec2(1.42,1.),vec2(.19,.494))*7.);
 day+=sun;
 vec3 dark=col*vec3(.13,.23,.36);
 if(night>.001){
 vec2 grid=p*vec2(425,288);
 float star=step(.984,hash(floor(grid)))*(1.-smoothstep(.0,.25,length(fract(grid)-.5)));
 float phase=fract(t*.095+.03);
 vec2 tail=uv-vec2(.82-phase*2.4,.028+phase*.77);
 float streak=(1.-smoothstep(.0,.0016,abs(tail.y+tail.x*.321)))*smoothstep(-.002,.0,tail.x)*(1.-smoothstep(0.,.15,tail.x))*smoothstep(0.,.07,phase)*(1.-smoothstep(.22,.29,phase));
 dark+=sky*streak*.95;
 dark+=sky*(aurora(p,t)+star*(.7+.3*sin(t*2.+p.x*81.)));
 dark+=vec3(.01,.13,.11)*smoothstep(.57,.95,p.y)*smoothstep(.32,.9,p.x);
 }
 col=mix(day,dark,night);
 vec2 box=vec2(min(.86,.86*z),min(.32,.132+.119*ratio));
 vec2 st=(uv-vec2(.5,.347+.28*u)+mouse*.016)/(box*(1.+u*.28))+.5;
 if(st.x>0.&&st.y>0.&&st.x<1.&&st.y<1.){
 float letters=texture2D(lettering,st).a;
 col=mix(col,vec3(1.,.977,.905),letters*sky*(1.-smoothstep(.19,.62,u)));
 }
 float fog=mist(p*vec2(6.,45.)+vec2(t*.13,0.));
 col+=vec3(.86,.96,1.)*smoothstep(.34,.84,fog)*.24*exp(-abs(p.y-.56)*32.);
 }else if(id==1.){
 float y=clamp((p.y-.09)/.70,0.,1.);
 float center=.811-.104*sqrt(y+.005);
 float dx=(p.x-center)/(.014+.056*y);
 float stream=(1.-smoothstep(.46,1.1,abs(dx)))*smoothstep(.08,.15,p.y)*(1.-smoothstep(.74,.83,p.y));
 float water=noise(vec2(dx*16.,sqrt(y)*22.-t*6.));
 col+=stream*(water-.33)*.32;
 float spray=length((p-vec2(.69,.79))*vec2(6.,11.));
 col+=vec3(.8,.9,1.)*(1.-smoothstep(.0,1.,spray))*.55*mist(p*24.+vec2(t,t*.54));
 col*=vec3(.94,.98,.96);
 }else if(id==2.){
 float fog=mist(p*vec2(4.,23.)+vec2(t*.19,t*.035));
 col=mix(col,vec3(.63,.77,.78),.49*smoothstep(.33,.85,fog)*exp(-abs(.41-p.y)*6.));
 }else{
 col+=aurora(p+vec2(.09,.015),t)*.86*(1.-smoothstep(.4,.62,p.y));
 col+=.14*pow(col.b,3.)*sin(p.x*175.+t*1.8);
 }
 return col;
}
void main(){
 vec3 c;
 if(dissolve>.001){
 float cloud=mist(uv*vec2(4.,3.)+vec2(clock*.09,0.));
 float edge=uv.y*.53+cloud*.47+dissolve*1.6-.31;
 float mixLevel=smoothstep(.72,1.28,edge);
 // Avoid shading both landscapes outside the visible edge of the fog.
 if(mixLevel<=0.) c=picture(a,scene,progress);
 else if(mixLevel>=1.) c=picture(b,scene+1.,0.);
 else c=mix(picture(a,scene,progress),picture(b,scene+1.,0.),mixLevel);
 c+=vec3(.72,.84,.86)*(.35+cloud*.6)*4.*mixLevel*(1.-mixLevel);
 }else c=picture(a,scene,progress);
 c*=1.-.43*dot(uv-.5,uv-.5);
 c+=(hash(gl_FragCoord.xy)-.5)*.022;
 gl_FragColor=vec4(c,1.);
}`,
  );
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const v = gl.getAttribLocation(program, "vertex");
  gl.vertexAttribPointer(v, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(v);
  const loc = Object.fromEntries(
    "a b lettering ratio scene progress dissolve clock night mouse"
      .split(" ")
      .map((n) => [n, gl.getUniformLocation(program, n)]),
  );
  function upload(img) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    return tex;
  }
  const label = document.createElement("canvas");
  label.width = 2048;
  label.height = 512;
  const ctx = label.getContext("2d");
  ctx.font = "900 600px Arial";
  ctx.letterSpacing = "-27px";
  const metrics = ctx.measureText("ICELAND");
  ctx.scale(2030 / metrics.width, 490 / metrics.actualBoundingBoxAscent);
  ctx.fillText("ICELAND", 0, metrics.actualBoundingBoxAscent + 6);
  const type = upload(label),
    photos = [];
  for (let i = 0; i < 4; i++) {
    const img = new Image();
    img.onload = () => {
      photos[i] = upload(img);
      loaded();
    };
    img.src = (document.documentElement.lang === "zh-Hans" ? "../" : "") + i + ".webp";
  }
  const compact = matchMedia("(pointer: coarse), (max-width: 760px)");
  let bufferHeight = 0,
    lastWidth = 0;
  let limit = 1800000,
    slowFrames = 0,
    last = 0;
  return function draw(index, progress, fade, t, sky, x, y) {
    if (!photos[index] || gl.isContextLost()) return false;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return false;
    const now = performance.now();
    const phone = compact.matches;
    if (now - last > 47 && now - last < 800) slowFrames++;
    else slowFrames = Math.max(0, slowFrames - 1);
    if (slowFrames >= 6) {
      limit = Math.max(
        phone ? 260000 : 460000,
        (phone ? Math.min(limit, 520000) : limit) * 0.68,
      );
      slowFrames = 0;
    }
    last = now;
    // Safari's collapsing toolbar changes the visible height throughout a swipe.
    // Reuse the same drawing buffer, updating only the camera's aspect ratio.
    if (
      !phone ||
      lastWidth !== w ||
      Math.abs(h - bufferHeight) > bufferHeight * 0.28
    ) {
      lastWidth = w;
      bufferHeight = h;
    }
    const scale = Math.min(
      Math.max(devicePixelRatio, w < 700 ? 1.5 : 1),
      phone ? 1 : 1.65,
      Math.sqrt((phone ? Math.min(limit, 520000) : limit) / (w * bufferHeight)),
    );
    if (
      canvas.width !== Math.round(w * scale) ||
      canvas.height !== Math.round(bufferHeight * scale)
    ) {
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(bufferHeight * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    [photos[index], photos[index + 1] || photos[index], type].forEach(
      (texture, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniform1i([loc.a, loc.b, loc.lettering][i], i);
      },
    );
    gl.uniform1f(loc.ratio, w / h);
    gl.uniform1f(loc.scene, index);
    gl.uniform1f(loc.progress, progress);
    gl.uniform1f(loc.dissolve, photos[index + 1] ? fade : 0);
    gl.uniform1f(loc.clock, t);
    gl.uniform1f(loc.night, sky);
    gl.uniform2f(loc.mouse, x, y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  };
}
