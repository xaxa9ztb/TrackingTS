// Song ngữ Việt – Anh cho Hồ sơ Dự án (tools/tiendotm/hsbi.js): bộ nhớ dịch, nhãn – giá trị, dữ liệu riêng,
// số tiền bằng chữ, trường số trang, thứ tự phần tử settings.xml và độ phủ dịch của mọi công văn với dữ liệu mẫu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const B = require('../../tools/tiendotm/hsbi.js');
const L = require('../../tools/tiendotm/hsletters.js');
const HAS_VI = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;

test('bộ nhớ dịch: câu y hệt, chữ dạng dấu tổ hợp (NFD) trong file Word mẫu vẫn khớp', () => {
  const vi = '1. Thời gian, địa điểm tiến hành kiểm tra:';
  assert.equal(B.tr(vi), '1. Time and place of inspection:');
  assert.equal(B.tr(vi.normalize('NFD')), '1. Time and place of inspection:');
});

test('nhãn: giá trị — dịch nhãn, giữ tên / địa chỉ, dịch giá trị khi có trong bộ nhớ dịch', () => {
  assert.equal(B.tr('Địa chỉ: Số 1 Đường Mẫu'), 'Address: No 1, Mau Street');   // địa chỉ: dịch sang tiếng Anh
  assert.equal(B.tr('a. Đại diện Chủ đầu tư: Công ty Cổ phần Mẫu'), "a. Owner's representative: Công ty Cổ phần Mẫu");
  assert.equal(B.tr('Bên giao: CHI NHÁNH CÔNG TY TNHH SCHINDLER VIỆT NAM TẠI HÀ NỘI'), 'Handed over by: SCHINDLER VIETNAM LTD. – HANOI BRANCH');
  assert.match(B.tr('HẠNG MỤC: CUNG CẤP VÀ THI CÔNG LẮP ĐẶT THANG MÁY'), /^WORK ITEM: SUPPLY AND INSTALLATION OF LIFTS$/);
  // chức vụ trong câu mẫu được dịch theo
  assert.equal(B.tr('- Ông/Bà: Trần Văn B Chức vụ: Phó Giám đốc'), '- Mr./Ms.: Trần Văn B Position: Deputy Director');
});

test('mẫu ngắn không "nuốt" câu dài; mẫu có 2 chỗ trống liền nhau bị loại khỏi bộ nhớ dịch', () => {
  assert.equal(B.tr('Thang máy P1'), 'Lift P1');
  assert.equal(B.tr('Thang máy chở khách tải trọng lớn đặt tại khối đế của toà nhà phía đông'), null);
  const TM = require('../../tools/tiendotm/hsbi-tm.js').TM;
  assert.ok(!TM.some(([v]) => /\{\*\}\s*\{\*\}/.test(v)));
});

test('dữ liệu riêng (tên người, công ty, mã hồ sơ, số hợp đồng) không cần dòng tiếng Anh', () => {
  for (const t of ['Trần Văn B', 'Công ty Cổ phần Đầu tư Mẫu', 'SCH/YCNT/VLĐV/01', 'HĐ-123/2026/SCH', 'Toà nhà Văn phòng Mẫu A', 'Ban Quản lý dự án Mẫu; Công ty Tư vấn Giám sát Mẫu'])
    assert.ok(B.isData(t), t);
  for (const t of ['Phó Giám đốc', 'Lắp đặt thiết bị', 'Đồng ý nghiệm thu']) assert.ok(!B.isData(t), t);
});

test('số tiền bằng chữ → tiếng Anh: khớp số của hàm đọc số tiền trong công văn', () => {
  const vals = [1, 5, 10, 11, 15, 21, 24, 25, 101, 105, 1015, 1000004, 45000000, 57240000, 1205015000, 2000000001];
  for (let i = 0; i < 300; i++) vals.push(Math.floor(Math.random() * 5e11));
  for (const v of vals) assert.equal(B._viNum(L.docSo(v).replace(/\s*đồng.*$/, '')), v, String(v));
  assert.equal(B.tr('Bằng chữ: Năm mươi bảy triệu hai trăm bốn mươi nghìn đồng.'), 'In words: Fifty-seven million two hundred and forty thousand Vietnam dong.');
});

test('đoạn nhiều dòng: dịch từng dòng (số công văn dưới tên công ty)', () => {
  const xml = '<w:body><w:p><w:r><w:t>CÔNG TY TNHH SCHINDLER VIỆT NAM</w:t></w:r><w:r><w:br/><w:t>Số: 120/2026/SCH-HN</w:t></w:r></w:p></w:body>';
  const out = B.apply(xml);
  assert.match(out, /SCHINDLER VIETNAM LTD\./); assert.match(out, /No\.: 120\/2026\/SCH-HN/);
});

test('chân trang có trường số trang: dòng tiếng Anh dùng lại PAGE / SECTIONPAGES, không chép cứng số', () => {
  const fld = (code, v) => `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText> ${code} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>${v}</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>`;
  const xml = `<w:ftr><w:p><w:r><w:t xml:space="preserve">Phiếu đề nghị nghiệm thu số SCH/YCNT/VLĐV/01 – Trang </w:t></w:r>${fld('PAGE', 1)}<w:r><w:t>/</w:t></w:r>${fld('SECTIONPAGES', 1)}</w:p></w:ftr>`;
  const out = B.apply(xml);
  assert.equal((out.match(/SECTIONPAGES/g) || []).length, 2, 'dòng tiếng Anh có trường SECTIONPAGES riêng');
  assert.equal((out.match(/> PAGE </g) || []).length, 2);
  assert.match(out, /Request for acceptance No\. SCH\/YCNT\/VLĐV\/01 – Page /);
});

test('settings.xml: doNotExpandShiftReturn chèn đúng thứ tự lược đồ trong w:compat', () => {
  assert.equal(B._compat('<w:settings><w:compat><w:noLeading/><w:useFELayout/></w:compat></w:settings>'),
    '<w:settings><w:compat><w:noLeading/><w:doNotExpandShiftReturn/><w:useFELayout/></w:compat></w:settings>');
  assert.equal(B._compat('<w:settings><w:zoom/></w:settings>'), '<w:settings><w:zoom/></w:settings>', 'không có w:compat thì để nguyên');
});

test('thu gọn: dòng cao cố định (exact) thu theo cỡ chữ, dòng auto không thấp hơn 1 dòng đơn', () => {
  const x = B.shrink('<w:spacing w:line="259" w:lineRule="exact"/><w:spacing w:before="120" w:line="276" w:lineRule="auto"/><w:sz w:val="26"/>', 0.9, 0.87);
  assert.match(x, /w:line="233" w:lineRule="exact"/); assert.match(x, /w:before="108" w:line="240"/); assert.match(x, /w:sz w:val="23"/);
});

test('mọi công văn / biên bản với dữ liệu mẫu: không còn đoạn tiếng Việt thiếu bản dịch, dòng tiếng Anh không lẫn câu tiếng Việt', () => {
  const I = { congTrinh: 'Toà nhà Văn phòng Mẫu A', diaDiem: 'Số 1 Đường Mẫu, Hà Nội', chuDauTu: 'Công ty Cổ phần Đầu tư Mẫu', cdtDiaChi: 'Tầng 5, Toà nhà Mẫu B', soHD: 'HĐ-123/2026/SCH', ngayHD: '2026-03-01',
    soThang: '02', nguoiKy: 'NGUYỄN VĂN A', chucVuKy: 'Quản lý dự án', pmTen: 'Nguyễn Văn A', pmDT: '0900000000', tvgs: 'Công ty Tư vấn Giám sát Mẫu', banQLDA: 'Ban Quản lý dự án Mẫu' };
  const miss = new Map();
  for (const d of L.LETTERS) {
    const f = { ngay: '2026-11-12', so: '12/2026/SCH' };
    (d.fields || []).forEach((x) => { f[x.k] = x.type === 'date' ? '2026-12-01' : (x.def || (x.options ? (x.options[0].v || x.options[0]) : '')); });
    B.apply(L.compose(d, I, f), { report: (r) => r.missing.forEach((m) => miss.set(m, d.id)) });
    const en = (B.apply(L.compose(d, I, f)).match(/<w:color w:val="404040"\/>[\s\S]*?<\/w:r>/g) || []).map((r) => r.replace(/<[^>]+>/g, ''));
    en.forEach((t) => { const left = t.replace(/Toà nhà Văn phòng Mẫu A|Công ty Cổ phần Đầu tư Mẫu|Công ty Tư vấn Giám sát Mẫu|Ban Quản lý dự án Mẫu|Số 1 Đường Mẫu, Hà Nội|Số 1 Đường Mẫu|Tầng 5, Toà nhà Mẫu B|NGUYỄN VĂN A|Nguyễn Văn A|HĐ-123\/2026\/SCH|Hà Nội/g, '');
      assert.ok(!HAS_VI.test(left), d.id + ': ' + t); });
  }
  assert.deepEqual([...miss.keys()], [], 'đoạn chưa dịch: ' + JSON.stringify([...miss]));
});

test('mục có số thứ tự: dòng tiếng Anh không lặp lại số (1., a., II., 3.1, (2)), số đo đầu câu giữ nguyên', () => {
  assert.equal(B.dropNum('1. Thời gian, địa điểm:', '1. Time and place:'), 'Time and place:');
  assert.equal(B.dropNum('a. Đại diện Chủ đầu tư: X', "a. Owner's representative: X"), "Owner's representative: X");
  assert.equal(B.dropNum('II. Căn cứ pháp lý', 'II. Legal basis'), 'Legal basis');
  assert.equal(B.dropNum('3.1 CÔNG TÁC VỆ SINH', '3.1 SITE CLEANLINESS'), 'SITE CLEANLINESS');
  assert.equal(B.dropNum('(2) Bên Mua', '(2) Buyer'), 'Buyer');
  assert.equal(B.dropNum('1.5 tấn', '1.5 tonnes'), '1.5 tonnes');
  assert.equal(B.dropNum('- Chủ đầu tư: X', '- Owner: X'), '- Owner: X');
  const out = B.apply('<w:body><w:p><w:r><w:t>1. Thời gian, địa điểm tiến hành kiểm tra:</w:t></w:r></w:p></w:body>');
  assert.match(out, />Time and place of inspection:</); assert.doesNotMatch(out, />1\. Time/);
});

test('khối ký song ngữ: tiếng Anh nằm ngay dưới từng dòng tiếng Việt, tên giữ nguyên; ô tích dịch từng lựa chọn; cột tab giữ tab', () => {
  const sig = '<w:body><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>TM. CHI NHÁNH CÔNG TY TNHH SCHINDLER VIỆT NAM TẠI HÀ NỘI</w:t></w:r><w:r><w:rPr><w:b/></w:rPr><w:br/><w:t>Quản lý dự án</w:t></w:r><w:r><w:rPr><w:b/></w:rPr><w:br/><w:br/><w:br/><w:t>NGUYỄN VĂN A</w:t></w:r></w:p></w:body>';
  const t = B.apply(sig).replace(/<w:rPr>[\s\S]*?<\/w:rPr>/g, '').replace(/<w:br\/>/g, '\n').replace(/<[^>]+>/g, '');
  assert.match(t, /^TM\. CHI NHÁNH[^\n]*\nFOR AND ON BEHALF OF SCHINDLER VIETNAM LTD\. – HANOI BRANCH\nQuản lý dự án\nProject Manager\n\n\nNGUYỄN VĂN A$/);
  // chức vụ một dòng, canh giữa: không ghép "VN / EN"
  assert.doesNotMatch(B.apply('<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:t>Phó Giám đốc</w:t></w:r></w:p>'), /> \/ </);
  const box = B.apply('<w:p><w:r><w:t>XÁC NHẬN CỦA KHÁCH HÀNG</w:t></w:r><w:r><w:br/><w:t>☐ Đồng ý ☐ Ý kiến khác:</w:t></w:r></w:p>');
  assert.match(box, /CUSTOMER'S CONFIRMATION[\s\S]*☐ Đồng ý ☐ Ý kiến khác:[\s\S]*☐ Agreed\s+☐ Other comments:/);
  const tab = B.apply('<w:p><w:r><w:t xml:space="preserve">   Đại diện Chủ đầu tư</w:t></w:r><w:r><w:tab/><w:t>Đại diện Nhà thầu</w:t></w:r></w:p>');
  assert.match(tab, /Owner's representative<\/w:t><w:tab\/><w:t xml:space="preserve">Contractor's representative/);
});

test('mã hồ sơ in hoa (SCH/YCNT/HTHM/01) không bị coi là dòng tiếng Anh — ô bên cạnh vẫn được dịch; chân trang địa chỉ không dịch', () => {
  const x = '<w:tbl><w:tr><w:tc><w:p><w:r><w:t>Phiếu đề nghị nghiệm thu</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>SCH/YCNT/HTHM/01</w:t></w:r></w:p></w:tc></w:tr></w:tbl>';
  assert.match(B.apply(x), /Request for acceptance/);
  for (const l of ['Schindler Việt Nam Ltd.', 'Lầu 18, Tòa nhà Melinh Point', 'Số 2 đường Ngô Đức Kế, P. Sài Gòn,', 'Tp. Hồ Chí Minh, Việt Nam', 'www.schindler.vn'])
    assert.doesNotMatch(B.apply(`<w:ftr><w:p><w:r><w:t>${l}</w:t></w:r></w:p></w:ftr>`), /404040/, l);
});

test('chức vụ người tham gia: dịch theo vai trò + phần bổ nghĩa; danh xưng Ông / Bà', () => {
  const cases = {
    'Chức vụ: Trưởng phòng Dịch vụ Kỹ thuật Nhà máy': 'Position: Head of Factory Technical Service Department',
    'Chức vụ: Giám Đốc Dự Án': 'Position: Project Director',
    'Chức vụ: Giám Sát trưởng': 'Position: Chief Supervisor',
    'Chức vụ: Kỹ sư dự án toà nhà': 'Position: Building Project Engineer',
    'Chức vụ: Giám Sát cơ điện': 'Position: M&E Supervisor',
    'Chức vụ: Phó Giám đốc Chi nhánh': 'Position: Deputy Branch Director',
    'Chức vụ: Chỉ huy trưởng công trường': 'Position: Site Manager',
    '- Ông/Bà: Nguyễn Văn A': '- Mr./Ms.: Nguyễn Văn A',
    '- Ông: Trần Văn B': '- Mr.: Trần Văn B',
    '- Bà: Lê Thị C': '- Ms.: Lê Thị C',
  };
  for (const [vi, en] of Object.entries(cases)) assert.equal(B.tr(vi), en, vi);
  assert.equal(B.tr('Chức vụ: Nguyễn văn'), 'Position: Nguyễn văn', 'không phải chức vụ → giữ nguyên');
});

test('dòng "- Ông/Bà: … ⇥ Chức vụ: …": dòng tiếng Anh giữ tab → "Position" thẳng cột với "Chức vụ"', () => {
  const p = '<w:p><w:pPr><w:tabs><w:tab w:val="left" w:pos="3600"/></w:tabs></w:pPr><w:r><w:t xml:space="preserve">- Ông: Trần Văn B</w:t></w:r><w:r><w:tab/><w:t xml:space="preserve">Chức vụ: Giám Sát cơ điện</w:t></w:r></w:p>';
  const out = B.apply(p), en = out.slice(out.indexOf('<w:br/>'));
  assert.ok(/Mr\.: Trần Văn B<\/w:t>(?:<\/w:r><w:r>[\s\S]*?)?<w:tab\/>[\s\S]*Position: M&amp;E Supervisor|Mr\.: Trần Văn B[\s\S]*<w:tab\/>[\s\S]*Position: M&amp;E Supervisor/.test(en), en);
});

test('dòng ngày tháng: song ngữ ngay trong dòng (ngày/date … tháng/month … năm/year …), địa danh giữ nguyên, không thêm dòng tiếng Anh', () => {
  const p = '<w:p><w:r><w:rPr><w:i/></w:rPr><w:t xml:space="preserve">Hà Nội, ngày ..... tháng ..... năm 2026</w:t></w:r></w:p>';
  const out = B.apply(p);
  assert.ok(out.includes('Hà Nội, ngày/date ..... tháng/month ..... năm/year 2026'), out);
  assert.ok(!out.includes('<w:br/>') && !/Hanoi/.test(out));
  assert.equal(B.apply(out), out, 'chạy lại không lặp "/date"');
  const q = '<w:p><w:r><w:t xml:space="preserve">Ngày ....... tháng ....... năm .......</w:t></w:r></w:p>';
  assert.ok(B.apply(q).includes('Ngày/date ....... tháng/month ....... năm/year .......'));
});

test('dòng ngày song ngữ trong ô hẹp (đầu công văn): chuyển xuống dưới bảng, căn phải, vẫn 1 dòng', () => {
  const tb = '<w:tbl><w:tr><w:tc><w:tcPr><w:tcW w:w="5200" w:type="dxa"/></w:tcPr><w:p><w:r><w:t>Số: 1/2026</w:t></w:r></w:p></w:tc><w:tc><w:tcPr><w:tcW w:w="3826" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:jc w:val="right"/></w:pPr><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">Hà Nội, ngày 01 tháng 12 năm 2026</w:t></w:r></w:p></w:tc></w:tr></w:tbl>';
  const out = B.apply(tb), end = out.indexOf('</w:tbl>');
  assert.ok(end > 0 && out.slice(end).includes('ngày/date 01 tháng/month 12 năm/year 2026'), out);
  assert.ok(!out.slice(0, end).includes('ngày/date'));
  assert.ok(/<w:tcW w:w="3826"[^>]*\/><\/w:tcPr><w:p>/.test(out), 'ô vẫn có đoạn (trống)');
});

test('dòng điền giờ / ngày: song ngữ ngay trong dòng (Bắt đầu/Start: … giờ/hour … ngày/date …)', () => {
  const one = (t) => B.apply('<w:p><w:r><w:t xml:space="preserve">' + t + '</w:t></w:r></w:p>').replace(/<[^>]+>/g, '');
  assert.equal(one('Bắt đầu: ….. giờ ….. ngày ….. tháng ….. năm 2026'), 'Bắt đầu/Start: ….. giờ/hour ….. ngày/date ….. tháng/month ….. năm/year 2026');
  assert.equal(one('- Kết thúc: vào lúc …….. giờ……  phút, ngày ……… tháng …… năm 20..'), '- Kết thúc/End: vào lúc/at …….. giờ/hour……  phút/min, ngày/date ……… tháng/month …… năm/year 20..');
  assert.equal(one('Thời gian huấn luyện: ……h…… đến ……h……, ngày 01 tháng 12 năm 2026.'), 'Thời gian huấn luyện/Training time: ……h…… đến/to ……h……, ngày/date 01 tháng/month 12 năm/year 2026.');
  assert.equal(one('..... giờ .....'), '..... giờ/hour .....');
  assert.ok(one('- Hợp đồng số HĐ-1 ký ngày 01 tháng 3 năm 2026').includes('Contract No.'), 'câu văn có ngày: vẫn dịch dòng riêng');
});

test('địa chỉ / địa điểm: dịch sang tiếng Anh (tên riêng bỏ dấu, đơn vị hành chính đặt sau tên)', () => {
  const cases = {
    'Địa điểm: Số 1 Đường Mẫu, Quận Mẫu, Hà Nội': 'Location: No 1, Mau Street, Mau District, Ha Noi City',
    'Số 1 Đường Mẫu, Quận Mẫu, Hà Nội': 'No 1, Mau Street, Mau District, Ha Noi City',
    'Địa chỉ: Tầng 5, Toà nhà Mẫu B, Hà Nội': 'Address: Floor 5, Mau B Building, Ha Noi City',
    'Số 2 đường Ngô Đức Kế, P. Sài Gòn, Tp. Hồ Chí Minh, Việt Nam': 'No 2, Ngo Duc Ke Street, Sai Gon Ward, Ho Chi Minh City, Vietnam',
    'Lô A1, KCN Quế Võ, Phường Phương Liễu, Thị xã Quế Võ, Tỉnh Bắc Ninh': 'Lot A1, Que Vo Industrial Park, Phuong Lieu Ward, Que Vo Town, Bac Ninh Province',
    'Số 10 ngõ 5 phố Huế, Quận Hai Bà Trưng, Thành phố Hà Nội': 'No 10, Lane 5, Hue Street, Hai Ba Trung District, Ha Noi City',
    'Quận 1, TP. Hồ Chí Minh': 'District 1, Ho Chi Minh City',
  };
  for (const [vi, en] of Object.entries(cases)) assert.equal(B.tr(vi), en, vi);
  for (const vi of ['Toà nhà Văn phòng Mẫu A', 'Công ty Cổ phần Đầu tư Mẫu']) assert.equal(B.addrEn(vi), null, vi);
  // chân trang (địa chỉ trụ sở in sẵn): không thêm dòng tiếng Anh
  const f = '<w:ftr><w:p><w:r><w:t>Số 2 đường Ngô Đức Kế, P. Sài Gòn, Tp. Hồ Chí Minh, Việt Nam</w:t></w:r></w:p></w:ftr>';
  assert.equal(B.apply(f, { part: 'word/footer2.xml' }), f);
});

test('dự án nhiều công trình: công văn có dòng "Dự án" + "Công trình"; câu ghi "công trình X thuộc dự án Y"; song ngữ không trùng "Project"', () => {
  const I = { duAn: 'Khu Đô Thị Mẫu', congTrinh: 'Toà nhà A1', diaDiem: 'Số 1 Đường Mẫu, Hà Nội', chuDauTu: 'Công ty Cổ phần Đầu tư Mẫu', soHD: 'HĐ-1/2026', ngayHD: '2026-03-01', nguoiKy: 'NGUYỄN VĂN A', chucVuKy: 'Quản lý dự án' };
  const txt = (x) => (x.match(/<w:t(?=[\s>])[^>]*>[^<]*<\/w:t>/g) || []).map((m) => m.replace(/<[^>]+>/g, '')).join('|');
  const miss = new Map();
  for (const d of L.LETTERS) {
    const f = { ngay: '2026-11-12', so: '12/2026/SCH' };
    (d.fields || []).forEach((x) => { f[x.k] = x.type === 'date' ? '2026-12-01' : (x.def || (x.options ? (x.options[0].v || x.options[0]) : '')); });
    const x = L.compose(d, I, f), t = txt(x);
    assert.ok(t.includes('Khu Đô Thị Mẫu') && t.includes('Toà nhà A1'), d.id + ': thiếu dự án / công trình');
    assert.ok(!/công trình Toà nhà A1(?! thuộc dự án)/.test(t.replace(/\|/g, '')), d.id + ': câu chưa ghi "thuộc dự án"');
    const bi = txt(B.apply(x, { report: (r) => r.missing.forEach((m) => miss.set(m, d.id)) }));
    if (/Dự án/.test(t) && /Công trình/.test(t)) assert.ok(!/Công trình[:|\s]*(\/\s*)?\|?\s*Project/.test(bi), d.id + ': "Công trình" vẫn dịch là Project');
  }
  assert.deepEqual([...miss.keys()], [], 'đoạn chưa dịch: ' + JSON.stringify([...miss]));
  // không có dự án riêng → như cũ
  const one = L.compose(L.LETTERS[0], { congTrinh: 'Toà nhà A1', duAn: '' }, { ngay: '2026-11-12' });
  assert.ok(!txt(one).includes('Dự án:'));
});
