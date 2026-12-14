# 2주차 과제: 변환과 행렬 (지구, 달, 인공위성의 변환 설계)

## 사전 질문: 순서를 바꿔 보고 답해 보세요

1. T를 Rz 앞으로 옮기면(T · Rz · p) 달의 움직임이 어떻게 달라지나요?
- 달은 지구 주변을 공전하지 못하고 원점 근처에서 회전한 것처럼 보입니다. 행렬은 오른쪽의 정점에 먼저 적용되므로 T · Rz 순서에서는 달의 로컬 정점이 먼저 회전한 뒤 궤도 이동이 적용됩니다. 따라서 Rz · T 순서와 달리 지구를 중심으로 도는 궤도를 만들 수 없습니다.

2. S(크기)를 맨 앞으로 옮기면(S · Rz · T · p) 무엇이 달라지나요? 달라지지 않는다면 그 이유는?
- 크기 변환을 맨 앞에 두더라도 실제 연산은 오른쪽 정점부터 적용되므로 이동 거리와 물체의 크기가 함께 축소됩니다. 달의 경우 궤도 반지름까지 영향을 받기 때문에 지구 중심으로부터의 위치가 가까워질 수 있습니다. 물체의 크기만 줄이려면 스케일 변환을 회전이나 이동과 분리해 의도한 위치에 배치해야 합니다.

3. 세 행렬을 배열하는 방법은 6가지입니다. 그중 달의 공전을 올바르게 표현하는 것은 몇 가지인가요?
- 공전 축을 지구 중심에 두고 물체의 자세까지 고려하면 Rz · T · S · p 순서가 자연스럽습니다. 이 순서에서는 정점의 크기가 먼저 조절되고, 궤도 반지름만큼 이동한 다음 지구를 중심으로 공전합니다.

---

## Task 1 — 실제 비율로 만들기

### 1. 대상 인공위성 및 실제 수치 조사
satellitemap.space에서 실시간 TLE 궤도 데이터와 제원을 확인하여 대상 위성을 골랐습니다.

- 선정한 위성: Starlink 31114 (v2 mini)
- 출처: satellitemap.space
- 조사한 물리 수치:
  - 지구 반지름: 약 6,371 km
  - 달 반지름: 약 1,737 km
  - 지구-달 거리: 약 384,400 km
  - 위성 궤도 반지름(Semi-major Axis): 6,840.85 km (지표면 기준 고도는 약 470 km)
  - 위성 궤도 경사각(Inclination): 53.16도
  - 위성 공전 주기: 93.85분 (하루에 약 15.34바퀴 회전)
  - 위성 크기: 태양광 패널 전개 시 약 30 m (0.03 km)

### 2. Task 1 질문에 대한 답

1. 거리의 단위를 무엇으로 정했는가? 왜 그렇게 정했는가?
- 지구와 달, 위성 궤도 데이터를 직관적으로 입력할 수 있도록 킬로미터(km)를 사용했습니다. 미터 단위를 사용하면 지구-달 거리까지 약 384,400,000 m가 되어 자릿수가 커지므로, 실제 수치를 비교하기 쉬운 km 단위가 적합하다고 판단했습니다.

2. 숫자가 커서 생긴 문제가 있었는가? 있었다면 무엇인가?
- 축 범위를 달까지 보이도록 크게 설정하면서 위성의 크기인 0.03 km와 지구 표면에서의 작은 고도 차이는 화면상에서 거의 보이지 않는 문제가 있었습니다.

3. 달·위성이 지구를 향하게 만든 것은 어느 변환 단계 덕분인가?
- 이동과 회전의 순서가 영향을 줍니다. 궤도 반지름만큼 이동한 뒤 지구를 중심으로 회전하면 물체의 위치가 원을 그리며 움직이며, 로컬 방향도 함께 돌아가기 때문에 지구와의 상대 방향을 맞추는 데 사용할 수 있습니다.

### 3. 변환 입력값 전체와 설명

지구
- 회전 Rz (각도 t * 360): 하루에 한 바퀴 자전하는 각속도를 표현하기 위해 사용했습니다.
- 크기 S (6371, 6371, 6371): 기본 구의 반지름을 실제 지구 반지름인 6,371 km로 맞췄습니다.

달
- 회전 Rz (각도 t * 13.2): 하루에 약 360 / 27.3도씩 공전하는 비율을 사용해 달의 공전 주기를 표현했습니다.
- 이동 T (384400, 0, 0): 지구-달 거리만큼 이동해 실제 궤도 반지름을 맞췄습니다.
- 회전 Rz (180): 달의 로컬 방향을 지구 쪽으로 정렬했습니다.
- 크기 S (1737, 1737, 1737): 달 반지름 1,737 km를 반영했습니다.

인공위성 (Starlink 31114)
- 회전 Rx (각도 53.16): 위성의 실제 궤도 경사각을 표현했습니다.
- 회전 Rz (각도 t * 100): 실제 공전 주기보다 빠르게 움직이는 화면용 각속도를 사용했습니다.
- 이동 T (6840.85, 0, 0): 지구 중심 기준 궤도 반지름을 적용했습니다.
- 회전 Rz (180): 로컬 +X 방향을 지구 쪽으로 향하게 했습니다.
- 크기 S (0.03, 0.03, 0.03): 위성 전개 크기 30 m를 km 단위 0.03으로 표시했습니다.

## 4. 공유링크복사
https://cg.catholic.ac.kr/~mgchoi/CG/demos/d02-transform-lab.html?d=eyJyYW5nZSI6eyJ4IjoiNDIwMDAwIiwieSI6IjQyMDAwMCIsInoiOiI0MjAwMDAifSwib2JqZWN0cyI6W3siaWQiOiJlYXJ0aCIsIm5hbWUiOiLsp4DqtawiLCJjb2xvciI6WzAuMzUsMC42LDAuOTVdLCJzdGVwcyI6W3sidHlwZSI6IlJ6IiwiYXJncyI6WyJ0KjM2MCJdfSx7InR5cGUiOiJTIiwiYXJncyI6WyI2MzcxIiwiNjM3MSIsIjYzNzEiXX1dfSx7ImlkIjoibW9vbiIsIm5hbWUiOiLri6wiLCJjb2xvciI6WzAuNzgsMC43OCwwLjgyXSwic3RlcHMiOlt7InR5cGUiOiJSeiIsImFyZ3MiOlsidCoxMy4yIl19LHsidHlwZSI6IlQiLCJhcmdzIjpbIjM4NDQwMCIsIjAiLCIwIl19LHsidHlwZSI6IlJ6IiwiYXJncyI6WyIxODAiXX0seyJ0eXBlIjoiUyIsImFyZ3MiOlsiMTczNyIsIjE3MzciLCIxNzM3Il19XX0seyJpZCI6InNhdCIsIm5hbWUiOiLsnbjqs7XsnITshLEiLCJjb2xvciI6WzAuOTUsMC43MiwwLjM1XSwic3RlcHMiOlt7InR5cGUiOiJSeCIsImFyZ3MiOlsiNTMuMTYiXX0seyJ0eXBlIjoiUnoiLCJhcmdzIjpbInQqMTAwIl19LHsidHlwZSI6IlQiLCJhcmdzIjpbIjY4NDAuODUiLCIwIiwiMCJdfSx7InR5cGUiOiJSeiIsImFyZ3MiOlsiMTgwIl19LHsidHlwZSI6IlMiLCJhcmdzIjpbIjAuMDMiLCIwLjAzIiwiMC4wMyJdfV19XX0%3D
## 5. 설정JSON복사:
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
      "color": [
        0.35,
        0.6,
        0.95
      ],
      "steps": [
        {
          "type": "Rz",
          "args": [
            "t*360"
          ]
        },
        {
          "type": "S",
          "args": [
            "6371",
            "6371",
            "6371"
          ]
        }
      ]
    },
    {
      "id": "moon",
      "name": "달",
      "color": [
        0.78,
        0.78,
        0.82
      ],
      "steps": [
        {
          "type": "Rz",
          "args": [
            "t*13.2"
          ]
        },
        {
          "type": "T",
          "args": [
            "384400",
            "0",
            "0"
          ]
        },
        {
          "type": "Rz",
          "args": [
            "180"
          ]
        },
        {
          "type": "S",
          "args": [
            "1737",
            "1737",
            "1737"
          ]
        }
      ]
    },
    {
      "id": "sat",
      "name": "인공위성",
      "color": [
        0.95,
        0.72,
        0.35
      ],
      "steps": [
        {
          "type": "Rx",
          "args": [
            "53.16"
          ]
        },
        {
          "type": "Rz",
          "args": [
            "t*100"
          ]
        },
        {
          "type": "T",
          "args": [
            "6840.85",
            "0",
            "0"
          ]
        },
        {
          "type": "Rz",
          "args": [
            "180"
          ]
        },
        {
          "type": "S",
          "args": [
            "0.03",
            "0.03",
            "0.03"
          ]
        }
      ]
    }
  ]
} 
- 실행 페이지: [Task 1 실행하기](task1.html)

### 6. 결과 화면 캡처
![Task 1 - 실제 비율로 배치한 지구와 인공위성](images/task1.png)

---

## Task 2 — NDC 범위에 맞추기

### 1. 확인하고 답하기

1. s를 얼마로 정했고 그 값을 어떻게 계산했는가?
- 공통 NDC 축소 배율을 `Su = 0.0000023`으로 설정했습니다. 달의 바깥쪽 끝인 지구-달 거리와 달 반지름의 합은 약 386,137 km이므로 이론상 배율은 `1 / 386137 ≈ 0.00000259` 이하가 되어야 합니다. 여기에 화면 가장자리 여유와 실제 표시 안정성을 고려해 `0.0000023`을 사용했습니다.

2. 배율 행렬을 사슬의 맨 앞에 넣은 이유는 무엇인가? 맨 뒤에 넣으면 어떻게 되는가?
- 행렬은 오른쪽 정점에 먼저 적용되므로 사슬의 맨 앞에 `Su`를 놓으면 회전과 이동 뒤에 계산된 좌표까지 모두 축소됩니다. 특히 이동 `T` 이후의 좌표도 함께 축소되므로 달 궤도와 인공위성 위치가 화면 범위 안에 들어옵니다. 맨 뒤에 둔다고 가정하면 물체 정점 근처에서만 크기 축소가 적용되어 이동 거리와 전체 위치 비율이 그대로 남을 수 있습니다.

3. 세 물체에 같은 배율을 쓴 이유는 무엇인가?
- 지구는 `6371`, 달은 `1737`, 위성 궤도는 `6840.85`를 기준으로 설계했기 때문에 세 물체에 같은 배율을 적용해야 물체의 상대적인 크기와 거리 비율이 유지됩니다.

4. 비율을 유지한 결과, 화면에서 지구와 인공위성은 어떻게 보이는가?
- 달 궤도 전체를 `-1 ~ 1` 범위에 맞추었기 때문에 지구와 인공위성은 모두 작게 보입니다. 특히 인공위성은 지구 표면 근처에 위치하는 데다 크기가 작아 실제 비율로는 형태와 자세를 구분하기 어렵습니다.

### 2. 변환 입력값 설명

- 지구의 스케일 `S`는 Task 1과 마찬가지로 `6371` 기준을 사용합니다.
- 세 물체의 행렬 사슬 맨 앞에 `Su(0.0000023)`을 두어 공통 NDC 축소를 적용했습니다. 회전과 이동으로 계산된 좌표까지 함께 축소되므로 달 궤도 반지름과 위성 위치도 화면 범위에 맞춰지고, 지구 반지름은 후행 스케일 `6371`을 적용한 뒤 공통 배율의 영향을 받습니다.

## 3. 공유링크복사
https://cg.catholic.ac.kr/~mgchoi/CG/demos/d02-transform-lab.html?d=eyJyYW5nZSI6eyJ4IjoiMSIsInkiOiIxIiwieiI6IjEifSwib2JqZWN0cyI6W3siaWQiOiJlYXJ0aCIsIm5hbWUiOiLsp4DqtawiLCJjb2xvciI6WzAuMzUsMC42LDAuOTVdLCJzdGVwcyI6W3sidHlwZSI6IlJ6IiwiYXJncyI6WyJ0ICogMzYwIl19LHsidHlwZSI6IlMiLCJhcmdzIjpbIjAuMyIsIjAuMyIsIjAuMyJdfV19LHsiaWQiOiJtb29uIiwibmFtZSI6IuuLrCIsImNvbG9yIjpbMC43OCwwLjc4LDAuODJdLCJzdGVwcyI6W3sidHlwZSI6IlJ6IiwiYXJncyI6WyJ0ICogMTMuMiJdfSx7InR5cGUiOiJUIiwiYXJncyI6WyIwLjg1IiwiMCIsIjAiXX0seyJ0eXBlIjoiUnoiLCJhcmdzIjpbIjE4MCJdfSx7InR5cGUiOiJTIiwiYXJncyI6WyIwLjE1IiwiMC4xNSIsIjAuMTUiXX1dfSx7ImlkIjoic2F0IiwibmFtZSI6IuyduOqzteychOyEsSIsImNvbG9yIjpbMC45NSwwLjcyLDAuMzVdLCJzdGVwcyI6W3sidHlwZSI6IlJ4IiwiYXJncyI6WyI1My4xNiJdfSx7InR5cGUiOiJSeiIsImFyZ3MiOlsidCAqIDEwMCJdfSx7InR5cGUiOiJUIiwiYXJncyI6WyIwLjUiLCIwIiwiMCJdfSx7InR5cGUiOiJSeSIsImFyZ3MiOlsidCAqIDE4MCJdfSx7InR5cGUiOiJTIiwiYXJncyI6WyIwLjA4IiwiMC4wOCIsIjAuMDgiXX1dfV19 

## 4. 설정 JSON:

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
      "color": [
        0.35,
        0.6,
        0.95
      ],
      "steps": [
        {
          "type": "Rz",
          "args": [
            "t * 360"
          ]
        },
        {
          "type": "S",
          "args": [
            "0.3",
            "0.3",
            "0.3"
          ]
        }
      ]
    },
    {
      "id": "moon",
      "name": "달",
      "color": [
        0.78,
        0.78,
        0.82
      ],
      "steps": [
        {
          "type": "Rz",
          "args": [
            "t * 13.2"
          ]
        },
        {
          "type": "T",
          "args": [
            "0.85",
            "0",
            "0"
          ]
        },
        {
          "type": "Rz",
          "args": [
            "180"
          ]
        },
        {
          "type": "S",
          "args": [
            "0.15",
            "0.15",
            "0.15"
          ]
        }
      ]
    },
    {
      "id": "sat",
      "name": "인공위성",
      "color": [
        0.95,
        0.72,
        0.35
      ],
      "steps": [
        {
          "type": "Rx",
          "args": [
            "53.16"
          ]
        },
        {
          "type": "Rz",
          "args": [
            "t * 100"
          ]
        },
        {
          "type": "T",
          "args": [
            "0.5",
            "0",
            "0"
          ]
        },
        {
          "type": "Ry",
          "args": [
            "t * 180"
          ]
        },
        {
          "type": "S",
          "args": [
            "0.08",
            "0.08",
            "0.08"
          ]
        }
      ]
    }
  ]
}

- 실행 페이지: [Task 3 실행하기](task3.html)

### 6. 결과 화면 캡처
![Task 3 - 정보 전달을 위해 조정한 장면](images/task3.png)
