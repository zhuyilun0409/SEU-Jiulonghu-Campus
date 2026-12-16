// The public packaging step once rebuilt the entrance signs from the UI
// typeface. All three editions must use the same measured contours, spacing
// and counters. When editing the artwork, review the four casts in game
// and update the corresponding fingerprint here.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {strict as assert} from 'node:assert';
const sheet=JSON.parse(readFileSync(new URL('../assets/inscriptions.json',import.meta.url)));
for(const [id,name,signature] of [
  ['seu','東南大學','0facd0910e2f8dec964f32b6'],
  ['en','SOUTHEAST UNIVERSITY','01acfd22172fab4d71b51189'],
  ['lib','李文正圖書館','0b599b96ded7b202884801d2'],
  ['jx','健雄書院','bfb0ed8adf3d99d9600ae7de']
]){
  assert(sheet[id],name+' 题字缺失');
  const digest=createHash('sha256').update(JSON.stringify(sheet[id])).digest('hex');
  assert(digest.startsWith(signature),name+' 的轮廓或字距有变化，请检查门头和小字牌');
}
