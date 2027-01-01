"""Generate English captions and the player HUD from paired city ticks."""
import sys
from pathlib import Path

rows = [line.split() for line in Path(sys.argv[1]).read_text().splitlines()]
cues = [
    (0, 'Follow P1, the walker in the red jacket.'),
    (5, 'The top right shows the scripted controls for P1.'),
    (10, 'W moves forward. Hold Shift to run.'),
    (16, 'Watch the camera swing behind P1 at a turn.'),
    (22, 'P1 stays on the left. Follow P2 in blue on the right.'),
    (28, 'Both views show the same city at the same instant.'),
    (34, 'At each junction, cars steer toward their destination.'),
    (40, 'Each car takes the color of the peer that controls it.'),
    (46, 'The city is divided into 24-meter squares called chunks.'),
    (52, 'The chunk count includes the areas around all four players.'),
    (58, 'When everyone leaves an area, the engine unloads it.'),
    (63, 'Nearby chunks tick 20 times a second. Distant ones tick twice.'),
    (68, 'RTT measures the time for a message and its reply.'),
    (74, 'The simulated RTT rises from about 23 ms to 185 ms.'),
    (80, 'This gauge follows a script. It does not delay packets.'),
    (86, 'Watch the peer count as we disconnect P2.'),
    (93, 'P2 went offline. The right camera now follows P3.'),
    (99, 'Three peers continue updating the vehicles.'),
    (105, 'A handoff transfers control of a car to another peer.'),
    (112, 'P2 rejoined. The right camera returns to P2.'),
    (120, 'All four peers ran inside one process at 20 ticks per second.'),
]
print("""[Script Info]
ScriptType: v4.00+
PlayResX: 1280
PlayResY: 900
WrapStyle: 2
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Main,DejaVu Sans,40,&H00FFFFFF,&H00FFFFFF,&H00171410,&H00171410,-1,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text""")

def stamp(t):
    return f'0:{t//1200:02}:{t//20%60:02}.{t%20*5:02}'

def label(start, end, x, y, size, text, color='FFFFFF', border=0):
    overrides = fr'{{\pos({x},{y})\fs{size}\c&H{color}&\bord{border}}}'
    print(f'Dialogue: 0,{stamp(start)},{stamp(end)},Main,,0,0,0,,{overrides}{text}')

for (start, caption), (end, _) in zip(cues, cues[1:] + [(128, '')]):
    label(start*20, end*20, 640, 842, 34, caption)

for i, row in enumerate(rows):
    if i % 5 == 0:
        _, rtt, peers, chunks, freed, transfers, _, right = map(int, row[:8])
        label(i, i+5, 117, 35, 23, f'Sim RTT   {rtt} ms', '60BBFF' if rtt > 50 else 'FADDA3')
        label(i, i+5, 305, 35, 23, f'Peers   {peers}/4', '60BBFF' if peers < 4 else 'FFFFFF')
        label(i, i+5, 460, 35, 23, f'Chunks   {chunks}')
        label(i, i+5, 616, 35, 23, f'Freed   {freed}')
        label(i, i+5, 763, 35, 23, f'Handoffs   {transfers}')
        label(i, i+5, 320 if right else 640, 316, 30, 'P1 ▼', '8583FF', 3)
        if right:
            label(i, i+5, 960, 316, 30, f'P{right} ▼', 'FFCA78' if right == 2 else '66DEFF', 3)
    for j, key in enumerate(['W', 'A', 'S', 'D', 'Shift']):
        # Hold the indicator for a short tap long enough to read it.
        active = any(r[8+j] == 'true' for r in rows[max(0, i-6 if j in (1, 3) else i):i+1])
        label(i, i+1, [934, 991, 1048, 1105, 1200][j], 35, 29, key, '79F2B2' if active else '847970')
