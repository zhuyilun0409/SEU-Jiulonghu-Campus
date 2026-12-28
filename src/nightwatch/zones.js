// Pixel coordinates on a 1280 by 800 inspection print. Both ends use the
// same coordinates, including when a phone pans around a magnified image.
// Bounds enclose each changed object plus a small margin for fingertips.
export const zones=[
 [[386,0,893,319],[147,316,428,710],[854,443,1096,632],[548,367,742,532]],
 [[161,309,390,502],[391,202,568,525],[704,190,974,562],[975,302,1268,581]],
 [[15,286,267,537],[272,594,621,800],[665,285,935,544],[973,42,1279,354]],
 [[256,108,733,238],[679,298,891,534],[189,247,485,523],[542,239,879,297]],
 [[476,225,707,419],[463,557,728,799],[820,478,1023,658],[8,180,245,464]],
 [[4,204,292,587],[353,187,638,435],[639,232,873,473],[939,145,1155,469]],
 [[463,443,922,799],[370,163,615,430],[118,216,366,427],[852,169,1215,391]],
 [[357,96,977,357],[0,360,483,621],[492,358,833,619],[890,347,1214,662]]
];
// Dot positions sit on the object, not always the middle of the hit area.
export const centers=[
 [[643,198],[291,425],[974,531],[643,443]],
 [[297,415],[439,372],[838,376],[1081,438]],
 [[147,406],[448,714],[808,415],[1118,179]],
 [[379,197],[785,403],[362,347],[688,260]],
 [[586,320],[588,687],[912,585],[138,302]],
 [[126,381],[497,314],[706,353],[1051,281]],
 [[689,602],[502,281],[258,330],[1034,271]],
 [[664,237],[273,458],[638,444],[1071,499]]
];
export function locate(site,x,y){
 return zones[site].findIndex(([left,top,right,bottom])=>x>=left&&x<=right&&y>=top&&y<=bottom);
}
const size=1280*800;
export const clearKey=size,hintKey=size+1,pingKey=size+2;
export function shot(x,y,ping){
 return Math.min(1279,Math.max(0,Math.floor(x)))+1280*Math.min(799,Math.max(0,Math.floor(y)))+(ping?pingKey:0);
}
export function validReport(keys,index){
 return Number.isInteger(keys)&&keys>=0&&keys<pingKey+size&&Number.isInteger(index)&&index>=0&&index<8;
}
