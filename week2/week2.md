# 2주차 과제: 변환과 행렬 (지구, 달, 인공위성의 변환 설계)

## 사전 질문: 순서를 바꿔 보고 답해 보세요

1. T를 Rz 앞으로 옮기면(T · Rz · p) 달의 움직임이 어떻게 달라지나요?
- 행렬 곱은 오른쪽부터 적용되므로(M · p), `T · Rz · p` 순서로 두면 달이 원점에서 먼저 회전한 뒤 바깥 궤도 위치로 이동하게 됩니다. 반대로 `Rz · T · p` 순서여야 먼저 궤도 거리만큼 이동한 뒤 원점을 축으로 공전 회전이 적용됩니다.

2. S(크기)를 맨 앞으로 옮기면(S · Rz · T · p) 무엇이 달라지나요? 달라지지 않는다면 그 이유는?
- 물체 자체의 크기만 바뀌는 것이 아니라 이미 이동해 있는 위치 좌표까지 함께 스케일링되면서 궤도 반경 전체가 달라집니다. 물체 고유의 크기만 조절하려면 이동(T) 전 단계에 크기 변환을 두어야 합니다.

3. 세 행렬을 배열하는 방법은 6가지입니다. 그중 달의 공전을 올바르게 표현하는 것은 몇 가지인가요?
- 1가지입니다. 궤도 거리 이동(`T`) 뒤에 원점 기준 공전 회전(`Rz`)이 오고, 그보다 앞(정점 쪽)에서 크기(`S`)를 조절하는 순서(`Rz · T · S · p`)여야 궤도 반경과 공전 궤적이 의도대로 유지됩니다.

---

## Task 1 — 실제 비율로 만들기

### 1. 대상 인공위성 및 실제 수치 조사
`satellitemap.space`에서 궤도 데이터와 제원을 참고해 대상 위성을 설정했습니다.

- 선정한 위성: Starlink 31114 (v2 mini)
- 출처: satellitemap.space
- 조사한 물리 수치:
  - 지구 반지름: 약 6,371 km
  - 달 반지름: 약 1,737 km
  - 지구-달 거리: 약 384,400 km
  - 위성 궤도 반지름: 6,840.85 km
  - 위성 궤도 경사각: 53.16도
  - 위성 크기: 전개 시 약 30 m (0.03 km)

### 2. Task 1 질문에 대한 답

1. 거리의 단위를 무엇으로 정했는가? 왜 그렇게 정했는가?
- 단위를 킬로미터(km)로 정했습니다. 지구·달 거리와 궤도 반지름을 직관적으로 다루기 편하고, `float32` 연산에서 지나치게 큰 자릿수(`m` 단위 기준 수억 단위)로 인한 정밀도 부담을 줄이기 위해서입니다.

2. 숫자가 커서 생긴 문제가 있었는가? 있었다면 무엇인가?
- 축 범위를 달 궤도까지 포함하도록 `±420,000`으로 잡으면 수십 미터 규모인 인공위성(`0.03` km)은 화면에서 극도로 작아져 식별하기 어렵습니다.

3. 달·위성이 지구를 향하게 만든 것은 어느 변환 단계 덕분인가?
- 이동(`T`) 이후 원점 기준 회전(`Rz`)이 적용되는 행렬 곱셈 구조 덕분에 공전 궤도를 따라 회전하면서 중심 방향 기준이 함께 돌아갑니다.

### 3. 변환 입력값 전체와 설명

지구
- 회전 `Rz` (`t*360`): 자전 회전
- 크기 `S` (`6371, 6371, 6371`): 지구 반지름 기준 스케일

달
- 회전 `Rz` (`t*13.2`): 공전 각속도 설정
- 이동 `T` (`384400, 0, 0`): 지구-달 거리 이동
- 회전 `Rz` (`180`): 초기 방향 정렬
- 크기 `S` (`1737, 1737, 1737`): 달 반지름 기준 스케일

인공위성 (Starlink 31114)
- 회전 `Rx` (`53.16`): 궤도 경사각 적용
- 회전 `Rz` (`t*100`): 공전 속도 시각화
- 이동 `T` (`6840.85, 0, 0`): 궤도 반지름 이동
- 크기 `S` (`0.03, 0.03, 0.03`): 위성 크기(`0.03` km) 반영

### 4. 공유 링크 복사
https://cg.catholic.ac.kr/~mgchoi/CG/demos/d02-transform-lab.html?d=eyJyYW5nZSI6eyJ4IjoiNDIwMDAwIiwieSI6IjQyMDAwMCIsInoiOiI0MjAwMDAifSwib2JqZWN0cyI6W3siaWQiOiJlYXJ0aCIsIm5hbWUiOiLsp4DqtawiLCJjb2xvciI6WzAuMzUsMC42LDAuOTVdLCJzdGVwcyI6W3sidHlwZSI6IlJ6IiwiYXJncyI6WyJ0KjM2MCJdfSx7InR5cGUiOiJTIiwiYXJncyI6WyI2MzcxIiwiNjM3MSIsIjYzNzEiXX1dfSx7ImlkIjoibW9vbiIsIm5hbWUiOiLri6wiLCJjb2xvciI6WzAuNzgsMC43OCwwLjgyXSwic3RlcHMiOlt7InR5cGUiOiJSeiIsImFyZ3MiOlsidCoxMy4yIl19LHsidHlwZSI6IlQiLCJhcmdzIjpbIjM4NDQwMCIsIjAiLCIwIl19LHsidHlwZSI6IlJ6IiwiYXJncyI6WyIxODAiXX0seyJ0eXBlIjoiUyIsImFyZ3MiOlsiMTczNyIsIjE3MzciLCIxNzM3Il19XX0seyJpZCI6InNhdCIsIm5hbWUiOiLsnbjqs7XsnITshLEiLCJjb2xvciI6WzAuOTUsMC43MiwwLjM1XSwic3RlcHMiOlt7InR5cGUiOiJSeCIsImFyZ3MiOlsiNTMuMTYiXX0seyJ0eXBlIjoiUnoiLCJhcmdzIjpbInQqMTAwIl19LHsidHlwZSI6IlQiLCJhcmdzIjpbIjY4NDAuODUiLCIwIiwiMCJdfSx7InR5cGUiOiJTIiwiYXJncyI6WyIwLjAzIiwiMC4wMyIsIjAuMDMiXX1dfV19

### 5. 설정 JSON 복사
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

실행페이지: task1.html 

**6. 결과 화면 캡처**

**Task 2 — NDC 범위에 맞추기**

**1. 확인하고 답하기**

1. Su 스케일 값을 얼마로 정했고 어떻게 계산했는가?

- Su를 0.0000023으로 설정했습니다. 최대 궤도 반경(약 384,400 km 이상)이 축 범위 1 안에 여유 있게 들어오도록 1 / 386,137 부근(0.00000259 이하)에서 값을 잡았습니다.

1. 균등 스케일(Su)을 변환 사슬 앞쪽에 둔 이유는 무엇인가?

- 이동(T)이 적용된 좌표까지 함께 축소해 전체 장면을 range = 1 좌표계 안으로 맞추기 위해서입니다.

1. 세 물체에 동일한 Su를 적용한 이유는 무엇인가?

- 천체 간 거리와 크기의 상대적 비율을 동일하게 유지한 채 좌표계 스케일만 맞추기 위해서입니다.

1. 비율을 유지한 결과 화면에서 어떻게 보이는가?

- 달 궤도 전체가 1 범위 안에 들어오면서 지구는 중심 근처에 작게 보이고, 크기가 작은 인공위성은 화면에서 거의 드러나지 않습니다.

**2. 변환 입력값 설명**

- 지구, 달, 인공위성 세 물체 모두 앞단에 Su (0.0000023)를 적용해 축 범위 1 환경에서 전체 좌표 크기를 축소했습니다.

**3. 공유 링크 복사**

https://cg.catholic.ac.kr/~mgchoi/CG/demos/d02-transform-lab.html?d=eyJyYW5nZSI6eyJ4IjoiMSIsInkiOiIxIiwieiI6IjEifSwib2JqZWN0cyI6W3siaWQiOiJlYXJ0aCIsIm5hbWUiOiLsp4DqtawiLCJjb2xvciI6WzAuMzUsMC42LDAuOTVdLCJzdGVwcyI6W3sidHlwZSI6IlN1IiwiYXJncyI6WyIwLjAwMDAwMjMiXX0seyJ0eXBlIjoiUnoiLCJhcmdzIjpbInQqMzYwIl19LHsidHlwZSI6IlMiLCJhcmdzIjpbIjY3MzEiLCI2NzMxIiwiNjczMSJdfV19LHsiaWQiOiJtb29uIiwibmFtZSI6IuuLrCIsImNvbG9yIjpbMC43OCwwLjc4LDAuODJdLCJzdGVwcyI6W3sidHlwZSI6IlN1IiwiYXJncyI6WyIwLjAwMDAwMjMiXX0seyJ0eXBlIjoiUnoiLCJhcmdzIjpbInQqMTMuMiJdfSx7InR5cGUiOiJUIiwiYXJncyI6WyIzODQ0MDAiLCIwIiwiMCJdfSx7InR5cGUiOiJSeiIsImFyZ3MiOlsiMTgwIl19LHsidHlwZSI6IlMiLCJhcmdzIjpbIjE3MzciLCIxNzM3IiwiMTczNyJdfV19LHsiaWQiOiJzYXQiLCJuYW1lIjoi7J246rO17JyE7ISxIiwiY29sb3IiOlswLjk1LDAuNzIsMC4zNV0sInN0ZXBzIjpbeyJ0eXBlIjoiU3UiLCJhcmdzIjpbIjAuMDAwMDAyMyJdfSx7InR5cGUiOiJSeCIsImFyZ3MiOlsiNTMuMTYiXX0seyJ0eXBlIjoiUnoiLCJhcmdzIjpbInQqMTAwIl19LHsidHlwZSI6IlQiLCJhcmdzIjpbIjY4NDAuODUiLCIwIiwiMCJdfSx7InR5cGUiOiJTIiwiYXJncyI6WyIwLjAzIiwiMC4wMyIsIjAuMDMiXX1dfV19

**4. 설정 JSON 복사**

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
      "color": [
        0.35,
        0.6,
        0.95
      ],
      "steps": [
        {
          "type": "Su",
          "args": [
            "0.0000023"
          ]
        },
        {
          "type": "Rz",
          "args": [
            "t*360"
          ]
        },
        {
          "type": "S",
          "args": [
            "6731",
            "6731",
            "6731"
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
          "type": "Su",
          "args": [
            "0.0000023"
          ]
        },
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
          "type": "Su",
          "args": [
            "0.0000023"
          ]
        },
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

실행 페이지 및 코드: [task2.html](task2.html)

**Task 3 — 보는 사람을 위한 표현**

**1. 실제 비율이 정보를 전달하기에 적합한지 판단과 이유**

- 실제 물리 비율은 수치 검증에는 적합하지만, 화면에서 각 천체의 움직임과 상대 배치를 직관적으로 전달하기에는 한계가 있습니다. 위성 크기와 고도가 달 궤도 스케일에 비해 지나치게 작아 시각적 확인이 어렵기 때문입니다.

**2. 더 나은 표현 방법 제안 및 설계**

- range = 1 환경에서 지구·달·인공위성의 공전과 자전, 궤도 기울기가 모두 보이도록 크기를 조절하고 궤도 거리를 압축했습니다.

**3. 제안한 방법의 장점과 잃는 것**

- 장점: 지구의 자전, 달의 공전, 인공위성의 경사 궤도 공전과 자전 움직임을 한 화면에서 구분해 관찰할 수 있습니다.
- 잃는 것: 실제 천문 거리와 크기의 정확한 비율(예: 달 거리와 지구 반지름의 실제 비례)은 그대로 반영되지 않습니다.

**4. 변환 입력값 전체와 설명**

지구

- 회전 Rz (t * 360): 자전 회전
- 크기 S (0.3, 0.3, 0.3): 중심 행성 크기 설정

달

- 회전 Rz (t * 13.2): 공전 회전
- 이동 T (0.85, 0, 0): 공전 궤도 반지름 설정
- 회전 Rz (180): 방향 정렬
- 크기 S (0.15, 0.15, 0.15): 달 크기 설정

인공위성 (Starlink 31114)

- 회전 Rx (53.16): 궤도 경사각 설정
- 회전 Rz (t * 100): 공전 회전
- 이동 T (0.5, 0, 0): 공전 궤도 반지름 설정
- 회전 Ry (t * 180): 자체 자전 회전
- 크기 S (0.08, 0.08, 0.08): 위성 크기 설정

**5. 공유 링크 복사**

https://cg.catholic.ac.kr/~mgchoi/CG/demos/d02-transform-lab.html?d=eyJyYW5nZSI6eyJ4IjoiMSIsInkiOiIxIiwieiI6IjEifSwib2JqZWN0cyI6W3siaWQiOiJlYXJ0aCIsIm5hbWUiOiLsp4DqtawiLCJjb2xvciI6WzAuMzUsMC42LDAuOTVdLCJzdGVwcyI6W3sidHlwZSI6IlJ6IiwiYXJncyI6WyJ0ICogMzYwIl19LHsidHlwZSI6IlMiLCJhcmdzIjpbIjAuMyIsIjAuMyIsIjAuMyJdfV19LHsiaWQiOiJtb29uIiwibmFtZSI6IuuLrCIsImNvbG9yIjpbMC43OCwwLjc4LDAuODJdLCJzdGVwcyI6W3sidHlwZSI6IlJ6IiwiYXJncyI6WyJ0ICogMTMuMiJdfSx7InR5cGUiOiJUIiwiYXJncyI6WyIwLjg1IiwiMCIsIjAiXX0seyJ0eXBlIjoiUnoiLCJhcmdzIjpbIjE4MCJdfSx7InR5cGUiOiJTIiwiYXJncyI6WyIwLjE1IiwiMC4xNSIsIjAuMTUiXX1dfSx7ImlkIjoic2F0IiwibmFtZSI6IuyduOqzteychOyEsSIsImNvbG9yIjpbMC45NSwwLjcyLDAuMzVdLCJzdGVwcyI6W3sidHlwZSI6IlJ4IiwiYXJncyI6WyI1My4xNiJdfSx7InR5cGUiOiJSeiIsImFyZ3MiOlsidCAqIDEwMCJdfSx7InR5cGUiOiJUIiwiYXJncyI6WyIwLjUiLCIwIiwiMCJdfSx7InR5cGUiOiJSeSIsImFyZ3MiOlsidCAqIDE4MCJdfSx7InR5cGUiOiJTIiwiYXJncyI6WyIwLjA4IiwiMC4wOCIsIjAuMDgiXX1dfV19

**6. 설정 JSON 복사**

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
```

- 실행 페이지 및 코드: [task3.html](task3.html)


