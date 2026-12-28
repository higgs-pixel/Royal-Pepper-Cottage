// How much the 3D film may ask of this device. "?quality=high|mid|low|flat" overrides the guess, for testing.
export const forced = ['high', 'mid', 'low', 'flat'].find((t) => t === new URLSearchParams(location.search).get('quality'));
function guess() {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return 'flat';
  const info = gl.getExtension('WEBGL_debug_renderer_info'), gpu = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  // no graphics chip to speak of, or the visitor asked to save data: show the still pictures
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu) || navigator.connection?.saveData) return 'flat';
  // iPhones and some browsers hide or understate these, so they are only trusted where memory is reported; the timed test covers the rest
  const mem = navigator.deviceMemory || 8, cores = navigator.deviceMemory ? navigator.hardwareConcurrency || 8 : 8;
  if (mem <= 2 || cores <= 2) return 'low';
  return mem <= 4 || cores <= 4 || matchMedia('(pointer: coarse)').matches ? 'mid' : 'high';
}
export const tier = forced || guess();
export const Q = {
  high: { samples: 4, dpr: 1.5, bloom: true, soft: 1, shadow: 2048, fps: 60, density: 1, lean: false },
  mid: { samples: 2, dpr: 1.25, bloom: true, soft: 0, shadow: 1536, fps: 60, density: 1, lean: true },
  low: { samples: 0, dpr: 1, bloom: false, soft: 0, shadow: 1024, fps: 30, density: 0.55, lean: true },
}[tier === 'flat' ? 'low' : tier];
// steps taken while running, if frames are late: [resolution, edge blur, glow]
export const STEPS = [[1, true, true], [0.85, true, true], [0.72, false, true], [0.62, false, false]];
