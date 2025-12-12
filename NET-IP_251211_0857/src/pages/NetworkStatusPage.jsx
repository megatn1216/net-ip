import { useMemo, useRef, useState } from "react";
import { useUI } from "../shared/UIContext.jsx";
import Button from "../shared/ui/Button.jsx";
import SelectField from "../shared/ui/SelectField.jsx";
import DateField from "../shared/ui/DateField.jsx";
import InputField from "../shared/ui/InputField.jsx";
import CardHeader from "../shared/ui/CardHeader.jsx";
import DataTable from "../shared/ui/DataTable.jsx";
import Modal from "../shared/ui/Modal.jsx";
import AlertPopup from "../shared/ui/AlertPopup.jsx";
import FormField from "../shared/ui/FormField.jsx";
import "../styles/network-page.css";
import "../styles/form.css";
import { maskIp, ipToTuple } from "../utils/ip.js";
import { downloadAsXlsx, readXlsxFile } from "../utils/excel.js";

const ALL = "전체";

/** ✅ 선택형 옵션 */
const DEVICE_TYPE_OPTIONS = [ALL, "스토리지", "서버", "라우터", "스위치", "방화벽", "기타"];
const NET_ATTR_OPTIONS = [ALL, "무선", "IP", "전송", "고정", "전원", "보안", "OSS"];
const NET_TYPE1_OPTIONS = [ALL, "무선코어망", "무선액세스망", "코넷망", "프리미엄망", "라우터관리망"];
const NET_TYPE2_OPTIONS = [ALL, "제어", "IMS", "DU", "국제망", "센터망", "중계망", "VPN망", "-"];
const KT_LINK_OPTIONS = [ALL, "미연동", "연동", "-"];
const IP_TYPE1_OPTIONS = [ALL, "공인", "사설", "BOGON", "-"];
const IP_TYPE2_OPTIONS = [ALL, "고정", "유동", "-"];
const IP_TYPE3_OPTIONS = [ALL, "무선코어망", "무선코넷망", "-"];
const OS_TYPE_OPTIONS = [ALL, "리눅스", "유닉스", "윈도우", "기타"];
const REP_OPTIONS = [ALL, "O", "X", "-"];

const SORT_OPTIONS = ["최신", "IP주소", "망속성", "망유형1", "망유형2"];

/** ✅ 필수 입력 */
const REQUIRED_KEYS = ["ip", "netAttr", "netType1", "netType2", "ktLink", "ipType1", "ipType2"];

/** ✅ 테이블 컬럼 정의 + 메타 4컬럼 */
const columnDefs = [
  { key: "ip", label: "IP주소", sticky: true },

  { key: "netAttr", label: "망속성" },
  { key: "netType1", label: "망유형1" },
  { key: "netType2", label: "망유형2" },
  { key: "ktLink", label: "KT외타망연동여부" },
  { key: "ipType1", label: "IP유형1" },
  { key: "ipType2", label: "IP유형2" },
  { key: "rep", label: "대표IP 사용여부" },
  { key: "ipType3", label: "IP유형3" },

  { key: "osType", label: "OS유형", headerGrey: true },
  { key: "osVer", label: "OS버전", headerGrey: true },
  { key: "dbType", label: "DB유형", headerGrey: true },
  { key: "dbVer", label: "DB버전", headerGrey: true },
  { key: "stdSvcCode", label: "표준서비스코드", headerGrey: true },
  { key: "unitSvcCode", label: "단위서비스코드", headerGrey: true },
  { key: "hostId", label: "호스트ID", headerGrey: true },
  { key: "vaccine", label: "백신설치", headerGrey: true },
  { key: "webshell", label: "웹쉘탐지Tool설치", headerGrey: true },
  { key: "udAgent", label: "UDAgent설치", headerGrey: true },
  { key: "smpAgent", label: "SMPAgent설치", headerGrey: true },
  { key: "edr", label: "EDR설치", headerGrey: true },
  { key: "personalInfo", label: "개인정보보유", headerGrey: true },
  { key: "tacs", label: "TACS수용", headerGrey: true },
  { key: "accountSystem", label: "계정관리시스템수용", headerGrey: true },

  { key: "deviceName", label: "장비명" },
  { key: "deviceType", label: "장비유형" },
  { key: "station", label: "운용국사" },
  { key: "installLoc", label: "설치위치" },
  { key: "hq", label: "운용본부" },
  { key: "center", label: "운용센터" },
  { key: "dept", label: "운용부서" },
  { key: "svcType", label: "서비스유형" },
  { key: "facilityBarcode", label: "설비바코드(ERP)" },
  { key: "deviceIdErp", label: "장치ID(ERP)" },
  { key: "deviceIdNms", label: "장비ID(NMS)" },

  { key: "createdAt", label: "생성일자" },
  { key: "createdBy", label: "생성자" },
  { key: "updatedAt", label: "최종수정일자" },
  { key: "updatedBy", label: "최종수정자" },
];

function uid(){
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function normalizeStr(v){
  return String(v ?? "").trim();
}

function normalizeFilter(v){
  return v === ALL ? "" : v;
}

/** ✅ 사번 검증 */
function isValidEmpNo(empNo){
  return /^10\d{6}$/.test(normalizeStr(empNo));
}

/** ✅ 부서 권한 체크 */
function canWriteByDept(rowDept, userDept){
  const d = normalizeStr(rowDept);
  const u = normalizeStr(userDept);

  if (!u || u === ALL){
    return { ok: false, reason: "상단 운용부서를 선택한 후 저장해 주세요." };
  }
  if (!d){
    return { ok: false, reason: "운용부서를 입력해 주세요." };
  }
  if (d !== u){
    return { ok: false, reason: "운용부서가 입력자 부서와 일치하지 않아 저장할 수 없습니다." };
  }
  return { ok: true };
}

/** ✅ IP + 망속성 중복 체크 */
function isDuplicateIpNetAttr(rows, ip, netAttr, ignoreId){
  const targetIp = normalizeStr(ip);
  const targetAttr = normalizeStr(netAttr);
  if (!targetIp || !targetAttr) return false;

  return rows.some(r => {
    if (ignoreId && r.id === ignoreId) return false;
    return normalizeStr(r.ip) === targetIp && normalizeStr(r.netAttr) === targetAttr;
  });
}

/** ✅ 키워드 매칭 */
function matchesKeyword(row, keyword){
  const kw = normalizeStr(keyword);
  if (!kw) return true;

  const targets = [
    row?.ip,
    row?.stdSvcCode,
    row?.deviceName,
    row?.facilityBarcode,
    row?.deviceIdNms,
    row?.updatedBy,
  ].filter(Boolean).map(v => String(v));

  return targets.some(t => t.includes(kw));
}

/** ✅ 데모 초기 데이터 */
function buildInitialRows(){
  const now = Date.now();
  const base = [];
  for (let i = 1; i <= 30; i++){
    const createdAt = new Date(now - i * 86400000).toISOString();
    base.push({
      id: uid(),
      ip: `10.81.${Math.floor(i/2)}.${100 + i}`,
      netAttr: ["무선", "IP", "전송", "보안"][i % 4],
      netType1: ["무선코어망", "코넷망", "프리미엄망"][i % 3],
      netType2: ["제어", "IMS", "DU", "VPN망", "-"][i % 5],
      ktLink: ["미연동", "연동", "-"][i % 3],
      ipType1: ["공인", "사설", "-"][i % 3],
      ipType2: ["고정", "유동", "-"][i % 3],
      rep: ["O", "X", "-"][i % 3],
      ipType3: ["무선코어망", "무선코넷망", "-"][i % 3],

      osType: ["리눅스", "유닉스", "윈도우", "-"][i % 4],
      osVer: ["CentOS 7.7.1908", "CentOS 7.8.2003", "-"][i % 3],
      dbType: ["PostgreSQL", "MariaDB", "-"][i % 3],
      dbVer: ["13.19", "12.1.12", "-"][i % 3],
      stdSvcCode: i % 2 ? "70020" : "70030",
      unitSvcCode: i % 2 ? "A001" : "B002",
      hostId: i % 2 ? "123456781238" : "",
      vaccine: ["설치", "미설치", "-"][i % 3],
      webshell: ["설치", "미설치", "-"][i % 3],
      udAgent: ["설치", "미설치", "-"][i % 3],
      smpAgent: ["설치", "미설치", "-"][i % 3],
      edr: ["설치", "미설치", "-"][i % 3],
      personalInfo: ["보유", "미보유", "-"][i % 3],
      tacs: ["수용", "미수용", "-"][i % 3],
      accountSystem: ["수용", "미수용", "-"][i % 3],

      deviceName: i % 2 ? "N.Daeg-ECA176E" : "N.Seo-ECA100A",
      deviceType: ["라우터", "스위치", "서버", "기타"][i % 4],
      station: ["서대문", "인천", "대전", "-"][i % 4],
      installLoc: ["1층", "2층", "Rack-3", "-"][i % 4],
      hq: ["수도권", "중부", "남부"][i % 3],
      center: ["서부국제운용센터", "동부국제운용센터"][i % 2],
      dept: ["서울IP운용부", "인천IP운용부", "경기IP운용부"][i % 3],
      svcType: ["IMS", "DU", "-"][i % 3],
      facilityBarcode: i % 2 ? `ERP-00${i}` : "",
      deviceIdErp: i % 2 ? `D-10${i}` : "",
      deviceIdNms: i % 2 ? `NMS-90${i}` : "",

      createdAt,
      createdBy: "10000000",
      updatedAt: createdAt,
      updatedBy: "10000000",
    });
  }
  return base;
}

export default function NetworkStatusPage(){
  const { showIp, operationDept, currentUser } = useUI();

  /** ✅ 필터 상태 */
  const [deviceTypeFilter, setDeviceTypeFilter] = useState(ALL);
  const [netAttrFilter, setNetAttrFilter] = useState(ALL);
  const [netType1Filter, setNetType1Filter] = useState(ALL);
  const [netType2Filter, setNetType2Filter] = useState(ALL);
  const [ktLinkFilter, setKtLinkFilter] = useState(ALL);
  const [ipType1Filter, setIpType1Filter] = useState(ALL);
  const [ipType2Filter, setIpType2Filter] = useState(ALL);
  const [ipType3Filter, setIpType3Filter] = useState(ALL);
  const [osTypeFilter, setOsTypeFilter] = useState(ALL);

  const [baseDate, setBaseDate] = useState("");
  const [keyword, setKeyword] = useState("");

  const [sortKey, setSortKey] = useState("최신");

  /** ✅ 데이터 */
  const [rows, setRows] = useState(() => buildInitialRows());
  const [selectedId, setSelectedId] = useState(null);

  /** ✅ 인라인 추가 */
  const [isAdding, setIsAdding] = useState(false);
  const [draft, setDraft] = useState({});

  /** ✅ 수정 모달 */
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [editError, setEditError] = useState("");

  /** ✅ 알림 */
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertTitle, setAlertTitle] = useState("안내");
  const [alertMessage, setAlertMessage] = useState("");

  const fileRef = useRef(null);

  function openAlert(message, title = "안내"){
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertOpen(true);
  }

  const optionMap = useMemo(() => ({
    deviceType: DEVICE_TYPE_OPTIONS,
    netAttr: NET_ATTR_OPTIONS,
    netType1: NET_TYPE1_OPTIONS,
    netType2: NET_TYPE2_OPTIONS,
    ktLink: KT_LINK_OPTIONS,
    ipType1: IP_TYPE1_OPTIONS,
    ipType2: IP_TYPE2_OPTIONS,
    ipType3: IP_TYPE3_OPTIONS,
    osType: OS_TYPE_OPTIONS,
    rep: REP_OPTIONS,
  }), []);

  const filteredRows = useMemo(() => {
    const d = normalizeFilter(deviceTypeFilter);
    const na = normalizeFilter(netAttrFilter);
    const nt1 = normalizeFilter(netType1Filter);
    const nt2 = normalizeFilter(netType2Filter);
    const kt = normalizeFilter(ktLinkFilter);
    const it1 = normalizeFilter(ipType1Filter);
    const it2 = normalizeFilter(ipType2Filter);
    const it3 = normalizeFilter(ipType3Filter);
    const os = normalizeFilter(osTypeFilter);

    return rows.filter(r => {
      if (d && r.deviceType !== d) return false;
      if (na && r.netAttr !== na) return false;
      if (nt1 && r.netType1 !== nt1) return false;
      if (nt2 && r.netType2 !== nt2) return false;
      if (kt && r.ktLink !== kt) return false;
      if (it1 && r.ipType1 !== it1) return false;
      if (it2 && r.ipType2 !== it2) return false;
      if (it3 && r.ipType3 !== it3) return false;
      if (os && r.osType !== os) return false;

      if (baseDate){
        const created = String(r.createdAt ?? "").slice(0, 10);
        if (created !== baseDate) return false;
      }

      if (!matchesKeyword(r, keyword)) return false;

      return true;
    });
  }, [
    rows,
    deviceTypeFilter,
    netAttrFilter, netType1Filter, netType2Filter,
    ktLinkFilter,
    ipType1Filter, ipType2Filter, ipType3Filter,
    osTypeFilter,
    baseDate,
    keyword,
  ]);

  const sortedRows = useMemo(() => {
    const list = [...filteredRows];

    if (sortKey === "IP주소"){
      return list.sort((a,b) => {
        const ta = ipToTuple(a.ip);
        const tb = ipToTuple(b.ip);
        for (let i=0; i<4; i++){
          if (ta[i] !== tb[i]) return ta[i] - tb[i];
        }
        return 0;
      });
    }
    if (sortKey === "망속성"){
      return list.sort((a,b) => String(a.netAttr ?? "").localeCompare(String(b.netAttr ?? "")));
    }
    if (sortKey === "망유형1"){
      return list.sort((a,b) => String(a.netType1 ?? "").localeCompare(String(b.netType1 ?? "")));
    }
    if (sortKey === "망유형2"){
      return list.sort((a,b) => String(a.netType2 ?? "").localeCompare(String(b.netType2 ?? "")));
    }

    return list.sort((a,b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? "")));
  }, [filteredRows, sortKey]);

  const displayRows = useMemo(() => {
    if (!isAdding) return sortedRows;
    return [{ ...draft, __isDraft: true, id: "__draft__" }, ...sortedRows];
  }, [isAdding, draft, sortedRows]);

  function beginInlineAdd(){
    setIsAdding(true);
    setSelectedId(null);

    setDraft({
      id: "__draft__",
      ip: "",
      netAttr: "",
      netType1: "",
      netType2: "",
      ktLink: "",
      ipType1: "",
      ipType2: "",
      rep: "",
      ipType3: "",
      osType: "",
      osVer: "",
      dbType: "",
      dbVer: "",
      stdSvcCode: "",
      unitSvcCode: "",
      hostId: "",
      vaccine: "",
      webshell: "",
      udAgent: "",
      smpAgent: "",
      edr: "",
      personalInfo: "",
      tacs: "",
      accountSystem: "",
      deviceName: "",
      deviceType: "",
      station: "",
      installLoc: "",
      hq: "",
      center: "",
      dept: operationDept === ALL ? "" : operationDept,
      svcType: "",
      facilityBarcode: "",
      deviceIdErp: "",
      deviceIdNms: "",
    });
  }

  function cancelInlineAdd(){
    setIsAdding(false);
    setDraft({});
  }

  function validateRowForSave(row){
    for (const k of REQUIRED_KEYS){
      if (!normalizeStr(row?.[k])){
        return { ok: false, message: "필수 항목을 입력해 주세요." };
      }
    }

    const deptCheck = canWriteByDept(row?.dept, operationDept);
    if (!deptCheck.ok){
      return { ok: false, message: deptCheck.reason };
    }

    if (!isValidEmpNo(currentUser?.empNo)){
      return { ok: false, message: "입력자 사번 형식이 올바르지 않습니다." };
    }

    if (isDuplicateIpNetAttr(rows, row.ip, row.netAttr)){
      return { ok: false, message: "망속성이 동일한 IP가 이미 존재합니다." };
    }

    return { ok: true };
  }

  function saveInlineAdd(){
    const v = validateRowForSave(draft);
    if (!v.ok){
      openAlert(v.message);
      return;
    }

    const now = new Date().toISOString();
    const newRow = {
      ...draft,
      id: uid(),
      createdAt: now,
      createdBy: currentUser.empNo,
      updatedAt: now,
      updatedBy: currentUser.empNo,
    };

    setRows(prev => [newRow, ...prev]);
    cancelInlineAdd();
    openAlert("저장되었습니다.");
  }

  function onSelectRow(row){
    if (!row?.id) return;
    setSelectedId(row.id === selectedId ? null : row.id);
  }

  function openEditModal(){
    if (isAdding){
      openAlert("인라인 추가 중에는 수정할 수 없습니다.");
      return;
    }
    if (!selectedId){
      openAlert("수정할 항목을 선택해 주세요.");
      return;
    }

    const target = rows.find(r => r.id === selectedId);
    if (!target){
      openAlert("선택한 항목을 찾을 수 없습니다.");
      return;
    }

    setEditForm({ ...target });
    setEditError("");
    setEditOpen(true);
  }

  function validateEdit(){
    for (const k of REQUIRED_KEYS){
      if (!normalizeStr(editForm?.[k])){
        return { ok: false, message: "필수 항목을 입력해 주세요." };
      }
    }

    const deptCheck = canWriteByDept(editForm?.dept, operationDept);
    if (!deptCheck.ok){
      return { ok: false, message: deptCheck.reason };
    }

    if (isDuplicateIpNetAttr(rows, editForm.ip, editForm.netAttr, editForm.id)){
      return { ok: false, message: "망속성이 동일한 IP가 이미 존재합니다." };
    }

    return { ok: true };
  }

  function saveEdit(){
    const v = validateEdit();
    if (!v.ok){
      setEditError(v.message);
      return;
    }

    const now = new Date().toISOString();
    const updated = {
      ...editForm,
      updatedAt: now,
      updatedBy: currentUser.empNo,
    };

    setRows(prev => prev.map(r => (r.id === editForm.id ? updated : r)));
    setEditOpen(false);
    openAlert("수정되었습니다.");
  }

  function handleExcelDownload(){
    downloadAsXlsx({
      rows: sortedRows,
      columns: columnDefs.map(c => ({ key: c.key, label: c.label })),
      filename: "NET-IP_다운로드.xlsx",
    });
  }

  function handleExcelUpload(){
    if (fileRef.current) fileRef.current.click();
  }

  async function handleFileSelected(file){
    if (!file) return;

    try{
      const { headers, rows: rawRows } = await readXlsxFile(file);

      const labelToKey = {};
      columnDefs.forEach(c => { labelToKey[c.label] = c.key; });

      const parsed = rawRows.map(r => {
        const obj = {};
        headers.forEach(h => {
          const key = labelToKey[h];
          if (key) obj[key] = r[h] ?? "";
        });
        return obj;
      });

      const usable = parsed.filter(p => Object.values(p).some(v => normalizeStr(v)));

      if (!usable.length){
        openAlert("업로드할 데이터가 없습니다.");
        return;
      }

      // ✅ 행 단위 검증 (부서/필수/사번)
      for (const p of usable){
        const v = validateRowForSave(p);
        if (!v.ok){
          openAlert(v.message);
          return;
        }
      }

      // ✅ 업로드 내부 중복도 IP+망속성 기준
      const incomingPairs = new Set();
      for (const p of usable){
        const pair = `${normalizeStr(p.ip)}||${normalizeStr(p.netAttr)}`;
        if (incomingPairs.has(pair)){
          openAlert("업로드 파일 내에 동일한 IP+망속성 조합이 중복됩니다.");
          return;
        }
        incomingPairs.add(pair);
      }

      const now = new Date().toISOString();
      const withMeta = usable.map(p => ({
        id: uid(),
        ...p,
        createdAt: now,
        createdBy: currentUser.empNo,
        updatedAt: now,
        updatedBy: currentUser.empNo,
      }));

      setRows(prev => [...withMeta, ...prev]);
      openAlert("업로드가 완료되었습니다.");
    } catch (e){
      openAlert("파일을 읽는 중 오류가 발생했습니다.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const columns = useMemo(() => {
    return columnDefs.map(def => {
      const isSelectKey = Object.prototype.hasOwnProperty.call(optionMap, def.key);

      return {
        key: def.key,
        label: def.label,
        sticky: def.sticky,
        headerGrey: def.headerGrey,
        tdClassName: (row) => {
          if (!row?.__isDraft) return "";
          return REQUIRED_KEYS.includes(def.key) ? "is-requiredCell" : "";
        },
        render: (row) => {
          const isDraft = row?.__isDraft;

          // 메타 컬럼은 draft 입력 제외
          if (isDraft && ["createdAt","createdBy","updatedAt","updatedBy"].includes(def.key)){
            return "-";
          }

          if (isDraft){
            if (isSelectKey){
              const opts = optionMap[def.key] ?? [ALL];
              const value = draft?.[def.key] ?? "";
              return (
                <select
                  className="table__inlineSelect"
                  value={value}
                  onChange={(e)=>setDraft(prev => ({ ...prev, [def.key]: e.target.value }))}
                >
                  {opts.map(o => (
                    <option key={o} value={o === ALL ? "" : o}>{o}</option>
                  ))}
                </select>
              );
            }

            const value = draft?.[def.key] ?? "";
            return (
              <input
                className="table__inlineInput"
                value={value}
                onChange={(e)=>setDraft(prev => ({ ...prev, [def.key]: e.target.value }))}
              />
            );
          }

          if (def.key === "ip"){
            const v = row?.ip ?? "";
            return showIp ? String(v) : maskIp(v);
          }

          return String(row?.[def.key] ?? "");
        },
      };
    });
  }, [optionMap, draft, showIp, operationDept, rows]);

  return (
    <div className="networkPage">
      <div className="networkPage__filtersCard">
        <div className="networkPage__filters">
          <div className="filtersGrid">
            <SelectField label="망속성" value={netAttrFilter} onChange={setNetAttrFilter} options={NET_ATTR_OPTIONS} />
            <SelectField label="망유형1" value={netType1Filter} onChange={setNetType1Filter} options={NET_TYPE1_OPTIONS} />
            <SelectField label="망유형2" value={netType2Filter} onChange={setNetType2Filter} options={NET_TYPE2_OPTIONS} />
            <SelectField label="KT외타망연동여부" value={ktLinkFilter} onChange={setKtLinkFilter} options={KT_LINK_OPTIONS} />
            <SelectField label="IP유형1" value={ipType1Filter} onChange={setIpType1Filter} options={IP_TYPE1_OPTIONS} />
            <SelectField label="IP유형2" value={ipType2Filter} onChange={setIpType2Filter} options={IP_TYPE2_OPTIONS} />
            <SelectField label="IP유형3" value={ipType3Filter} onChange={setIpType3Filter} options={IP_TYPE3_OPTIONS} />
            <SelectField label="OS유형" value={osTypeFilter} onChange={setOsTypeFilter} options={OS_TYPE_OPTIONS} />
            <SelectField label="장비유형" value={deviceTypeFilter} onChange={setDeviceTypeFilter} options={DEVICE_TYPE_OPTIONS} />
            <DateField label="생성일자 필터" value={baseDate} onChange={setBaseDate} />
            <InputField
              label="키워드"
              placeholder="IP / 표준서비스코드 / 장비명 / 설비바코드 / 장비ID / 최종수정자(사번)"
              value={keyword}
              onChange={setKeyword}
            />
          </div>
        </div>
      </div>

      <div className="networkPage__tableCard">
        <div className="networkPage__table">
          <CardHeader
            left={
              <div className="tableHeaderLeft">
                {isAdding ? (
                  <>
                    <Button variant="excel" onClick={saveInlineAdd}>저장</Button>
                    <Button variant="ghost" onClick={cancelInlineAdd}>취소</Button>
                  </>
                ) : null}

                <span className="tableHeaderLeft__count">
                  조회 IP수 <strong>{sortedRows.length.toLocaleString()}</strong> 건
                </span>
              </div>
            }
            right={
              <div className="tableHeaderRight">
                <SelectField
                  label="정렬"
                  value={sortKey}
                  onChange={setSortKey}
                  options={SORT_OPTIONS}
                  minWidth={120}
                />

                {!isAdding ? (
                  <Button variant="add" onClick={beginInlineAdd}>추가 ＋</Button>
                ) : null}

                <Button variant="edit" onClick={openEditModal}>수정 ✎</Button>

                <Button variant="excel" onClick={handleExcelDownload}>엑셀 다운로드 ↓</Button>
                <Button variant="excel" onClick={handleExcelUpload}>엑셀 업로드 ↑</Button>

                <input
                  ref={fileRef}
                  type="file"
                  accept=".xlsx,.xls"
                  style={{ display: "none" }}
                  onChange={(e)=>handleFileSelected(e.target.files?.[0])}
                />
              </div>
            }
          />

          <DataTable
            columns={columns}
            rows={displayRows}
            selectedId={selectedId}
            onSelect={onSelectRow}
          />
        </div>
      </div>

      {/* ✅ 수정 모달 */}
      {editOpen ? (
        <Modal
          open={editOpen}
          onClose={()=>setEditOpen(false)}
          title="IP 정보 수정"
          onSubmit={saveEdit}
          submitLabel="저장"
          cancelLabel="취소"
        >
          <div className="formGrid">
            {columnDefs
              .filter(c => !["createdAt","createdBy","updatedAt","updatedBy"].includes(c.key))
              .map((c) => {
                const isReq = REQUIRED_KEYS.includes(c.key);
                const isSelectKey = Object.prototype.hasOwnProperty.call(optionMap, c.key);

                return (
                  <FormField key={c.key} label={c.label} required={isReq}>
                    {isSelectKey ? (
                      <select
                        className="field__control field__select"
                        value={editForm?.[c.key] ?? ""}
                        onChange={(e)=>setEditForm(prev => ({ ...prev, [c.key]: e.target.value }))}
                      >
                        {(optionMap[c.key] ?? [ALL]).map(o => (
                          <option key={o} value={o === ALL ? "" : o}>{o}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        className="field__control field__input"
                        value={editForm?.[c.key] ?? ""}
                        onChange={(e)=>setEditForm(prev => ({ ...prev, [c.key]: e.target.value }))}
                      />
                    )}
                  </FormField>
                );
              })}
          </div>

          {editError ? <div className="formError">{editError}</div> : null}
        </Modal>
      ) : null}

      {/* ✅ 알림 팝업 */}
      <AlertPopup
        open={alertOpen}
        title={alertTitle}
        message={alertMessage}
        onClose={()=>setAlertOpen(false)}
      />
    </div>
  );
}
