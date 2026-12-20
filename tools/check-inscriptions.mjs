// The public packaging step once rebuilt the entrance signs from the UI
// typeface. All quality settings use the same measured contours, spacing
// and counters. When editing the artwork, review the four casts in game
// and update the corresponding fingerprint here.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {strict as assert} from 'node:assert';
import {jizhongGlyphs} from '../src/jizhong-trace.js';
assert.equal(createHash('sha256').update(JSON.stringify(jizhongGlyphs)).digest('hex'),
  '481155c5777cd1c6d8c31e25880f7d7024a8e698a8ceb0f772cb7da36ff65a35','纪忠楼题字变动，请复核横匾和山墙竖题');
const sheet=JSON.parse(readFileSync(new URL('../assets/inscriptions.json',import.meta.url)));
for(const [id,name,signature] of [
  ['seu','東南大學','0facd0910e2f8dec964f32b6'],
  ['en','SOUTHEAST UNIVERSITY','01acfd22172fab4d71b51189'],
  ['lib','李文正圖書館','0b599b96ded7b202884801d2'],
  ['jx','健雄書院','90449d49dd0a69eb4c6f369f'],
  ['jz','纪忠楼','787875928e9895faba887860'],
  ['jtb','焦廷标馆','b7ae013d9a4c763345a55dac'],
  ['wjx','吴健雄学院','1d37ea2de7d966ab96ccc16b'],['wjxEn','吴健雄学院英文','ea2bdb1163911cf2d9313391'],
  ['emblem','吴健雄学院院徽','97f9adb2d4fa0e8efe5fbaf1'],['xj','修己安人','ece8972546c8fbef57665fc6'],
  ['xb','学博明辨','3d48a2d49d58f067b4c2ecde'],['cd','存大慎微','8d62ad2de9e84eef3bf81c87'],['jj','积健为雄','af8576088474b09b92fb0edb']
]){
  assert(sheet[id],name+' 题字缺失');
  const digest=createHash('sha256').update(JSON.stringify(sheet[id])).digest('hex');
  assert(digest.startsWith(signature),name+' 的轮廓或字距有变化，请检查门头和小字牌');
}
const vis=readFileSync(new URL('../assets/vis.json',import.meta.url));
assert.equal(createHash('sha256').update(vis).digest('hex'),'885bc64f482548a8ca6aa84204d6f800d63c5cd9ce07fdd07ac831287e4a432a','校园视觉识别原始路径已变动，请核对原稿');
for(const [name,signature] of [
  ['seal','c9552ad7087f95cf85f7667751af6a3a9033684abaded63a02cd267b7246ed1f'],
  ['axis-letters','17d6105592cb104e71e8c93ef4c437921e4e5bf3518ff08047613f623a388a87']
]){
  const data=readFileSync(new URL('../assets/'+name+'.json',import.meta.url));
  assert.equal(createHash('sha256').update(data).digest('hex'),signature,name+' 轮廓变动，请复核校标和南门圆庭立体字');
}
