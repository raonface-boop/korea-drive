"""조수석(여자친구) 반응 3장 생성 — `art/pickle/car/rear_0.png` 기반, 400×300 차 포함 변형.

사용법(저장소 루트에서):
    python3 art/pickle/car/make_gf.py

원칙
- `rear_0_gf_normal.png`는 `rear_0.png`과 픽셀 동일(복사). 반응이 없을 때도 같은 그림이라 화면이 안 흔들린다.
- 놀람·화남은 **조수석 픽셀만 덧그린다.** 차체·유리 투명도(창으로 풍경이 비치는 알파 0)는 건드리지 않는다.
- 얼굴은 안 그린다. 표시 크기(W=400에서 차 폭 160px)에서 여자 머리는 약 33px이라 눈·입이 뭉개진다.
  반응은 머리카락 실루엣 + 손·팔로만 만든다.
- 차 그림(`rear_0.png`)이 바뀌면 이 스크립트를 다시 돌린다.
"""
from PIL import Image, ImageDraw
import shutil

SRC = 'art/pickle/car/rear_0.png'
OUT = 'art/pickle/car'

HAIR_D = (89, 33, 28)
HAIR_M = (132, 49, 39)
SKIN = (228, 132, 116)
SKIN_D = (190, 100, 88)
LINE = (58, 20, 16)        # 팔 윤곽
TOP = (159, 186, 203)      # 여자 윗옷(연한 청회색) — 시트 크림색과 구분
TOP_D = (120, 148, 166)


def base():
    return Image.open(SRC).convert('RGBA')


def tuft(d, pts):
    """머리카락 덩어리: 어두운 윤곽 + 안쪽 밝은 톤."""
    d.polygon(pts, fill=HAIR_D)
    cx = sum(p[0] for p in pts) / len(pts)
    cy = sum(p[1] for p in pts) / len(pts)
    inner = [(x + (cx - x) * 0.45, y + (cy - y) * 0.45) for x, y in pts]
    d.polygon(inner, fill=HAIR_M)


def arm(d, pts):
    """어깨→팔꿈치→손목. 윤곽 위에 옷 색을 얹는다."""
    for p, q in zip(pts, pts[1:]):
        d.line([p, q], fill=LINE, width=10)
    for p, q in zip(pts, pts[1:]):
        d.line([p, q], fill=TOP, width=7)
    d.line(pts, fill=TOP_D, width=2)


def fist(d, cx, cy, toward=-1):
    """toward=-1: 운전석(왼쪽)으로 뻗은 주먹."""
    d.ellipse([cx - 9, cy - 9, cx + 9, cy + 9], fill=LINE)
    d.ellipse([cx - 8, cy - 8, cx + 8, cy + 8], fill=SKIN)
    d.ellipse([cx - 4 + toward * 2, cy + 1, cx + 4 + toward * 2, cy + 5], fill=SKIN_D)
    for dy in (-4, 0, 4):
        x1, x2 = cx + toward * 7, cx + toward * 9
        d.rectangle([min(x1, x2), cy + dy - 1, max(x1, x2), cy + dy + 1], fill=SKIN)


def surprised():
    """놀람: 머리카락이 부풀고 두 손이 창틀·헤드레스트로 올라간다."""
    im = base()
    d = ImageDraw.Draw(im)
    tuft(d, [(228, 118), (233, 100), (247, 106), (253, 97), (262, 106),
             (271, 98), (279, 110), (284, 122), (250, 126)])
    tuft(d, [(232, 124), (241, 106), (251, 117), (259, 107), (268, 119), (244, 131)])
    tuft(d, [(240, 112), (247, 104), (254, 112), (247, 120)])
    # 오른손(창틀)
    d.ellipse([283, 112, 299, 128], fill=LINE)
    d.ellipse([284, 113, 298, 127], fill=SKIN)
    d.ellipse([287, 118, 295, 126], fill=SKIN_D)
    for dx in (0, 3, 6):
        d.rectangle([285 + dx, 105, 286 + dx, 114], fill=SKIN)
    # 왼손(헤드레스트)
    d.ellipse([204, 141, 218, 156], fill=LINE)
    d.ellipse([205, 142, 217, 155], fill=SKIN)
    d.ellipse([208, 147, 214, 153], fill=SKIN_D)
    return im


def angry():
    """화남: 머리를 오른쪽으로 젖히고 왼팔을 뻗어 운전자를 짚는다."""
    im = base()
    d = ImageDraw.Draw(im)
    tuft(d, [(266, 118), (291, 110), (283, 130), (270, 134)])
    tuft(d, [(270, 134), (299, 131), (289, 148), (272, 150)])
    tuft(d, [(264, 148), (287, 152), (279, 165), (264, 160)])
    arm(d, [(288, 168), (254, 170), (230, 152)])
    fist(d, 219, 147, toward=-1)
    return im


if __name__ == '__main__':
    shutil.copyfile(SRC, f'{OUT}/rear_0_gf_normal.png')
    surprised().save(f'{OUT}/rear_0_gf_surprised.png')
    angry().save(f'{OUT}/rear_0_gf_angry.png')
    print('rear_0_gf_normal / _surprised / _angry 생성 완료')
