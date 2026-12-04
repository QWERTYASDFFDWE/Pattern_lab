// Stage 1: persistent, bounded review dispatcher, not an autonomous code writer.
export function validateEvolutionState(s,tasks,done){
  const known=new Set(tasks.map(t=>t.id)),completed=new Set(done);
  if(!s||s.version!==1||!Number.isSafeInteger(s.round)||s.round<0||
    !['idle','design','critique','schedule'].includes(s.phase)||
    (s.phase!=='idle'&&s.round===0)||
    !Number.isInteger(s.reviewEvery)||s.reviewEvery<2||s.reviewEvery>12||
    !Array.isArray(s.reviewed)||new Set(s.reviewed).size!==s.reviewed.length||
    s.reviewed.some(id=>!known.has(id)||!completed.has(id)))throw Error('invalid evolution state');
  return true;
}
export function evolutionDecision(s,tasks,rows,done){
  validateEvolutionState(s,tasks,done);
  const reviewed=new Set(s.reviewed),newReceipts=rows.filter(t=>t.status==='done'&&!reviewed.has(t.id)).length;
  const exhausted=rows.every(t=>t.status==='done'),claimed=rows.some(t=>t.status==='claimed');
  const active=s.phase!=='idle',due=exhausted||newReceipts>=s.reviewEvery;
  if(!active&&!due)return null;
  if(claimed)return active?{action:'review-blocked-by-claims',round:s.round,stage:s.phase}:null;
  return {action:'evolution-review',round:active?s.round:s.round+1,stage:active?s.phase:'observe',
    reason:active?'resume-review':exhausted?'queue-exhausted':'review-interval',newReceipts};
}
