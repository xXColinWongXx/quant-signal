import { createObservations, phase, SECURITIES, SESSIONS, FOCAL_SECURITY, FOCAL_SESSION } from "./context-model";
import { directionColors } from "../../../lib/semantic-colors";

const vertex = `
precision mediump float;
attribute vec3 aRaw;
attribute vec4 aData;
uniform float uTime, uOrganized, uHistory, uStructure, uColor, uCamera, uRelease, uAspect, uDpr, uLines, uFocus, uDetail, uTrace, uStem, uFocalZ, uInspection, uMarker;
uniform vec2 uOffset;
varying vec4 vColor;
varying float vHighlight;
varying float vSession;
void main() {
  float reference = step(1.5, aData.w);
  float y = aData.z * .38;
  if(aData.w > 3.5 && aData.w < 4.5) y = mix(uFocalZ*.38,y,uStem);
  vSession = (aData.y+.5)*63./31.;
  vec3 organized = vec3(aData.x * 13., y, aData.y * 1.8);
  vec3 landscape = vec3(aData.x * 13., y, aData.y * 9.);
  float angle = uTime * 6.28318530718 / 48.;
  vec3 raw = aRaw + vec3(sin(angle+aRaw.z), cos(angle+aRaw.x), sin(angle+aRaw.y)) * .16;
  // Earlier sessions unfold first; the same particles and their contours move together.
  float sessionProgress = smoothstep(0., 1., uHistory*1.3 - (aData.y+.5)*.3);
  vec3 p = mix(raw, mix(organized, landscape, sessionProgress), uOrganized);
  // Baseline marker grows in place only after the descent has arrived.
  if(aData.w > 4.5) p.x = mix(${(FOCAL_SECURITY/(SECURITIES-1)-.5).toFixed(6)}*13.,p.x,uMarker);
  p += uRelease * vec3(sin(aRaw.y)*1.4, sin(aRaw.z)*.7, cos(aRaw.x)*1.5);
  float yaw = -.12 - .30*uCamera - .50*uInspection;
  float pitch = .17 + .36*uCamera + .22*uInspection;
  p.xz = mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*p.xz;
  p.yz = mat2(cos(pitch),sin(pitch),-sin(pitch),cos(pitch))*p.yz;
  float depth = 20. - p.z;
  // Settle slightly farther back so the central investigation remains in frame.
  float scale = mix(mix(4.2,3.7,uCamera), mix(2.45,1.8,uCamera), step(uAspect, 1.));
  gl_Position = vec4(p.x*scale/uAspect, p.y*scale + depth*.06, (depth-10.)/25.*depth, depth);
  gl_Position.xy += uOffset*gl_Position.w;
  gl_PointSize = uDpr * (2.05 + abs(aData.w)*3.3*uColor) * 20./depth;
  float alpha = clamp(1.-(depth-13.)/25., .2, .85);
  vec3 color = vec3(.72,.73,.72);
  // Direction encodes the sign of return, never a recommendation.
  COLOR_MAPPING
  vHighlight = abs(aData.w)*uColor*(1.-reference)*(1.-uLines);
  alpha = mix(alpha, 1., abs(aData.w)*uColor*(1.-reference)*(1.-uLines));
  float focalLane = 1.-step(.005,abs(aData.x - ${(FOCAL_SECURITY/(SECURITIES-1)-.5).toFixed(6)}));
  float lineOpacity = mix(.18, .52, focalLane*uFocus);
  // Types: 2 = expected-range rail, 3 = central baseline, 4 = focal deviation stem.
  if(reference > .5) lineOpacity = aData.w > 3.5 ? .85*uFocus : (aData.w > 2.5 ? .42 : .07);
  alpha *= mix(1., uStructure*lineOpacity, uLines);
  // Quiet the ensemble while preserving all colored observations.
  alpha *= mix(1., .55, uFocus*(1.-min(1.,abs(aData.w)))*(1.-reference));
  if(uLines > .5 && uDetail < .5) alpha *= mix(1.,.6,uFocus);
  if(uDetail > .5) { color=vec3(.94,.95,.93); alpha=.95*uFocus; }
  vColor = vec4(color, alpha);
}`;
const fragment = `precision mediump float; varying vec4 vColor;
varying float vHighlight;
varying float vSession; uniform float uLines, uFocus, uDetail, uTrace, uStem, uFocalZ, uInspection, uMarker;
uniform vec2 uOffset;
void main() { float a = 1.; if(uLines < .5) { float r = length(gl_PointCoord-.5); a = 1.-smoothstep(mix(.25,.38,vHighlight),.5,r); } if(uDetail > .5 && uDetail < 1.5) { a *= 1.-smoothstep(uTrace-.025,uTrace,vSession); a *= mix(1.,.22,uStem*smoothstep(.94,.98,vSession)); } if(uDetail > 1.5 && uDetail < 2.5) a *= smoothstep(0.,.15,uStem); if(uDetail > 2.5) a *= uMarker; gl_FragColor=vec4(vColor.rgb,vColor.a*a); }`;
const rgb = (hex: string) => `vec3(${[1,3,5].map(i => (parseInt(hex.slice(i,i+2),16)/255).toFixed(4)).join(",")})`;

export function createContextRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const shaders: WebGLShader[] = [], buffers: WebGLBuffer[] = [];
  const program = gl.createProgram()!;
  const dispose = () => { buffers.forEach(b => gl.deleteBuffer(b)); shaders.forEach(s => gl.deleteShader(s)); gl.deleteProgram(program); };
  try {
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex.replace("COLOR_MAPPING", `if(reference < .5 && uLines < .5) { if(aData.w > .5) color=mix(color,${rgb(directionColors.stage.up)},uColor); if(aData.w < -.5) color=mix(color,${rgb(directionColors.stage.down)},uColor); }`)], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!; shaders.push(shader); gl.shaderSource(shader, source); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || "Artwork shader unavailable");
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "Artwork program unavailable");
    gl.useProgram(program);
    const observations = createObservations();
    const data: number[] = [], indices: number[] = [];
    observations.forEach(o => {
      data.push(...o.raw, o.security/(SECURITIES-1)-.5, o.session/(SESSIONS-1)-.5, o.z, o.highlight);
      if(o.session < SESSIONS-1) indices.push(o.id,o.id+1);
    });
    // Baseline and +/-2 deviation rails, kept in the same coordinate system.
    for (const level of [-2,0,2]) for(let s=0;s<SESSIONS;s+=8) {
      const start=data.length/7;
      for(let x=0;x<SECURITIES;x++) {
        data.push((x/(SECURITIES-1)-.5)*13, level*.38, (s/(SESSIONS-1)-.5)*9, x/(SECURITIES-1)-.5, s/(SESSIONS-1)-.5, level, level === 0 ? 3 : 2);
        if(x) indices.push(start+x-1,start+x);
      }
    }
    // One neutral segment links the focal observation to its own standardized baseline.
    // Its upper endpoint is identical to the persistent observation, not a new point.
    const focal = observations[FOCAL_SECURITY*SESSIONS+FOCAL_SESSION];
    const stemStart = data.length/7;
    for (const z of [0,focal.z]) data.push(...focal.raw, focal.security/(SECURITIES-1)-.5, focal.session/(SESSIONS-1)-.5, z, 4);
    const structureCount=indices.length;
    // Dedicated overlay indices follow only the focal security's prior observations.
    for(let session=0;session<FOCAL_SESSION;session++) {
      const id=FOCAL_SECURITY*SESSIONS+session; indices.push(id,id+1);
    }
    const traceCount=indices.length-structureCount;
    indices.push(stemStart,stemStart+1);
    const tickStart=data.length/7;
    for(const dx of [-.012,.012]) data.push(...focal.raw,focal.security/(SECURITIES-1)-.5+dx,focal.session/(SESSIONS-1)-.5,0,5);
    indices.push(tickStart,tickStart+1);
    const buffer = gl.createBuffer()!; buffers.push(buffer); gl.bindBuffer(gl.ARRAY_BUFFER,buffer); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    for(const [name,size,offset] of [["aRaw",3,0],["aData",4,12]] as const) {
      const loc=gl.getAttribLocation(program,name); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,size,gl.FLOAT,false,28,offset);
    }
    const index=gl.createBuffer()!; buffers.push(index); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    const names=["Time","Organized","History","Structure","Color","Camera","Release","Aspect","Dpr","Lines","Focus","Detail","Trace","Stem","FocalZ","Inspection","Marker","Offset"];
    const uniforms=Object.fromEntries(names.map(name=>[name,gl.getUniformLocation(program,`u${name}`)]));
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    let width=1,height=1,dpr=1;
    return {
      resize(w: number,h: number,quality: number) { width=w;height=h;dpr=quality;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);gl.viewport(0,0,canvas.width,canvas.height); },
      draw(seconds: number) {
        const p=phase(seconds); gl.clear(gl.COLOR_BUFFER_BIT);
        for(const [name,value] of Object.entries({Time:p.t,Organized:p.organized,History:p.history,Structure:p.structure,Color:p.color,Camera:p.camera,Release:p.release,Aspect:width/height,Dpr:dpr,Lines:0,Focus:p.focus,Detail:0,Trace:p.trace,Stem:p.stem,FocalZ:focal.z,Inspection:p.inspection,Marker:p.marker})) gl.uniform1f(uniforms[name],value);
        gl.uniform2f(uniforms.Offset,0,0);
        // Draw the structure first so gray contours cannot wash over colored points.
        gl.uniform1f(uniforms.Lines,1); gl.drawElements(gl.LINES,structureCount,gl.UNSIGNED_SHORT,0);
        gl.uniform1f(uniforms.Lines,0); gl.drawArrays(gl.POINTS,0,observations.length);
        // Portable ~3 CSS-pixel stroke: WebGL lineWidth is capped at 1 on many GPUs.
        // Five crisp offset passes over only 33 segments; no blur or glow.
        if(p.focus > 0) {
          gl.uniform1f(uniforms.Lines,1);
          for(let pass=0;pass<5;pass++) {
            gl.uniform2f(uniforms.Offset, pass===1 ? 2/width : pass===2 ? -2/width : 0, pass===3 ? 2/height : pass===4 ? -2/height : 0);
            gl.uniform1f(uniforms.Detail,1); gl.drawElements(gl.LINES,traceCount,gl.UNSIGNED_SHORT,structureCount*2);
            gl.uniform1f(uniforms.Detail,2); gl.drawElements(gl.LINES,2,gl.UNSIGNED_SHORT,(structureCount+traceCount)*2);
            gl.uniform1f(uniforms.Detail,3); gl.drawElements(gl.LINES,2,gl.UNSIGNED_SHORT,(structureCount+traceCount+2)*2);
          }
          // Keep the semantic-colored endpoint on top of the neutral trace.
          gl.uniform2f(uniforms.Offset,0,0); gl.uniform1f(uniforms.Detail,0); gl.uniform1f(uniforms.Lines,0);
          gl.drawArrays(gl.POINTS,focal.id,1);
        }
      }, dispose,
    };
  } catch (error) { if (process.env.NODE_ENV === "development") console.warn(error); dispose(); return null; }
}
