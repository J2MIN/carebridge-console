const fs = require('fs')
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, BorderStyle,
  Table, TableRow, TableCell, WidthType, ShadingType, Footer, PageNumber,
} = require('docx')

const TEAL = '108278'
const NAVY = '0C2434'
const GREY = '5A6B73'
const ORANGE = '9A5B12'
const CONTENT_W = 9026

const h1 = (text) => new Paragraph({
  heading: HeadingLevel.HEADING_1,
  spacing: { before: 380, after: 150 },
  children: [new TextRun({ text, bold: true, size: 30, color: NAVY })],
})

const slideHead = (num, title, time) => new Paragraph({
  heading: HeadingLevel.HEADING_2,
  spacing: { before: 300, after: 60 },
  border: { bottom: { style: BorderStyle.SINGLE, size: 6, space: 5, color: 'C9DCD8' } },
  children: [
    new TextRun({ text: `${num}  `, bold: true, size: 26, color: TEAL }),
    new TextRun({ text: title, bold: true, size: 26, color: NAVY }),
    new TextRun({ text: `        ${time}`, size: 18, color: GREY }),
  ],
})

const screen = (text) => new Paragraph({
  spacing: { before: 90, after: 40 },
  children: [new TextRun({ text: `화면 · ${text}`, size: 18, color: GREY })],
})

const screenVi = (text) => new Paragraph({
  spacing: { before: 90, after: 40 },
  children: [new TextRun({ text: `Màn hình · ${text}`, size: 18, color: GREY })],
})

/** The line the presenter reads out loud. */
const say = (text) => new Paragraph({
  spacing: { before: 50, after: 130 },
  indent: { left: 260 },
  border: { left: { style: BorderStyle.SINGLE, size: 18, space: 14, color: TEAL } },
  children: [new TextRun({ text, size: 23, color: NAVY })],
})

const bridge = (text) => new Paragraph({
  spacing: { before: 40, after: 60 },
  indent: { left: 260 },
  children: [new TextRun({ text: `↳ ${text}`, size: 19, color: TEAL, italics: true })],
})

const note = (text, color = ORANGE) => new Paragraph({
  spacing: { before: 60, after: 100 },
  indent: { left: 260 },
  border: { left: { style: BorderStyle.SINGLE, size: 18, space: 14, color: 'D9822B' } },
  children: [new TextRun({ text, size: 19, color })],
})

const meta = (label, text) => new Paragraph({
  spacing: { after: 90 },
  children: [
    new TextRun({ text: `${label}  `, size: 18, bold: true, color: GREY }),
    new TextRun({ text, size: 19, color: '333333' }),
  ],
})

const numbered = (items) => items.map((t, i) => new Paragraph({
  spacing: { after: 70 },
  indent: { left: 340, hanging: 240 },
  children: [
    new TextRun({ text: `${i + 1}. `, size: 20, bold: true, color: TEAL }),
    new TextRun({ text: t, size: 20 }),
  ],
}))

const table = (headers, rows, widths, sizes = { h: 18, c: 18 }) => new Table({
  columnWidths: widths,
  width: { size: CONTENT_W, type: WidthType.DXA },
  rows: [
    new TableRow({
      tableHeader: true,
      children: headers.map((hText, i) => new TableCell({
        width: { size: widths[i], type: WidthType.DXA },
        shading: { type: ShadingType.CLEAR, fill: 'E7F2F0' },
        margins: { top: 80, bottom: 80, left: 120, right: 120 },
        children: [new Paragraph({ children: [new TextRun({ text: hText, bold: true, size: sizes.h, color: NAVY })] })],
      })),
    }),
    ...rows.map((cells) => new TableRow({
      children: cells.map((cText, i) => new TableCell({
        width: { size: widths[i], type: WidthType.DXA },
        margins: { top: 80, bottom: 80, left: 120, right: 120 },
        children: [new Paragraph({ children: [new TextRun({ text: cText, size: sizes.c })] })],
      })),
    })),
  ],
})

// ============================================================ CONTENT
const KO = {
  file: 'CareBridge_Presentation_Script_Korean.docx',
  font: { ascii: 'Calibri', hAnsi: 'Calibri', eastAsia: 'Malgun Gothic' },
  title: 'CareBridge — 발표 대본 (슬라이드 1–13)',
  subtitle: 'GII TEAM 5 · 지역 보건소를 위한 AI 기반 의사결정 지원 도구 · 시연 포함 전체 대본',
  metas: [
    ['총 시간', '약 8분 45초 (슬라이드 1–10: 6분, 시연: 2분, 마무리: 45초)'],
    ['시연 주소', 'https://j2min.github.io/carebridge-console/ — 슬라이드 11·13의 QR 코드'],
    ['읽는 법', '청록색 세로선이 그어진 문장이 그대로 말할 대사입니다. 위의 회색 줄은 화면에 무엇이 떠 있는지, 아래 기울임 줄은 다음 장으로 넘어가는 연결 문장입니다.'],
  ],
  planH: '전체 시간표',
  planHeaders: ['슬라이드', '내용', '시간'],
  plan: [
    ['1', '표지 · 핵심 메시지', '0:00–0:30'],
    ['2', 'PROBLEM · 만성질환 관리 과부하', '0:30–1:05'],
    ['3', 'VIETNAM REALITY · 현황 수치', '1:05–1:45'],
    ['4', 'ROOT CAUSES · 원인 4단계', '1:45–2:25'],
    ['5', 'SOLUTION · 행동 가능한 우선순위', '2:25–3:05'],
    ['6', 'HOW IT WORKS · 데이터에서 개입까지', '3:05–3:40'],
    ['7', 'HOW IT WORKS · AI는 사람 위가 아님', '3:40–4:15'],
    ['8', 'AI APPLICATION · 두 계층', '4:15–4:55'],
    ['9', 'COMPARISON · 낮은 위험, 높은 가치', '4:55–5:30'],
    ['10', 'IMPACT · 검증할 지표', '5:30–6:05'],
    ['11', 'DEMO · 실제 시연 (QR)', '6:05–8:00'],
    ['12', 'TEAM', '8:00–8:20'],
    ['13', '마무리 · Q&A (QR 유지)', '8:20–8:45'],
  ],
  prepH: '발표 전 준비 (5분)',
  prep: [
    '브라우저에서 시연 주소를 미리 열어 둡니다. 이때 오프라인 캐시가 저장되어 이후 와이파이가 끊겨도 동작합니다.',
    '앱 우측 상단 언어를 발표 언어에 맞춥니다. 영어 발표면 EN, 한국어면 한국어.',
    'ⓘ 작동 방식을 한 번 열었다 닫고, ↺ 데모 초기화를 눌러 리허설 흔적을 지웁니다.',
    '슬라이드와 브라우저를 각각 다른 창에 두고 ⌘Tab(또는 Alt+Tab)으로 전환할 수 있게 합니다.',
    '슬라이드 11에서 브라우저로 넘어가고, 시연이 끝나면 슬라이드 12로 돌아옵니다.',
  ],
  scriptH: '슬라이드별 대본',
  slides: [
    {
      n: '슬라이드 1', t: '표지 — CAREBRIDGE', time: '0:00–0:30',
      screen: 'CareBridge 로고, "Connect the data. Prioritize the right people.", 팀원 7명',
      say: '안녕하십니까. 저희는 5조입니다. 저희가 제안하는 것은 지역 보건소를 위한 AI 기반 의사결정 지원 도구, CareBridge입니다. 핵심 메시지는 한 줄입니다. 데이터를 연결하고, 지금 먼저 살펴봐야 할 사람을 찾아내자. 한 가지만 먼저 분명히 하겠습니다. CareBridge는 AI가 의사를 대신해 진단하는 시스템이 아닙니다. 흩어져 있는 환자 정보를 정리해서, 보건 인력이 제한된 시간 안에 누구부터 봐야 할지 판단하도록 돕는 도구입니다.',
      bridge: '왜 이런 도구가 필요한지, 현장의 문제부터 보겠습니다.',
    },
    {
      n: '슬라이드 2', t: 'PROBLEM — 만성질환 관리 과부하', time: '0:30–1:05',
      screen: '1,000–1,500 환자 기록, 인용문, 출처 moh.gov.vn',
      say: '지역 보건소의 가장 큰 문제는 만성질환 관리 업무가 이미 감당할 수 있는 수준을 넘어섰다는 것입니다. 한 기관이 관리하는 환자 기록이 천 건에서 천오백 건입니다. 직원들이 수작업으로 이 기록과 예약, 건강 지표를 매일 확인하는 것은 불가능합니다. 그런데 진짜 문제는 업무량이 아닙니다. 수많은 기록 사이에서 상태가 나빠지는 환자, 진료를 놓친 환자가 보이지 않게 된다는 점입니다. 과부하는 곧 환자 누락의 위험입니다.',
      bridge: '이 문제는 베트남의 만성질환 현실을 보면 더 분명해집니다.',
    },
    {
      n: '슬라이드 3', t: 'VIETNAM REALITY — 높은 질병 부담', time: '1:05–1:45',
      screen: '70% · 56.9% · 77% 수치와 출처 (WHO Vietnam, National STEPS Survey, 보건부)',
      say: '베트남에서 만성 비감염성 질환은 전체 질병 부담의 70퍼센트 이상을 차지합니다. 화면의 수치를 보시면, 지역사회 고혈압 사례의 56.9퍼센트는 조기에 발견되지 않았습니다. 당뇨병 환자의 70퍼센트는 표준화된 모니터링과 관리를 충분히 받지 못하고 있습니다. 그리고 전체 사망의 77퍼센트가 비감염성 질환과 관련되어 있습니다. 이 수치들이 말하는 것은 데이터가 없다는 뜻이 아닙니다. 데이터를 지속적으로 확인하고 행동으로 연결하는 체계가 없다는 뜻입니다.',
      bridge: '그렇다면 위험 신호가 왜 제때 발견되지 않는지 보겠습니다.',
    },
    {
      n: '슬라이드 4', t: 'ROOT CAUSES — 늦은 대응을 만드는 연쇄', time: '1:45–2:25',
      screen: '01 수동적 기록 · 02 인력 부족 · 03 자동 선별 없음 · 04 늦은 개입',
      say: '원인은 네 단계로 이어집니다. 첫째, 기록이 수동적입니다. 환자가 방문했을 때만 갱신됩니다. 둘째, 인력이 부족합니다. 한 사람이 너무 많은 환자를 담당합니다. 셋째, 매일 데이터를 자동으로 확인하는 선별 과정이 없습니다. 그 결과 복약 불이행이나 상태 악화가 눈에 띄지 않은 채 지나가고, 문제가 실제로 발생한 뒤에야 개입하게 됩니다. 지금 구조는 예방이 아니라 사후 대응입니다.',
      bridge: 'CareBridge는 바로 이 구조를 바꾸기 위해 설계했습니다.',
    },
    {
      n: '슬라이드 5', t: 'SOLUTION — 행동 가능한 우선순위 목록', time: '2:25–3:05',
      screen: '"No diagnosis. No replacement for physicians." · 4단계 · 대상 사용자',
      say: 'CareBridge는 흩어진 환자 기록과 예약 일정, 건강 지표를 자동으로 확인하고, 위험도가 높은 환자를 우선순위 목록으로 정리합니다. 다시 한 번 강조하겠습니다. 진단하지 않습니다. 의사를 대체하지 않습니다. 시스템이 하는 일은 네 가지입니다. 데이터와 예약을 스캔하고, 이상 지표를 찾아내고, 환자를 우선순위로 정렬하고, 전화와 복약 알림, 진료 일정 조정을 지원하는 것입니다. 주요 사용자는 실제로 환자를 관리하는 구·코뮌 단위 보건 인력입니다.',
      bridge: '이 과정이 실제로 어떻게 도는지 네 단계로 보겠습니다.',
    },
    {
      n: '슬라이드 6', t: 'HOW IT WORKS — 데이터에서 개입까지', time: '3:05–3:40',
      screen: '01 수집·동기화 → 02 자동 분석 → 03 우선순위 → 04 행동',
      say: '첫째, 수집과 동기화입니다. 혈압, 혈당, 예약 정보를 모읍니다. 둘째, 자동 분석입니다. 매일 밤 데이터를 훑어 평소와 다른 신호를 찾습니다. 셋째, 우선순위 정렬입니다. 위험도와 그 근거를 함께 담은 목록을 만듭니다. 넷째, 행동입니다. 보건 인력이 전화를 하거나, 복약을 안내하거나, 필요하면 빠른 진료 일정을 잡습니다. 데이터가 결정을 내리는 것이 아니라, 데이터가 우선순위로 바뀌고 마지막 행동은 사람이 합니다.',
      bridge: 'AI와 사람의 역할을 조금 더 명확히 구분해 보겠습니다.',
    },
    {
      n: '슬라이드 7', t: 'HOW IT WORKS — AI는 사람 위가 아님', time: '3:40–4:15',
      screen: 'INPUT → AI ENGINE → OUTPUT → ACTION, 하단 "최종 결정은 언제나 보건 인력"',
      say: '저희 원칙은 하나입니다. AI는 데이터와 의사결정 사이에 있지, 사람 위에 있지 않습니다. 입력은 의료 기록, 예약 정보, 활력징후입니다. AI 엔진은 시계열 분석과 위험 모델링을 수행하고, 출력은 우선순위 목록과 그 이유입니다. 그러나 실제로 연락할지, 진료를 앞당길지, 추가 검사를 권할지는 보건 인력이 결정합니다. 설명 가능한 근거를 제공하고 최종 판단은 사람에게 남기는 것, 이것이 저희 설계의 핵심입니다.',
      bridge: '그 AI가 구체적으로 무엇을 하는지, 두 계층으로 나누어 보겠습니다.',
    },
    {
      n: '슬라이드 8', t: 'AI APPLICATION — 조기 발견을 위한 두 계층', time: '4:15–4:55',
      screen: '좌: 시계열 분석 · 우: 예측 위험 모델링 · 하단 INPUT → AI → RISK SCORE + EXPLANATION',
      say: '첫 번째 계층은 시계열 분석입니다. 한 번의 측정값이 아니라 혈압과 혈당의 변화 추세를 계속 확인해서, 위험한 상승 패턴을 사건이 되기 전에 감지합니다. 두 번째 계층은 위험 모델링입니다. 방문 이력과 인구통계 정보를 결합해 치료 이탈 가능성을 추정합니다. 이 계층은 앞으로 머신러닝을 적용할 부분이고, 현재 프로토타입에서는 규칙 기반으로 구현되어 있습니다. 두 계층의 결과는 단순한 경고가 아니라 위험 점수와 설명으로 제공됩니다. 그래서 사용자는 왜 이 환자가 위에 올라왔는지 이해할 수 있습니다.',
      note: '주의: 슬라이드에는 "Machine learning"이라고 적혀 있지만, 시연 화면에는 "학습된 모델이 아님"이라고 표시됩니다. 위 대사처럼 "앞으로 머신러닝을 적용할 부분이고, 지금은 규칙 기반"이라고 말해야 화면과 어긋나지 않습니다.',
      bridge: '기존 시스템과 비교하면 CareBridge의 위치가 분명해집니다.',
    },
    {
      n: '슬라이드 9', t: 'COMPARISON — 낮은 위험, 높은 현장 가치', time: '4:55–5:30',
      screen: '비교 표: CareBridge · 전통적 EMR · 진단 AI',
      say: '전통적인 전자의무기록은 정보를 저장하는 데는 강하지만, 위험 환자를 매일 능동적으로 찾아내지는 못합니다. 반대로 진단 AI는 능동적이지만 진단 영역에 직접 관여하기 때문에 법적·운영적 부담이 큽니다. CareBridge는 그 사이에 있습니다. 선별과 조정을 담당합니다. 진단을 내리지 않으면서도 데이터를 자동으로 분석해 업무 우선순위를 제시하기 때문에, 법적 위험은 낮고 1차 보건 현장에 적용하기에는 가장 적합합니다.',
      bridge: '그렇다면 도입 효과는 무엇으로 확인할 수 있을까요.',
    },
    {
      n: '슬라이드 10', t: 'IMPACT — 검증해야 할 핵심 지표', time: '5:30–6:05',
      screen: '50–70% 행정 시간 · 조기 개입 · 합병증 감소 · 상급병원 부담 감소',
      say: '효과는 네 가지로 측정할 계획입니다. 첫째, 기록을 일일이 확인하는 행정 시간을 줄이는 것입니다. 화면의 50에서 70퍼센트는 현재 성과가 아니라, 파일럿에서 검증해야 할 목표 범위라는 점을 분명히 말씀드립니다. 둘째, 위험 신호를 더 빨리 발견해 적시에 개입하는 것입니다. 셋째, 뇌졸중이나 당뇨 합병증 같은 악화를 줄이는 것입니다. 넷째, 1차 단계에서 더 많은 환자를 관리해 상급병원 부담을 낮추는 것입니다. 목표는 하나입니다. 사후 대응에서 선제적 관리로.',
      note: '반드시 "목표"라고 말하십시오. "달성했다"고 말하는 순간 근거를 요구받습니다.',
      bridge: '말씀드린 내용이 실제로 어떻게 보이는지, 프로토타입으로 직접 보여드리겠습니다.',
    },
  ],
  demoH: '슬라이드 11 — DEMO · 실제 시연 (6:05–8:00)',
  demoIntroScreen: 'DEMO 슬라이드에 QR 코드가 떠 있습니다. 이 상태로 대사를 말한 뒤 브라우저로 전환합니다.',
  demoIntro: '이제 실제 프로토타입을 보여드리겠습니다. 화면의 QR 코드로 지금 바로 접속하실 수 있습니다. 휴대폰으로 스캔하시면 제가 보여드리는 것과 똑같은 화면이 열리니, 함께 보셔도 좋습니다. 데이터는 전부 합성 데이터이고, 실제 환자 정보는 하나도 들어 있지 않습니다.',
  demoSteps: [
    {
      h: '① 환자 명부 (0:00–0:20)',
      s: '브라우저로 전환. 클릭 없음. 표를 한 번 아래로 쭉 내렸다가 올립니다.',
      say: '지금 보시는 것은 한 보건소의 만성질환 환자 명부입니다. 1,240건. 담당 인력은 3명, 1인당 413건입니다. 기록은 다 있습니다. 그런데 이 화면에는 오늘 누구를 먼저 봐야 하는지 알려주는 정보가 하나도 없습니다. 전부 확인하려면 124시간이 걸립니다. 그래서 아무도 하지 않습니다.',
    },
    {
      h: '② 야간 자동 스캔 (0:20–0:38)',
      s: '⚡ 야간 자동 스캔 실행 버튼을 클릭. 진행되는 동안 말합니다.',
      say: 'CareBridge는 매일 새벽 2시에 이 1,240건을 자동으로 훑습니다. 아무도 기록을 열지 않아도 진행됩니다. 혈압과 혈당의 추세를 보고, 복약과 방문 이력을 보고, 순위를 매깁니다.',
      s2: '숫자가 멈추면 화면을 가리키며 말합니다. 그다음 [우선순위 목록 열기 →]를 클릭합니다.',
      say2: '1,240건 중 이상 신호 18건. 그중 오늘 판단이 필요한 사람은 12명입니다.',
    },
    {
      h: '③ 우선순위 목록 (0:38–0:55)',
      s: '클릭 없음. 첫 번째 카드의 근거 칩을 가리킵니다.',
      say: '1,240이 12로 줄었습니다. 그리고 각 카드에는 왜 이 사람인지가 함께 붙어 있습니다. 최근 혈압 184에 106, 5주간 19 밀리미터 상승. 경고가 아니라 근거입니다.',
      s2: '주황색 배너를 가리키며, 여기서 한 박자 쉽니다.',
      say2: '그리고 이 12명 중 2명은 다음 예약이 아예 없습니다. 현행 방식이라면, 아무도 이 사람들에게 연락하지 않습니다.',
    },
    {
      h: '④ 환자 상세 (0:55–1:22)',
      s: '첫 번째 카드를 클릭합니다. 근거 분해 목록을 가리킵니다.',
      say: '1번 환자를 열어보겠습니다. 68세, 고혈압과 당뇨. 80점이 어디서 나왔는지 항목별로 보입니다. 최근 혈압 30점, 상승 추세 21점, 예약 1회 미방문 9점.',
      s2: '패널을 조금 스크롤해 혈압 차트의 점선을 가리킵니다.',
      say2: '혈압 추세입니다. 지금 184인데, 이 추세가 유지되면 4주 후 199입니다. 사건이 되기 전에 잡는다는 게 이 뜻입니다.',
      s3: '바로 위의 치료 이탈 위험 막대를 가리킵니다.',
      say3: '그리고 이 환자가 90일 안에 치료에서 이탈할 위험을 35퍼센트로 봅니다. 학습된 모델이 아니라 규칙 기반 추정이라고 화면에 그대로 적어 두었습니다.',
    },
    {
      h: '⑤ 조치 (1:22–1:40)',
      s: '💬 복약 알림 발송을 클릭하면 문자 미리보기가 뜹니다.',
      say: '조치는 같은 화면에서 합니다. 복약 알림을 누르면 환자에게 실제로 나갈 문자가 먼저 보입니다. 여러 시스템을 오갈 필요가 없습니다.',
      s2: '[메시지 발송]을 클릭합니다.',
      say2: '발송되면 판단 기록에 남고, 이 환자는 대기열에서 빠집니다.',
    },
    {
      h: '⑥ 시연 마무리 (1:40–1:55)',
      s: '클릭 없음. 청중을 봅니다. 말이 끝나면 슬라이드 12로 돌아갑니다.',
      say: '중요한 것은 이 시스템이 진단하지 않는다는 점입니다. 순서를 정하고 근거를 보여줄 뿐, 전화할지 진료를 앞당길지는 보건 인력이 결정합니다. 데이터를 우선순위로, 우선순위를 더 빠른 돌봄으로. 그것이 CareBridge입니다.',
    },
  ],
  closeSlides: [
    {
      n: '슬라이드 12', t: 'TEAM — 베트남과 한국의 협업', time: '8:00–8:20',
      screen: '팀원 7명과 역할, UEF • VIETNAM × SOUTH KOREA',
      say: '저희 팀은 베트남과 한국 구성원이 함께 참여한 다학제 팀입니다. 발표, 콘텐츠 개발, 프레젠테이션 디자인으로 역할을 나누어, 문제 정의부터 솔루션 설계와 프로토타입 구현까지 함께 진행했습니다. 서로 다른 관점을 하나의 목표에 모았습니다. 지역 보건 인력이 만성질환 환자를 더 일찍 발견하고, 더 효율적으로 관리하도록 돕는 것입니다.',
      bridge: '이상으로 발표를 마치겠습니다.',
    },
    {
      n: '슬라이드 13', t: '마무리 · Q&A (QR 유지)', time: '8:20–8:45',
      screen: 'Thank You! / Q&A 와 QR 코드. 질의응답 내내 이 화면을 띄워 둡니다.',
      say: 'CareBridge는 새로운 진단 시스템이 아닙니다. 기존 데이터를 연결해서, 보건 인력이 중요한 환자를 먼저 볼 수 있게 하는 의사결정 지원 도구입니다. 데이터를 우선순위로, 우선순위를 더 빠른 돌봄으로. 화면의 QR 코드는 그대로 띄워 두겠습니다. 직접 눌러보시면서 질문 주셔도 좋습니다. 경청해 주셔서 감사합니다.',
    },
  ],
  qaH: '질의응답 — 질문별 대응',
  qaHeaders: ['질문', '클릭 / 행동', '대답'],
  qa: [
    ['AI가 틀리면 어떻게 합니까?', '환자를 열고 ✕ 조치 불필요 → 사유 선택', '기각도 사유와 함께 기록됩니다. 같은 사유가 2건 쌓이면 「측정 오류 2건 → 해당 지역 혈압계 점검 필요」처럼 운영 조치로 올라옵니다. 사람이 시스템을 고치는 구조입니다.'],
    ['기존 EMR과 무엇이 다릅니까?', '상단 기존 방식 ↔ CareBridge 우선순위 토글', '같은 데이터입니다. 저장만 하느냐, 매일 밤 훑어서 순서를 주느냐의 차이입니다.'],
    ['매일 돈다는 근거는?', '「최근 7일 야간 스캔」 막대를 가리키기', '일회성 분석이 아니라 매일 밤 도는 배치입니다. 지난 6일치는 데모용 합성 이력이라고 화면에 적어 두었습니다.'],
    ['개인정보 보호는?', '이름 가리기 토글 + 하단 접근 기록', '이름은 가릴 수 있고, 기록을 연 사람과 시각이 남습니다.'],
    ['데이터는 어디서 옵니까?', 'ⓘ → 「측정값은 어디서 오는가」', '코뮌·가정 측정과 예약 시스템 동기화를 전제합니다. 그 흐름을 만드는 것이 1단계이고, 이 프로토타입은 실제 HIS/EMR에 연결되어 있지 않습니다.'],
    ['진짜 환자 데이터입니까?', 'ⓘ 작동 방식', '전부 합성입니다. 고정 시드로 만든 1,240건이고, 위험 점수는 브라우저에서 실제로 계산됩니다.'],
    ['50~70%의 근거는?', 'ⓘ → 「아닌 것」', '측정된 결과가 아니라 파일럿에서 검증할 목표치입니다. 합병증 감소와 상급병원 부담 감소는 대조군이 있는 파일럿에서만 측정할 수 있습니다.'],
    ['머신러닝을 실제로 씁니까?', '—', '두 번째 계층은 머신러닝을 적용할 부분이고, 현재 프로토타입은 규칙 기반입니다. 학습에는 결과 데이터가 필요하며, 파일럿에서 확보할 계획입니다.'],
  ],
  rulesH: '반드시 지킬 3가지',
  rules: [
    '「진단하지 않습니다」를 반드시 소리 내어 말합니다. 슬라이드 9의 「낮은 법적 위험」 주장이 이 문장에서 성립합니다.',
    '50~70%는 「목표」라고 말합니다. 슬라이드 8의 머신러닝도 「적용할 계층」이라고 말합니다.',
    '숫자는 화면을 가리키며 천천히. 1,240 → 18 → 12가 이 발표의 전부입니다.',
  ],
  troubleH: '사고 대응',
  troubleHeaders: ['상황', '대응'],
  trouble: [
    ['인터넷이 끊겼다', '그대로 진행합니다. 미리 열어 두었다면 새로고침해도 동작합니다.'],
    ['실수로 다른 환자를 열었다', 'Esc로 닫고 ↑ ↓ 키로 이동합니다.'],
    ['시연 순서가 꼬였다', '↺ 데모 초기화 → 처음부터. 5초면 됩니다.'],
    ['노트북이나 프로젝터가 안 된다', '슬라이드 11의 QR로 「각자 휴대폰에서 열어보십시오」. 같은 화면이 뜹니다.'],
    ['시간이 부족하다', '시연 ③번과 ⑤번만 하고 ⑥번 마무리로 넘어갑니다. 40초로 줄일 수 있습니다.'],
  ],
}

const VI = {
  file: 'CareBridge_Presentation_Script_Vietnamese.docx',
  font: 'Calibri',
  title: 'CareBridge — Kịch bản thuyết trình (Slide 1–13)',
  subtitle: 'GII TEAM 5 · Công cụ hỗ trợ quyết định tích hợp AI cho trạm y tế · Bao gồm phần demo',
  metas: [
    ['Tổng thời lượng', 'Khoảng 8 phút 45 giây (slide 1–10: 6 phút, demo: 2 phút, kết: 45 giây)'],
    ['Địa chỉ demo', 'https://j2min.github.io/carebridge-console/ — mã QR ở slide 11 và 13'],
    ['Cách đọc', 'Câu có viền xanh bên trái là lời nói ra. Dòng xám phía trên cho biết trên màn hình đang có gì, dòng nghiêng phía dưới là câu chuyển sang slide kế tiếp.'],
  ],
  planH: 'Bảng thời gian',
  planHeaders: ['Slide', 'Nội dung', 'Thời gian'],
  plan: [
    ['1', 'Trang bìa · thông điệp chính', '0:00–0:30'],
    ['2', 'PROBLEM · quá tải quản lý bệnh mạn tính', '0:30–1:05'],
    ['3', 'VIETNAM REALITY · các con số', '1:05–1:45'],
    ['4', 'ROOT CAUSES · bốn nguyên nhân', '1:45–2:25'],
    ['5', 'SOLUTION · danh sách ưu tiên hành động được', '2:25–3:05'],
    ['6', 'HOW IT WORKS · từ dữ liệu đến can thiệp', '3:05–3:40'],
    ['7', 'HOW IT WORKS · AI không đứng trên con người', '3:40–4:15'],
    ['8', 'AI APPLICATION · hai lớp', '4:15–4:55'],
    ['9', 'COMPARISON · rủi ro thấp, giá trị cao', '4:55–5:30'],
    ['10', 'IMPACT · các chỉ số cần kiểm chứng', '5:30–6:05'],
    ['11', 'DEMO · trình diễn trực tiếp (QR)', '6:05–8:00'],
    ['12', 'TEAM', '8:00–8:20'],
    ['13', 'Kết · Q&A (giữ mã QR)', '8:20–8:45'],
  ],
  prepH: 'Chuẩn bị trước khi trình bày (5 phút)',
  prep: [
    'Mở sẵn địa chỉ demo trên trình duyệt. Bộ nhớ đệm ngoại tuyến được lưu lúc này, nên sau đó mất wifi vẫn chạy.',
    'Đặt ngôn ngữ ở góc trên bên phải của ứng dụng theo ngôn ngữ trình bày: EN nếu nói tiếng Anh, Tiếng Việt nếu nói tiếng Việt.',
    'Mở rồi đóng ⓘ Cách hoạt động một lần, và bấm ↺ Đặt lại demo để xoá dấu vết chạy thử.',
    'Để slide và trình duyệt ở hai cửa sổ riêng, chuyển qua lại bằng ⌘Tab (hoặc Alt+Tab).',
    'Chuyển sang trình duyệt ở slide 11, và quay lại slide 12 sau khi demo xong.',
  ],
  scriptH: 'Kịch bản theo từng slide',
  slides: [
    {
      n: 'Slide 1', t: 'Trang bìa — CAREBRIDGE', time: '0:00–0:30',
      screen: 'Logo CareBridge, "Connect the data. Prioritize the right people.", 7 thành viên',
      say: 'Kính chào quý thầy cô và các bạn. Chúng em là nhóm 05. Nhóm em xin giới thiệu CareBridge — công cụ hỗ trợ quyết định tích hợp AI dành cho trạm y tế. Thông điệp của chúng em chỉ gói trong một câu: kết nối dữ liệu, và tìm ra người cần được xem trước. Xin nói rõ ngay từ đầu: CareBridge không phải hệ thống để AI chẩn đoán thay bác sĩ. Nó sắp xếp lại thông tin bệnh nhân đang nằm rải rác, để nhân viên y tế biết nên xem ai trước trong quỹ thời gian có hạn.',
      bridge: 'Trước hết, xin nhìn vào vấn đề đang diễn ra tại tuyến cơ sở.',
    },
    {
      n: 'Slide 2', t: 'PROBLEM — quá tải quản lý bệnh mạn tính', time: '0:30–1:05',
      screen: '1.000–1.500 hồ sơ bệnh nhân, câu trích dẫn, nguồn moh.gov.vn',
      say: 'Vấn đề lớn nhất của trạm y tế là khối lượng quản lý bệnh mạn tính đã vượt quá khả năng. Mỗi trạm quản lý từ một nghìn đến một nghìn năm trăm hồ sơ bệnh nhân. Nhân viên không thể kiểm tra thủ công từng hồ sơ, từng lịch hẹn, từng chỉ số mỗi ngày. Nhưng vấn đề thật sự không nằm ở khối lượng. Vấn đề là giữa hàng nghìn hồ sơ, người đang trở nặng và người bỏ tái khám trở nên vô hình. Quá tải đồng nghĩa với nguy cơ bỏ sót bệnh nhân.',
      bridge: 'Nhìn vào thực trạng bệnh mạn tính tại Việt Nam, điều này càng rõ hơn.',
    },
    {
      n: 'Slide 3', t: 'VIETNAM REALITY — gánh nặng bệnh tật', time: '1:05–1:45',
      screen: 'Các con số 70% · 56,9% · 77% và nguồn (WHO Việt Nam, National STEPS Survey, Bộ Y tế)',
      say: 'Tại Việt Nam, bệnh không lây nhiễm chiếm hơn 70 phần trăm tổng gánh nặng bệnh tật. Trên màn hình: 56,9 phần trăm ca tăng huyết áp trong cộng đồng chưa từng được phát hiện sớm. 70 phần trăm bệnh nhân đái tháo đường chưa được theo dõi và quản lý theo chuẩn. Và 77 phần trăm tổng số ca tử vong liên quan đến bệnh không lây nhiễm. Những con số này không nói rằng chúng ta thiếu dữ liệu. Chúng nói rằng chúng ta thiếu một quy trình xem dữ liệu đó thường xuyên và biến nó thành hành động.',
      bridge: 'Vậy vì sao các dấu hiệu nguy cơ không được phát hiện kịp thời?',
    },
    {
      n: 'Slide 4', t: 'ROOT CAUSES — chuỗi nguyên nhân', time: '1:45–2:25',
      screen: '01 hồ sơ thụ động · 02 thiếu nhân lực · 03 không sàng lọc tự động · 04 can thiệp muộn',
      say: 'Nguyên nhân nối tiếp nhau qua bốn bước. Thứ nhất, hồ sơ mang tính thụ động, chỉ được cập nhật khi bệnh nhân đến khám. Thứ hai, thiếu nhân lực, mỗi người phụ trách quá nhiều ca. Thứ ba, không có bước sàng lọc dữ liệu tự động mỗi ngày. Kết quả là việc bỏ thuốc hay tình trạng xấu đi trôi qua mà không ai nhìn thấy, và chỉ can thiệp sau khi sự việc đã xảy ra. Cấu trúc hiện nay là phản ứng sau, chứ không phải phòng ngừa.',
      bridge: 'CareBridge được thiết kế để thay đổi đúng cấu trúc đó.',
    },
    {
      n: 'Slide 5', t: 'SOLUTION — danh sách ưu tiên hành động được', time: '2:25–3:05',
      screen: '"No diagnosis. No replacement for physicians." · bốn bước · đối tượng người dùng',
      say: 'CareBridge tự động kiểm tra hồ sơ, lịch hẹn và chỉ số sức khỏe đang nằm rải rác, rồi sắp bệnh nhân nguy cơ cao thành một danh sách ưu tiên. Xin nhấn mạnh lại: không chẩn đoán, không thay thế bác sĩ. Hệ thống làm bốn việc: quét dữ liệu và lịch hẹn, phát hiện chỉ số bất thường, xếp hạng bệnh nhân theo ưu tiên, và hỗ trợ gọi điện, nhắc uống thuốc, sắp lịch khám. Người dùng chính là nhân viên y tế tuyến phường và xã, những người trực tiếp quản lý bệnh nhân.',
      bridge: 'Xin trình bày quy trình này qua bốn bước cụ thể.',
    },
    {
      n: 'Slide 6', t: 'HOW IT WORKS — từ dữ liệu đến can thiệp', time: '3:05–3:40',
      screen: '01 thu thập & đồng bộ → 02 phân tích tự động → 03 xếp hạng → 04 hành động',
      say: 'Bước một, thu thập và đồng bộ: huyết áp, đường huyết, lịch hẹn. Bước hai, phân tích tự động: mỗi đêm hệ thống quét dữ liệu để tìm tín hiệu khác thường. Bước ba, xếp hạng ưu tiên: tạo danh sách kèm mức nguy cơ và lý do rõ ràng. Bước bốn, hành động: nhân viên y tế gọi điện, nhắc uống thuốc, hoặc sắp lịch khám sớm khi cần. Dữ liệu không tự ra quyết định. Dữ liệu trở thành thứ tự ưu tiên, còn hành động cuối cùng do con người thực hiện.',
      bridge: 'Xin làm rõ hơn vai trò của AI và vai trò của con người.',
    },
    {
      n: 'Slide 7', t: 'HOW IT WORKS — AI không đứng trên con người', time: '3:40–4:15',
      screen: 'INPUT → AI ENGINE → OUTPUT → ACTION, dòng cuối "quyết định cuối cùng luôn thuộc về nhân viên y tế"',
      say: 'Nguyên tắc của chúng em chỉ có một: AI nằm giữa dữ liệu và quyết định, chứ không nằm trên con người. Đầu vào là hồ sơ y tế, lịch hẹn và sinh hiệu. Bộ máy AI thực hiện phân tích chuỗi thời gian và mô hình hóa nguy cơ, đầu ra là danh sách ưu tiên kèm lý do. Nhưng có liên hệ hay không, có đẩy lịch khám lên sớm hay không, có đề nghị xét nghiệm thêm hay không, đều do nhân viên y tế quyết định. Đưa ra căn cứ giải thích được và để quyền quyết định cuối cùng cho con người: đó là cốt lõi thiết kế của chúng em.',
      bridge: 'Cụ thể AI ở đây làm gì, xin trình bày qua hai lớp.',
    },
    {
      n: 'Slide 8', t: 'AI APPLICATION — hai lớp cho phát hiện sớm', time: '4:15–4:55',
      screen: 'Trái: phân tích chuỗi thời gian · Phải: mô hình hóa nguy cơ · Dòng cuối INPUT → AI → RISK SCORE + EXPLANATION',
      say: 'Lớp thứ nhất là phân tích chuỗi thời gian. Hệ thống không chỉ nhìn một lần đo, mà theo dõi xu hướng thay đổi của huyết áp và đường huyết, để phát hiện đà tăng nguy hiểm trước khi nó trở thành biến cố. Lớp thứ hai là mô hình hóa nguy cơ, kết hợp lịch sử khám và thông tin nhân khẩu để ước lượng khả năng bệnh nhân bỏ điều trị. Đây là lớp sẽ áp dụng machine learning; trong bản prototype hiện tại, chúng em hiện thực bằng quy tắc. Kết quả của hai lớp không phải một cảnh báo đơn thuần, mà là điểm nguy cơ kèm lời giải thích. Nhờ vậy người dùng hiểu vì sao bệnh nhân này được đưa lên đầu danh sách.',
      note: 'Lưu ý: slide ghi "Machine learning", nhưng trên màn hình demo ghi rõ "không phải mô hình đã huấn luyện". Hãy nói đúng như câu trên: đây là lớp sẽ áp dụng machine learning, hiện tại hiện thực bằng quy tắc.',
      bridge: 'So sánh với các hệ thống hiện có, vị trí của CareBridge sẽ rõ hơn.',
    },
    {
      n: 'Slide 9', t: 'COMPARISON — rủi ro thấp, giá trị cao', time: '4:55–5:30',
      screen: 'Bảng so sánh: CareBridge · EMR truyền thống · AI chẩn đoán',
      say: 'Hồ sơ bệnh án điện tử truyền thống rất mạnh ở việc lưu trữ, nhưng không chủ động tìm ra bệnh nhân nguy cơ mỗi ngày. Ngược lại, AI chẩn đoán thì chủ động, nhưng vì can thiệp trực tiếp vào chẩn đoán nên gánh nặng pháp lý và vận hành rất lớn. CareBridge nằm ở giữa: phân loại và điều phối. Không chẩn đoán, nhưng vẫn tự động phân tích dữ liệu để đưa ra thứ tự công việc. Vì vậy rủi ro pháp lý thấp, còn mức độ phù hợp với tuyến y tế cơ sở là cao nhất.',
      bridge: 'Vậy hiệu quả triển khai sẽ được đo bằng gì?',
    },
    {
      n: 'Slide 10', t: 'IMPACT — các chỉ số cần kiểm chứng', time: '5:30–6:05',
      screen: '50–70% thời gian hành chính · can thiệp sớm hơn · giảm biến chứng · giảm tải tuyến trên',
      say: 'Chúng em dự kiến đo bằng bốn chỉ số. Thứ nhất, giảm thời gian hành chính cho việc rà từng hồ sơ. Xin nói rõ: con số 50 đến 70 phần trăm trên màn hình không phải kết quả đã đạt được, mà là khoảng mục tiêu cần kiểm chứng trong pilot. Thứ hai, phát hiện dấu hiệu nguy cơ sớm hơn để can thiệp kịp thời. Thứ ba, giảm các biến chứng như đột quỵ hay biến chứng đái tháo đường. Thứ tư, quản lý được nhiều bệnh nhân hơn ở tuyến cơ sở, qua đó giảm tải cho tuyến trên. Mục tiêu chỉ có một: chuyển từ phản ứng sau sang chăm sóc chủ động.',
      note: 'Bắt buộc nói đây là "mục tiêu". Nói "đã đạt được" thì sẽ bị hỏi bằng chứng ngay.',
      bridge: 'Bây giờ, xin mời quý vị xem bản prototype hoạt động thật.',
    },
  ],
  demoH: 'Slide 11 — DEMO · trình diễn trực tiếp (6:05–8:00)',
  demoIntroScreen: 'Slide DEMO đang hiện mã QR. Nói câu dưới đây rồi mới chuyển sang trình duyệt.',
  demoIntro: 'Bây giờ em xin trình bày bản prototype thật. Quý vị có thể truy cập ngay bằng mã QR trên màn hình. Quét bằng điện thoại sẽ mở đúng màn hình em đang trình bày, quý vị có thể xem cùng. Toàn bộ dữ liệu là dữ liệu mô phỏng, không có bất kỳ thông tin bệnh nhân thật nào.',
  demoSteps: [
    {
      h: '① Danh sách bệnh nhân (0:00–0:20)',
      s: 'Chuyển sang trình duyệt. Không bấm gì. Cuộn bảng xuống một lượt rồi cuộn lên.',
      say: 'Đây là danh sách quản lý bệnh mạn tính của một trạm y tế. 1.240 hồ sơ. Ba nhân viên phụ trách, mỗi người khoảng 413 hồ sơ. Dữ liệu thì có đủ. Nhưng màn hình này không hề cho biết hôm nay cần xem ai trước. Đọc hết sẽ mất 124 giờ. Nên thực tế không ai làm.',
    },
    {
      h: '② Quét tự động ban đêm (0:20–0:38)',
      s: 'Bấm nút ⚡ Chạy quét tự động ban đêm. Nói trong lúc thanh tiến trình chạy.',
      say: 'CareBridge tự quét toàn bộ 1.240 hồ sơ lúc 2 giờ sáng mỗi ngày. Không ai phải mở hồ sơ để việc này diễn ra. Hệ thống đọc xu hướng huyết áp và đường huyết, lịch sử dùng thuốc và lịch hẹn, rồi xếp thứ tự ưu tiên.',
      s2: 'Khi các con số dừng lại, chỉ tay vào màn hình. Sau đó bấm [Mở danh sách ưu tiên →].',
      say2: '1.240 hồ sơ, 18 dấu hiệu bất thường, và 12 người cần quyết định ngay hôm nay.',
    },
    {
      h: '③ Danh sách ưu tiên (0:38–0:55)',
      s: 'Không bấm gì. Chỉ vào các nhãn lý do trên thẻ đầu tiên.',
      say: '1.240 đã thành 12. Và mỗi thẻ đều kèm lý do vì sao là người này. Huyết áp gần nhất 184 trên 106, tăng 19 milimét trong 5 tuần. Không phải một cảnh báo, mà là căn cứ.',
      s2: 'Chỉ vào băng màu cam. Dừng một nhịp ở đây.',
      say2: 'Và 2 trong 12 người này không có lịch hẹn nào. Với cách làm hiện nay, sẽ không ai gọi cho họ.',
    },
    {
      h: '④ Chi tiết bệnh nhân (0:55–1:22)',
      s: 'Bấm vào thẻ đầu tiên. Chỉ vào bảng phân tích điểm.',
      say: 'Mở người đầu tiên. 68 tuổi, tăng huyết áp và đái tháo đường. Có thể thấy rõ 80 điểm đến từ đâu. 30 điểm cho số đo gần nhất, 21 điểm cho xu hướng tăng, 9 điểm cho một lần bỏ hẹn.',
      s2: 'Cuộn nhẹ trong bảng chi tiết, chỉ vào đường nét đứt trên biểu đồ huyết áp.',
      say2: 'Đây là xu hướng huyết áp. Hiện tại là 184. Nếu xu hướng này tiếp tục, sau 4 tuần sẽ là 199. Phát hiện trước khi nó thành biến cố nghĩa là như vậy.',
      s3: 'Chỉ vào thanh Nguy cơ bỏ điều trị ngay phía trên.',
      say3: 'Và hệ thống ước lượng nguy cơ bệnh nhân bỏ điều trị trong 90 ngày tới là 35 phần trăm. Trên màn hình ghi rõ đây là ước lượng theo quy tắc, không phải mô hình đã huấn luyện.',
    },
    {
      h: '⑤ Hành động (1:22–1:40)',
      s: 'Bấm 💬 Gửi nhắc uống thuốc. Cửa sổ xem trước tin nhắn hiện ra.',
      say: 'Hành động diễn ra ngay trên màn hình này. Khi gửi nhắc uống thuốc, nội dung tin nhắn mà bệnh nhân sẽ nhận được hiện ra trước. Không phải chuyển qua lại giữa nhiều hệ thống.',
      s2: 'Bấm [Gửi tin nhắn].',
      say2: 'Tin nhắn được ghi vào nhật ký quyết định, và bệnh nhân này rời khỏi hàng chờ.',
    },
    {
      h: '⑥ Kết phần demo (1:40–1:55)',
      s: 'Không bấm gì. Nhìn về phía khán giả. Nói xong thì quay lại slide 12.',
      say: 'Điều quan trọng là hệ thống này không chẩn đoán. Nó sắp thứ tự công việc và trình bày lý do; còn gọi điện hay đẩy lịch khám lên sớm là quyết định của nhân viên y tế. Dữ liệu thành thứ tự ưu tiên, thứ tự ưu tiên thành chăm sóc sớm hơn. Đó là CareBridge.',
    },
  ],
  closeSlides: [
    {
      n: 'Slide 12', t: 'TEAM — hợp tác Việt Nam và Hàn Quốc', time: '8:00–8:20',
      screen: '7 thành viên và vai trò, UEF • VIETNAM × SOUTH KOREA',
      say: 'Nhóm chúng em là nhóm đa ngành, gồm thành viên Việt Nam và Hàn Quốc. Chúng em chia vai trò trình bày, phát triển nội dung và thiết kế trình chiếu, cùng nhau đi từ xác định vấn đề đến thiết kế giải pháp và dựng prototype. Những góc nhìn khác nhau cùng hướng về một mục tiêu chung: giúp nhân viên y tế cơ sở phát hiện sớm hơn và quản lý bệnh nhân mạn tính hiệu quả hơn.',
      bridge: 'Xin kết thúc phần trình bày.',
    },
    {
      n: 'Slide 13', t: 'Kết · Q&A (giữ mã QR)', time: '8:20–8:45',
      screen: 'Thank You! / Q&A cùng mã QR. Giữ màn hình này trong suốt phần hỏi đáp.',
      say: 'CareBridge không phải một hệ thống chẩn đoán mới. Đây là công cụ hỗ trợ quyết định, kết nối dữ liệu sẵn có để nhân viên y tế nhìn thấy người quan trọng trước. Dữ liệu thành thứ tự ưu tiên, thứ tự ưu tiên thành chăm sóc sớm hơn. Mã QR sẽ được giữ trên màn hình, mời quý vị vừa thử vừa đặt câu hỏi. Em xin cảm ơn quý vị đã lắng nghe.',
    },
  ],
  qaH: 'Hỏi đáp — cách trả lời',
  qaHeaders: ['Câu hỏi', 'Thao tác', 'Trả lời'],
  qa: [
    ['Nếu AI sai thì sao?', 'Mở bệnh nhân → ✕ Không cần can thiệp → chọn lý do', 'Việc bỏ qua cũng được ghi kèm lý do. Khi cùng một lý do lặp lại 2 lần, nó thành đề xuất vận hành, ví dụ「2 lỗi thiết bị đo → kiểm tra máy đo huyết áp tại phường đó」. Con người sửa lại hệ thống.'],
    ['Khác gì EMR hiện nay?', 'Chuyển qua lại nút Danh sách hiện tại ↔ Ưu tiên CareBridge', 'Cùng một dữ liệu. Khác nhau ở chỗ chỉ lưu trữ, hay mỗi đêm quét lại và đưa ra thứ tự làm việc.'],
    ['Căn cứ nào cho việc chạy mỗi đêm?', 'Chỉ vào biểu đồ「Quét ban đêm, 7 ngày gần nhất」', 'Không phải phân tích một lần, mà là tác vụ chạy mỗi đêm. Sáu ngày trước là lịch sử mô phỏng cho demo, điều này ghi rõ trên màn hình.'],
    ['Bảo vệ quyền riêng tư thế nào?', 'Bật Ẩn tên + Nhật ký truy cập', 'Có thể ẩn tên, và mỗi lần mở hồ sơ đều lưu lại ai mở và vào lúc nào.'],
    ['Dữ liệu lấy từ đâu?', 'ⓘ →「Số đo đến từ đâu」', 'Giả định đã đồng bộ số đo tại cộng đồng và tại nhà cùng hệ thống lịch hẹn. Tạo ra luồng đó chính là bước 1, và bản prototype này chưa kết nối với HIS/EMR thật.'],
    ['Đây có phải dữ liệu bệnh nhân thật?', 'ⓘ Cách hoạt động', 'Toàn bộ là dữ liệu mô phỏng, 1.240 hồ sơ sinh ra từ một seed cố định. Điểm nguy cơ được tính thật ngay trên trình duyệt.'],
    ['Cơ sở của con số 50–70%?', 'ⓘ →「Những gì nó không phải」', 'Đó là mục tiêu cần kiểm chứng trong pilot, không phải kết quả đã đo. Giảm biến chứng và giảm tải tuyến trên chỉ đo được trong pilot có nhóm đối chứng.'],
    ['Có thật sự dùng machine learning không?', '—', 'Lớp thứ hai là nơi sẽ áp dụng machine learning; prototype hiện tại chạy bằng quy tắc. Muốn huấn luyện thì cần dữ liệu kết cục, và chúng em dự kiến thu thập trong pilot.'],
  ],
  rulesH: 'Ba điều bắt buộc',
  rules: [
    'Phải nói thành lời「hệ thống không chẩn đoán」. Luận điểm「rủi ro pháp lý thấp」ở slide 9 đứng vững nhờ câu này.',
    'Nói 50–70% là「mục tiêu」. Với slide 8, nói machine learning là「lớp sẽ áp dụng」.',
    'Đọc số chậm, tay chỉ vào màn hình. 1.240 → 18 → 12 là toàn bộ bài nói này.',
  ],
  troubleH: 'Xử lý sự cố',
  troubleHeaders: ['Tình huống', 'Cách xử lý'],
  trouble: [
    ['Mất kết nối internet', 'Cứ tiếp tục. Nếu đã mở sẵn từ trước thì tải lại trang vẫn chạy.'],
    ['Lỡ mở nhầm bệnh nhân khác', 'Nhấn Esc để đóng, dùng phím ↑ ↓ để chuyển.'],
    ['Bị rối thứ tự khi demo', '↺ Đặt lại demo rồi làm lại từ đầu. Chỉ mất 5 giây.'],
    ['Máy tính hoặc máy chiếu hỏng', 'Dùng mã QR ở slide 11:「Mời quý vị mở trên điện thoại」. Cùng một màn hình.'],
    ['Không đủ thời gian', 'Chỉ làm bước ③ và ⑤ rồi sang phần kết ⑥. Có thể rút còn 40 giây.'],
  ],
}

// ============================================================ ASSEMBLE
function build(d, isVi) {
  const scr = isVi ? screenVi : screen
  const kids = []

  kids.push(new Paragraph({
    spacing: { after: 60 },
    children: [new TextRun({ text: d.title, bold: true, size: 40, color: NAVY })],
  }))
  kids.push(new Paragraph({
    spacing: { after: 200 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 10, space: 8, color: TEAL } },
    children: [new TextRun({ text: d.subtitle, size: 19, color: GREY })],
  }))
  for (const [k, v] of d.metas) kids.push(meta(k, v))

  kids.push(h1(d.planH))
  kids.push(table(d.planHeaders, d.plan, [1100, 6000, 1926]))

  kids.push(h1(d.prepH))
  kids.push(...numbered(d.prep))

  kids.push(h1(d.scriptH))
  for (const s of d.slides) {
    kids.push(slideHead(s.n, s.t, s.time))
    kids.push(scr(s.screen))
    kids.push(say(s.say))
    if (s.note) kids.push(note(s.note))
    if (s.bridge) kids.push(bridge(s.bridge))
  }

  kids.push(h1(d.demoH))
  kids.push(scr(d.demoIntroScreen))
  kids.push(say(d.demoIntro))
  for (const st of d.demoSteps) {
    kids.push(new Paragraph({
      spacing: { before: 220, after: 40 },
      children: [new TextRun({ text: st.h, bold: true, size: 23, color: TEAL })],
    }))
    kids.push(scr(st.s))
    kids.push(say(st.say))
    if (st.s2) { kids.push(scr(st.s2)); kids.push(say(st.say2)) }
    if (st.s3) { kids.push(scr(st.s3)); kids.push(say(st.say3)) }
  }

  for (const s of d.closeSlides) {
    kids.push(slideHead(s.n, s.t, s.time))
    kids.push(scr(s.screen))
    kids.push(say(s.say))
    if (s.bridge) kids.push(bridge(s.bridge))
  }

  kids.push(h1(d.qaH))
  kids.push(table(d.qaHeaders, d.qa, [2200, 2400, 4426]))

  kids.push(h1(d.rulesH))
  kids.push(...numbered(d.rules))

  kids.push(h1(d.troubleH))
  kids.push(table(d.troubleHeaders, d.trouble, [2800, 6226]))

  return new Document({
    styles: { default: { document: { run: { font: d.font, size: 20 } } } },
    sections: [{
      properties: {},
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [
              new TextRun({ text: 'CareBridge · GII TEAM 5 · ', size: 16, color: GREY }),
              new TextRun({ children: [PageNumber.CURRENT], size: 16, color: GREY }),
            ],
          })],
        }),
      },
      children: kids,
    }],
  })
}

const OUT = '/Users/jm/Documents/GitHub/CareBridge/docs'
for (const [d, isVi] of [[KO, false], [VI, true]]) {
  Packer.toBuffer(build(d, isVi)).then((buf) => {
    fs.writeFileSync(`${OUT}/${d.file}`, buf)
    console.log('wrote', d.file, buf.length, 'bytes')
  })
}
