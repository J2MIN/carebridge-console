# CareBridge | Triage Console

A decision-support prototype that turns 1,240 synthetic chronic-care records into a short, explainable daily worklist, and leaves every decision to a health worker.

지역 보건소에서 **오늘 누구를 먼저 살펴봐야 하는지** 근거와 함께 보여주는 웹 프로토타입입니다. 만성질환 환자 기록에서 위험 신호를 찾아 우선순위를 정하고, 조치는 보건 인력이 직접 선택합니다.

**담당: 개발.** 7명이 함께한 베트남·한국 팀 프로젝트에서 이 웹 프로토타입의 개발을 맡았습니다.

**[라이브 데모 열기 →](https://j2min.github.io/carebridge-console/)** (설치·로그인 없음, 한국어 / English / Tiếng Việt)

![우선순위 목록과 환자별 위험 근거](docs/images/priority-detail.jpg)

> 모든 환자 정보는 합성 데이터입니다. 진단 도구가 아니며 실제 진료에 사용할 수 없습니다.

## 해결하려는 문제

기록은 있지만 어디서 시작해야 하는지 알려주는 것이 없습니다. 데모 시나리오에서는 인력 3명이 1,240건을 맡습니다. 한 건에 6분씩 모두 확인하면 124시간이 걸립니다.

CareBridge는 이 기록을 **이상 신호 18건, 오늘 판단이 필요한 12명**으로 좁힙니다.

```mermaid
flowchart LR
    A[환자 기록 1,240건] --> B[혈압·혈당 추세 분석]
    A --> C[복약·예약·접촉 분석]
    B --> D[점수와 근거]
    C --> D
    D --> E[우선순위 12명]
    E --> F[보건 인력의 판단]
```

## 주요 기능

- **설명 가능한 우선순위:** 점수가 어떤 요인에서 몇 점씩 나왔는지 모두 보여줍니다.
- **추세와 4주 예상:** 혈압·혈당 추세를 감지하고, 그대로 이어질 때의 값을 차트에 표시합니다.
- **놓치기 쉬운 환자 표시:** 다음 예약이 아예 없는 환자를 따로 알립니다.
- **사람이 결정하는 구조:** 긴급 예약, 통화, 복약 알림, 조치 불필요 중에서 사람이 고릅니다. 조치하지 않을 때는 사유를 남깁니다.
- **책임 추적:** 판단과 환자 기록 열람을 화면에 남깁니다.
- **발표·현장 환경 고려:** 3개 언어 전환, 이름 가리기, 키보드 조작, 오프라인 재방문을 지원합니다.

![야간 스캔 결과 요약](docs/images/overview.jpg)

## 위험도 엔진

[`src/engine/risk.ts`](src/engine/risk.ts)는 서버 없이 브라우저에서 동작하는 규칙 기반 엔진입니다. 같은 입력에는 항상 같은 결과가 나옵니다.

| 구분 | 사용하는 신호 | 방식 |
|---|---|---|
| 시계열 | 수축기 혈압, 공복 혈당 | 최소제곱 추세, 기준값 비교 |
| 관리 지속 | 복약 순응도, 예약 미방문, 접촉 단절 | 구간별 점수 |
| 보정 | 나이, 동반질환 | 다른 위험 신호가 있을 때만 가산 |

갑자기 튄 측정값 하나가 추세처럼 보이지 않도록, 최근 기준선보다 25 mmHg 이상 높은 값은 추세 계산에서 빼고 급격한 이탈로 따로 채점합니다.

## 기술 구성

React 19, TypeScript, Vite, Service Worker, GitHub Actions, GitHub Pages. 차트는 외부 라이브러리 없이 SVG로 구현했습니다.

```text
src/
  engine/risk.ts     위험도 점수, 근거, 권장 조치
  data/generate.ts   합성 환자 1,240건 생성
  components/        명부, 스캔, 환자 상세, 차트
  i18n.ts            한국어·영어·베트남어 문구
scripts/             점수 검증과 발표 자료 생성
docs/                발표·시연 자료
```

## 실행

```bash
npm install
npm run dev
```

엔진의 점수 분포는 다음 명령으로 확인합니다.

```bash
npx esbuild scripts/check-scores.ts --bundle --platform=node --format=esm | node --input-type=module
```

## 한계

- 실제 병원 시스템(HIS/EMR)과 연결돼 있지 않습니다. 화면의 연동 표시는 연결 대상을 보여주는 예시입니다.
- 90일 이탈 위험은 학습된 모델이 아니라 계수를 직접 정한 추정값입니다.
- 4주 예상은 추세를 직선으로 연장한 값이며 임상 예후 예측이 아닙니다.
- 업무 시간 감소는 기록당 6분을 가정한 계산이며 현장에서 측정하지 않았습니다.

## 프로젝트 배경

GII Team 5의 발표 시연용으로 만들었습니다. 시연 순서와 발표 대본은 [발표·시연 가이드](docs/DEMO_GUIDE.md)에 있습니다.
