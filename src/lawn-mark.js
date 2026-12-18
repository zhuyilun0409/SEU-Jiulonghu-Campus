// Faceted and bevelled editions use the same metre-scale outlines.
export function lawnMark(T,form,white,scarlet){
  const outline=points=>new T.Shape(points.map(p=>new T.Vector2(...p)));
  form(-3.01,.385,1.48,outline([[0,0],[1,0],[1,1],[0,1]]),white);
  const heart=new T.Shape();
  heart.moveTo(.5,0);
  heart.bezierCurveTo(.43,.08,0,.43,0,.701);
  heart.bezierCurveTo(0,1.032,.332,1.103,.5,.838);
  heart.bezierCurveTo(.668,1.103,1,1.032,1,.701);
  heart.bezierCurveTo(1,.43,.57,.08,.5,0);
  form(-1.775,1.638,1.504,heart,scarlet);
  const s=new T.Shape();
  s.moveTo(.975,.742);
  s.bezierCurveTo(.93,1.064,.112,1.114,.047,.761);
  s.bezierCurveTo(-.022,.381,.679,.5,.657,.291);
  s.bezierCurveTo(.64,.177,.374,.16,.296,.331);
  s.lineTo(.013,.285);
  s.bezierCurveTo(.055,-.107,.933,-.103,.984,.277);
  s.bezierCurveTo(1.05,.681,.321,.556,.355,.753);
  s.bezierCurveTo(.371,.847,.61,.852,.673,.703);
  s.closePath();
  form(-.12,1.26,1.49,s,white);
  form(1.307,1.136,1.48,outline([[0,0],[1,0],[1,.213],[.32,.213],[.32,.414],[.914,.414],[.914,.615],[.32,.615],[.32,.794],[.975,.794],[.975,1],[0,1]]),white);
  const u=new T.Shape();
  u.moveTo(0,1);u.lineTo(0,.384);
  u.bezierCurveTo(0,-.138,1,-.138,1,.384);
  u.lineTo(1,1);u.lineTo(.718,1);u.lineTo(.718,.396);
  u.bezierCurveTo(.718,.148,.282,.148,.282,.396);
  u.lineTo(.282,1);u.closePath();
  form(2.744,1.286,1.48,u,white);
}
