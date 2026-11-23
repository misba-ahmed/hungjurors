/* Last Man Standing: this week's scores above the heads (owner idea, Nov 23).
 *
 * While the current regular-season week is being played (or before kickoff), every manager still alive gets his
 * current score above his figure with ESPN's projected finish under it in plain italics (the live projected total
 * the Matchup tab and the roster note use; before kickoff ESPN's original projection). The manager projected
 * lowest is shown in red; a projected tie in orange (the league rules have no LMS tiebreaker). Tapping the numbers
 * opens that manager's matchup in League HQ › Matchups (the Wire's [data-wire-matchup] handler in index.html). Once the week is
 * final the elimination shows in the table below as before, and the tags go away.
 */
(function(){
 if(typeof hjChLms!=='function')return;
 const num=v=>Number.isFinite(Number(v))?Number(v):null;
 function lmsDanger(model){
  const data=HJ_LEAGUE_STATE?.data;if(!data||!model)return null;
  const week=Number(hjCurrentWeek(data));
  if(!(week>=5&&week<=model.regularEnd)||model.alive.length<2||model.eliminations.some(e=>e.week>=week))return null;
  const rows=[];
  for(const id of model.alive){
   const team=(data.teams||[]).find(t=>String(t.id)===String(id)),matchup=team&&hjCurrentMatchup(team.id,data);if(!team||!matchup)return null;
   const side=matchup.side,live=hjRosterTeamLiveState(team,week,data),original=num(side?.totalProjectedPoints);
   const scoreboard=num(side?.totalPoints),score=live.started?live.total:(scoreboard??0);
   const started=!!live.started||(scoreboard!==null&&Math.abs(scoreboard)>.0001);
   const projection=started?(hjAdjustedEspnProjection(side)??original):original;
   const left=hjPlayersLeft(hjRosterEntries(team),week,data);
   const game=matchup.matchup,key=game?.home&&game?.away?`${week}:${game.home.teamId}:${game.away.teamId}`:'';
   rows.push({id:String(id),short:hjMatchManager(team,data)||hjOwnerName(team,data),key,score,projection,original,left,final:!!live.final,started});
  }
  if(rows.some(r=>r.projection===null))return null;
  rows.sort((a,b)=>a.projection-b.projection);
  const gap=rows[1].projection-rows[0].projection;
  return {week,rows,gap,tie:gap<.005,started:rows.some(r=>r.started),allFinal:rows.every(r=>r.final)};
 }
 const fmt=v=>Number.isFinite(v)?v.toFixed(2):'—';
 // Alive managers by this week's projected finish, highest first (the lineup order in challenge-live.js).
 window.hjLmsLiveRank=model=>{const d=lmsDanger(model);return d?[...d.rows].reverse().map(r=>r.id):null};
 const base=hjChLms;
 hjChLms=function(model){
  let html=base.apply(this,arguments);
  const d=lmsDanger(model);if(!d)return html;
  const low=d.rows[0].id,byId=new Map(d.rows.map(r=>[r.id,r]));
  // Tag above each alive figure: projected finish, red for the manager projected out.
  html=html.replace(/<div class="lms-figure lineup-figure([^"]*)"([^>]*?) data-lms-manager="([^"]+)"([^>]*)>/g,(all,cls,a,id,b)=>{
   const r=byId.get(id);if(!r)return all;
   const danger=id===low;
   const one=v=>Number.isFinite(v)?v.toFixed(1):'—';
   return `${all}<button type="button" class="lms-live-tag${danger?' is-danger':''}${danger&&d.tie?' is-tie':''}"${r.key?` data-wire-matchup="${esc(r.key)}"`:''} aria-label="Open ${esc(r.short)}'s Week ${d.week} matchup: ${fmt(r.score)}, projected ${fmt(r.projection)}" title="${esc(r.short)}: ${fmt(r.score)} now, ESPN ${d.started?'projected finish':'projection'} ${fmt(r.projection)}${danger?(d.tie?' (too close to call)':' (projected lowest)'):''}"><b>${one(r.score)}</b><i>${one(r.projection)}</i></button>`;
  });
  html=html.replace('<div class="lineup" id="lms-lineup"','<div class="lineup has-live-tags" id="lms-lineup"');
  return html;
 };
})();
