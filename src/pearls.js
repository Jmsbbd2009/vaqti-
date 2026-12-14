// One gap on a circular thread. First advance the strand, then slide
// the free pearl across the gap to meet the resting group.
export function point(i, phase=0) {
  const shift=Math.min(1,phase*2);
  const gap=i>0 || (i===0 && phase<=.5) ? .117 : i===0 ? .117*(2-2*phase) : 0;
  const theta=-.39+(i+1-shift)*.112+gap;
  return [302+420*Math.sin(theta),492-420*Math.cos(theta)];
}
export function roundInfo(count,goal) {
  const done=count>0 && count%goal===0;
  return {round:Math.max(1,Math.ceil(count/goal)),pos:done?goal:count%goal,done};
}
