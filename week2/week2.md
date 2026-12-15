# 2주차 실습 보고서 — 변환과 행렬

## 0. 사전 질문 — 순서를 바꿔 보고 답해 보세요

1. T를 Rz 앞으로 옮기면(`T · Rz · p`) 달의 움직임은 어떻게 달라지나요?
   - 행렬 곱은 오른쪽부터 적용됩니다. `T · Rz · p` 순서에서는 달이 원점에서 먼저 회전한 뒤 바깥 궤도 위치로 이동합니다. 반대로 `Rz · T · p` 순서에서는 먼저 궤도 거리만큼 이동한 뒤 원점을 축으로 공전 회전이 적용됩니다.

2. S(크기)를 맨 앞으로 옮기면(`S · Rz · T · p`) 무엇이 달라지나요?
   - 물체 자체의 크기뿐 아니라 이미 이동한 위치 좌표까지 함께 스케일링되어 궤도 반경도 달라집니다. 물체 고유의 크기만 조절하려면 이동(`T`) 전 단계에 크기 변환을 두어야 합니다.

3. 세 행렬을 배열하는 방법은 6가지입니다. 달의 공전을 올바르게 표현하는 순서는 몇 가지인가요?
   - 1가지입니다. `Rz · T · S · p` 순서에서 정점에 크기(`S`)를 먼저 적용하고, 궤도 거리만큼 이동(`T`)한 다음 원점을 기준으로 회전(`Rz`)해야 의도한 공전 궤적을 만들 수 있습니다.

---

## 1. Task 1 — 실제 비율로 만들기

### 대상 인공위성 및 실제 수치

`satellitemap.space`의 궤도 데이터와 제원을 참고해 Starlink 31114 (v2 mini)를 대상으로 설정했습니다.

- 지구 반지름: 약 `6371 km`
- 달 반지름: 약 `1737 km`
- 지구-달 거리: 약 `384400 km`
- 위성 궤도 반지름: `6840.85 km`
- 위성 궤도 경사각: `53.16°`
- 위성 크기: 전개 시 약 `30 m` (`0.03 km`)

### 확인하고 답하기

1. 거리 단위는 무엇으로 정했으며, 이유는 무엇인가요?
   - 킬로미터(`km`)를 사용했습니다. 지구·달 거리와 궤도 반지름을 직관적으로 다루기 편하고, 미터 단위로 입력할 때처럼 수억 단위의 큰 수를 사용하면서 생기는 `float32` 정밀도 부담을 줄일 수 있습니다.

2. 큰 수치로 인해 어떤 문제가 있었나요?
   - 축 범위를 달 궤도까지 포함하도록 `±420000 km`로 설정하면 수십 미터 규모인 인공위성(`0.03 km`)이 화면에서 매우 작아 식별하기 어렵습니다.

3. 달과 위성이 지구를 향하도록 한 변환 단계는 무엇인가요?
   - 공전 회전과 이동으로 궤도 위치를 만들고, 이동 뒤의 `Rz(180)`으로 달과 위성의 로컬 방향을 지구 쪽으로 정렬했습니다.

### 변환 입력값

**지구**
- `Rz(t * 360)`: 자전 회전
- `S(6371, 6371, 6371)`: 지구 반지름 기준 스케일

**달**
- `Rz(t * 13.2)`: 공전 각속도
- `T(384400, 0, 0)`: 지구-달 거리 이동
- `Rz(180)`: 지구를 향하도록 방향 정렬
- `S(1737, 1737, 1737)`: 달 반지름 기준 스케일

**인공위성 (Starlink 31114)**
- `Rx(53.16)`: 궤도 경사각
- `Rz(t * 100)`: 공전 회전
- `T(6840.85, 0, 0)`: 궤도 반지름 이동
- `Rz(180)`: 로컬 방향을 지구 쪽으로 정렬
- `S(0.03, 0.03, 0.03)`: 위성 크기 반영

### 공유 링크

[Task 1 설정 공유](https://cg.catholic.ac.kr/~mgchoi/CG/demos/d02-transform-lab.html?d=eyJyYW5nZSI6eyJ4IjoiNDIwMDAwIiwieSI6IjQyMDAwMCIsInoiOiI0MjAwMDAifSwib2JqZWN0cyI6W3siaWQiOiJlYXJ0aCIsIm5hbWUiOiLsp4DqtawiLCJjb2xvciI6WzAuMzUsMC42LDAuOTVdLCJzdGVwcyI6W3sidHlwZSI6IlJ6IiwiYXJncyI6WyJ0KjM2MCJdfSx7InR5cGUiOiJTIiwiYXJncyI6WyI2MzcxIiwiNjM3MSIsIjYzNzEiXX1dfSx7ImlkIjoibW9vbiIsIm5hbWUiOiLri6wiLCJjb2xvciI6WzAuNzgsMC43OCwwLjgyXSwic3RlcHMiOlt7InR5cGUiOiJSeiIsImFyZ3MiOlsidCoxMy4yIl19LHsidHlwZSI6IlQiLCJhcmdzIjpbIjM4NDQwMCIsIjAiLCIwIl19LHsidHlwZSI6IlJ6IiwiYXJncyI6WyIxODAiXX0seyJ0eXBlIjoiUyIsImFyZ3MiOlsiMTczNyIsIjE3MzciLCIxNzM3Il19XX0seyJpZCI6InNhdCIsIm5hbWUiOiLsnbjqs7XsnITshLEiLCJjb2xvciI6WzAuOTUsMC43MiwwLjM1XSwic3RlcHMiOlt7InR5cGUiOiJSeCIsImFyZ3MiOlsiNTMuMTYiXX0seyJ0eXBlIjoiUnoiLCJhcmdzIjpbInQqMTAwIl19LHsidHlwZSI6IlQiLCJhcmdzIjpbIjY4NDAuODUiLCIwIiwiMCJdfSx7InR5cGUiOiJTIiwiYXJncyI6WyIwLjAzIiwiMC4wMyIsIjAuMDMiXX1dfV19)

### 설정 JSON

```json
{
  "range": {
    "x": "420000",
    "y": "420000",
    "z": "420000"
  },
  "objects": [
    {
      "id": "earth",
      "name": "지구",
      "color": [0.35, 0.6, 0.95],
      "steps": [
        {"type": "Rz", "args": ["t*360"]},
        {"type": "S", "args": ["6371", "6371", "6371"]}
      ]
    },
    {
      "id": "moon",
      "name": "달",
      "color": [0.78, 0.78, 0.82],
      "steps": [
        {"type": "Rz", "args": ["t*13.2"]},
        {"type": "T", "args": ["384400", "0", "0"]},
        {"type": "Rz", "args": ["180"]},
        {"type": "S", "args": ["1737", "1737", "1737"]}
      ]
    },
    {
      "id": "sat",
      "name": "인공위성",
      "color": [0.95, 0.72, 0.35],
      "steps": [
        {"type": "Rx", "args": ["53.16"]},
        {"type": "Rz", "args": ["t*100"]},
        {"type": "T", "args": ["6840.85", "0", "0"]},
        {"type": "Rz", "args": ["180"]},
        {"type": "S", "args": ["0.03", "0.03", "0.03"]}
      ]
    }
  ]
}
```

- 실행 페이지: [task1.html](task1.html)
- 결과 화면 캡처:

![Task 1 결과](images/task1.png)

---

## 2. Task 2 — NDC 범위에 맞추기

### 확인하고 답하기

1. `Su` 스케일 값을 얼마로 정했고 어떻게 계산했나요?
   - `Su`를 `0.0000023`으로 설정했습니다. 원점에서 가장 먼 달 바깥쪽 끝은 지구-달 거리 `384400 km`와 달 반지름 `1737 km`를 합한 약 `386137 km`입니다. 축 범위 `1` 안에 들어가기 위한 경계 배율은 약 `1 / 386137 = 0.00000259`이므로, 화면 가장자리의 여유를 고려해 `0.0000023`을 사용했습니다.

2. 균등 스케일(`Su`)을 변환 사슬 맨 앞에 둔 이유는 무엇이며, 맨 뒤에 두면 어떻게 되나요?
   - 행렬 곱은 오른쪽부터 적용되므로 사슬 맨 앞에 `Su`를 두면 변환된 좌표 전체가 축소됩니다. 따라서 이동(`T`)이 적용된 궤도 좌표까지 함께 줄어 전체 장면을 `range = 1` 안에 맞출 수 있습니다. 맨 뒤에 두면 정점의 크기만 줄어들고 이동 좌표는 그대로 남아 달이 화면 범위를 벗어납니다.

3. 세 물체에 동일한 `Su`를 적용한 이유는 무엇인가요?
   - 천체 간 거리와 크기의 상대적 비율을 유지한 채 전체 좌표계의 스케일만 맞추기 위해서입니다.

4. 비율을 유지한 결과 화면에서 지구·달·인공위성은 어떻게 보이나요?
   - 달 궤도 전체가 `1` 범위 안에 들어오면서 지구는 중심 근처에 작게 보입니다. 실제 크기가 작은 인공위성은 화면에서 거의 식별되지 않습니다.

### 변환 입력값

지구·달·인공위성 세 물체 모두 변환 사슬 앞단에 `Su(0.0000023)`을 적용해 축 범위 `1` 환경에서 전체 좌표를 축소했습니다.

### 공유 링크

[Task 2 설정 공유](https://cg.catholic.ac.kr/~mgchoi/CG/demos/d02-transform-lab.html?d=eyJyYW5nZSI6eyJ4IjoiMSIsInkiOiIxIiwieiI6IjEifSwib2JqZWN0cyI6W3siaWQiOiJlYXJ0aCIsIm5hbWUiOiLsp4DqtawiLCJjb2xvciI6WzAuMzUsMC42LDAuOTVdLCJzdGVwcyI6W3sidHlwZSI6IlN1IiwiYXJncyI6WyIwLjAwMDAwMjMiXX0seyJ0eXBlIjoiUnoiLCJhcmdzIjpbInQqMzYwIl19LHsidHlwZSI6IlMiLCJhcmdzIjpbIjYzNzEiLCI2MzcxIiwiNjczMSJdfV19LHsiaWQiOiJtb29uIiwibmFtZSI6IuuLrCIsImNvbG9yIjpbMC43OCwwLjc4LDAuODJdLCJzdGVwcyI6W3sidHlwZSI6IlN1IiwiYXJncyI6WyIwLjAwMDAwMjMiXX0seyJ0eXBlIjoiUnoiLCJhcmdzIjpbInQqMTMuMiJdfSx7InR5cGUiOiJUIiwiYXJncyI6WyIzODQ0MDAiLCIwIiwiMCJdfSx7InR5cGUiOiJSeiIsImFyZ3MiOlsiMTgwIl19LHsidHlwZSI6IlMiLCJhcmdzIjpbIjE3MzciLCIxNzM3IiwiMTczNyJdfV19LHsiaWQiOiJzYXQiLCJuYW1lIjoi7J246rO17JyE7ISxIiwiY29sb3IiOlswLjk1LDAuNzIsMC4zNV0sInN0ZXBzIjpbeyJ0eXBlIjoiU3UiLCJhcmdzIjpbIjAuMDAwMDAyMyJdfSx7InR5cGUiOiJSeCIsImFyZ3MiOlsiNTMuMTYiXX0seyJ0eXBlIjoiUnoiLCJhcmdzIjpbInQqMTAwIl19LHsidHlwZSI6IlQiLCJhcmdzIjpbIjY4NDAuODUiLCIwIiwiMCJdfSx7InR5cGUiOiJTIiwiYXJncyI6WyIwLjAzIiwiMC4wMyIsIjAuMDMiXX1dfV19)

### 설정 JSON

```json
{
  "range": {
    "x": "1",
    "y": "1",
    "z": "1"
  },
  "objects": [
    {
      "id": "earth",
      "name": "지구",
      "color": [0.35, 0.6, 0.95],
      "steps": [
        {"type": "Su", "args": ["0.0000023"]},
        {"type": "Rz", "args": ["t*360"]},
        {"type": "S", "args": ["6371", "6371", "6371"]}
      ]
    },
    {
      "id": "moon",
      "name": "달",
      "color": [0.78, 0.78, 0.82],
      "steps": [
        {"type": "Su", "args": ["0.0000023"]},
        {"type": "Rz", "args": ["t*13.2"]},
        {"type": "T", "args": ["384400", "0", "0"]},
        {"type": "Rz", "args": ["180"]},
        {"type": "S", "args": ["1737", "1737", "1737"]}
      ]
    },
    {
      "id": "sat",
      "name": "인공위성",
      "color": [0.95, 0.72, 0.35],
      "steps": [
        {"type": "Su", "args": ["0.0000023"]},
        {"type": "Rx", "args": ["53.16"]},
        {"type": "Rz", "args": ["t*100"]},
        {"type": "T", "args": ["6840.85", "0", "0"]},
        {"type": "S", "args": ["0.03", "0.03", "0.03"]}
      ]
    }
  ]
}
```

- 실행 페이지: [task2.html](task2.html)
- 결과 화면 캡처:

![Task 2 결과](images/task2.png)

---

## 3. Task 3 — 보는 사람을 위한 표현

### 실제 비율의 정보 전달 적합성

실제 물리 비율은 수치 검증에는 적합하지만, 화면에서 각 천체의 움직임과 상대 배치를 직관적으로 전달하기에는 한계가 있습니다. 위성의 크기와 고도가 달 궤도 스케일에 비해 지나치게 작아 시각적으로 확인하기 어렵습니다.

### 시각적 스케일링 설계

`range = 1` 환경에서 지구·달·인공위성의 공전과 자전, 궤도 기울기가 모두 보이도록 크기를 과장하고 궤도 거리를 압축했습니다.

### 장점과 한계

- 장점: 지구의 자전, 달의 공전, 인공위성의 경사 궤도 공전과 자전을 한 화면에서 구분해 관찰할 수 있습니다.
- 잃는 것: 실제 천문 거리와 크기의 정확한 비율, 예를 들어 달 거리와 지구 반지름의 실제 비례 관계는 반영되지 않습니다.

### 변환 입력값

**지구**
- `Rz(t * 360)`: 자전 회전
- `S(0.3, 0.3, 0.3)`: 중심 행성 크기

**달**
- `Rz(t * 13.2)`: 공전 회전
- `T(0.85, 0, 0)`: 공전 궤도 반지름
- `Rz(180)`: 방향 정렬
- `S(0.15, 0.15, 0.15)`: 달 크기

**인공위성 (Starlink 31114)**
- `Rx(53.16)`: 궤도 경사각
- `Rz(t * 100)`: 공전 회전
- `T(0.5, 0, 0)`: 공전 궤도 반지름
- `Ry(t * 180)`: 자체 자전
- `S(0.08, 0.08, 0.08)`: 위성 크기

### 공유 링크

[Task 3 설정 공유](https://cg.catholic.ac.kr/~mgchoi/CG/demos/d02-transform-lab.html?d=eyJyYW5nZSI6eyJ4IjoiMSIsInkiOiIxIiwieiI6IjEifSwib2JqZWN0cyI6W3siaWQiOiJlYXJ0aCIsIm5hbWUiOiLsp4DqtawiLCJjb2xvciI6WzAuMzUsMC42LDAuOTVdLCJzdGVwcyI6W3sidHlwZSI6IlJ6IiwiYXJncyI6WyJ0ICogMzYwIl19LHsidHlwZSI6IlMiLCJhcmdzIjpbIjAuMyIsIjAuMyIsIjAuMyJdfV19LHsiaWQiOiJtb29uIiwibmFtZSI6IuuLrCIsImNvbG9yIjpbMC43OCwwLjc4LDAuODJdLCJzdGVwcyI6W3sidHlwZSI6IlJ6IiwiYXJncyI6WyJ0ICogMTMuMiJdfSx7InR5cGUiOiJUIiwiYXJncyI6WyIwLjg1IiwiMCIsIjAiXX0seyJ0eXBlIjoiUnoiLCJhcmdzIjpbIjE4MCJdfSx7InR5cGUiOiJTIiwiYXJncyI6WyIwLjE1IiwiMC4xNSIsIjAuMTUiXX1dfSx7ImlkIjoic2F0IiwibmFtZSI6IuyduOqzteychOyEsSIsImNvbG9yIjpbMC45NSwwLjcyLDAuMzVdLCJzdGVwcyI6W3sidHlwZSI6IlJ4IiwiYXJncyI6WyI1My4xNiJdfSx7InR5cGUiOiJSeiIsImFyZ3MiOlsidCAqIDEwMCJdfSx7InR5cGUiOiJUIiwiYXJncyI6WyIwLjUiLCIwIiwiMCJdfSx7InR5cGUiOiJSeSIsImFyZ3MiOlsidCAqIDE4MCJdfSx7InR5cGUiOiJTIiwiYXJncyI6WyIwLjA4IiwiMC4wOCIsIjAuMDgiXX1dfV19)

### 설정 JSON

```json
{
  "range": {
    "x": "1",
    "y": "1",
    "z": "1"
  },
  "objects": [
    {
      "id": "earth",
      "name": "지구",
      "color": [0.35, 0.6, 0.95],
      "steps": [
        {"type": "Rz", "args": ["t * 360"]},
        {"type": "S", "args": ["0.3", "0.3", "0.3"]}
      ]
    },
    {
      "id": "moon",
      "name": "달",
      "color": [0.78, 0.78, 0.82],
      "steps": [
        {"type": "Rz", "args": ["t * 13.2"]},
        {"type": "T", "args": ["0.85", "0", "0"]},
        {"type": "Rz", "args": ["180"]},
        {"type": "S", "args": ["0.15", "0.15", "0.15"]}
      ]
    },
    {
      "id": "sat",
      "name": "인공위성",
      "color": [0.95, 0.72, 0.35],
      "steps": [
        {"type": "Rx", "args": ["53.16"]},
        {"type": "Rz", "args": ["t * 100"]},
        {"type": "T", "args": ["0.5", "0", "0"]},
        {"type": "Ry", "args": ["t * 180"]},
        {"type": "S", "args": ["0.08", "0.08", "0.08"]}
      ]
    }
  ]
}
```

- 실행 페이지: [task3.html](task3.html)
- 결과 화면 캡처:

![Task 3 결과](images/task3.png)


