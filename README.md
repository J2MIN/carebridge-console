# CareBridge — Triage Console (시연용 프로토타입)

지역 보건소용 AI 의사결정 지원 도구 CareBridge의 **발표 시연용 웹앱**입니다.
발표 자료(GII TEAM 5) 슬라이드 11 "LIVE PROTOTYPE"에 대응합니다.

브라우저에서만 동작하는 정적 앱입니다. 서버·DB·API 키가 필요 없고, URL만 있으면 누구나
휴대폰에서 열어볼 수 있습니다. 발표장 네트워크가 느려도 첫 로딩 이후에는 영향받지 않습니다.

---

## 1. 시연 흐름 (약 90초)

| 단계 | 화면 | 말할 것 |
|---|---|---|
| 1 | **환자 명부** (기본 화면) | "기록 1,240건이 있습니다. 데이터가 없는 게 문제가 아닙니다. 오늘 누구를 먼저 봐야 하는지 알려주는 것이 없습니다. 전부 확인하면 하루 124시간입니다." |
| 2 | **야간 자동 스캔 실행** 버튼 | "매일 새벽 2시에 자동으로 돕니다. 1,240건 → 이상 신호 18건 → 오늘 판단이 필요한 12명." |
| 3 | **우선순위 목록** | "환자 카드마다 '왜 이 사람인지'가 함께 붙어 있습니다. 단순 경고가 아니라 근거입니다." |
| 4 | **1번 환자 클릭** | "혈압이 5주간 19 mmHg 올라갔고 최근 184/106입니다. 점수 80점이 어떤 요인에서 나왔는지 항목별로 보입니다. 다음 예약보다 26일 앞서 발견했습니다." |
| 5 | **조치 선택** | "진단은 하지 않습니다. 전화, 복약 알림, 긴급 예약 중 사람이 선택하고, 기각도 사유와 함께 기록됩니다. 마지막 판단은 보건 인력에게 있습니다." |
| (선택) | 상단 **기존 방식 / CareBridge 우선순위** 토글 | Before/After를 즉석에서 비교 |

- 우측 상단 **EN / 한국어 / Tiếng Việt** — 화면 전체 언어 전환 (청중에 맞춰 실시간으로)
- 우측 상단 **ⓘ 작동 방식** — 합성 데이터·엔진·한계를 정리한 패널 (Q&A 대비)
- 우측 상단 **↺ 데모 초기화** — 다음 발표를 위해 처음 상태로

---

## 2. 로컬 실행

```bash
npm install && npm run dev
```

http://localhost:5173 (포트 사용 중이면 `-- --port 5183`)

프로덕션 빌드 확인:

```bash
npm run build && npm run preview
```

---

## 3. 배포 (GitHub Pages)

main에 push하면 `.github/workflows/deploy.yml`이 빌드·배포합니다.
**최초 1회만** GitHub 설정이 필요합니다:

1. GitHub에서 새 **public** 저장소 생성 (예: `carebridge-console`) — README/`.gitignore` 없이 빈 저장소로
2. `git remote add origin https://github.com/J2MIN/carebridge-console.git && git push -u origin main`
3. `Settings → Pages → Build and deployment → Source`를 **GitHub Actions**로 변경
4. Actions 탭에서 배포 확인 → 공개 URL: `https://j2min.github.io/carebridge-console/`

### 슬라이드용 QR 코드

`docs/` 에 준비돼 있습니다. 오류정정 레벨 H로 만들어서 프로젝터·인쇄물에서도 읽힙니다.

| 파일 | 용도 |
|---|---|
| `docs/qr-slide-card.png` | 슬라이드 11에 바로 올리는 카드 (QR + URL + 안내 문구, 배경 투명) |
| `docs/qr-plain.png` | QR만 (1800×1800) — 문구를 직접 쓰고 싶을 때 |
| `docs/qr-plain.svg` | 벡터 (PowerPoint 365 / Keynote에서 무손실 확대) |

URL이 바뀌면 `scripts/make-qr.py` 의 `URL` 값을 고치고 다시 실행하면 됩니다.

> 참고: 별도 저장소 `J2MIN/carebridge`에 이전 버전 CareBridge 데모가
> `https://j2min.github.io/carebridge/`로 살아 있습니다. 이 저장소는 그것을 건드리지
> 않습니다.

---

## 4. 데이터와 엔진

**데이터는 전부 합성입니다.** 실제 환자·실제 기록이 아닙니다.

- `src/data/generate.ts` — 고정 시드로 1,240건 생성. 그중 18건은 의도된 위험 패턴을
  가진 케이스(직접 작성), 나머지 1,222건은 잘 관리되는 환자. 매번 같은 결과가 나옵니다.
- `src/engine/risk.ts` — 규칙 기반 결정론적 엔진. 발표 자료의 2계층 구조 그대로:
  - **1계층 시계열** — 12주 혈압·공복혈당에 최소제곱 추세 분석, 급격한 단일 이탈은
    추세와 분리해 별도 채점
  - **2계층 순응도** — 복약 순응도, 예약 미방문, 접촉 단절 기간 가중 합산
  - 보정 요인(나이, 동반질환)은 **임상 신호가 이미 있을 때만** 적용
  - 기준값: 수축기 140/160/180 mmHg, 공복혈당 7.0/8.5/11.0 mmol/L (WHO·베트남 보건부
    1차 의료 기준)
- 점수는 항상 이름 있는 요인에서만 발생합니다 → 화면이 언제나 "왜 이 사람인가"에 답할 수 있음
- 환자별 하드코딩 점수는 없습니다. 순위는 브라우저에서 계산됩니다.

엔진 결과 확인:

```bash
node --experimental-strip-types scripts/check-scores.ts
```

기대 출력: `records: 1240 / flagged (>=28): 18 / priority (>=40): 12`

### 정직하게 말해야 하는 부분

- 진단하지 않습니다. 의료기기가 아닙니다. 의사를 대체하지 않습니다.
- 화면의 "일일 선별 업무량 1.8시간 (기존 124시간)"은 **선별 단계만** 기록당 6분으로
  계산한 값입니다. 발표 자료의 행정시간 50~70% 절감은 측정 결과가 아니라 파일럿에서
  검증할 목표입니다. 질문받으면 이 구분을 그대로 말하는 게 가장 설득력 있습니다.

---

## 5. 구조

```
src/
  App.tsx                  화면 상태 (명부 / 스캔 / 우선순위), KPI, 판단 로그
  i18n.ts                  EN / KO / VI 문자열
  data/generate.ts         합성 환자 1,240건
  engine/risk.ts           위험도 규칙 엔진 (점수 + 근거 + 권장 조치)
  components/
    Registry.tsx           "기존 방식" 환자 명부 테이블
    ScanOverlay.tsx        야간 자동 스캔 진행 화면
    PatientDetail.tsx      근거 분해, 추세 차트, 조치 선택, 기각 사유
    Charts.tsx             의존성 없는 SVG 스파크라인 / 추세 차트
scripts/check-scores.ts    엔진 점수 분포 검증
```
