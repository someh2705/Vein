"""Generate Korean captions and the player HUD from paired city ticks."""
import sys
from pathlib import Path

rows = [line.split() for line in Path(sys.argv[1]).read_text().splitlines()]
cues = [
    (0, '빨간 옷을 입은 P1이 우리가 따라갈 플레이어입니다.'),
    (5, '오른쪽 위에 P1의 이동 입력이 표시됩니다.'),
    (10, 'W로 걷고 Shift를 함께 누르면 달립니다.'),
    (16, '모퉁이에서 방향을 바꾸면 카메라도 뒤따라 돕니다.'),
    (22, '왼쪽은 P1, 오른쪽은 파란 옷을 입은 P2의 시점입니다.'),
    (28, '두 화면은 같은 도시의 같은 순간을 보여 줍니다.'),
    (34, '차량 144대는 교차로에서 목적지 방향으로 차선을 바꿉니다.'),
    (40, '차량의 색은 그 차의 상태를 계산하는 피어를 뜻합니다.'),
    (46, '도시를 작은 구역으로 나눕니다. 이 구역을 청크라고 부릅니다.'),
    (52, '상단의 청크 수는 네 플레이어 주변의 구역을 합한 값입니다.'),
    (58, '모두에게서 멀어진 구역은 빠집니다. 해제 횟수를 보세요.'),
    (63, '가까운 구역은 초당 20번, 먼 구역은 최저 2번 갱신합니다.'),
    (68, 'RTT는 데이터를 보내고 응답을 받기까지 걸리는 시간입니다.'),
    (74, '모의 RTT가 평소 약 23ms에서 185ms 근처까지 올랐습니다.'),
    (80, '이 수치는 시나리오 표시용입니다. 실제 패킷을 지연시키지는 않습니다.'),
    (86, '이제 도시를 함께 계산하는 피어 네 개 중 하나를 끊어 봅니다.'),
    (93, 'P2의 연결이 끊겼습니다. 오른쪽은 P3의 시점으로 바뀝니다.'),
    (99, '남은 피어 세 개가 차량의 상태를 계속 갱신합니다.'),
    (105, '차량을 담당하는 피어가 바뀔 때마다 인계 횟수가 늘어납니다.'),
    (112, 'P2가 다시 합류했습니다. 오른쪽도 P2의 시점으로 돌아옵니다.'),
    (120, '이 장면은 한 프로세스에서 네 피어와 이동 입력을 재현했습니다.'),
]
print("""[Script Info]
ScriptType: v4.00+
PlayResX: 1280
PlayResY: 900
WrapStyle: 2
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Main,Noto Sans CJK KR,40,&H00FFFFFF,&H00FFFFFF,&H00171410,&H00171410,-1,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text""")

def stamp(t):
    return f'0:{t//1200:02}:{t//20%60:02}.{t%20*5:02}'

def label(start, end, x, y, size, text, color='FFFFFF', border=0):
    overrides = fr'{{\pos({x},{y})\fs{size}\c&H{color}&\bord{border}}}'
    print(f'Dialogue: 0,{stamp(start)},{stamp(end)},Main,,0,0,0,,{overrides}{text}')

for (start, caption), (end, _) in zip(cues, cues[1:] + [(128, '')]):
    label(start*20, end*20, 640, 842, 42, caption)

for i, row in enumerate(rows):
    if i % 5 == 0:
        _, rtt, peers, chunks, freed, transfers, _, right = map(int, row[:8])
        label(i, i+5, 117, 35, 30, f'모의 RTT   {rtt} ms', '60BBFF' if rtt > 50 else 'FADDA3')
        label(i, i+5, 305, 35, 30, f'피어   {peers}/4', '60BBFF' if peers < 4 else 'FFFFFF')
        label(i, i+5, 460, 35, 30, f'청크   {chunks}')
        label(i, i+5, 616, 35, 30, f'해제   {freed}')
        label(i, i+5, 763, 35, 30, f'인계   {transfers}')
        label(i, i+5, 320 if right else 640, 316, 34, 'P1 ▼', '8583FF', 3)
        if right:
            label(i, i+5, 960, 316, 34, f'P{right} ▼', 'FFCA78' if right == 2 else '66DEFF', 3)
    for j, key in enumerate(['W', 'A', 'S', 'D', 'Shift']):
        # Hold the indicator for a short tap long enough to read it.
        active = any(r[8+j] == 'true' for r in rows[max(0, i-6 if j in (1, 3) else i):i+1])
        label(i, i+1, [934, 991, 1048, 1105, 1200][j], 35, 34, key, '79F2B2' if active else '847970')
