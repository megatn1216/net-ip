import { createContext, useContext, useMemo, useState } from "react";

const UIContext = createContext(null);

const ALL = "전체";

/**
 * ✅ 상단 컨텍스트 옵션(데모)
 * - 실제 연동 전까지는 고정 옵션으로 제공
 */
const DIVISION_OPTIONS = [ALL, "네트워크부문", "플랫폼부문", "보안부문"];
const HQ_OPTIONS = [ALL, "수도권본부", "중부본부", "남부본부"];
const CENTER_OPTIONS = [ALL, "서부국제운용센터", "동부국제운용센터", "남부국제운용센터", "북부국제운용센터"];
const DEPT_OPTIONS = [ALL, "인천IP운용부", "서울IP운용부", "경기IP운용부", "부산IP운용부"];

export function UIProvider({ children }){
  const [showIp, setShowIp] = useState(true);

  const [division, setDivision] = useState(ALL);
  const [hq, setHq] = useState(ALL);
  const [center, setCenter] = useState(ALL);
  const [operationDept, setOperationDept] = useState(ALL);

  // ✅ 데모용 현재 사용자
  const currentUser = useMemo(() => ({
    empNo: "10000000", // 10으로 시작하는 8자리 사번 형태
    dept: operationDept,
  }), [operationDept]);

  const value = useMemo(() => ({
    showIp, setShowIp,

    division, setDivision, divisionOptions: DIVISION_OPTIONS,
    hq, setHq, hqOptions: HQ_OPTIONS,
    center, setCenter, centerOptions: CENTER_OPTIONS,
    operationDept, setOperationDept, deptOptions: DEPT_OPTIONS,

    // ✅ 하위 호환(기존 '운용팀' 명칭 사용 코드 대응)
    team: operationDept,
    setTeam: setOperationDept,
    teamOptions: DEPT_OPTIONS,

    currentUser,
  }), [
    showIp,
    division, hq, center, operationDept,
    currentUser,
  ]);

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

export function useUI(){
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error("useUI must be used within UIProvider");
  return ctx;
}
