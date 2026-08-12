const fs = require('fs')
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, BorderStyle,
  Table, TableRow, TableCell, WidthType, ShadingType, Footer, PageNumber,
} = require('docx')

const TEAL = '108278'
const NAVY = '0C2434'
const GREY = '5A6B73'
const CONTENT_W = 9026 // A4 minus default 1" margins, in DXA

// ---------------------------------------------------------------- building blocks
const h1 = (text) => new Paragraph({
  heading: HeadingLevel.HEADING_1,
  spacing: { before: 360, after: 140 },
  children: [new TextRun({ text, bold: true, size: 30, color: NAVY })],
})

const h2 = (text) => new Paragraph({
  heading: HeadingLevel.HEADING_2,
  spacing: { before: 260, after: 100 },
  children: [new TextRun({ text, bold: true, size: 24, color: TEAL })],
})

const p = (text, opts = {}) => new Paragraph({
  spacing: { after: opts.after ?? 100 },
  indent: opts.indent ? { left: 340 } : undefined,
  children: [new TextRun({ text, size: opts.size ?? 20, color: opts.color ?? '222222', bold: opts.bold })],
})

const meta = (label, text) => new Paragraph({
  spacing: { after: 90 },
  children: [
    new TextRun({ text: `${label}  `, size: 18, bold: true, color: GREY }),
    new TextRun({ text, size: 19, color: '333333' }),
  ],
})

/** A line the presenter reads out loud — set apart so it is findable on stage. */
const say = (text) => new Paragraph({
  spacing: { before: 60, after: 140 },
  indent: { left: 260 },
  border: { left: { style: BorderStyle.SINGLE, size: 18, space: 14, color: TEAL } },
  children: [new TextRun({ text, size: 23, color: NAVY })],
})

const bullets = (items) => items.map((t) => new Paragraph({
  bullet: { level: 0 },
  spacing: { after: 70 },
  children: [new TextRun({ text: t, size: 20 })],
}))

const numbered = (items) => items.map((t, i) => new Paragraph({
  spacing: { after: 70 },
  indent: { left: 340, hanging: 240 },
  children: [
    new TextRun({ text: `${i + 1}. `, size: 20, bold: true, color: TEAL }),
    new TextRun({ text: t, size: 20 }),
  ],
}))

const table = (headers, rows, widths) => new Table({
  columnWidths: widths,
  width: { size: CONTENT_W, type: WidthType.DXA },
  rows: [
    new TableRow({
      tableHeader: true,
      children: headers.map((hText, i) => new TableCell({
        width: { size: widths[i], type: WidthType.DXA },
        shading: { type: ShadingType.CLEAR, fill: 'E7F2F0' },
        margins: { top: 90, bottom: 90, left: 130, right: 130 },
        children: [new Paragraph({ children: [new TextRun({ text: hText, bold: true, size: 18, color: NAVY })] })],
      })),
    }),
    ...rows.map((cells) => new TableRow({
      children: cells.map((cText, i) => new TableCell({
        width: { size: widths[i], type: WidthType.DXA },
        margins: { top: 90, bottom: 90, left: 130, right: 130 },
        children: [new Paragraph({ children: [new TextRun({ text: cText, size: 18 })] })],
      })),
    })),
  ],
})

// ---------------------------------------------------------------- content
const L = {
  ko: {
    file: 'CareBridge_Demo_Script_Korean.docx',
    // Latin stays Calibri everywhere; Hangul falls back to the platform's
    // Korean font (Malgun Gothic on Windows, Apple SD Gothic Neo on macOS).
    font: { ascii: 'Calibri', hAnsi: 'Calibri', eastAsia: 'Malgun Gothic' },
    title: 'CareBridge — 시연 대본',
    subtitle: '지역 보건소를 위한 AI 기반 의사결정 지원 도구 · 5조 · 슬라이드 11 LIVE PROTOTYPE',
    urlLabel: '시연 주소',
    url: 'https://j2min.github.io/carebridge-console/',
    durLabel: '소요 시간',
    dur: '본 시연 약 1분 50초 (질의응답 클릭 별도)',
    tipLabel: '읽는 법',
    tip: '테두리가 있는 문장이 실제로 말할 대사입니다. 그 위의 회색 줄은 무엇을 클릭할지입니다.',

    prepH: '0. 시작 5분 전 준비',
    prep: [
      '브라우저에서 시연 주소를 미리 열어 둡니다. 이때 오프라인 캐시가 저장되어, 이후 와이파이가 끊겨도 동작합니다.',
      'ⓘ 작동 방식을 한 번 열었다 닫습니다. 질의응답 때 바로 열 수 있고, 캐시 예열도 됩니다.',
      '우측 상단 언어를 청중에 맞춰 설정합니다. 영어 발표면 EN.',
      '↺ 데모 초기화를 눌러 리허설 흔적을 지웁니다.',
      '브라우저를 전체화면으로, 확대는 100%, 알림은 끕니다.',
      '슬라이드와 브라우저를 각각 다른 창에 두고 ⌘Tab으로 전환합니다.',
    ],

    mainH: '1. 본 시연 — 6단계',
    steps: [
      {
        h: '① 환자 명부 (0:00–0:20)',
        screen: '클릭 없음. 표를 한 번 아래로 쭉 내렸다가 올립니다.',
        say: '지금 보시는 것은 한 보건소의 만성질환 환자 명부입니다. 1,240건. 담당 인력은 3명, 1인당 413건입니다. 기록은 다 있습니다. 그런데 이 화면에는 오늘 누구를 먼저 봐야 하는지 알려주는 정보가 하나도 없습니다. 전부 확인하려면 124시간이 걸립니다. 그래서 아무도 하지 않습니다.',
      },
      {
        h: '② 야간 자동 스캔 (0:20–0:38)',
        screen: '⚡ 야간 자동 스캔 실행 버튼을 클릭. 진행되는 동안 말합니다.',
        say: 'CareBridge는 매일 새벽 2시에 이 1,240건을 자동으로 훑습니다. 아무도 기록을 열지 않아도 진행됩니다. 혈압과 혈당의 추세를 보고, 복약과 방문 이력을 보고, 순위를 매깁니다.',
        screen2: '숫자가 멈추면 화면을 가리키며 말합니다. 그다음 [우선순위 목록 열기 →]를 클릭합니다.',
        say2: '1,240건 중 이상 신호 18건. 그중 오늘 판단이 필요한 사람은 12명입니다.',
      },
      {
        h: '③ 우선순위 목록 (0:38–0:55)',
        screen: '클릭 없음. 첫 번째 카드의 근거 칩을 가리킵니다.',
        say: '1,240이 12로 줄었습니다. 그리고 각 카드에는 왜 이 사람인지가 함께 붙어 있습니다. 최근 혈압 184에 106, 5주간 19 밀리미터 상승. 경고가 아니라 근거입니다.',
        screen2: '주황색 배너를 가리키며, 여기서 한 박자 쉽니다.',
        say2: '그리고 이 12명 중 2명은 다음 예약이 아예 없습니다. 현행 방식이라면, 아무도 이 사람들에게 연락하지 않습니다.',
      },
      {
        h: '④ 환자 상세 (0:55–1:22)',
        screen: '첫 번째 카드를 클릭합니다. 근거 분해 목록을 가리킵니다.',
        say: '1번 환자를 열어보겠습니다. 68세, 고혈압과 당뇨. 80점이 어디서 나왔는지 항목별로 보입니다. 최근 혈압 30점, 상승 추세 21점, 예약 1회 미방문 9점.',
        screen2: '패널을 조금 스크롤해 혈압 차트의 점선을 가리킵니다.',
        say2: '혈압 추세입니다. 지금 184인데, 이 추세가 유지되면 4주 후 199입니다. 사건이 되기 전에 잡는다는 게 이 뜻입니다.',
        screen3: '바로 위의 치료 이탈 위험 막대를 가리킵니다.',
        say3: '그리고 이 환자가 90일 안에 치료에서 이탈할 위험을 35%로 봅니다. 학습된 모델이 아니라 규칙 기반 추정이라고 화면에 그대로 적어 두었습니다.',
      },
      {
        h: '⑤ 조치 (1:22–1:40)',
        screen: '💬 복약 알림 발송을 클릭하면 문자 미리보기가 뜹니다.',
        say: '조치는 같은 화면에서 합니다. 복약 알림을 누르면 환자에게 실제로 나갈 문자가 먼저 보입니다. 여러 시스템을 오갈 필요가 없습니다.',
        screen2: '[메시지 발송]을 클릭합니다.',
        say2: '발송되면 판단 기록에 남고, 이 환자는 대기열에서 빠집니다.',
      },
      {
        h: '⑥ 마무리 (1:40–1:50)',
        screen: '클릭 없음. 청중을 봅니다.',
        say: '중요한 것은 이 시스템이 진단하지 않는다는 점입니다. 순서를 정하고 근거를 보여줄 뿐, 전화할지 진료를 앞당길지는 보건 인력이 결정합니다. 데이터를 우선순위로, 우선순위를 더 빠른 돌봄으로. 그것이 CareBridge입니다.',
      },
    ],

    qaH: '2. 질문이 나오면 (클릭 한 번씩)',
    qaHeaders: ['질문', '클릭', '대답'],
    qa: [
      ['AI가 틀리면요?', '환자를 열고 ✕ 조치 불필요 → 사유 선택 → 기각 기록', '기각도 사유와 함께 기록됩니다. 같은 사유가 2건 쌓이면 「측정 오류 2건 → 해당 지역 혈압계 점검 필요」처럼 운영 조치로 올라옵니다. 사람이 시스템을 고칩니다.'],
      ['기존 EMR과 뭐가 다른가요?', '상단 기존 방식 ↔ CareBridge 우선순위 토글을 왕복', '같은 데이터입니다. 저장하느냐, 매일 밤 훑어서 순서를 주느냐의 차이입니다.'],
      ['매일 돈다는 근거는?', '상단 「최근 7일 야간 스캔」 막대를 가리키기', '일회성 분석이 아니라 매일 밤 도는 배치입니다. 지난 6일치는 데모용 합성 이력이라고 화면에 적어 두었습니다.'],
      ['개인정보는요?', '이름 가리기 토글 + 하단 접근 기록', '이름은 가릴 수 있고, 기록을 연 사람과 시각이 남습니다.'],
      ['데이터는 어디서 오나요?', '상단 소스 띠 → ⓘ → 「측정값은 어디서 오는가」', '코뮌·가정 측정과 예약 시스템 동기화를 전제합니다. 그 흐름을 만드는 것이 1단계이고, 이 프로토타입은 실제 HIS/EMR에 연결돼 있지 않습니다.'],
      ['진짜 환자 데이터인가요?', 'ⓘ 작동 방식', '전부 합성입니다. 고정 시드로 만든 1,240건이고, 위험 점수는 브라우저에서 실제로 계산됩니다.'],
      ['50~70%의 근거는?', 'ⓘ → 「아닌 것」', '측정된 결과가 아니라 파일럿에서 검증할 목표치입니다. 합병증 감소와 상급병원 부담 감소는 대조군이 있는 파일럿에서만 측정됩니다.'],
    ],

    rulesH: '3. 반드시 지킬 3가지',
    rules: [
      '「진단하지 않습니다」를 반드시 소리 내어 말합니다. 슬라이드 9의 「낮은 법적 위험」 주장이 여기서 성립합니다.',
      '50~70%는 「목표」라고 말합니다. 「달성했다」고 말하는 순간 근거를 요구받습니다.',
      '숫자는 화면을 가리키며 천천히. 1,240 → 18 → 12가 이 발표의 전부입니다.',
    ],
    warn: '주의: 슬라이드 8을 읽을 때 「머신러닝」을 단정적으로 말하면 화면과 어긋납니다. 화면에는 「학습된 모델이 아님」이라고 표시됩니다. 「머신러닝을 적용할 계층이고, 프로토타입에서는 규칙 기반으로 구현했습니다」로 말하십시오.',

    troubleH: '4. 사고 대응',
    troubleHeaders: ['상황', '대응'],
    trouble: [
      ['인터넷이 끊겼다', '그대로 진행합니다. 미리 열어 두었다면 새로고침해도 동작합니다.'],
      ['실수로 다른 환자를 열었다', 'Esc로 닫고 ↑ ↓ 키로 이동합니다.'],
      ['순서가 꼬였다', '↺ 데모 초기화 → 처음부터. 5초면 됩니다.'],
      ['노트북이나 프로젝터가 안 된다', '슬라이드 11의 QR로 「각자 휴대폰에서 열어보세요」. 같은 화면이 뜹니다.'],
    ],
  },

  vi: {
    file: 'CareBridge_Demo_Script_Vietnamese.docx',
    font: 'Calibri',
    title: 'CareBridge — Kịch bản demo',
    subtitle: 'Công cụ hỗ trợ quyết định tích hợp AI cho trạm y tế · Nhóm 05 · Slide 11 LIVE PROTOTYPE',
    urlLabel: 'Địa chỉ demo',
    url: 'https://j2min.github.io/carebridge-console/',
    durLabel: 'Thời lượng',
    dur: 'Phần demo khoảng 1 phút 50 giây (chưa tính thao tác khi hỏi đáp)',
    tipLabel: 'Cách đọc',
    tip: 'Câu có viền bên trái là lời nói ra. Dòng xám phía trên là thao tác cần bấm.',

    prepH: '0. Chuẩn bị 5 phút trước khi bắt đầu',
    prep: [
      'Mở sẵn địa chỉ demo trên trình duyệt. Bộ nhớ đệm ngoại tuyến được lưu lúc này, nên sau đó mất wifi vẫn chạy được.',
      'Mở rồi đóng ⓘ Cách hoạt động một lần, để lúc hỏi đáp mở ra ngay.',
      'Đặt ngôn ngữ ở góc trên bên phải theo khán giả. Trình bày tiếng Anh thì chọn EN.',
      'Bấm ↺ Đặt lại demo để xoá dấu vết chạy thử.',
      'Để trình duyệt toàn màn hình, mức phóng 100%, tắt thông báo.',
      'Để slide và trình duyệt ở hai cửa sổ riêng, chuyển qua lại bằng ⌘Tab.',
    ],

    mainH: '1. Phần demo — 6 bước',
    steps: [
      {
        h: '① Danh sách bệnh nhân (0:00–0:20)',
        screen: 'Không bấm gì. Cuộn bảng xuống một lượt rồi cuộn lên.',
        say: 'Đây là danh sách quản lý bệnh mạn tính của một trạm y tế. 1.240 hồ sơ. Ba nhân viên phụ trách, mỗi người khoảng 413 hồ sơ. Dữ liệu thì có đủ. Nhưng màn hình này không hề cho biết hôm nay cần xem ai trước. Đọc hết sẽ mất 124 giờ. Nên thực tế không ai làm.',
      },
      {
        h: '② Quét tự động ban đêm (0:20–0:38)',
        screen: 'Bấm nút ⚡ Chạy quét tự động ban đêm. Nói trong lúc thanh tiến trình chạy.',
        say: 'CareBridge tự quét toàn bộ 1.240 hồ sơ lúc 2 giờ sáng mỗi ngày. Không ai phải mở hồ sơ để việc này diễn ra. Hệ thống đọc xu hướng huyết áp và đường huyết, lịch sử dùng thuốc và lịch hẹn, rồi xếp thứ tự ưu tiên.',
        screen2: 'Khi các con số dừng lại, chỉ tay vào màn hình. Sau đó bấm [Mở danh sách ưu tiên →].',
        say2: '1.240 hồ sơ, 18 dấu hiệu bất thường, và 12 người cần quyết định ngay hôm nay.',
      },
      {
        h: '③ Danh sách ưu tiên (0:38–0:55)',
        screen: 'Không bấm gì. Chỉ vào các nhãn lý do trên thẻ đầu tiên.',
        say: '1.240 đã thành 12. Và mỗi thẻ đều kèm lý do vì sao là người này. Huyết áp gần nhất 184 trên 106, tăng 19 milimét trong 5 tuần. Không phải một cảnh báo, mà là căn cứ.',
        screen2: 'Chỉ vào băng màu cam. Dừng một nhịp ở đây.',
        say2: 'Và 2 trong 12 người này không có lịch hẹn nào. Với cách làm hiện nay, sẽ không ai gọi cho họ.',
      },
      {
        h: '④ Chi tiết bệnh nhân (0:55–1:22)',
        screen: 'Bấm vào thẻ đầu tiên. Chỉ vào bảng phân tích điểm.',
        say: 'Mở người đầu tiên. 68 tuổi, tăng huyết áp và đái tháo đường. Có thể thấy rõ 80 điểm đến từ đâu. 30 điểm cho số đo gần nhất, 21 điểm cho xu hướng tăng, 9 điểm cho một lần bỏ hẹn.',
        screen2: 'Cuộn nhẹ trong bảng chi tiết, chỉ vào đường nét đứt trên biểu đồ huyết áp.',
        say2: 'Đây là xu hướng huyết áp. Hiện tại là 184. Nếu xu hướng này tiếp tục, sau 4 tuần sẽ là 199. Phát hiện trước khi nó thành biến cố nghĩa là như vậy.',
        screen3: 'Chỉ vào thanh Nguy cơ bỏ điều trị ngay phía trên.',
        say3: 'Và hệ thống ước lượng nguy cơ bệnh nhân bỏ điều trị trong 90 ngày tới là 35%. Trên màn hình ghi rõ đây là ước lượng theo quy tắc, không phải mô hình đã huấn luyện.',
      },
      {
        h: '⑤ Hành động (1:22–1:40)',
        screen: 'Bấm 💬 Gửi nhắc uống thuốc. Cửa sổ xem trước tin nhắn hiện ra.',
        say: 'Hành động diễn ra ngay trên màn hình này. Khi gửi nhắc uống thuốc, nội dung tin nhắn mà bệnh nhân sẽ nhận được hiện ra trước. Không phải chuyển qua lại giữa nhiều hệ thống.',
        screen2: 'Bấm [Gửi tin nhắn].',
        say2: 'Tin nhắn được ghi vào nhật ký quyết định, và bệnh nhân này rời khỏi hàng chờ.',
      },
      {
        h: '⑥ Kết (1:40–1:50)',
        screen: 'Không bấm gì. Nhìn về phía khán giả.',
        say: 'Điều quan trọng là hệ thống này không chẩn đoán. Nó sắp thứ tự công việc và trình bày lý do; còn gọi điện hay đẩy lịch khám lên sớm là quyết định của nhân viên y tế. Dữ liệu thành thứ tự ưu tiên, thứ tự ưu tiên thành chăm sóc sớm hơn. Đó là CareBridge.',
      },
    ],

    qaH: '2. Khi có câu hỏi (mỗi câu một thao tác)',
    qaHeaders: ['Câu hỏi', 'Thao tác', 'Trả lời'],
    qa: [
      ['Nếu AI sai thì sao?', 'Mở bệnh nhân → ✕ Không cần can thiệp → chọn lý do → ghi nhận', 'Việc bỏ qua cũng được ghi kèm lý do. Khi cùng một lý do lặp lại 2 lần, nó thành đề xuất vận hành, ví dụ「2 lỗi thiết bị đo → kiểm tra máy đo huyết áp tại phường đó」. Con người sửa lại hệ thống.'],
      ['Khác gì EMR hiện nay?', 'Chuyển qua lại nút Danh sách hiện tại ↔ Ưu tiên CareBridge', 'Cùng một dữ liệu. Khác nhau ở chỗ chỉ lưu trữ, hay mỗi đêm quét lại và đưa ra thứ tự làm việc.'],
      ['Căn cứ nào cho việc chạy mỗi đêm?', 'Chỉ vào biểu đồ「Quét ban đêm, 7 ngày gần nhất」', 'Không phải phân tích một lần, mà là tác vụ chạy mỗi đêm. Sáu ngày trước là lịch sử mô phỏng cho demo, điều này ghi rõ trên màn hình.'],
      ['Còn quyền riêng tư?', 'Bật Ẩn tên + Nhật ký truy cập ở dưới', 'Có thể ẩn tên, và mỗi lần mở hồ sơ đều lưu lại ai mở và vào lúc nào.'],
      ['Dữ liệu lấy từ đâu?', 'Băng nguồn dữ liệu trên cùng → ⓘ →「Số đo đến từ đâu」', 'Giả định đã đồng bộ số đo tại cộng đồng và tại nhà cùng hệ thống lịch hẹn. Tạo ra luồng đó chính là bước 1, và bản prototype này chưa kết nối với HIS/EMR thật.'],
      ['Đây có phải dữ liệu bệnh nhân thật?', 'ⓘ Cách hoạt động', 'Toàn bộ là dữ liệu mô phỏng, 1.240 hồ sơ sinh ra từ một seed cố định. Điểm nguy cơ được tính thật ngay trên trình duyệt.'],
      ['Cơ sở của con số 50–70%?', 'ⓘ →「Những gì nó không phải」', 'Đó là mục tiêu cần kiểm chứng trong pilot, không phải kết quả đã đo. Giảm biến chứng và giảm tải tuyến trên chỉ đo được trong pilot có nhóm đối chứng.'],
    ],

    rulesH: '3. Ba điều bắt buộc',
    rules: [
      'Phải nói thành lời「hệ thống không chẩn đoán」. Luận điểm「rủi ro pháp lý thấp」ở slide 9 đứng vững nhờ câu này.',
      'Nói 50–70% là「mục tiêu」. Nói「đã đạt được」thì sẽ bị hỏi bằng chứng ngay.',
      'Đọc số chậm, tay chỉ vào màn hình. 1.240 → 18 → 12 là toàn bộ bài nói này.',
    ],
    warn: 'Lưu ý: khi đọc slide 8, đừng khẳng định dứt khoát「machine learning」, vì trên màn hình ghi rõ「không phải mô hình đã huấn luyện」. Hãy nói: đây là lớp sẽ áp dụng machine learning, còn trong prototype chúng tôi hiện thực bằng quy tắc.',

    troubleH: '4. Xử lý sự cố',
    troubleHeaders: ['Tình huống', 'Cách xử lý'],
    trouble: [
      ['Mất kết nối internet', 'Cứ tiếp tục. Nếu đã mở sẵn từ trước thì tải lại trang vẫn chạy.'],
      ['Lỡ mở nhầm bệnh nhân khác', 'Nhấn Esc để đóng, dùng phím ↑ ↓ để chuyển.'],
      ['Bị rối thứ tự', '↺ Đặt lại demo rồi làm lại từ đầu. Chỉ mất 5 giây.'],
      ['Máy tính hoặc máy chiếu hỏng', 'Dùng mã QR ở slide 11:「Mời mọi người mở trên điện thoại」. Cùng một màn hình.'],
    ],
  },
}

// ---------------------------------------------------------------- assemble
function build(d) {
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
  kids.push(meta(d.urlLabel, d.url))
  kids.push(meta(d.durLabel, d.dur))
  kids.push(meta(d.tipLabel, d.tip))

  kids.push(h1(d.prepH))
  kids.push(...numbered(d.prep))

  kids.push(h1(d.mainH))
  for (const s of d.steps) {
    kids.push(h2(s.h))
    kids.push(p(s.screen, { size: 18, color: GREY, after: 40 }))
    kids.push(say(s.say))
    if (s.screen2) {
      kids.push(p(s.screen2, { size: 18, color: GREY, after: 40 }))
      kids.push(say(s.say2))
    }
    if (s.screen3) {
      kids.push(p(s.screen3, { size: 18, color: GREY, after: 40 }))
      kids.push(say(s.say3))
    }
  }

  kids.push(h1(d.qaH))
  kids.push(table(d.qaHeaders, d.qa, [2100, 2600, 4326]))

  kids.push(h1(d.rulesH))
  kids.push(...numbered(d.rules))
  kids.push(new Paragraph({
    spacing: { before: 140, after: 100 },
    indent: { left: 260 },
    border: { left: { style: BorderStyle.SINGLE, size: 18, space: 14, color: 'D9822B' } },
    children: [new TextRun({ text: d.warn, size: 19, color: '7A4A12' })],
  }))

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
              new TextRun({ text: 'CareBridge · ', size: 16, color: GREY }),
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
for (const key of ['ko', 'vi']) {
  const d = L[key]
  Packer.toBuffer(build(d)).then((buf) => {
    fs.writeFileSync(`${OUT}/${d.file}`, buf)
    console.log('wrote', d.file, buf.length, 'bytes')
  })
}
