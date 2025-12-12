import { useMemo } from "react";
import { useLocation } from "react-router-dom";
import { useUI } from "./UIContext.jsx";
import "../styles/topbar.css";

function pageTitle(pathname){
  if (pathname.startsWith("/status/network")) return "네트워크 IP 현황 관리";
  if (pathname.startsWith("/status/server")) return "서버 IP 현황 관리";
  if (pathname.startsWith("/monitoring")) return "네트워크 IP 현황 모니터링";
  return "NET-IP";
}

export default function TopContextBar(){
  const { pathname } = useLocation();
  const {
    showIp, setShowIp,
    division, setDivision, divisionOptions,
    hq, setHq, hqOptions,
    center, setCenter, centerOptions,
    operationDept, setOperationDept, deptOptions,
  } = useUI();

  const title = useMemo(() => pageTitle(pathname), [pathname]);

  return (
    <div className="topbar">
      <div className="container topbar__inner">
        <div className="topbar__title">{title}</div>

        <div className="topbar__context">
          <label className="topbar__toggle">
            <span className="topbar__toggleLabel">IP 표시</span>
            <input
              type="checkbox"
              checked={showIp}
              onChange={(e)=>setShowIp(e.target.checked)}
            />
          </label>

          <div className="topbar__field">
            <span className="topbar__label">부문</span>
            <select value={division} onChange={(e)=>setDivision(e.target.value)}>
              {divisionOptions.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>

          <div className="topbar__field">
            <span className="topbar__label">본부</span>
            <select value={hq} onChange={(e)=>setHq(e.target.value)}>
              {hqOptions.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>

          <div className="topbar__field">
            <span className="topbar__label">센터</span>
            <select value={center} onChange={(e)=>setCenter(e.target.value)}>
              {centerOptions.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>

          <div className="topbar__field">
            <span className="topbar__label">운용부서</span>
            <select value={operationDept} onChange={(e)=>setOperationDept(e.target.value)}>
              {deptOptions.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
