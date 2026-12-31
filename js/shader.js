const VS='attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
const FS=`precision highp float;varying vec2 v;uniform sampler2D uH,uA;uniform vec2 uC,uDc;uniform vec3 uK;uniform float uP,uT,uD;
uniform vec2 Z;
vec3 home(vec2 p){return texture2D(uH,clamp(p/Z,.001,.999)).rgb;}
vec3 app(vec2 p){return texture2D(uA,clamp(p/Z,.001,.999)).rgb;}
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s/.9375;}
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
// one sheet of stars: soft round points, each with its own size and twinkle
float stars(vec2 q,float cell,float keep){vec2 g=q/cell,i=floor(g),f=fract(g)-.5;float h=hash(i+cell);
 vec2 o=(vec2(hash(i+3.1),hash(i+9.7))-.5)*.76;float d=length(f-o)*cell,z=.7+1.5*fract(h*57.);
 return step(1.-keep,h)*(exp(-d*d/(z*z))+.22*exp(-d/(z*2.6)))*(.65+.35*sin(uT*1.6+h*40.));}
void main(){
 vec2 p=v*Z;float glow=0.;
 if(uD<1.){vec2 q=p-uDc;float r=length(q),f=(1.-uD)*(1.-uD);float w=exp(-pow((r-uD*170.)/(16.+uD*30.),2.));
  glow=(w*.16+exp(-r/26.)*.3+w*stars(q,17.,.4)*.9)*f*smoothstep(0.,.08,uD);}
 vec3 add=glow*vec3(1.,.93,.82);
 if(uP<=0.){gl_FragColor=vec4(home(p)+add,1.);return;}
 if(uP>=1.){gl_FragColor=vec4(app(p)+add,1.);return;}
 float u=uP,on=smoothstep(0.,.07,u);
 float gr=smoothstep(.02,.66,u);
 vec2 c=Z*.5;
 vec2 rel=p-c;float r=length(rel)+.001;vec2 dir=rel/r;
 // the galaxy turns slowly, faster near its heart
 vec2 s=rot(uT*.16+1.9*exp(-r/190.)+.0016*r)*rel;
 float zoom=mix(2.1,1.,smoothstep(0.,.85,u));
 float n1=fbm(s*.0075*zoom+3.),n2=fbm(s*.013*zoom+n1*2.4+11.+uT*.03);
 // edge of the new universe: a cloud, not a line
 float R=gr*gr*150.+gr*640.;float f=r-R+(n1-.5)*220.*gr+(n2-.5)*70.*gr;
 float soft=16.+gr*95.;float M=smoothstep(soft,-soft,f)*on;
 float lens=exp(-abs(f)/70.)*on*(1.-gr*.5);
 vec3 col=home(p-dir*lens*20.);
 col*=1.-.5*smoothstep(0.,.5,u)*on;
 col+=uK*exp(-max(f,0.)/(24.+60.*gr))*.32*on*(1.-M);
 // deep space, clouds in the app's own colour
 float th=atan(s.y,s.x);float arm=.5+.5*cos(2.*th-log(r+30.)*3.4);
 float disk=exp(-r/(90.+230.*gr));
 vec3 sp=mix(vec3(.012,.016,.06),vec3(.035,.03,.13),n1);
 float cl=smoothstep(.38,.85,n2);
 vec3 warm=mix(uK,vec3(1.,.82,.62),.45),cool=mix(uK,vec3(.22,.4,.95),.62);
 sp+=cool*pow(n1,2.)*.62+uK*cl*(.35+.55*arm)*(.35+disk);
 sp+=warm*disk*pow(arm,1.6)*(.35+n2)*.6;
 sp*=1.-.45*smoothstep(.52,.72,fbm(s*.018*zoom+30.))*(1.-disk*.6);
 float st=stars(s*zoom,15.,.15)*.5+stars(s*zoom*.92+90.,29.,.38)+stars(rot(.5)*s*zoom+40.,61.,.5)*1.5;
 sp+=st*mix(vec3(1.),warm,.3)*(.75+.5*arm);
 col=mix(col,sp,M);
 // the tapped icon gives a soft glow, then the star is born mid-screen
 col+=uK*exp(-length(p-uC)/30.)*.7*smoothstep(0.,.05,u)*(1.-smoothstep(.08,.3,u));
 float born=on*(1.-smoothstep(.4,.9,u)),sz=8.+46.*smoothstep(0.,.45,u);
 col+=(exp(-r/sz)*1.25+exp(-r/(sz*3.2))*.38)*mix(vec3(1.,.96,.88),warm,.35)*born;
 vec2 ar=abs(p-c);col+=(exp(-ar.y/1.6-ar.x/(sz*2.))+exp(-ar.x/1.6-ar.y/(sz*2.)))*.55*born;
 // the app gathers out of the dust, heart first
 float k=clamp((u-.42)/.56,0.,1.);
 float w=k*2.05-r/560.-(n2-.5)*.7-.12;
 float F=smoothstep(0.,.62,w);
 if(F>0.){
  float away=1.-F;
  vec2 ap=p+vec2(-dir.y,dir.x)*away*away*26.+(vec2(n1,n2)-.5)*away*46.;
  ap=Z*.5+(ap-Z*.5)*(1.+.05*(1.-k));
  vec3 A=app(ap);
  float h=hash(floor(p/1.4)+5.);float dust=smoothstep(h*.55,h*.55+.55,F*1.12);
  float G=mix(dust,F,smoothstep(.25,.9,F));
  col=mix(col,A,G);
  float e=F*away*4.;
  col+=e*(warm*.16+stars(s*zoom,9.,.5)*.8+step(.96,h)*.25*vec3(1.,.95,.86));
 }
 col+=(hash(p*2.+uT)-.5)/200.;
 gl_FragColor=vec4(col+add,1.);}`;

export { VS, FS };
