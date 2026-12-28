import assert from 'node:assert/strict';
import {answerQuiz,createQuiz,revealClue,rounds} from '../src/photo-challenge/model.js';

assert.equal(rounds.length,15);
assert.equal(new Set(rounds.map(r=>r.title)).size,15);
assert.equal(new Set(rounds.map(r=>r.answer)).size,15);
const batch=new Set();
const source=JSON.stringify(rounds);
let previous,seed=67;
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
for(let k=0;k<128;k++){
  const game=createQuiz(random,previous);
  if(k%3===0)batch.clear();
  for(const card of game.questions){
    assert(!previous?.questions.some(last=>last.id===card.id));
    assert(!batch.has(card.id));batch.add(card.id);
    assert.equal(new Set(card.options).size,4);
    assert.equal(card.options.includes(card.answer),true);
  }
  if(k%3===2)assert.equal(batch.size,15);
  assert.equal(new Set(game.questions.map(r=>r.id)).size,5);
  assert.equal(new Set(game.questions.map(r=>r.options.indexOf(r.answer))).size,4);
  for(const round of game.questions){
    assert.deepEqual(new Set(round.options),new Set(rounds.find(r=>r.id===round.id).options));
    assert.equal(answerQuiz(game,round.answer).correct,true);
  }
  assert.equal(game.correct,5);assert.equal(game.score,500);assert.equal(game.done,true);
  assert.equal(answerQuiz(game,rounds[0].answer),null);
  previous=game;
}
const miss=createQuiz();assert.equal(answerQuiz(miss,'不存在的地点').correct,false);assert.equal(miss.score,0);assert.equal(miss.index,1);
assert(revealClue(miss));assert(!revealClue(miss));assert.equal(miss.hints,1);
assert.equal(answerQuiz(miss,miss.questions[1].answer).points,80);
assert.equal(answerQuiz(miss,miss.questions[2].answer).points,100);
assert.equal(miss.results.length,3);
assert.equal(miss.results[0].correct,false);assert.equal(miss.results[0].choice,'不存在的地点');
assert.equal(miss.results[1].clue,true);assert.equal(miss.results[2].clue,false);
assert.equal(miss.score,180);assert.equal(JSON.stringify(rounds),source);
console.log('PASS photo order, varied slots, optional hints and scoring');
