"""Extract photographic lettering without substituting or synthesizing glyphs.

Run at the project root with the three original photographs (academy, Jizhong,
theatre), the college SVG, and the motto PNG in that order. See credits.txt.
Requires numpy and opencv-python-headless; not needed to play or build the game.
"""
import base64
import hashlib
import json
import sys
from xml.etree import ElementTree
from pathlib import Path
import cv2 as cv
import numpy as np


def photo(filename, size):
    img = cv.imread(filename)
    assert img is not None and img.shape[1::-1] == size, (filename, size)
    return img


def outline(mask, epsilon):
    curves, links = cv.findContours(mask, cv.RETR_CCOMP, cv.CHAIN_APPROX_SIMPLE)
    paths = []
    for i, c in enumerate(curves):
        if links[0, i, 3] != -1 or cv.contourArea(c) < 18:
            continue
        poly = []
        j = i
        while j != -1:
            ring = cv.approxPolyDP(curves[j], epsilon, True).reshape(-1, 2)
            if len(ring) > 2:
                poly.append((ring*10).flatten().tolist())
            j = links[0, j, 2 if i == j else 0]
        if poly:
            paths.append(poly)
    return paths


def jianxiong(original):
    image = original[203:730, 997:1155]
    gray = cv.cvtColor(image, cv.COLOR_BGR2GRAY).astype('float32')
    # The silver letters cover the perforations. Detect the loss of the panel's
    # high-frequency texture together with its local change in brightness.
    box = lambda x: cv.blur(x, (5, 5))
    deviation = np.sqrt(np.maximum(0, box(gray**2)-box(gray)**2))
    ink = cv.blur(cv.dilate(gray, cv.getStructuringElement(cv.MORPH_ELLIPSE, (3, 3))), (3, 3))
    bg = cv.GaussianBlur(np.percentile(ink, 70, axis=1), (1, 21), 5).reshape(-1, 1)
    mask = ((deviation < 30) & (ink < bg-6) & (ink > 72)).astype('uint8')*255
    # Mask the joints where they pass through empty spaces between strokes.
    mask[0:36,80:92]=0
    mask[117:163,80:92]=0
    mask[171:185,60:68]=0
    mask[265:277,:82]=0
    mask[397:422,76:86]=0
    marks = []
    check = np.zeros((527*4, 158*4), np.uint8)
    # Exclude joints in the mounting panel and the drapes outside the panel.
    for x,y,r,b in [(12,15,143,124),(30,138,129,248),(26,269,128,397),(24,410,136,513)]:
        m = np.zeros_like(mask)
        m[y:b,x:r] = mask[y:b,x:r]
        labels, index, stats, _ = cv.connectedComponentsWithStats(m)
        for i in range(1, labels):
            if stats[i,cv.CC_STAT_AREA] < 16:
                m[index == i] = 0
        m = cv.resize(m, None, fx=4, fy=4, interpolation=cv.INTER_CUBIC)
        m = cv.threshold(cv.GaussianBlur(m, (11,11), 2.45), 114, 255, cv.THRESH_BINARY)[1]
        check |= m
        marks.append(outline(m, 1.25))
    x,y,w,h=cv.boundingRect(check)
    for glyph in marks:
        for poly in glyph:
            for path in poly:
                for i in range(0,len(path),2):
                    path[i]-=x*10
                    path[i+1]-=y*10
    cv.imwrite('.tmp/jx-ink.png',cv.hconcat([image,cv.cvtColor(cv.resize(check,(158,527)),cv.COLOR_GRAY2BGR)]))
    return dict(w=w*10,h=h*10,marks=marks)


def plaques(image,quads,name):
    marks=[]
    patches=[]
    for pts in quads:
        transform=cv.getPerspectiveTransform(np.float32(pts),np.float32([[0,0],[127,0],[127,127],[0,127]]))
        plane=cv.warpPerspective(image,transform,(128,128),flags=cv.INTER_CUBIC)
        # Sample the actual luminance; neither OCR nor a replacement font is used.
        luma=cv.cvtColor(plane,cv.COLOR_BGR2GRAY).astype('float32')
        dark,bright=np.percentile(luma,[36,99.4]);alpha=np.clip((luma-dark)/(bright-dark),0,1)**.74
        alpha[:4]=alpha[-4:]=0
        alpha[:,:4]=alpha[:,-4:]=0
        tile=cv.resize(alpha,(52,52),interpolation=cv.INTER_AREA)
        marks.append(np.round(tile*255).astype('uint8').flatten().tolist())
        patches.append(np.hstack([plane,cv.cvtColor(np.uint8(255*alpha),cv.COLOR_GRAY2BGR)]))
    cv.imwrite('.tmp/'+name+'-detail.png',np.vstack(patches))
    return dict(side=52,tiles=marks)


def alpha_asset(a):
    x,y,w,h=cv.boundingRect((a>21).astype('uint8'))
    return dict(w=w,h=h,alpha=base64.b64encode(a[y:y+h,x:x+w].copy()).decode('ascii'))


def college(svg,motto):
    images=ElementTree.parse(svg).iter('{http://www.w3.org/2000/svg}image')
    def decode(src):
        data=base64.b64decode(src.attrib['{http://www.w3.org/1999/xlink}href'].split(',')[1])
        return cv.imdecode(np.frombuffer(data,np.uint8),cv.IMREAD_UNCHANGED)[:,:,3]
    next(images)
    lettering=decode(next(images)); seal=decode(next(images))
    assert lettering.shape==(278,1309)
    words=cv.imread(motto,cv.IMREAD_UNCHANGED)[:,:,3]
    assert words.shape==(208,640)
    return {'wjx':alpha_asset(lettering[16:177,676:1245]),
            'wjxEn':alpha_asset(lettering[190:237,272:1248]),
            'emblem':alpha_asset(cv.resize(seal,(416,416),interpolation=cv.INTER_AREA)),
            'xj':alpha_asset(words[:82,:326]),'xb':alpha_asset(words[:82,326:]),
            'cd':alpha_asset(words[91:,:326]),'jj':alpha_asset(words[91:,326:])}


Path('.tmp').mkdir(exist_ok=True)
doors=Path('assets/inscriptions.json')
data=json.loads(doors.read_text())
data['jx']=jianxiong(photo(sys.argv[1],(2000,1054)))
data['jz']=plaques(photo(sys.argv[2],(629,422)),[
    [(134,106),(147,109),(147,122),(133,120)],[(132,134),(145,137),(145,150),(132,148)],
    [(131,163),(144,165),(143,178),(130,177)]],'jz')
data['jtb']=plaques(photo(sys.argv[3],(728,485)),[
    [(304,213),(315,210),(315,225),(304,227)],[(303,236),(315,234),(315,249),(303,250)],
    [(303,260),(315,259),(315,273),(303,275)],[(302,284),(314,283),(314,298),(302,299)]],'jtb')
data.update(college(sys.argv[4],sys.argv[5]))
for key in ['jx','jz','jtb','wjx','wjxEn','emblem','xj','xb','cd','jj']:
    print(key,hashlib.sha256(json.dumps(data[key],separators=(',',':')).encode()).hexdigest()[:24])
doors.write_text(json.dumps(data,separators=(',',':'))+'\n')
